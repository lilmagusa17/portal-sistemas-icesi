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

## Fase 7 — Panel administrativo

**Objetivo:** que el programa pueda cambiar cualquier contenido del sitio sin tocar código. Es la
fase que vuelve la plataforma administrable: hasta aquí el contenido entraba por el *seed* y las
inscripciones solo se podían mirar con `curl`.

### Qué quedó

| Pantalla | Ruta | Quién entra |
|---|---|---|
| Tablero con lo que espera decisión | `/admin` | Admin y editor |
| Novedades, páginas, graduados, trayectorias | `/admin/<sección>` + `nueva` + `[id]` | Admin y editor |
| Eventos y sus registros | `/admin/eventos` + `nuevo` + `[id]` | Admin y editor |
| Galerías y sus imágenes | `/admin/galerias` + `nueva` + `[id]` | Admin y editor |
| Biblioteca de medios | `/admin/medios` | Admin y editor |
| Bandeja de inscripciones y revisión | `/admin/inscripciones` + `[id]` | Solo admin |
| Exportación a CSV | `/admin/inscripciones/csv` | Solo admin |
| Editor del cuestionario y convocatoria | `/admin/cuestionario` | Solo admin |
| Personas e invitaciones | `/admin/usuarios` | Solo admin |
| Ajustes del sitio | `/admin/ajustes` | Solo admin |
| Mi perfil y cambio de contraseña | `/admin/perfil` | Admin y editor |

En la API: `GET /inscripciones/admin/formulario` y `POST /inscripciones/formulario` para editar y
publicar el cuestionario, `GET /trayectorias/admin/:id`, conteo de imágenes en el listado
administrativo de galerías y los enlaces externos de eventos y graduados ahora se pueden borrar
(antes `@IsUrl()` rechazaba la cadena vacía). En la web: `middleware.ts`, `lib/panel.ts`,
`acciones/panel.ts` y `packages/types/src/panel.ts`.

| Decisión | Por qué |
|---|---|
| El editor de contenido no es TipTap, como decía el plan, sino un editor de bloques sobre el esquema propio | El modelo de la Fase 2 guarda bloques validados con Zod (`parrafo`, `titulo`, `lista`, `cita`, `cifras`, `imagen`), no HTML. Con TipTap habría que guardar HTML libre y sanearlo en el servidor: más dependencias y un vector de XSS, a cambio de negritas |
| La autorización va en dos capas: cookie en el borde, rol en el servidor | El *middleware* corre en el borde, sin base ni secreto de los tokens: solo puede ver si hay cookie. Quien decide es cada pantalla con `exigirPanel`, contra la API. Lo que gana la capa de arriba es no renderizar una pantalla entera para redirigir a quien nunca estuvo autenticado |
| La ruta del CSV revisa el permiso otra vez y devuelve 403, no una redirección | Una ruta de la web es pública hasta que alguien la cierra, y esa devuelve datos personales. Redirigir un archivo tampoco sirve: quien lo descarga recibiría un HTML con nombre de `.csv` |
| Publicar el cuestionario crea una versión nueva y desactiva la anterior; nunca se edita la vigente | Las inscripciones ya enviadas guardan el número de versión. Si se editaran las preguntas en el sitio, las respuestas guardadas quedarían colgando de preguntas que ya no existen |
| El esquema del cuestionario se valida con el mismo Zod del envío, y se rechazan ids repetidos | Dos campos con el mismo id se sobreescriben al guardar la respuesta. Es más barato no dejar publicarlo que descubrirlo con una inscripción perdida |
| El formulario para editar se devuelve sin validar; el de envío sí se valida | Si un esquema quedó mal definido hay que poder abrirlo y corregirlo. Un panel que no abre lo que está roto obliga a arreglar la base a mano |
| El borrado es lógico: `ARCHIVADO`, con acción de recuperar | Nadie archiva un comunicado a propósito para perderlo. El estado archivado ya existía en el modelo y el sitio público no lo sirve |
| Las fechas de eventos viajan con el desfase fijo `-05:00` | Un `datetime-local` entrega hora sin zona. Interpretada en el servidor —en producción, UTC— el evento se publicaría cinco horas corrido. Colombia no tiene horario de verano, así que el desfase es una constante y no hace falta una librería de zonas |
| El CSV usa `;`, BOM y lleva el estado y la fecha ya legibles | Lo abre admisiones en Excel en español: con coma todo cae en una columna, sin BOM se rompen las tildes, y `NUEVA` o `2026-11-16T22:00:10.203Z` no le dicen nada a quien lo lee ni Excel los ordena como fecha |
| Las escrituras del panel invalidan la etiqueta de caché de lo que cambió, y donde no hay etiqueta se refresca `/admin` | El sitio público sirve listados cacheados; publicar sin invalidar dejaría la portada vieja. Y al revés: el navegador conserva el árbol que ya pintó, así que sin invalidar nada el mensaje decía "publicada la versión 2" al lado de un encabezado que mostraba la 1 |
| Las acciones del panel no revisan permisos: los revisa la API | Una acción de servidor es una ruta pública más. Confiar en que la pantalla ya filtró sería confiar en el cliente |
| La navegación esconde las secciones que un editor no puede usar, pero eso no es la protección | Esconder un enlace no cierra nada —la API rechaza igual—; evita ofrecer puertas cerradas |
| Nadie edita su propia cuenta desde Personas | La API lo rechaza (nadie se cambia el rol ni se suspende solo) y es más claro decirlo que ofrecer un control que siempre falla |
| Quien invita no define la contraseña | La cuenta se crea en estado invitado y la persona la activa con su propio enlace. Por eso ese formulario no tiene campo de contraseña |
| Cambiar el rol o el estado se confirma con un botón, no al soltar el `select` | Cambiar el rol revoca las sesiones de esa persona. Un cambio accidental con el teclado sobre una lista desplegable no debería bastar para sacar a nadie del panel |
| El panel lleva `robots: noindex` y ninguna pantalla se cachea | Es una zona con datos personales detrás de sesión; nada de eso debe quedar en un índice ni en un caché intermedio |

