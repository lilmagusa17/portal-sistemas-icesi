# Despliegue temporal (Render + Neon)

Montaje provisional para que la asistente del programa revise el sitio y haga la lista de
contenidos que faltan, mientras se decide el despliegue dentro del dominio de la Universidad.
**No es producción.** Lo definitivo está en [DESPLIEGUE.md](DESPLIEGUE.md).

## Qué hay arriba

| Pieza | Dónde | URL |
| --- | --- | --- |
| Web | Render, servicio `sistemas-icesi-web` | https://sistemas-icesi-web.onrender.com |
| API | Render, servicio `sistemas-icesi-api` | https://sistemas-icesi-api.onrender.com/api/v1 |
| Base | Neon, proyecto `wispy-sky-39510572`, rama `production` | — |

Las dos piezas se despliegan solas con cada `push` a la rama `fase-9-medios`, que es de donde
salen hoy. Al cambiar de rama hay que actualizarlo en Render.

La base quedó en Neon y no en Render porque Render solo permite una base gratis por espacio de
trabajo y la de esta cuenta ya estaba ocupada por otro proyecto.

## Comandos de cada servicio

Son monorepo, así que ambos instalan desde la raíz:

```
# API — compilar
pnpm install --frozen-lockfile && pnpm --filter @plataforma/api prisma:generate && pnpm --filter @plataforma/api build
# API — arrancar (aplica migraciones pendientes antes de servir)
pnpm --filter @plataforma/api prisma:deploy && pnpm --filter @plataforma/api start
```

```
# Web — compilar
pnpm install --frozen-lockfile && pnpm --filter @plataforma/web build
# Web — arrancar
pnpm --filter @plataforma/web exec next start --port $PORT
```

El `--port $PORT` no se puede omitir: el `start` del paquete tiene el 3000 fijo y Render asigna
otro puerto en cada despliegue. Tampoco hace falta compilar `packages/*`: se consumen como
TypeScript y Next los transpila.

## Limitaciones de este montaje

Hay que advertirlas a quien lo pruebe, porque se confunden con fallas:

| Limitación | Por qué | Qué se ve |
| --- | --- | --- |
| La primera carga tarda cerca de un minuto | Los servicios gratis de Render se duermen a los 15 minutos sin visitas | La pestaña queda cargando y luego entra normal |
| No se pueden subir archivos desde el panel | No se configuraron las claves de Cloudinary | La biblioteca solo registra archivos por URL |
| Los correos no llegan | No se configuró `RESEND_API_KEY` | El mensaje queda en el registro del servidor; el registro o la inscripción sí se guardan |
| Nadie recibe aviso de los registros a eventos | La lista de `/admin/ajustes` arranca vacía | — |
| Los datos son los de ejemplo | Se sembró con `pnpm db:seed` | Fotos reales donde ya hay, SVG provisionales en el resto |

## Si hay que rehacerlo

Las migraciones y la siembra se corrieron desde una máquina local apuntando a Neon, no desde
Render:

```
DATABASE_URL='<cadena directa de Neon>' pnpm --filter @plataforma/api prisma:deploy
```

```
DATABASE_URL='<cadena directa de Neon>' SEED_ADMIN_EMAIL=admin@icesi.edu.co SEED_ADMIN_PASSWORD='<la del gestor>' pnpm db:seed
```

Importante: **la cadena directa, no la del _pooler_.** Neon entrega por omisión un endpoint con
`-pooler` en el nombre, y `prisma migrate deploy` falla contra PgBouncer. La directa es el mismo
host sin ese sufijo.

## Cuando se decida el dominio de la Universidad

Esto se borra y se levanta de nuevo según [DESPLIEGUE.md](DESPLIEGUE.md). Dos cosas de aquí no
se arrastran: las variables de entorno (los secretos de este montaje son de un día) y el
administrador sembrado.
