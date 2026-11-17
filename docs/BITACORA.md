# Bitácora de desarrollo

Registro por fases del plan ([PLAN-DESARROLLO.md](../PLAN-DESARROLLO.md)).
Cada fase cierra con uno o más commits.

## Fase 2 — Fundación técnica

**Objetivo:** `pnpm dev` levanta web + API + base de datos y el CI pasa en verde.

| Pieza | Decisión tomada |
|---|---|
| Monorepo | pnpm workspaces: `apps/web`, `apps/api`, `packages/types` |
| Web | Next.js 15.5 · React 19.1 · Tailwind CSS v4 · TypeScript estricto (`noUncheckedIndexedAccess`) |
| API | NestJS 11 · prefijo `/api/v1` · Swagger en `/docs` · Helmet · CORS con credenciales · `ValidationPipe` global |
| Base de datos | PostgreSQL 16 en Docker · Prisma 6 |
| Configuración | Variables de entorno validadas con Zod al arrancar: la API no sube con config inválida |
| Tipos compartidos | `packages/types` con esquemas Zod (roles, estados de contenido, salud) |
| Calidad | ESLint por app, Prettier en la raíz, Husky + lint-staged en pre-commit |
| CI | GitHub Actions: instalar, generar Prisma, migrar, formato, lint, tipos, pruebas, build — con servicio de PostgreSQL |

**Esquema inicial de datos (14 modelos):** `Usuario`, `Medio`, `Pagina`, `Novedad`, `Evento`,
`RegistroEvento`, `Galeria`, `ItemGaleria`, `Graduado`, `Trayectoria`,
`FormularioInscripcion`, `Inscripcion`, `RegistroAuditoria`, `Configuracion`.

Decisiones del modelo que conviene recordar:

- El cuestionario de inscripción se guarda como **esquema versionado** (`FormularioInscripcion.esquema`)
  y las respuestas como `Json`. Cambiar preguntas no requiere migración, y las inscripciones
  viejas conservan el cuestionario con el que se llenaron.
- `Novedad` y `Evento` tienen `visibilidad` (`PUBLICA` / `INTERNA`): es lo que permite que el
  portal del estudiante muestre novedades que el sitio público no muestra, sin tablas aparte.
- Los medios viven en una sola tabla `Medio` con `alt` **obligatorio**, para que la galería no
  pueda crecer con imágenes sin texto alternativo.
- Todo borrado de contenido es lógico (`EstadoContenido.ARCHIVADO`); los `onDelete: SetNull`
  evitan perder contenido cuando se desactiva un usuario.
- `RegistroAuditoria` queda creado desde el inicio para que las acciones del panel admin
  tengan dónde registrarse en la Fase 7.

**Pendiente de fases siguientes:** autenticación y CRUD (Fase 4).

## Fase 3 — Design system Icesi

**Objetivo:** que cualquier pantalla se arme sin escribir CSS a mano y sin salirse de la marca.

Paquete nuevo: `packages/ui`.

| Pieza | Decisión |
|---|---|
| Tokens | `estilos/tokens.css` con la paleta del manual (principal y complementaria), roles semánticos, escala tipográfica, radios y sombras, expuestos como `@theme` de Tailwind v4 |
| Tipografía | Plus Jakarta Sans vía `next/font/google`: se descarga en build y se sirve desde nuestro dominio, sin petición a Google en runtime |
| Componentes | `Boton`, `Tarjeta`, `Insignia`, `Campo`, `AreaTexto`, `Alerta`, `Contenedor`, `Seccion`, `EncabezadoSeccion`, `BloqueDestacado` |
| Iconos | 18 iconos propios en SVG, trazo 1.75, esquinas angulares (`miter`) y terminaciones rectas (`butt`), color por `currentColor` |
| Verificación | `scripts/verificar-contraste.mjs` evalúa 13 combinaciones permitidas y 4 prohibidas; corre en CI |
| Referencia | Página interna `/design-system`, marcada `noindex` |

**Lo que el contraste obligó a decidir** (medido, no estimado):

| Par | Razón | Consecuencia |
|---|---|---|
| Azul sobre blanco | 5.49:1 | Sirve para texto de cuerpo y enlaces |
| Morado sobre blanco | 4.37:1 | Solo titulares; no pasa AA para texto normal |
| Verde sobre blanco | 2.46:1 | Prohibido como texto: solo fondo |
| Amarillo sobre blanco | 1.28:1 | Prohibido como texto: solo fondo con texto negro |
| Gris 2 sobre blanco | 1.56:1 | Decorativo: separadores, no bordes funcionales |

Por eso el texto secundario es negro al 66 % de opacidad (7.23:1) y no gris de la paleta:
el Gris 1 se queda en 3.50:1, suficiente para bordes y controles pero no para leer.

**Acento del programa:** morado `#865cf0` sobre la base azul. Pendiente de confirmar con
Comunicaciones; cambiarlo es editar un token.

**Pendiente antes de producción:** confirmar la licencia comercial de Plus Jakarta Sans,
como advierte el manual.