**Qué no quedó, a propósito:** subida de archivos con recorte (la biblioteca registra archivos ya
alojados; la subida firmada es Fase 9), previsualización del borrador en el sitio con token (se
resuelve mirando el detalle en el panel), reordenar imágenes de galería arrastrando (va por número
de orden), cancelar un registro a un evento y la pantalla de recuperación de contraseña, que sigue
pendiente desde la Fase 6.

### Verificación

- `pnpm format:check`, `pnpm lint`, `pnpm typecheck` (4 proyectos) y `pnpm build` en verde. Las 27
  rutas de `/admin` salen como dinámicas en el reporte del build.
- `bash apps/api/scripts/probar-auth.sh`: 59 comprobaciones contra la API real, todas pasan. Las 10
  nuevas cubren el formulario para editar y la publicación del cuestionario por rol (401, 403, 200,
  201), tres esquemas que deben rechazarse (sin pasos, selección sin opciones e ids repetidos) y que
  el formulario público siga sirviendo después de publicar. El esquema que publica el script es el
  mismo del *seed*, así que se puede correr dos veces sin cambiar las preguntas vigentes; entre
  corrida y corrida hay que esperar un minuto, porque la prueba del límite de tasa gasta la ventana
  de `/auth/ingreso`.
- Recorrido en el navegador con la cuenta de administrador: tablero con sus cifras, listado de
  novedades filtrado por estado, publicar desde el listado (el borrador desaparece del filtro y la
  novedad aparece de primera en `/novedades`), editar y guardar una novedad, revisar una inscripción
  (el estado cambia en la pantalla y la inscripción conserva la versión 1 del cuestionario),
  publicar el cuestionario (la versión vigente pasa a la siguiente sin recargar) y las pantallas de
  biblioteca, personas, ajustes y perfil.
- Descarga del CSV con la sesión del panel: `text/csv; charset=utf-8`, `Cache-Control: no-store`,
  nombre con fecha, separador `;`, estado `Recibida` y fecha `2026-11-16 22:00`.
- `/admin` sin sesión redirige a `/ingreso?siguiente=/admin`, y al entrar lleva de vuelta al panel.
- A 375 px la bandeja de inscripciones no desborda en horizontal (`scrollWidth` = 375) y tiene un
  solo `h1`.

## Fase 8 — Portal del estudiante

**Objetivo:** que alguien que ya estudia en el programa tenga un lugar propio: las novedades
internas, la agenda, los enlaces que usa a diario y sus datos. Es la primera zona pensada para
quien ya está adentro, no para quien está decidiendo si entra.

### Qué quedó

| Pantalla | Ruta | Qué muestra |
|---|---|---|
| Inicio | `/portal` | Últimas tres novedades, lo que viene y los enlaces |
| Novedades | `/portal/novedades` + `[slug]` | Públicas e internas, con insignia en las internas |
| Agenda | `/portal/agenda` | Eventos por venir y a los que ya asistió |
| Recursos | `/portal/recursos` | Enlaces que mantiene el programa |
| Mi perfil | `/portal/perfil` | Nombre editable y cambio de contraseña |

En la API: `GET /novedades/mias/:slug` (detalle con sesión, que sí sirve las internas) y
`PATCH /auth/yo` (nombre y apellido de la propia cuenta). En el panel: pantalla nueva
`/admin/recursos`, que guarda la clave `recursos` de configuración.

| Decisión | Por qué |
|---|---|
| El portal vive dentro del grupo `(sitio)`, con la cabecera y el pie públicos | Para un estudiante el portal es una parte más del sitio del programa, no una herramienta aparte como el panel. Lo único que agrega el marco es el saludo y las pestañas |
| La guardia pregunta "¿ya pertenece al programa?", no "¿es estudiante?" | `puedeVerInternas` deja pasar también a administradores y editores: son personal del programa y las novedades internas también son para ellos. Un aspirante va a su portal de admisiones, donde sí hay algo para él |
| A dónde va cada rol al ingresar sale de `RUTAS_POR_ROL`, no de una lista nueva | Ya existía esa tabla para el *middleware*. Con `inicioSegunRol` el ingreso, la cabecera y las redirecciones del panel y del portal leen lo mismo, y añadir una zona a un rol las cambia todas de una vez |
| `/sesion/estado` devuelve la ruta de inicio, no el rol | La cabecera solo necesita saber a dónde apuntar el enlace de cuenta. El rol de quien navega no tiene por qué viajar al navegador |
| El detalle de novedades del portal es un endpoint aparte | El detalle público filtra por `visibilidad: PUBLICA`: una novedad interna daría 404 ahí aunque aparezca en el listado del portal. Son dos preguntas distintas y cada una tiene su ruta |
| Una novedad interna se marca en pantalla, en el listado y en el detalle | Quien la lee tiene que saber que eso no está en el sitio público antes de reenviarlo. Sin la insignia, la única diferencia visible sería ninguna |
| El registro a eventos no se repite en el portal: lleva a la página pública del evento | Ese formulario ya resuelve el caso con y sin sesión desde la Fase 6. Tener dos caminos a la misma cosa es tener dos cosas que arreglar |
| La agenda es una lista, no una cuadrícula de mes | Son dos o tres eventos al mes y lo que se pregunta es "qué viene", no "qué pasa el 14". Una cuadrícula ocuparía la pantalla entera en móvil para mostrar casi todo vacío |
| Los enlaces a recursos viven en los ajustes (`configuracion.recursos`), no en una tabla | Son cuatro o cinco direcciones que el programa cambia una vez al año. Una tabla con su CRUD sería más maquinaria que dato |
| Esa lista se edita en una pantalla propia del panel, no como una sección más de Ajustes | Es una lista que crece y se reordena, no un puñado de campos fijos |
| Los enlaces son direcciones públicas, y la pantalla del panel lo dice | `GET /configuracion` es público, así que lo que se guarde ahí se puede leer sin sesión. Cada servicio enlazado pide su propio ingreso; lo que no puede ir ahí es una dirección que sirva de atajo a datos privados |
| El perfil editable solo deja cambiar nombre y apellido | El correo está verificado y es con lo que se ingresa; el rol lo asigna quien administra, y Personas además no deja editar la propia cuenta. Mostrarlos de solo lectura es más claro que esconderlos |
| Los formularios de la propia cuenta salieron de `componentes/panel` a `componentes/cuenta.tsx` | Los usan el panel y el portal, y la API no distingue quién los pide. Tenerlos dos veces sería garantizar que algún día se comporten distinto. De paso, quien administra ahora sí puede cambiarse el nombre: antes no podía desde ninguna pantalla |
| `llamarApi` refresca la sesión y repite la petición una vez ante un 401 | Apareció probando el panel: una pantalla abierta más de quince minutos —lo que vive el token de acceso— respondía "Unauthorized" al guardar aunque la sesión siguiera viva. Solo `sesionActual` refrescaba, y las acciones llaman a `llamarApi` directo. El reintento usa las cookies de la respuesta del refresco porque en un Server Component no se puede escribir en el almacén |

