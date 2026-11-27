# Despliegue

Que hace falta para que la plataforma este en linea, y por que cada cosa.

No depende de un proveedor en particular. Son tres piezas y cada una puede
estar en un sitio distinto:

| Pieza        | Que es                   | Que necesita                          |
| ------------ | ------------------------ | ------------------------------------- |
| `apps/web`   | El sitio y el panel      | Node 22, HTTPS, dominio               |
| `apps/api`   | La API                   | Node 22, HTTPS, acceso a la base      |
| Base         | Postgres 16              | Respaldo diario, red privada          |
| Cloudinary   | Imagenes y video         | Una cuenta (el plan gratis alcanza)   |
| Resend       | Correos salientes        | Una cuenta y el dominio verificado    |
| Sentry       | Errores de produccion    | Un proyecto de Node (opcional)        |

La web y la API se despliegan por separado a proposito: el sitio publico se
sirve cacheado y la API habla con la base. Si fueran un solo servicio, una
subida de la API tumbaria el sitio.

## 1. Antes de subir nada

Tres decisiones que hay que tomar primero, porque cambian la configuracion:

1. **El dominio.** Si es un subdominio de la universidad
   (`sistemas.icesi.edu.co`) hay que pedirlo a la direccion de tecnologia. Si
   es uno propio para pruebas, basta comprarlo y apuntarlo al proveedor.
2. **Donde corre cada pieza.** La web encaja en cualquier servicio que ejecute
   Next (Vercel es el camino corto). La API y la base conviene tenerlas juntas,
   en el mismo proveedor y en red privada, para que la cadena de conexion no
   salga a internet.
3. **Quien es el administrador.** El correo del primer usuario `ADMIN` y su
   contrasena se definen antes del primer arranque (ver `SEED_ADMIN_*`).

## 2. Variables de entorno

### API (`apps/api`)

Las valida Zod al arrancar (`src/config/env.validation.ts`). Si falta algo o
esta mal, la API **no arranca**: es a proposito, mejor eso que quedar servindo
con cookies en claro.

| Variable                | Obligatoria | Que es                                                      |
| ----------------------- | ----------- | ----------------------------------------------------------- |
| `NODE_ENV`              | si          | `production`. Enciende las validaciones extra               |
| `PORT`                  | no          | Puerto de escucha (3001 por omision)                        |
| `DATABASE_URL`          | si          | Cadena de Postgres, con `?schema=public`                    |
| `WEB_ORIGIN`            | si          | La URL del sitio, con `https://`. Es el CORS y el origen permitido en las mutaciones |
| `JWT_ACCESS_SECRET`     | si          | 32 caracteres o mas, aleatorio                              |
| `JWT_REFRESH_SECRET`    | si          | Otro distinto, 32 caracteres o mas                          |
| `JWT_ACCESS_TTL`        | no          | Vida del token de acceso (`15m`)                            |
| `JWT_REFRESH_TTL_DIAS`  | no          | Dias que dura la sesion (7)                                 |
| `COOKIE_SEGURA`         | si          | `true`. Sin esto la cookie de sesion viaja en claro         |
| `RESEND_API_KEY`        | si (\*)     | Sin ella los correos quedan en el log y nadie los recibe    |
| `CORREO_REMITENTE`      | no          | Remitente de los correos. El dominio debe estar verificado en Resend |
| `CLOUDINARY_CLOUD_NAME` | si (\*)     | Sin las tres de Cloudinary, la subida desde el panel queda apagada |
| `CLOUDINARY_API_KEY`    | si (\*)     |                                                             |
| `CLOUDINARY_API_SECRET` | si (\*)     |                                                             |
| `CLOUDINARY_CARPETA`    | no          | Carpeta donde se guardan los archivos (`sistemas`)          |
| `SENTRY_DSN`            | no          | Sin DSN no se reporta nada a ninguna parte                  |
| `SEED_ADMIN_EMAIL`      | si          | Correo del primer administrador                             |
| `SEED_ADMIN_PASSWORD`   | si          | 12 caracteres o mas. **No puede quedar la de ejemplo**      |

(\*) No las exige el arranque, pero sin ellas la funcion correspondiente queda
apagada. Un sitio sin correo no confirma inscripciones.

