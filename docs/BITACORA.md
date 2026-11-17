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

**Licencia de la tipografía:** resuelta. Plus Jakarta Sans está bajo SIL Open Font License 1.1,
que permite uso comercial y alojamiento propio; `next/font/google` la descarga en build y la sirve
desde nuestro dominio, así que no queda dependencia de Google en producción.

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

`bash apps/api/scripts/probar-auth.sh` corre 34 comprobaciones contra la API real: acceso
público, ingreso, roles, ciclo borrador → publicado → archivado, validación, límite de
peticiones y cierre de sesión. Todas pasan.

(Las dos últimas comprobaciones —los filtros públicos de graduados y trayectorias— se agregaron
en la Fase 5, al descubrir que esos parámetros respondían 400.)

## Fase 5 — Sitio público

**Objetivo:** que el sitio se pueda mostrar completo, con contenido provisional, sin pasar por el
panel todavía.

Páginas: inicio, programa, novedades (listado y detalle), eventos (agenda y detalle), galería
(listado y detalle), graduados y contacto, más 404, pantalla de error, `sitemap.xml` y `robots.txt`.

| Decisión | Por qué |
|---|---|
| Todo se renderiza en el servidor; el único componente de cliente es la cabecera | Solo el menú móvil y marcar la sección actual necesitan JavaScript. El resto llega como HTML |
| Listados con revalidación de 60 s y etiquetas de caché por sección | El panel (Fase 7) podrá invalidar `novedades` o `eventos` al publicar, sin esperar a que venza el tiempo |
| Un listado que falla devuelve vacío; un detalle que falla lanza | Si un detalle respondiera 404 cuando la API está caída, los buscadores sacarían del índice páginas que sí existen. Que no cargue la agenda, en cambio, no justifica tumbar la página |
| `ajustes()` y el cuerpo editable de `/programa` nunca lanzan | Los pide el marco del sitio en cada página: si lanzaran, una caída de la API dejaría el sitio entero en la pantalla de error |
| Los bloques de contenido se validan con Zod al renderizar | `Pagina.bloques` y `Novedad.cuerpo` son `Json` libre; un bloque corrupto se descarta solo y el resto del artículo se muestra |
| Las imágenes provisionales son SVG servidos con `unoptimized` | Habilitar `dangerouslyAllowSVG` para optimizarlos abriría la puerta a SVG subidos por terceros en la Fase 9 |
| Sin visor emergente en la galería | Una retícula de figuras con su descripción funciona sin JavaScript y se recorre con lector de pantalla |
| Sin formulario de contacto | Mientras no exista el cuestionario de inscripción (Fase 6), un formulario más serviría para recibir spam; el correo del programa ya es un canal que alguien revisa |

**Marca tipográfica provisional:** la cabecera usa un *lockup* de texto (`Icesi` + nombre del
programa). El logotipo oficial entra con el material de la Fase 11.

**Un fallo de la Fase 4 que apareció al consumir la API:** `GET /graduados?destacados=true` y
`GET /trayectorias?tipo=…` respondían **400**. El `ValidationPipe` global corre con
`forbidNonWhitelisted`, así que un parámetro declarado solo como `@Query('destacados')` en el
controlador —y no como propiedad de un DTO— se rechaza como propiedad desconocida. Se corrigió
con `FiltroGraduadosDto` y `FiltroTrayectoriasDto`. La prueba de humo de la Fase 4 no lo detectó
porque no ejercía esos dos filtros.

### Verificación

- Las 12 rutas públicas responden 200; las inexistentes, 404.
- Una página por ruta con un solo `h1`, sin saltos de nivel de encabezado y sin imágenes sin `alt`.
- Con la API apagada: los listados responden 200 con su estado vacío y el marco completo; los
  detalles sin caché responden 500, no un 404 falso.
- `sitemap.xml` publica 16 direcciones, incluidas las de contenido.
- Revisado en escritorio y en 375 px de ancho.

**Pendiente de fases siguientes:** panel de administración (Fase 7), subida real de medios
(Fase 9).

## Fase 6 — Inscripción, registro a eventos y portal del aspirante

**Objetivo:** que el sitio pueda recibir datos, no solo mostrarlos. Es la primera fase con
escritura desde el público: cuestionario de inscripción, registro a eventos, cuenta de aspirante
y portal donde esa persona ve en qué va su proceso.

### Qué quedó