**Qué no quedó, a propósito:** notas, horarios y cualquier integración académica, como dice el plan;
cancelar un registro a un evento (sigue sin endpoint desde la Fase 6); novedades internas por
cohorte o por asignatura, que necesitaría un modelo de grupos que no existe; y notificaciones por
correo de lo interno, que son Fase 10 en adelante si el programa las pide.

### Verificación

- `pnpm format:check`, `pnpm lint`, `pnpm typecheck` (4 proyectos) y `pnpm build` en verde. Las
  cinco rutas de `/portal` y `/admin/recursos` salen como dinámicas en el reporte del build.
- `bash apps/api/scripts/probar-auth.sh`: 70 comprobaciones, todas pasan. Las 11 nuevas cubren el
  detalle con sesión (401 sin sesión, 200 con ella, 404 si el slug no existe), el listado con
  internas y la edición del perfil (401, 400 con nombre corto, 200, y que el rol no se pueda colar
  en el cuerpo: 400).
- Recorrido en el navegador con una cuenta de estudiante creada para la prueba (registrada como
  aspirante y promovida desde Personas): ingreso con `siguiente=/portal`, las cinco pantallas,
  guardar el apellido (queda guardado al recargar) y los enlaces que se acababan de registrar en el
  panel.
- Visibilidad interna, de punta a punta: una novedad marcada `INTERNA` y publicada aparece en
  `/portal/novedades` con su insignia y en su detalle, y no aparece en `/novedades`; su detalle
  público responde 404.
- Guardias: un estudiante que pide `/admin` termina en `/portal`; un aspirante que pide `/portal`
  termina en `/aspirante`, incluso llegando desde `/ingreso?siguiente=/portal`; sin sesión, el
  *middleware* manda a `/ingreso?siguiente=/portal`.
- El enlace "Mi cuenta" de la cabecera apunta a `/portal` con sesión de estudiante y a `/aspirante`
  con sesión de aspirante.
- A 375 px ninguna pantalla del portal desborda en horizontal (`scrollWidth` = 375) y cada una tiene
  un solo `h1`, el del marco.

## Fase 9 — Medios: fotos y video

**Objetivo:** que el sitio pueda mostrar fotos y videos de verdad. Dos mitades: la maquinaria
—subir, servir en el tamaño correcto, ver a pantalla completa— y las primeras fotos reales,
las que entregó la dirección del programa.

### Qué quedó

| Pieza | Dónde | Qué hace |
|---|---|---|
| Firma de subida | `GET /medios/subida` | Autoriza una subida directa a Cloudinary. Responde `{ habilitada: false }` si no hay claves |
| `CloudinaryService` | `apps/api/src/contenido/medios/` | Firma (SHA-1 de los parámetros ordenados más la clave) y borra en Cloudinary |
| Subida en el panel | `/admin/medios` | Elige archivo, pide el texto alternativo, sube con barra de progreso y registra la ficha |
| `cargadorCloudinary` | `apps/web/lib/medios.ts` | `srcset` servido por Cloudinary con `f_auto,q_auto,c_limit` |
| `MedioVideo` | `componentes/medio-video.tsx` | `<video>` con carátula sacada del propio archivo y `aria-label` obligatorio |
| `VisorGaleria` | `componentes/visor-galeria.tsx` | Visor a pantalla completa con flechas, Inicio, Fin y Escape |
| `preparar-medios.mjs` | `scripts/` | Prepara los originales del programa para la web y escribe `medios-reales.json` |

En la base: `Medio.bytes` ya existía y ahora se llena; `publicId` pasó a `MedioPublico` porque
es lo que permite pedir otro tamaño del mismo archivo sin guardar una fila por variante. No
hubo migración.

### Las fotos reales

