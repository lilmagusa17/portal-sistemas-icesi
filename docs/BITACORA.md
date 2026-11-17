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

## Fase 4 — Autenticación, roles y CRUD de contenido

**Objetivo:** los cuatro roles existen, la API queda documentada y los permisos probados.

### Autenticación

| Decisión | Por qué |
|---|---|
| Contraseñas con **argon2id** (`@node-rs/argon2`) | Ganador del Password Hashing Competition; el binding en Rust trae binarios precompilados y no exige compilar en Windows |
| Token de acceso JWT de 15 min en cookie `httpOnly` | El JavaScript de la página nunca ve el token, así que un XSS no se lo puede llevar |
| Refresco opaco de 256 bits, guardado **hasheado**, con rotación | Si se filtra la base, los tokens no sirven; cada refresco revoca el anterior |
| Cookie de refresco limitada a `path=/api/v1/auth` | No viaja en las peticiones normales |
| La estrategia JWT consulta el usuario en **cada** petición | Un cambio de rol o una suspensión surten efecto de inmediato, sin esperar a que venza el token |
| Guardia JWT **global** con `@Publico()` como excepción | Olvidar proteger un endpoint lo deja cerrado, no abierto |
| Tokens de un solo uso (verificación, recuperación, invitación) con SHA-256 | Tienen 256 bits de entropía: no hay nada que adivinar por fuerza bruta, y así la verificación es rápida |
| `/auth/recuperar` responde lo mismo exista o no la cuenta | El formulario no sirve para averiguar qué correos están registrados |
| El ingreso verifica contra un hash señuelo cuando el correo no existe | Mismo tiempo de respuesta: tampoco se filtra por medición |
| Límite de 5 intentos por minuto en los endpoints con credenciales | Frena el ensayo de contraseñas sin molestar al uso normal |
| Cambiar o restablecer contraseña revoca todas las sesiones | Si alguien más estaba dentro, queda fuera |

El registro público **siempre** crea un `ASPIRANTE`: el rol no se acepta desde el cuerpo de la
petición. Las cuentas con permisos se crean por invitación desde el panel, y la contraseña la
define la persona invitada, nunca quien la invita.

Sin `RESEND_API_KEY` los correos quedan en el log del servidor con su enlace, que alcanza para
desarrollar sin montar un servidor de correo.

### Roles

`ADMIN` (todo) · `EDITOR` (contenido) · `ESTUDIANTE` (portal interno) · `ASPIRANTE` (su inscripción).

Dos reglas que el código impone: nadie puede cambiar su propio rol ni suspenderse a sí mismo, y
no se puede dejar al sistema sin ningún administrador activo.

### CRUD de contenido

Siete módulos: novedades, eventos, páginas, galerías, graduados, trayectorias y configuración,
más la biblioteca de medios. Comparten una clase base (`ContenidoService`) con paginación,
búsqueda, slug único, publicación y auditoría.

- Todo nace en **borrador** y solo se ve en el sitio público al publicarse.
- Archivar reemplaza a borrar: el contenido no se pierde y la auditoría sigue apuntando a algo.
- Las novedades y eventos internos (`visibilidad: INTERNA`) no salen en los listados públicos;
  el endpoint `/novedades/mias` los agrega para quien no es aspirante.
- Los eventos validan que la fecha de cierre sea posterior a la de inicio y respetan el cupo.
- Un archivo de la biblioteca no se puede borrar mientras algún contenido lo use.
- Toda escritura del panel queda en `RegistroAuditoria` con actor, entidad, cambios e IP.

### Verificación

`bash apps/api/scripts/probar-auth.sh` corre 29 comprobaciones contra la API real: acceso
público, ingreso, roles, ciclo borrador → publicado → archivado, validación, límite de
peticiones y cierre de sesión. Las 29 pasan.