| Flujo | Ruta | Sin cuenta |
|---|---|---|
| Cuestionario de inscripción | `/inscripcion` → `/inscripcion/listo` | Sí |
| Registro a un evento | `/eventos/[slug]` | Sí |
| Crear cuenta | `/registro` | — |
| Ingresar y salir | `/ingreso` | — |
| Portal personal | `/aspirante` | No |

En la API: módulo `inscripciones` (formulario vigente, envío, listado y resumen para admisiones,
cambio de estado), `GET /eventos/mis-registros`, autorización obligatoria en el registro de
invitados y dos correos nuevos (acuse de inscripción y confirmación de evento).

| Decisión | Por qué |
|---|---|
| Las preguntas viven en la base (`FormularioInscripcion.esquema`), no en el código | El programa cambia el cuestionario sin migración ni despliegue, y cada inscripción queda atada a la versión con la que se llenó |
| El esquema y las respuestas se validan con Zod en el servidor, campo por campo | Un `Json` libre no es excusa para guardar lo que llegue: solo se guardan los campos que el esquema declara |
| Esa validación no se comparte con la web | `apps/api` no depende de `@plataforma/types`; la web pinta `required` y `type` nativos y muestra los errores que devuelve la API, que es la autoridad |
| El navegador nunca habla con la API | Los formularios llaman *server actions*; la web reenvía con las cookies y las copia de vuelta. Así siguen siendo `httpOnly` y en producción la API puede vivir en otro host sin depender de cookies entre dominios |
| La cabecera no lee la sesión en el servidor | Leer la cookie volvería dinámica cada página del sitio público y se perdería el caché de la Fase 5. El enlace de cuenta lo resuelve `/sesion/estado` desde el navegador |
| El cuestionario usa un solo `form` partido en pasos, con las respuestas anteriores como campos ocultos | Un `required` dentro de un bloque escondido con CSS bloquea el envío sin decir dónde; un campo oculto no se valida y sí se envía |
| Una inscripción por convocatoria, y la página no ofrece el formulario si ya existe | Un doble clic o un reenvío llenaría la bandeja de admisiones con lo mismo, y mostrar un 409 en vez del estado no ayuda a nadie |
| La autorización de datos (Ley 1581) se exige en el servidor, en los tres formularios | La casilla marcada en el navegador no prueba nada; sin autorización no se puede guardar |
| Si el correo de confirmación falla, la respuesta sigue siendo un éxito | El dato ya quedó guardado: tumbar la respuesta haría que la persona reenviara el formulario y se llevara un 409 |
| Envío de inscripción limitado a 3 por minuto por IP, más un campo trampa oculto | Es un formulario público y gratuito. El campo trampa (*honeypot*) está fuera del tabulador y oculto para lectores de pantalla: si llega con texto, el envío se descarta sin tocar la API |
| El cuestionario guarda un borrador en el navegador mientras no se envía | Son tres pasos; cerrar la pestaña por error no debería costar empezar de nuevo. El borrador no sale del equipo de quien escribe y se borra al enviar |
| Los mensajes de error de la API ahora llevan acentos | Los lee el visitante en pantalla, no solo el desarrollador en un log |

**Qué no quedó, a propósito:** cancelar un registro a un evento, recuperación de contraseña con
pantalla propia (el correo de recuperación ya existe; la pantalla entra con el panel) y el panel
de admisiones para revisar inscripciones, que es Fase 7.

### Verificación

- `bash apps/api/scripts/probar-auth.sh`: 49 comprobaciones contra la API real, todas pasan. Las
  15 nuevas cubren el formulario público, el listado de admisiones por rol, inscripción sin
  autorización (400), completa (201) y repetida (409), y el registro a eventos con y sin sesión.
- Flujos recorridos en el navegador: crear cuenta → portal vacío → cuestionario en tres pasos →
  acuse → inscripción visible en el portal con sus respuestas y su estado; registro al evento con
  sesión (botón) y sin sesión (nombre, correo y autorización); cerrar sesión; volver a ingresar
  con clave incorrecta (error en pantalla, correo conservado) y correcta (al portal).
- `/aspirante` sin sesión redirige a `/ingreso`; `/ingreso` y `/registro` con sesión redirigen al
  portal.
- Campo trampa: un envío con el campo oculto lleno devuelve el error genérico y no crea fila
  (3 inscripciones antes y después).
- Borrador: lo escrito sobrevive a recargar la página; se restaura por versión del cuestionario.
- Las cinco páginas nuevas tienen un solo `h1`, sin saltos de nivel, y a 375 px no hay
  desbordamiento horizontal.