Llegaron 19 archivos: cuatro de la misión a Argentina, cuatro de la de Madrid, tres de las
maratones de programación, uno de un premio Huawei y siete retratos de graduados. Quedaron
tres galerías publicadas y los siete graduados con su foto; las portadas de novedades y
eventos siguen con los SVG provisionales, porque para eso no hay foto.

Los cuatro de Madrid no entraron: son HEIC y libvips viene sin decodificador de HEVC, así que
`sharp` no los abre. La galería ya está escrita y el seed la omite mientras esté vacía; entra
sola cuando lleguen los JPG.

Lo que acompaña a cada foto sí sigue pendiente: el cargo y la empresa de cada graduado dicen
"Cargo por confirmar" y "Empresa por confirmar". Una foto real no vuelve cierto el texto que
tiene al lado, y escribir una trayectoria plausible de una persona real sería inventarla.

| Decisión | Por qué |
|---|---|
| El archivo va del navegador a Cloudinary, no por la API | Un video de clase pesa cientos de megas. Pasarlo por Nest es ocupar su memoria y su ancho de banda para nada, y Cloudinary ya sabe reanudar una subida cortada |
| La firma la calcula la API, no Next | Firmar en Next exigiría la clave secreta de Cloudinary en ese proceso, y la única razón para tenerla ahí sería no haber puesto el endpoint donde vive el resto de la autorización |
| Solo se firman la carpeta y la marca de tiempo | Cualquier otro parámetro que el navegador agregue, Cloudinary lo rechaza porque no entra en la firma. Por eso la carpeta se decide en el servidor y no se recibe del cliente |
| Sin claves, `{ habilitada: false }` y no un error | Trabajar sin Cloudinary es una forma válida de operar —así entraron estas fotos— y no una falla. El panel dibuja entonces solo el formulario por URL |
| Al borrar, primero la fila y después el archivo | Si Cloudinary falla queda un archivo sin usar, que cuesta centavos. Al revés quedaría una fila apuntando a un archivo borrado, que se ve en el sitio |
| Lo de Cloudinary lo redimensiona Cloudinary, no el optimizador de Next | Sería pagar dos veces por lo mismo y meter un salto de red extra ante un archivo que ya viene optimizado. Un `loader` por imagen deja convivir las dos rutas |
| El visor es una mejora, no el mecanismo | La retícula la pinta el servidor y cada foto es un enlace al archivo. Sin JavaScript, un clic abre la foto, que es una forma razonable de verla. El componente envuelve esa retícula en vez de dibujarla |
| `<dialog>` con `showModal()` y no un `div` | Es lo único que da gratis y bien hecho el cierre con Escape, el foco atrapado dentro y el fondo inerte. Encima solo hubo que agregar las flechas, Inicio y Fin |
| Los huecos de la retícula son cuadrados | En la misma galería hay fotos de grupo horizontales y verticales de teléfono. Una retícula de alturas distintas se lee como un error. El recorte es solo del hueco: el visor muestra la foto entera con `object-contain` |
| El visor no cierra al hacer clic al lado de la foto | Se probó y no cerraba: la imagen ocupa toda la zona central y `object-contain` deja las bandas vacías dentro del propio elemento, así que ese clic sigue siendo un clic sobre la imagen. Prometer una salida que no funciona es peor que no tenerla; quedan Escape y el botón Cerrar |
| Los videos no entran al visor | Un video tiene sus propios controles y meterlo en un carrusel con flechas es pelearse con ellos |
| La subida usa `XMLHttpRequest` y no `fetch` | `fetch` todavía no informa del progreso de subida. Cien megas sin ninguna señal de avance se ven igual que una página colgada |
| El texto alternativo se pide antes de subir | Pedirlo después es invitar a dejarlo en blanco, y el modelo `Medio` no acepta un archivo sin descripción |
| Los originales no van a git y sí los preparados | 37 MB de originales con metadatos de cámara —la ubicación de cada foto incluida— contra 2,2 MB de JPEG limpios. `pnpm medios:preparar` va de los unos a los otros |
| El texto alternativo vive en el `CATALOGO` del script, no se genera | Describe lo que se ve. Es lo que oye quien no ve la foto, y eso lo escribe una persona que miró la foto |
| El seed borra las galerías y los retratos provisionales | Sin eso, una base sembrada antes se queda con las galerías inventadas al lado de las de verdad |
| Una galería sin fotos preparadas no se crea | En el sitio sería un enlace a una página en blanco |

**Qué no quedó, a propósito:** recorte y encuadre desde el panel, que con `c_limit` y el
recorte del script no hace falta todavía; subtítulos en los videos, que no tiene sentido
montar sin un video real que subtitular; galería con desplazamiento infinito, con cuatro
álbumes; y gestos de deslizar en el visor en móvil, donde los botones y el toque bastan.

### Verificación

- `pnpm format:check`, `pnpm lint`, `pnpm typecheck` (4 proyectos) y `pnpm build` en verde.
- `pnpm medios:preparar`: 15 de 19 archivos preparados (37 MB a 2,2 MB), con los cuatro HEIC
  avisados por nombre. Segunda corrida: 15 sin cambios, o sea idempotente.
- `pnpm db:seed` sobre una base ya sembrada: retira 3 galerías y 13 medios provisionales,
  siembra 21 medios (15 reales), omite la galería de Madrid por falta de fotos y deja 7
  graduados.
- `bash apps/api/scripts/probar-auth.sh`: 78 comprobaciones, todas pasan. Las 8 nuevas cubren
  el permiso de subida (401 sin sesión, 403 como aspirante, 200 como administrador), el
  registro por URL (400 sin texto alternativo, 400 con dirección inválida, 201 con todo) y el
  borrado (204 el que nadie usa, 400 el que está en una galería). El script acepta `API_URL`
  para correr contra otra instancia.