Los secretos se generan asi (uno por variable):

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"
```

### Web (`apps/web`)

| Variable               | Obligatoria | Que es                                                   |
| ---------------------- | ----------- | -------------------------------------------------------- |
| `API_URL`              | si          | URL de la API **desde el servidor** (puede ser privada)  |
| `NEXT_PUBLIC_API_URL`  | si          | URL de la API **desde el navegador** (publica)           |
| `NEXT_PUBLIC_SITE_URL` | si          | URL del sitio. La usan el sitemap y los enlaces de correo |
| `NODE_ENV`             | si          | `production`                                             |

Las dos URL de la API suelen ser la misma; se separan para poder hablarle por
red privada desde el servidor y por internet desde el navegador.

## 3. Primer despliegue

```bash
pnpm install --frozen-lockfile
pnpm --filter @plataforma/api prisma:generate
pnpm --filter @plataforma/api prisma:deploy   # crea el esquema
pnpm db:seed                                   # datos iniciales y el ADMIN
pnpm build
```

Y para arrancar:

```bash
pnpm --filter @plataforma/api start
```

```bash
pnpm --filter @plataforma/web start
```

El `seed` es idempotente: se puede volver a correr y no duplica nada. La clave
de notificaciones (`notificaciones`) solo se crea la primera vez, para no
borrar los correos que se hayan configurado desde Ajustes.

## 4. HTTPS y cabeceras

El sitio manda `Strict-Transport-Security` con `max-age` de dos anos
(`apps/web/lib/cabeceras.ts`). **Eso es irreversible para quien ya visito el
sitio**: su navegador se negara a entrar por `http` durante ese tiempo. Antes
de apuntar el dominio definitivo conviene que el certificado funcione.

La politica de contenido (CSP) se arma por peticion en
`apps/web/middleware.ts`, con un `nonce` distinto cada vez. Si mas adelante se
agrega un servicio externo (analitica, un mapa, un video de YouTube) hay que
nombrarlo ahi; si no, el navegador lo bloquea.

## 5. Respaldos

`scripts/respaldo-base.sh` saca un volcado por dia y borra los que pasen de dos
semanas. En el servidor, una linea de `crontab` a las 3 de la manana:

```bash
0 3 * * * DATABASE_URL='postgresql://...' /ruta/al/repo/scripts/respaldo-base.sh >> /var/log/respaldo-plataforma.log 2>&1
```

Dos cosas que no son opcionales:

- **Fuera del mismo disco.** Una copia junto a la base no es un respaldo: si se
  pierde el servidor se pierden las dos. Con `RESPALDO_REMOTO` el script la
  manda a otro lado con `rclone`.
- **Probar la restauracion.** Un respaldo que nunca se restauro es una
  suposicion. Cada tanto, contra una base de prueba:

```bash
pg_restore --clean --if-exists -d "$DATABASE_URL_DE_PRUEBA" respaldo-2026-11-26.dump
```

Si el proveedor de la base ya hace respaldos automaticos, el script sigue
sirviendo: el del proveedor se va con la cuenta del proveedor.

## 6. Integracion continua

`.github/workflows/ci.yml` corre en cada `push` a `main` y en cada PR:

| Trabajo     | Que revisa                                                    |
| ----------- | ------------------------------------------------------------- |
| `verificar` | Formato, lint, tipos, contraste de color, pruebas y build      |
| `e2e`       | Los tres flujos de Playwright sobre la aplicacion compilada    |

Falta el trabajo que despliega: depende de que proveedor se elija, porque son
sus credenciales y su forma de publicar. Lo que ya esta listo es todo lo que
tiene que pasar antes de desplegar.

## 7. Presupuesto de rendimiento

```bash
pnpm presupuesto
```

Corre Lighthouse tres veces sobre tres paginas y revisa `lighthouserc.json`.
Hay dos niveles a proposito:

- **Error:** accesibilidad 100, buenas practicas y SEO 90, `CLS` bajo 0,1, peso
  total bajo 1 MB, JS minificado y respuestas comprimidas. Son cosas que no
  dependen de la maquina donde se mide.
- **Aviso:** la nota de rendimiento y los tiempos (`LCP`, `FCP`, `Speed
  Index`). Lighthouse los calcula simulando un telefono con la CPU cuatro veces
  mas lenta, asi que **multiplica por cuatro cualquier carga de la maquina que
  mide**. En el portatil de desarrollo, sirviendo la app y la base al mismo
  tiempo, la nota baja de 95 a 68 sin que cambie una linea de codigo.

Por eso la nota se mide donde importa: apuntando las URL de
`lighthouserc.json` al sitio en produccion, o desde un runner de CI que no
este haciendo otra cosa.

Medido sin simulacion sobre la compilacion de produccion: `LCP` 820 ms, `CLS`
0, evaluacion de JavaScript 25 ms, 103 kB de JavaScript compartido.
