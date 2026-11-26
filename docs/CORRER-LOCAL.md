# Correr la plataforma en local y revisar la base de datos

Estado a 19 de noviembre de 2026 · Fases 2 a 8 terminadas (sitio público, inscripción,
portal del aspirante, panel administrativo y portal del estudiante).

- [Parte 1 — Arranque paso a paso](#parte-1--arranque-paso-a-paso)
- [Parte 2 — Ver la base de datos](#parte-2--ver-la-base-de-datos)
- [Parte 3 — Decisiones técnicas (resumen para la reunión)](#parte-3--decisiones-técnicas-resumen-para-la-reunión)

---

## Parte 1 — Arranque paso a paso

### 0. Requisitos

| Herramienta | Versión | Verificar |
|---|---|---|
| Node.js | >= 22.14.0 (`.nvmrc`) | `node -v` |
| pnpm | 10.18.3 | `pnpm -v` |
| Docker Desktop | cualquiera reciente, **corriendo** | `docker -v` |

Si falta pnpm: `npm i -g pnpm@10.18.3`.

### 1. Dependencias

```bash
pnpm install
```

Instala el workspace completo (`apps/web`, `apps/api`, `packages/ui`, `packages/types`) y
genera el cliente de Prisma.

### 2. Variables de entorno

Solo la primera vez. Los `.env` no están en git; los `.env.example` sí, y traen valores de
desarrollo que funcionan tal cual.

```bash
cp apps/api/.env.example apps/api/.env
```

```bash
cp apps/web/.env.example apps/web/.env.local
```

Lo que importa de `apps/api/.env`:

| Variable | Valor en local | Para qué |
|---|---|---|
| `DATABASE_URL` | `postgresql://plataforma:plataforma_dev@localhost:5432/plataforma_sistemas?schema=public` | Coincide con `docker-compose.yml` |
| `JWT_ACCESS_SECRET` / `JWT_REFRESH_SECRET` | secretos de desarrollo | En producción se generan con `node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"` |
| `COOKIE_SEGURA` | `false` | En producción (HTTPS) va en `true` |
| `RESEND_API_KEY` | vacío | Sin clave, los correos de verificación, recuperación e invitación se imprimen en el log de la API con su enlace. Suficiente para probar |
| `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` | `admin@icesi.edu.co` / `AdminDesarrollo2026` | Administrador que crea el seed |

La API valida su configuración con Zod al arrancar: si una variable falta o es inválida,
**no sube** y lo dice en consola.

### 3. Base de datos

```bash
pnpm db:up
```

Levanta PostgreSQL 16 en Docker (contenedor `plataforma-sistemas-db`, puerto 5432, volumen
`postgres_data`). Confirmar que quedó sana:

```bash
docker ps --filter name=plataforma-sistemas-db
```

Debe decir `(healthy)`. Si el 5432 está ocupado por otro Postgres local, apagar ese servicio
o cambiar el puerto publicado en `docker-compose.yml`.

### 4. Migraciones

```bash
pnpm db:migrate
```

Aplica las migraciones versionadas de Prisma (`apps/api/prisma/migrations`: `esquema_inicial`
y `auth_tokens_y_sesiones`). Deja 16 tablas del dominio + `_prisma_migrations`.

### 5. Datos de ejemplo

```bash
pnpm db:seed
```

Crea el administrador y carga el contenido de arranque: páginas, novedades, eventos, galerías,
graduados, trayectorias, el cuestionario de inscripción activo y los ajustes del sitio.
Es idempotente: si el administrador ya existe, lo dice y no lo duplica.

Las galerías y los retratos de graduados usan las fotos reales que entregó el programa; las
portadas de novedades y eventos siguen siendo placeholders porque todavía no hay foto para
ellas.

### 5b. Fotos del programa (solo si llegan fotos nuevas)

Los originales van en `apps/web/public/Assets/`, en la carpeta del tema que corresponda. Esa
carpeta **no está en git**: pesa decenas de megas y trae los metadatos de la cámara, incluida
la ubicación donde se tomó cada foto.

Para publicar una foto nueva hay dos pasos. Primero se describe en la tabla `CATALOGO` de
`scripts/preparar-medios.mjs`: de dónde sale el archivo, a qué grupo pertenece, si es paisaje
o retrato, y sobre todo **el texto alternativo**, que es lo que oye quien usa un lector de
pantalla. Después:

```bash
pnpm medios:preparar
```

Rota, reduce a 1600 px, borra los metadatos, recorta los retratos a cuadrado y deja los JPEG
en `apps/web/public/medios/`, que sí está en git. De paso escribe
`apps/api/prisma/medios-reales.json`, que es de donde el seed saca las medidas reales. Luego
`pnpm db:seed` para que entren a la base.

Un detalle con los HEIC de iPhone: el script no puede abrirlos, porque libvips —el motor de
`sharp`— viene sin el decodificador de HEVC. El script lo avisa y sigue con los demás. La
salida es pedir el JPG, o exportarlo desde Fotos de Windows con las extensiones HEVC
instaladas. Por eso las fotos de la misión a Madrid todavía no están en el sitio.

### 5c. Subida de archivos desde el panel (opcional en local)

Sin claves de Cloudinary, la pantalla **Biblioteca** del panel solo registra archivos que ya
estén alojados en alguna dirección, y lo dice en pantalla. Es suficiente para trabajar en
local: las fotos del programa se sirven desde `/medios`.

Con las tres variables puestas en `apps/api/.env` aparece además el formulario de subida:

| Variable | Para qué |
|---|---|
| `CLOUDINARY_CLOUD_NAME` | La cuenta de Cloudinary |
| `CLOUDINARY_API_KEY` | Identifica a la API al firmar |
| `CLOUDINARY_API_SECRET` | Firma las subidas. **No sale del servidor** |
| `CLOUDINARY_CARPETA` | Carpeta destino. Por defecto `sistemas` |

El archivo viaja del navegador a Cloudinary sin pasar por la API: lo único que la API entrega
al navegador es una firma de un solo uso, válida para esa carpeta y esa marca de tiempo.

### 6. Levantar web + API

```bash
pnpm dev
```

| Servicio | URL | Qué es |
|---|---|---|
| Web | http://localhost:3000 | Next.js 15 — sitio público, portales y panel |
| API | http://localhost:3001/api/v1 | NestJS 11 — REST |
| Swagger | http://localhost:3001/docs | Documentación viva de la API |
| Design system | http://localhost:3000/design-system | Paleta, tipografía, componentes, iconos |

### 7. Entrar

http://localhost:3000/ingreso

| Rol | Cuenta | Lleva a |
|---|---|---|
| `ADMIN` | `admin@icesi.edu.co` / `AdminDesarrollo2026` | `/admin` |
| `ASPIRANTE` | se crea solo registrándose en `/registro` o llenando `/inscripcion` | `/aspirante` |
| `ESTUDIANTE` | se promueve una cuenta desde `/admin/usuarios` | `/portal` |

El destino al ingresar sale de `RUTAS_POR_ROL`: una sola tabla gobierna el *middleware*, la
cabecera y las redirecciones.

### 8. Recorrido de 3 minutos (lo que se muestra en una demo)

1. `/` — portada con cifras, trayectorias, eventos, novedades, galería y graduados.
2. `/inscripcion` — cuestionario del aspirante; termina en `/inscripcion/listo`.
3. `/ingreso` como admin → `/admin/inscripciones` — bandeja, detalle, cambio de estado y
   descarga CSV.
4. `/admin/novedades/nueva` — editor de bloques, publicar, y ver la novedad aparecer en
   `/novedades` (revalidación por etiquetas).
5. `/portal` con cuenta de estudiante — novedades internas con su insignia, agenda, recursos,
   perfil.

### Comandos de uso diario

| Comando | Qué hace |
|---|---|
| `pnpm dev` | Web y API en paralelo, con recarga |
| `pnpm db:up` / `pnpm db:down` | Prende / apaga PostgreSQL (los datos sobreviven en el volumen) |
| `pnpm db:migrate` | Nueva migración tras cambiar `schema.prisma` |
| `pnpm db:seed` | Recarga datos de ejemplo |
| `pnpm db:studio` | Prisma Studio en el navegador |
| `pnpm lint` · `pnpm typecheck` · `pnpm format:check` | Lo mismo que corre el CI |
| `pnpm build` | Compila paquetes y apps (lo que valida un despliegue) |
| `bash apps/api/scripts/probar-auth.sh` | 70 comprobaciones de los flujos de autenticación y permisos (requiere API arriba y seed cargado) |
| `pnpm --filter @plataforma/ui contraste` | Verifica el contraste WCAG de la paleta |

### Si algo falla

| Síntoma | Causa y salida |
|---|---|
| La API no arranca y lista variables | Falta algo en `apps/api/.env`. Comparar con `.env.example` |
| `Can't reach database server at localhost:5432` | Docker Desktop apagado, o `pnpm db:up` no se corrió |
| Puerto 3000 o 3001 ocupado | Cerrar el proceso anterior, o `PORT=3002 pnpm --filter @plataforma/api dev` |
| El sitio público se ve vacío pero no cae | Es a propósito: si la API no responde, los listados se dibujan vacíos y el sitio sigue en pie |
| No llega un correo de verificación | Normal sin `RESEND_API_KEY`: el enlace está en el log de la API |
| Nadie del programa recibe el aviso de un registro | Los correos se escriben en `/admin/ajustes` → "Avisos por correo". Vacío significa que no se avisa a nadie |
| Prisma se queja de tipos tras cambiar el esquema | `pnpm --filter @plataforma/api prisma:generate` |
| Quiero empezar de cero | `pnpm db:down`, `docker volume rm plataformasistemas_postgres_data`, y de nuevo desde el paso 3 (**borra todo**) |

---

## Parte 2 — Ver la base de datos

Tres caminos, del más cómodo al más crudo.

### A. Prisma Studio (recomendado para mirar y editar)

```bash
pnpm db:studio
```

Abre http://localhost:5555: todas las tablas, relaciones navegables, edición de filas.
Es lo más rápido para "muéstrame las inscripciones" en una reunión.

### B. Cliente gráfico (DBeaver, TablePlus, DataGrip, pgAdmin)

| Campo | Valor |
|---|---|
| Host | `localhost` |
| Puerto | `5432` |
| Base de datos | `plataforma_sistemas` |
| Usuario | `plataforma` |
| Contraseña | `plataforma_dev` |
| Esquema | `public` |
| SSL | no |

### C. `psql` dentro del contenedor (sin instalar nada)

```bash
docker exec -it plataforma-sistemas-db psql -U plataforma -d plataforma_sistemas
```

Ya adentro: `\dt` lista tablas, `\d "Usuario"` describe una, `\q` sale. Para una consulta
suelta sin entrar:

```bash
docker exec plataforma-sistemas-db psql -U plataforma -d plataforma_sistemas -c "select rol, count(*) from \"Usuario\" group by 1;"
```

> Los nombres de tabla llevan mayúscula inicial (`"Usuario"`, `"Inscripcion"`), así que en SQL
> van **entre comillas dobles** siempre.

### Las 16 tablas

| Grupo | Tablas |
|---|---|
| Identidad y sesión | `Usuario`, `TokenUsuario` (verificación, recuperación, invitación), `SesionRefresco` |
| Contenido | `Pagina`, `Novedad`, `Evento`, `RegistroEvento`, `Galeria`, `ItemGaleria`, `Medio`, `Graduado`, `Trayectoria` |
| Admisiones | `FormularioInscripcion` (esquema versionado), `Inscripcion` (respuestas en `Json`) |
| Operación | `RegistroAuditoria`, `Configuracion` (clave → `Json`) |

Convenciones: identificadores `cuid`, marcas `creadoEn` / `actualizadoEn`, publicación con
`EstadoContenido` (`BORRADOR` / `PUBLICADO` / `ARCHIVADO`), alcance con `Visibilidad`
(`PUBLICA` / `INTERNA`), contenido de forma libre en columnas `Json`.

### Consultas útiles para una demo

Inscripciones por estado:

```sql
select estado, count(*) from "Inscripcion" group by 1 order by 2 desc;
```

Últimas inscripciones con su correo:

```sql
select i."creadoEn", i.estado, u.email from "Inscripcion" i join "Usuario" u on u.id = i."aspiranteId" order by i."creadoEn" desc limit 10;
```

Quién puede entrar y con qué rol:

```sql
select email, rol, estado, "emailVerificadoEn" from "Usuario" order by rol, email;
```

Qué hay publicado:

```sql
select 'Novedad' tipo, estado, visibilidad, count(*) from "Novedad" group by 1,2,3 union all select 'Evento', estado, visibilidad, count(*) from "Evento" group by 1,2,3;
```

Rastro de auditoría (toda escritura del panel queda registrada):

```sql
select "creadoEn", accion, entidad, "entidadId" from "RegistroAuditoria" order by "creadoEn" desc limit 20;
```

### Estado de la base en esta máquina (19 nov 2026)

| Tabla | Filas |
|---|---|
| `Usuario` | 20 (1 `ADMIN`, 1 `ESTUDIANTE`, 18 `ASPIRANTE`) |
| `Novedad` | 17 |
| `Medio` | 19 |
| `Inscripcion` | 8 |
| `Evento` | 5 |
| `Graduado` | 4 |
| `Trayectoria` | 4 |

Son datos de seed y de pruebas, no contenido real. El contenido real entra en la Fase 11.

---

## Parte 3 — Decisiones técnicas (resumen para la reunión)

### El stack y por qué

| Capa | Elección | Razón en una línea |
|---|---|---|
| Frontend | Next.js 15 (App Router) · React 19 · TypeScript | Renderizado en servidor para SEO del sitio público, que es el objetivo del programa |
| Estilos | Tailwind CSS v4 + tokens CSS del manual de marca | El manual de identidad se traduce a variables; cambiar la identidad son tres variables |
| Componentes | shadcn/ui (Radix) reestilizado con tokens Icesi | Accesible por defecto en diálogos, tablas y formularios del panel |
| Backend | NestJS 11 · REST `/api/v1` · Swagger | Módulos y guardias encajan con el RBAC de cuatro roles; documentación automática |
| Base de datos | PostgreSQL 16 | Ver abajo |
| ORM | Prisma 6 | Migraciones versionadas y tipos compartidos con el frontend |
| Autenticación | JWT propio en cookies `httpOnly` · argon2id | Sin depender de un SaaS de auth, y deja la puerta abierta al SSO institucional |
| Monorepo | pnpm workspaces | Tokens y tipos compartidos sin publicar paquetes |
| CI | GitHub Actions (formato, lint, tipos, pruebas, build, migraciones) | Barato y suficiente |
| Despliegue previsto | Vercel (web) + Railway o Render (API + Postgres) | Costo bajo, sin administrar servidores |

### "¿Por qué Postgres y no Mongo?"

El dominio es relacional: usuarios con roles, inscripciones que apuntan a un aspirante y a una
convocatoria, eventos con sus registros, contenido con autor. Tres necesidades lo deciden:

1. **Integridad referencial** — una inscripción no puede quedar huérfana de su aspirante.
2. **Reportes sobre inscripciones** — por colegio, ciudad, canal, fecha. Natural en SQL,
   incómodo en agregaciones de Mongo.
3. **Migraciones versionadas** — el esquema va a cambiar varias veces mientras el programa
   define qué campos quiere pedir.

Lo único que Mongo haría mejor —contenido de forma libre— ya está resuelto con columnas `Json`
en Postgres para los bloques de contenido y las respuestas del cuestionario. Se tiene lo
flexible sin perder lo relacional.

### "¿Por qué autenticación propia y no la cuenta institucional?"

La v1 usa correo + contraseña con verificación, porque el SSO con Microsoft Entra ID necesita
gestión con el área de TI de la Universidad y no puede bloquear el desarrollo. El modelo ya
tiene `Usuario.proveedorAuth` (`LOCAL` / `ENTRA_ID`) e `idExterno` previstos, así que **agregar SSO
después no es una migración, es un módulo nuevo**. Los aspirantes nunca iban a tener cuenta
institucional, así que el registro propio es necesario de todos modos.

Lo que ya está en pie:

- Contraseñas con **argon2id**; token de acceso de 15 minutos y refresco rotatorio, ambos en
  cookies `httpOnly` (no accesibles desde JavaScript).
- La guardia JWT es **global**: todo endpoint exige sesión salvo los marcados `@Publico()`.
  El permiso es la excepción explícita, no el olvido.
- El registro público **siempre** crea un `ASPIRANTE`. Las cuentas con permisos se crean por
  invitación desde el panel, y la contraseña la define quien la recibe: nadie conoce la
  contraseña de otro.
- Toda escritura del panel queda en `RegistroAuditoria`.

### "¿Por qué un cuestionario configurable y no campos fijos?"

`FormularioInscripcion` guarda el cuestionario como **esquema versionado** y las respuestas
como `Json`. El programa cambia las preguntas desde `/admin/cuestionario` sin pedir desarrollo
ni migraciones, y cada inscripción vieja conserva el cuestionario con el que se llenó —si no,
un cambio de preguntas dejaría ilegibles las inscripciones anteriores.

### "¿Por qué no un CMS (WordPress, Strapi, Contentful)?"

El contenido editable es acotado y conocido: páginas, novedades, eventos, galerías, graduados,
trayectorias, ajustes. Un CMS traería un segundo sistema que autenticar, hospedar, actualizar y
mantener en línea con la identidad visual, y de todos modos haría falta construir el portal de
admisiones y el del estudiante por fuera. El panel propio vive en el mismo despliegue, usa los
mismos tokens y los mismos roles.

### Datos personales (Ley 1581 de 2012)

Casilla de autorización de tratamiento de datos en el cuestionario con enlace a la política de
la Universidad; cifrado en tránsito y en reposo en el proveedor; la tabla de inscripciones solo
la ve `ADMIN` (ni siquiera `EDITOR`); contraseñas con argon2id, nunca recuperables; toda lectura
o cambio de estado de una inscripción queda en la auditoría.

### Qué está hecho y qué falta

| Fase | Estado |
|---|---|
| 2 — Fundación técnica | ✅ |
| 3 — Design system Icesi | ✅ |
| 4 — Backend: autenticación y API de contenido | ✅ |
| 5 — Sitio público | ✅ |
| 6 — Inscripción y portal del aspirante | ✅ |
| 7 — Panel administrativo | ✅ |
| 8 — Portal del estudiante (v1) | ✅ |
| 9 — Medios: subida a Cloudinary con recorte | pendiente · hoy la biblioteca registra archivos ya alojados por URL |
| 10 — Endurecimiento y despliegue | pendiente · Vercel + Railway/Render, Sentry, dominio |
| 11 — Carga de contenido real | pendiente · fotos y textos definitivos (hoy son placeholders SVG) |

### Fuera del alcance de la v1 (y por qué)

SSO institucional · versión en inglés · portal académico con notas y horarios (requiere
integración con sistemas de la Universidad: es un proyecto aparte) · analítica del embudo de
inscripción · notificaciones push · firma de documentos · chat con asesor.

### Decisiones que faltan del lado del programa

1. **Acento de color** de Ingeniería de Sistemas — propuesta: morado `#865cf0`.
2. **Dominio** — subdominio de `icesi.edu.co` o dominio propio del programa.
3. **Quién recibe** los correos de notificación de inscripciones.
4. **Cómo entran los estudiantes** — carga por lista o invitación uno por uno.

Las cuatro bloquean la Fase 10 o la 11, no el desarrollo actual.

---

El plan completo está en [PLAN-DESARROLLO.md](../PLAN-DESARROLLO.md); el registro de qué se
decidió en cada fase y cómo se verificó, en [BITACORA.md](BITACORA.md).