- Con claves de prueba, `GET /medios/subida` devuelve la firma, y el SHA-1 recalculado aparte
  coincide con el que entrega la API.
- `/admin/medios` muestra la tarjeta "Subir un archivo" contra la API con claves y el aviso
  "La subida directa no está configurada" contra la que no las tiene.
- Recorrido en el navegador: las tres galerías con sus fotos, el visor abre, pasa con las
  flechas, salta con Inicio y Fin, cierra con Escape y devuelve el desplazamiento a la
  página. Los botones del visor se anuncian como "Cerrar", "Foto anterior" y "Foto
  siguiente".
- Sin JavaScript no se pierde nada: cada foto de la retícula es un enlace a su archivo
  (`/medios/misiones/argentina-2024-aws.jpg` y los demás).
- Imagen responsiva: la foto de la retícula sirve `srcset` de 10 anchos y en una pantalla de
  375 px con densidad 2 descarga la de 750 px.
- A 375 px, `/galeria`, el detalle de una galería y `/graduados` no desbordan en horizontal
  (`scrollWidth` = 375) y tienen un solo `h1`. El visor abierto tampoco desborda.

### Pendiente del lado del programa

1. Las cuatro fotos de la misión a Madrid en JPG: hoy son HEIC y no se pueden preparar.
2. Cargo, empresa y país de los siete graduados, y sus testimonios si los hay.
3. Confirmar el nombre del premio Huawei: el archivo se llama "Semillas del futuro" pero el
   pendón de la foto dice "Huawei ICT Competition Latinoamérica 2018". En el sitio quedó como
   "Premios y reconocimientos" para no afirmar ninguno de los dos.
4. Autorización de uso de imagen de las personas que aparecen, si el programa no la tiene ya.
5. Fotos para las portadas de novedades y eventos, que siguen con los SVG provisionales.

---

## Aviso de registro a eventos (fuera de fase)

**Objetivo:** que cuando alguien se inscriba a una actividad se enteren el director del
programa y la asistente, y que a quién le llega se decida desde el panel y no en el código.

### Qué quedó

| Pieza | Dónde | Qué hace |
|---|---|---|
| Clave `notificaciones` | Configuración | Guarda los correos que reciben el aviso de un registro |
| Claves privadas | `ConfiguracionService` | `notificaciones` no sale por `GET /configuracion` ni por `GET /configuracion/:clave` |
| `GET /configuracion/privados` | API | Las claves privadas, solo para administrador |
| `enviarAvisoDeRegistro` | `CorreoService` | El aviso al programa, con los datos de quien se registró y cuántos registros van |
| Sección "Avisos por correo" | `/admin/ajustes` | Un correo por línea; vacío significa que no se avisa a nadie |

| Decisión | Por qué |
|---|---|
| Los correos van en configuración y no en el `.env` | Quien atiende los eventos cambia, y cambiarlo no puede exigir un despliegue. La asistente del programa lo edita en Ajustes |
| Una lista y no dos campos fijos | Hoy son el director y la asistente, pero "director" y "asistente" no son el dato: el dato es a quién hay que avisarle. Una lista no hay que tocarla cuando entra un tercero o sale uno |
| `notificaciones` no sale por la ruta pública | El resto de la configuración la pide el sitio sin sesión en cada página. Estas son direcciones de personas, no la dirección del edificio |
| La clave privada responde 404 y no 403 en la ruta abierta | "Existe pero no te la doy" ya cuenta algo de lo que guarda el programa. Desde afuera, esa clave simplemente no está |
| `/privados` va declarado antes de `/:clave` | Nest resuelve las rutas en el orden en que se declaran: después del comodín, la ruta de administrador quedaría pública |
| El panel lee dos rutas y las junta en un formulario | Para quien administra es "los datos del sitio", una pantalla. Lo que no se puede juntar es el endpoint abierto con el que tiene datos de personas |
| El aviso va aparte del acuse a quien se registró | Son dos correos distintos y que falle uno no tiene por qué tumbar el otro. Ninguno de los dos tumba el registro, que ya quedó guardado |
| Un correo mal escrito se avisa al guardar, pero el envío además filtra | La pantalla avisa a tiempo; el servicio no se confía, porque el valor también se puede escribir por la API. Lo que no es un correo se descarta al mandar, en vez de reventar un registro |
| La lista vacía no es un error | Es el estado de arranque y una forma válida de operar. El seed la crea vacía porque las direcciones las pone el programa, no el código |
| El seed no vuelve a escribir esta clave | Correr `pnpm db:seed` otra vez no puede borrar los correos a los que se está avisando |
| La plantilla del correo escapa lo que recibe | El nombre lo escribe quien se registra en un formulario abierto y el aviso lo abre alguien del programa. Un nombre con HTML dentro llegaría como HTML. Se escapa en la plantilla y no en cada quien la llama, para que ninguna pantalla futura lo olvide |

### Verificación

- `pnpm format:check`, `pnpm lint` y `pnpm typecheck` (4 proyectos) en verde.
- `GET /configuracion` sin sesión no trae `notificaciones`; `GET /configuracion/notificaciones`
  responde 404 y `GET /configuracion/contacto`, 200.
- `GET /configuracion/privados`: 401 sin sesión, 403 como aspirante, 200 como administrador.
  Escribir la clave como aspirante responde 403.
- `bash apps/api/scripts/probar-auth.sh`: 86 comprobaciones, todas en verde, con la sección
  nueva "Avisos de registro".
- Registro de un invitado a un evento con dos correos configurados: llegan dos mensajes, el
  acuse a quien se registró y el aviso al programa con nombre, correo, teléfono y el total de
  registros.
- Con la lista `["Director.Prueba@…", "no-es-un-correo", "director.prueba@…", "", 42,
  "asistente.prueba@…"]` el aviso sale a dos direcciones: en minúscula, sin repetir y sin lo
  que no es un correo.
- Con la lista vacía no sale ningún aviso y el acuse a quien se registró sí.
- `/admin/ajustes` dibuja la sección "Avisos por correo" con los correos guardados.
- Un nombre con `<script>` y un correo con comillas salen del HTML del aviso escapados
  (`&lt;script&gt;`, `&quot;`).

---

## Fase 10 — Endurecimiento y despliegue

**Objetivo:** que el sitio aguante estar publicado: cabeceras de seguridad, origen verificado
en las mutaciones, accesibilidad sin fallas detectables, un presupuesto de rendimiento, pruebas
de extremo a extremo sobre los tres flujos que no se pueden romper, reporte de errores y
respaldo diario de la base.

### Qué quedó

| Pieza | Dónde | Qué hace |
|---|---|---|
| CSP con `nonce` por petición | `apps/web/middleware.ts`, `lib/cabeceras.ts` | Un script sin el `nonce` de esa respuesta no corre, aunque alguien lo logre inyectar |
| Cabeceras fijas (HSTS, `nosniff`, `Referrer-Policy`, `Permissions-Policy`, `X-Frame-Options`) | `apps/web/next.config.ts` | Van en toda respuesta, archivos estáticos incluidos |
| `OrigenGuard` | `apps/api/src/comun/guardias` | Una mutación con `Origin` ajeno se rechaza: la defensa de CSRF que falta junto a `SameSite=Lax` |
| `ErroresFiltro` | `apps/api/src/comun/filtros` | Traduce los errores conocidos de Prisma (P2002, P2003, P2025) y reporta a Sentry solo los 5xx |
| `instrumentacion.ts` | `apps/api/src` | Arranca Sentry si hay `SENTRY_DSN`, y recorta del evento el cuerpo, las cookies y el usuario |
| Validación de entorno de producción | `apps/api/src/config/env.validation.ts` | Con `NODE_ENV=production` la API no arranca con cookies inseguras, web en `http` o la contraseña de ejemplo del seed |
| 57 pruebas unitarias | `apps/api/src/**/*.spec.ts` | Autenticación, roles, origen, entorno, configuración privada y el filtro de errores |
| 25 pruebas de extremo a extremo | `e2e/` | Inscripción, publicar una novedad, ingreso por rol y accesibilidad de las nueve páginas públicas |
| `pnpm presupuesto` | `lighthouserc.json` | Lighthouse ×3 sobre tres páginas, con umbrales |
| `scripts/respaldo-base.sh` | Repositorio | Un volcado por día, borra los de más de dos semanas, copia fuera del servidor si se configura |
| Trabajo `e2e` en CI | `.github/workflows/ci.yml` | Siembra la base, instala Chromium y corre Playwright; guarda el informe si algo falla |
| `docs/DESPLIEGUE.md` | Documentación | Variables de entorno de las dos aplicaciones, primer despliegue, HSTS, respaldos y presupuesto |

| Decisión | Por qué |
|---|---|
| El `nonce` se escribe en la petición reenviada y no solo en la respuesta | Next firma sus propios `script` con el `nonce` que lee de la petición. Poniéndolo solo en la respuesta, la política bloquearía los scripts del propio framework |
| `strict-dynamic` en vez de una lista de dominios | Los archivos de Next cambian de nombre en cada compilación. Una lista de rutas habría que actualizarla en cada despliegue y se volvería permisiva por descuido |
| HSTS con `max-age` de dos años y `preload` | Es la configuración que sirve de algo. Queda escrito en `DESPLIEGUE.md` que es irreversible para quien ya visitó el sitio, porque eso sí hay que saberlo antes |
| El origen se verifica en un guardia global y no en cada controlador | Es una regla de toda mutación. En cada controlador, el que se agregue mañana nace sin ella |
| Sin `Origin` la petición pasa | Lo mandan los navegadores en las mutaciones; no lo manda `curl` ni el script de humo. Rechazar lo que no lo trae rompería las herramientas sin cerrar nada: un navegador no puede omitirlo |
| Un solo filtro global, con el orden escrito dentro | Nest elige un filtro por excepción. Con un filtro general y otro para Prisma, cuál gana depende del orden de registro, que no se ve al leer el código |
| A Sentry solo van los 5xx | Un 400 o un 403 son el sistema funcionando. Mandarlos convertiría el tablero de errores en un registro de accesos y taparía las fallas de verdad |
| El evento a Sentry se recorta en `beforeSend` | El cuerpo de una inscripción lleva nombre, correo, teléfono y documento. Se recorta a mano y no con una opción del SDK porque el nombre de esa opción cambió entre versiones mayores; recortar el evento, no |
| La validación extra del entorno corre solo con `NODE_ENV=production` | Los valores por omisión son lo que hace que `pnpm dev` arranque sin configurar nada. El problema no es que existan, es que suban a producción |
| Los tres *smoke tests* corren contra la aplicación compilada, no contra `pnpm dev` | Lo que se prueba es lo que se despliega. La compilación de producción tiene CSP sin `unsafe-eval`, caché de listados y Componentes de Servidor de verdad |
| Se compila en `.next-e2e` y se sirve en 3010/3011 | Compilar encima de un servidor de desarrollo corriendo lo deja servir archivos a medio escribir, y los puertos propios permiten correr las pruebas sin apagar `pnpm dev` |
| La contraseña del administrador la leen las pruebas de `apps/api/.env` | Es el mismo archivo que usa el seed. Una segunda copia del secreto en el repositorio, o exportarla a mano antes de correr, son dos formas de que se desincronice |
| La nota de rendimiento es aviso y los tiempos también; accesibilidad, SEO, `CLS` y peso son error | Lighthouse simula un teléfono con la CPU cuatro veces más lenta, así que **multiplica por cuatro cualquier carga de la máquina que mide**: en este portátil, sirviendo la app y la base, la misma página dio 68 y 95 sin cambiar una línea. Lo que no depende de la máquina sí falla la verificación |
| El respaldo escribe primero a un archivo temporal | Si `pg_dump` se corta a mitad, el respaldo de ayer sigue entero y no queda un archivo de hoy que parece bueno y no lo es |
| Formato propio de Postgres (`-Fc`) y no SQL plano | Pesa menos, se restaura con `pg_restore` y permite sacar una sola tabla sin leer el resto |
| El trabajo que despliega no se escribió todavía | Depende de qué proveedor se elija: son sus credenciales y su forma de publicar. Lo que ya corre en CI es todo lo que tiene que pasar antes de desplegar |

### Fallas que encontró la fase

Lo que las pruebas y la revisión destaparon, y que no se habría visto a ojo:

| Falla | Causa | Arreglo |
|---|---|---|
| Crear una novedad o un evento sin portada fallaba con "Internal server error" | El panel manda `portadaId` vacío al elegir "Sin imagen" y la API usaba `?? null`: una cadena vacía no es nula, así que viajaba vacía y violaba la llave foránea | `\|\| null` al crear, como ya estaba al editar |
| Cualquier error de datos salía como 500 | No había ningún manejo de los errores de Prisma | `ErroresFiltro` |
| Todo botón primario era negro sobre azul (3,82:1) | `tailwind-merge` no sabía que `text-blanco` es color y `text-menor` es tamaño, y descartaba el primero | Grupos de clases propios en `packages/ui/src/lib/cn.ts` |
| Fechas y etiquetas a 3,69:1 | El token `texto-tenue` era demasiado claro | Oscurecido a 5,33:1 y el mínimo del verificador subido a 4,5 |
| La insignia de modalidad, blanco sobre morado (4,37:1) | El morado del programa no da contraste con blanco a ese tamaño | Texto negro (4,80:1) y fila nueva en el verificador de contraste |
| El logo de la cabecera se anunciaba distinto de lo que se lee | Un `aria-label` que no contenía el texto visible | Se quitó: el texto visible es el nombre accesible |
| `/contacto` tenía una lista de definiciones inválida | Dos niveles de `div` entre la lista y sus términos | Una fila de retícula por dato |
| Los datos de contacto se guardaron como "Correo electr?nico" | El script de humo mandaba el JSON con `curl -d` y Git Bash reescribe los argumentos a la página de códigos del sistema | `--data-binary` con un archivo y `charset=utf-8`; los datos de desarrollo se repararon |
| La prueba de publicar una novedad pasaba un paso que debía fallar | El patrón de la URL esperada también casaba con la del propio formulario, `/admin/novedades/nueva` | El patrón ahora excluye `nueva` |

### Verificación

- `pnpm format:check`, `pnpm lint` y `pnpm typecheck` (4 proyectos) en verde.
- `pnpm --filter @plataforma/api test`: 57 pruebas, 7 suites, todas en verde.
- `pnpm e2e`: 25 pruebas en verde contra la compilación de producción.
- `axe` no reporta ninguna falla en las nueve páginas públicas; ninguna desborda a 375 px y
  todas tienen un solo `h1`.
- `pnpm --filter @plataforma/ui contraste`: todas las combinaciones pasan 4,5:1.
- `pnpm presupuesto`: accesibilidad 100 en las tres páginas, buenas prácticas 92–96, SEO
  92–100, `CLS` 0. Sin simulación, sobre la compilación de producción: nota 99, `LCP` 820 ms,
  `TBT` 130 ms, evaluación de JavaScript 25 ms, 103 kB de JavaScript compartido.
- CSP: la galería abre, el visor funciona y la consola no reporta nada bloqueado, en
  desarrollo y en producción. En producción no aparece `unsafe-eval`.
- `scripts/respaldo-base.sh` contra la base de desarrollo: volcado de 72 kB, restaurado en una
  base nueva con `pg_restore` y verificado contando filas (23 novedades).
- La API arranca sin `SENTRY_DSN` y no reporta a ninguna parte.

### Pendiente, y por qué no se hizo aquí

1. **El despliegue.** Falta elegir proveedor y tener el dominio; son cuentas del programa.
   Mientras no haya proveedor no se puede escribir el trabajo de CI que publica.
2. **Medir el rendimiento donde importa.** Los umbrales de tiempo son avisos hasta que
   `lighthouserc.json` apunte al sitio publicado.
3. **Los formularios del panel pierden lo escrito si falla el guardado.** React 19 reinicia el
   formulario al terminar la acción, así que un error borra el título y el resumen que la
   persona acababa de escribir. Pasa en todas las pantallas de edición del panel y arreglarlo
   bien es devolver los valores en el estado de la acción: es su propio cambio, no un remiendo
   de esta fase. *Hecho: ver "El panel ya no borra lo que se acababa de escribir", al final.*

## Arreglo — El panel ya no borra lo que se acababa de escribir

**Objetivo:** que un guardado fallido en el panel conserve el texto. Lo encontró la Fase 10
escribiendo las pruebas de extremo a extremo: al fallar `guardarNovedad`, la pantalla mostraba la
alerta "No pudimos guardar" sobre los campos Título y Resumen vacíos. React reinicia el formulario
en cuanto la acción de servidor termina, también cuando devolvió errores, así que los campos sin
controlar volvían a su `defaultValue`. Los bloques del cuerpo sí sobrevivían, porque el editor de
bloques los guarda en su propio estado del navegador.

### Qué quedó

`EstadoPanel` (en `apps/web/acciones/estados.ts`) lleva dos campos más: `valores`, con lo que se
envió, e `intento`, la cuenta de intentos fallidos. Los dos los pone `recordar`, en
`apps/web/acciones/panel.ts`, por donde ahora pasa el resultado de las quince acciones de
formulario del panel. Cada acción quedó en dos piezas: la exportada, que envuelve, y una interna
`escribir…` con el cuerpo de siempre, para no repetir la envoltura en cada `return` de error.

En los formularios, cada campo sin controlar lleva `key={`<campo>-${intento}`}` y lee
`estado.valores?.['<campo>']` antes de su valor de origen: `formulario-novedad`,
`formulario-evento`, `formulario-pagina`, `formulario-galeria` (sus dos formularios),
`formulario-graduado`, `formulario-trayectoria`, `formulario-ajustes`, `editor-cuestionario` (el
cuestionario y la convocatoria), `medios.tsx` (registrar un archivo y editar su texto alternativo y
sus créditos), `personas.tsx` (invitar, y el rol y el estado de cada persona) y
`revision-inscripcion.tsx` (el estado que ve el aspirante y las notas internas del equipo).

| Decisión | Por qué |
|---|---|
| Los campos siguen sin controlar, con `defaultValue`, en vez de pasarlos a campos controlados | Controlar son `useState` y `onChange` en los más de cuarenta campos del panel, repartidos en once archivos, para resolver lo mismo que resuelve una línea por campo. Y sin controlar es como el envío sigue funcionando sin JavaScript, como un `<form>` normal: la solución no cuelga de ningún manejador en el cliente |
| Cada campo lleva además una `key` ligada al intento, aunque **no haga falta** | Se puso creyendo que un campo sin controlar ignora un `defaultValue` nuevo después de montarse. Es falso para este caso: React reinicia el formulario con `requestFormReset`, que devuelve cada campo a su `defaultValue` **actual**, y React ya había llevado el nuevo al DOM. Medido quitando las cinco `key` del formulario de página: la prueba pasa igual, y pasa también topando `intento` en 1 para que deje de avanzar. Las `key` se quedan por ahora porque el comportamiento ya está verificado con ellas; quitarlas —y con ellas `intento` y unas cincuenta props— es una limpieza aparte, que hay que medir en un `select` y en una casilla antes de hacerla |
| La `key` va campo por campo y no en el `<form>` | El editor de bloques y el de enlaces guardan lo escrito en estado de React. Una `key` en el formulario los remontaría y borraría justo lo que se quiere salvar: el cuerpo de una novedad es lo único que ya sobrevivía antes del arreglo |
| `valores` solo viaja en los estados con errores | Un guardado que sale bien debe comportarse como siempre: crear redirige a la ficha y editar muestra "Cambios guardados" sobre los datos que la pantalla acaba de volver a leer. Devolver lo enviado también en el éxito dejaría la pantalla pintando el formulario viejo en vez de lo guardado |
| Los nombres con `password` o `contrase…` nunca entran en `valores`, y `cambiarMiPassword` no pasa por `recordar` | El estado del formulario viaja al navegador y queda en memoria de la pestaña. El formulario de contraseña y el de ingreso no tienen nada que recuperar: lo que se pierde ahí se vuelve a escribir, y guardarlo sería el único sitio del sistema donde una contraseña vive fuera del campo. Es una lista por nombre y no por formulario para que un campo nuevo no se cuele |
| `id`, `bloques`, `esquema` y `recursos` tampoco entran | El `id` lo pinta la pantalla desde el contenido que está editando, y los otros tres son los documentos JSON de los editores, que ya conservan lo suyo. Devolverlos sería cargar el estado con kilobytes de texto para nada |
| `editor-recursos` no se tocó | Sus filas ya son campos controlados con `value` y `onChange` sobre estado de React: lo escrito sobrevive al fallo sin cambiar nada |

**Qué no quedó:** no pasan por `recordar` las acciones que no tienen nada que recuperar —borrar un
archivo y reenviar una invitación, que solo mandan un `id`— ni `guardarRecursos`, cuyas filas ya son
campos controlados. Tampoco `cambiarMiPassword`, por lo dicho arriba.

### Verificación

- `pnpm format:check`, `pnpm typecheck` (4 proyectos) y `pnpm --filter @plataforma/api test` en
  verde. `pnpm lint` limpio sobre el código del repositorio.
- Pruebas nuevas de extremo a extremo, `e2e/panel-conserva-lo-escrito.spec.ts`, las dos con un error
  real que no guarda nada: una página con el slug `programa` y una invitación al correo del
  administrador sembrado, que ya tiene cuenta. La primera comprueba el título, el slug, el resumen,
  el título para buscadores y el párrafo del cuerpo, y que un segundo intento fallido tampoco los
  pierda; la segunda, el nombre, el apellido, el correo y el rol de la invitación, que es un
  formulario sin ningún valor de origen.
- Sin el arreglo esas pruebas fallan con los campos vacíos, que es el defecto que se reportó.
- La revisión de inscripciones no tiene prueba propia: su formulario no deja llegar a ningún error
  del servidor desde el navegador —el estado es un `select` con opciones válidas y las notas tienen
  el mismo tope de 2000 caracteres en el campo y en el DTO—, así que una prueba tendría que forzar
  el error en lugar de provocarlo. Usa el mismo `recordar` y la misma `key` que los dos formularios
  que sí están cubiertos, uno con valores de origen y otro sin ellos.
