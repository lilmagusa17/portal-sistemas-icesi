# Plan de desarrollo — Plataforma Ingeniería de Sistemas (Icesi)

**Versión:** 1.0 · **Fecha:** 16 de noviembre de 2026
**Autora:** Mariana Agudelo Salazar
**Repositorio:** `plataformaSistemas`

---

## 1. Contexto y objetivo

El programa de Ingeniería de Sistemas necesita un sitio propio que hoy no existe: la información vive en la página institucional de Icesi (plantilla compartida, sin control editorial del programa) y en páginas armadas a mano en Notion para eventos puntuales como Open House 26-1.

**Objetivo:** una plataforma propia del programa, con el sistema visual de la Universidad, que permita:

1. Publicar y editar contenido del programa sin depender de Comunicaciones ni del CMS institucional.
2. Mostrar fotos y videos del programa, eventos y novedades.
3. Captar aspirantes mediante un cuestionario de inscripción con datos consultables.
4. Dar acceso autenticado diferenciado a administradores, estudiantes y aspirantes.

**No objetivos de la v1 (explícitos):**

- No hay validación con usuarios: ni pruebas previas, ni posteriores, ni entrevistas, ni testing de usabilidad. El entregable es el desarrollo.
- No hay integración con los sistemas académicos de la Universidad (Banner, Moodle, Intranet). El "portal de estudiantes" de la v1 es un portal de novedades, no un portal académico.
- No se migra contenido real durante el desarrollo: todo entra como *placeholder*. La carga real se estima aparte (≈2 h) cuando el programa entregue textos e imágenes.

---

## 2. Decisiones técnicas

### 2.1 Stack

| Capa | Tecnología | Por qué |
|---|---|---|
| Frontend | **Next.js 15** (App Router, React 19, TypeScript) | Server Components para el sitio público (SEO y carga rápida), rutas protegidas con middleware, `next/image` para la galería |
| Estilos | **Tailwind CSS v4** + tokens CSS del manual de marca | El manual se traduce directo a variables; evita CSS a mano |
| Componentes | **shadcn/ui** (Radix + Tailwind) | Accesible por defecto (diálogos, tablas, formularios del admin), y el estilo se reescribe con los tokens Icesi |
| Formularios | **react-hook-form + Zod** | Un solo esquema Zod valida en el cliente y en el servidor |
| Backend | **NestJS 11** (REST + Swagger) | Módulos y guards encajan con el RBAC de 4 roles; documentación automática de la API |
| ORM | **Prisma 6** | Migraciones versionadas, tipos compartidos con el frontend |
| Base de datos | **PostgreSQL 16** | Ver 2.2 |
| Autenticación | JWT (access + refresh) en cookies `httpOnly`, hash **argon2id** | Sin dependencia de un SaaS de auth; deja la puerta abierta a SSO institucional |
| Media | **Cloudinary** (plan gratuito) | Imagen *y* video con transformaciones y CDN; evita montar pipeline de video propio |
| Editor de contenido | **TipTap** (rich text) + bloques | Suficiente para novedades y secciones; más simple que un CMS completo |
| Monorepo | **pnpm workspaces** (`apps/web`, `apps/api`, `packages/ui`, `packages/types`) | Tipos y tokens compartidos sin publicar paquetes |
| CI | **GitHub Actions** (lint, typecheck, build, `prisma migrate deploy`) | Barato y suficiente |
| Despliegue | **Vercel** (web) + **Railway o Render** (API + Postgres) | Plan gratuito/bajo costo, sin administrar servidores |
| Errores | **Sentry** (plan gratuito) | Visibilidad en producción sin montar observabilidad |

### 2.2 Postgres, no Mongo

El dominio es **relacional**: usuarios con roles, inscripciones que apuntan a un aspirante y a una convocatoria, eventos con registros, contenido con autor y versiones. Además hace falta:

- Integridad referencial (una inscripción no puede quedar huérfana de su aspirante).
- Consultas de reporte sobre las inscripciones (por colegio, ciudad, canal, fecha) — natural en SQL, incómodo en agregaciones de Mongo.
- Migraciones versionadas sobre un esquema que va a cambiar varias veces mientras el programa define qué campos quiere.

Mongo solo ganaría si el contenido fuera de forma libre y variable. Para eso basta una columna `jsonb` en Postgres para los bloques de contenido. **Decisión: PostgreSQL + Prisma.**

### 2.3 Autenticación y SSO

La v1 usa credenciales propias (correo + contraseña) con verificación por correo. Los estudiantes se crean por invitación o por lista cargada desde el admin, no por registro abierto; los aspirantes sí se registran solos al llenar el cuestionario.

Queda documentado como extensión futura el *login* con la cuenta institucional (Microsoft Entra ID), que es lo que la Universidad usa. Se deja previsto en el modelo (`User.authProvider`, `User.externalId`) para no tener que migrar después.

---

## 3. Sistema visual (del manual de marca 2026-2)

### 3.1 Tokens

```css
:root {
  /* Paleta principal */
  --icesi-azul:     #5454e9;  /* Pantone 2131 C */
  --icesi-blanco:   #ffffff;

  /* Paleta complementaria — nunca se usa sola, siempre de apoyo */
  --icesi-morado:   #865cf0;  /* Pantone 2665 C */
  --icesi-verde:    #4cb979;  /* Pantone 2251 C */
  --icesi-amarillo: #e4eb60;  /* Pantone 381 C */
  --icesi-naranja:  #e9683b;  /* Pantone Orange 21 C */
  --icesi-gris-1:   #88898c;  /* Pantone 423 C */
  --icesi-gris-2:   #cecfd4;  /* Pantone 420 C */
  --icesi-negro:    #000000;
}
```

**Acento del programa:** azul Icesi como color primario y **morado** como acento de Ingeniería de Sistemas (el manual autoriza titulares en morado). Verde, amarillo y naranja se reservan para diferenciar secciones de información. Esta asignación se confirma con Comunicaciones antes de la carga de contenido real; cambiarla es editar tres tokens.

### 3.2 Tipografía

- **Plus Jakarta Sans** (principal, pesos ExtraLight → ExtraBold), autoalojada con `next/font/local` para evitar dependencia de Google Fonts y verificar licencia comercial.
- Jerarquía por **peso**, no por familias distintas.
- Reglas del manual que el *design system* debe imponer:
  - Texto alineado a la izquierda. Centrado solo para información breve y destacada.
  - Interlineado holgado (`leading-relaxed` en cuerpo).
  - Mayúsculas sostenidas solo en titulares de máximo tres palabras. Nunca en párrafos.
  - Itálicas solo en extranjerismos y latinismos.

### 3.3 Iconografía y fotografía

- Iconos: esquinas angulares, terminaciones rectas, grosor de línea uniforme, estilo lineal (no relleno), solo colores de la paleta. Se define un set propio en SVG; no se usan librerías de iconos redondeados.
- Fotografía: solo personas reales, nunca ilustraciones de personas; poses naturales, grupos en interacción cordial, actividades de campus y actividades profesionales futuras.

### 3.4 Accesibilidad del color

El azul `#5454e9` sobre blanco cumple AA para texto normal y grande. El **amarillo `#e4eb60` no cumple contraste como color de texto**: se usa solo como fondo con texto negro o azul. Se añade un test automático de contraste a los tokens para no romper esto sin darse cuenta.

---

## 4. Arquitectura

```
plataformaSistemas/                     (pnpm workspace)
├─ apps/
│  ├─ web/                Next.js 15 — sitio público + portales + panel admin
│  │  ├─ app/(public)/     Home, programa, eventos, galería, novedades, inscripción
│  │  ├─ app/(auth)/       Ingreso, registro de aspirante, recuperación
│  │  ├─ app/(aspirante)/  Estado de inscripción, eventos inscritos
│  │  ├─ app/(estudiante)/ Novedades internas, perfil
│  │  └─ app/(admin)/      Dashboard, CRUD de contenido, inscripciones, usuarios
│  └─ api/                 NestJS 11 — REST /api/v1 + Swagger
│     └─ src/modules/      auth, users, content, posts, events, gallery, media,
│                          applications, graduates, settings, audit
├─ packages/
│  ├─ ui/                  Design system Icesi (tokens, tipografía, componentes, iconos)
│  └─ types/               Esquemas Zod y tipos compartidos web ↔ api
├─ docker-compose.yml      Postgres + API local
└─ .github/workflows/      CI
```

**Flujo:** el sitio público se renderiza en el servidor de Next, que consulta la API de Nest con *caching* por etiquetas (`revalidateTag`); al publicar desde el admin, la API dispara la revalidación de las rutas afectadas. Los portales autenticados y el admin consultan la API desde el cliente con la cookie de sesión.

---

## 5. Modelo de datos (entidades principales)

| Entidad | Campos clave |
|---|---|
| `User` | email, passwordHash, role, nombre, estado, authProvider, externalId, emailVerificadoEn |
| `Page` | slug, titulo, bloques (`jsonb`), estado, seo, actualizadoPor |
| `Post` (novedad) | titulo, slug, resumen, cuerpo, portadaId, publicadoEn, estado, autorId, visibilidad |
| `Event` | titulo, slug, descripcion, inicioEn, finEn, lugar, modalidad, cupo, portadaId, estado |
| `EventRegistration` | eventId, userId \| datos de invitado, asistio, creadoEn |
| `MediaAsset` | url, tipo (imagen/video), alt, credito, tags, ancho, alto, duracion |
| `Gallery` / `GalleryItem` | titulo, slug, orden, assetId, descripcion |
| `Graduate` | nombre, cargo, empresa, pais, fotoId, enlacePerfil, testimonio, destacado |
| `CurriculumTrack` | nombre, tipo (ruta certificable / trayectoria), descripcion, certificacion, orden |
| `Application` (inscripción) | aspiranteId, convocatoria, respuestas (`jsonb`), estado, canal, creadoEn |
| `ApplicationForm` | version, titulo, esquema (`jsonb`), activo |
| `AuditLog` | actorId, accion, entidad, entidadId, diff (`jsonb`), creadoEn |
| `Setting` | clave, valor (`jsonb`) — datos de contacto, redes, textos del pie |

El cuestionario de inscripción se guarda como **esquema versionado** (`ApplicationForm.esquema`) y las respuestas como `jsonb`. Así el programa puede cambiar las preguntas desde el admin sin migraciones, y las inscripciones viejas conservan el cuestionario con el que se llenaron.

---

## 6. Roles y permisos

| Rol | Puede |
|---|---|
| `ADMIN` | Todo: contenido, eventos, galería, usuarios, inscripciones, configuración |
| `EDITOR` | Contenido, eventos, galería y novedades. No usuarios ni configuración |
| `ESTUDIANTE` | Sitio público + novedades internas + su perfil |
| `ASPIRANTE` | Sitio público + estado de su inscripción + eventos en los que se registró |

Implementación: `RolesGuard` de Nest sobre un decorador `@Roles()`, más `middleware.ts` en Next que protege los grupos de rutas antes de renderizar. Toda acción de escritura del admin deja registro en `AuditLog`.

---

## 7. Mapa de rutas

**Público:** `/` · `/programa` · `/plan-de-estudios` · `/rutas-certificables` · `/eventos` · `/eventos/[slug]` · `/galeria` · `/novedades` · `/novedades/[slug]` · `/graduados` · `/contacto` · `/inscripcion`

**Autenticación:** `/ingresar` · `/registro` · `/recuperar`

**Aspirante:** `/aspirante` (estado de inscripción, eventos, documentos)

**Estudiante:** `/portal` (novedades internas, perfil)

**Admin:** `/admin` (dashboard) · `/admin/perfil` · `/admin/paginas` · `/admin/novedades` · `/admin/eventos` · `/admin/galeria` · `/admin/graduados` · `/admin/inscripciones` · `/admin/formulario` · `/admin/usuarios` · `/admin/configuracion`

La estructura del sitio público toma lo que funciona de la página institucional (detalles del programa, trayectoria formativa en pasos, graduados destacados, financiación, preguntas frecuentes) y de la página de Open House (perfil del graduado, competencias certificadas, rutas optativas, proyectos, saludos de graduados, contactos del programa), pero con diseño propio del programa en lugar de la plantilla compartida.

---

## 8. Fases

### Trabajo ya invertido (≈60 h · 5 de octubre – 16 de noviembre de 2026)

A un promedio de 1–2 h/día durante 42 días: investigación y referentes, análisis de la página institucional y de los sitios de programas comparables, lectura y extracción del manual de marca 2026-2, definición de arquitectura de información y mapa de contenidos, prototipo de la página de Open House en Notion como validación de contenido, y evaluación del stack.

### Fase 2 — Fundación técnica · 10 h
Monorepo pnpm, Next 15 + TypeScript estricto, NestJS 11, Postgres en Docker, Prisma con el esquema inicial, ESLint/Prettier, Husky, GitHub Actions, variables de entorno, `README` de arranque.
**Hecho cuando:** `pnpm dev` levanta web + API + DB y el CI pasa en verde.

### Fase 3 — Design system Icesi · 8 h
Tokens del manual, Plus Jakarta Sans autoalojada, escala tipográfica y de espaciado, componentes base (botón, campo, tarjeta, tabla, diálogo, pestañas, *badge*), set de iconos lineales, test de contraste, página `/design-system` interna de referencia.
**Hecho cuando:** cualquier pantalla se arma sin escribir CSS a mano y nada se sale de la paleta.

### Fase 4 — Backend: autenticación y API de contenido · 14 h
Registro/ingreso/recuperación, JWT en cookies `httpOnly` + refresh, argon2id, verificación por correo (Resend), `RolesGuard`, CRUD de `Page`, `Post`, `Event`, `Gallery`, `Graduate`, `CurriculumTrack`, `Setting`, paginación, validación Zod, Swagger, `AuditLog`, *seed* con datos *placeholder*.
**Hecho cuando:** los cuatro roles existen y la API queda documentada y probada con los casos de borde de permisos.

### Fase 5 — Sitio público · 14 h
Home con *hero*, cifras del programa y accesos; página de programa (perfil del graduado, objetivos, competencias certificadas, detalles, acreditación ABET); plan de estudios y rutas certificables; listado y detalle de eventos; galería de fotos y videos; novedades; graduados destacados; contacto; SEO (metadatos, Open Graph, sitemap) y responsive.
**Hecho cuando:** el sitio se navega completo con contenido *placeholder* en móvil y escritorio.

### Fase 6 — Inscripción y portal del aspirante · 8 h
Cuestionario de inscripción por pasos, renderizado desde el esquema versionado, con guardado parcial, validación, anti-spam (*honeypot* + límite de tasa), correo de confirmación, creación de la cuenta de aspirante y vista de estado de su inscripción.
**Hecho cuando:** un aspirante se inscribe de principio a fin y la inscripción aparece en el admin.

### Fase 7 — Panel administrativo · 16 h
Dashboard con métricas (inscripciones por semana, eventos próximos, contenido sin publicar), perfil del administrador, CRUD de todas las entidades con editor TipTap, biblioteca de medios con subida y recorte, gestión de eventos y sus registros, tabla de inscripciones con filtros y exportación a CSV, gestión de usuarios e invitaciones, editor del cuestionario, configuración del sitio, borrador/publicado con previsualización.
**Hecho cuando:** el programa puede cambiar cualquier contenido del sitio sin tocar código.

### Fase 8 — Portal del estudiante (v1) · 6 h
Novedades con visibilidad interna, calendario de eventos del programa, enlaces a recursos, perfil editable. Deliberadamente acotado: sin notas, sin horarios, sin integración académica.
**Hecho cuando:** un estudiante entra, ve las novedades internas y edita su perfil.

### Fase 9 — Medios: fotos y video · 5 h
Integración con Cloudinary, subida directa firmada, *responsive images* con `next/image`, reproductor de video con carátula y texto alternativo obligatorio, galería con *lightbox* navegable por teclado.
**Hecho cuando:** se sube un video y una serie de fotos desde el admin y se ven optimizados en el sitio.

### Fase 10 — Endurecimiento y despliegue · 8 h
Cabeceras de seguridad (CSP, HSTS), CSRF en mutaciones, límite de tasa, revisión de accesibilidad (navegación por teclado, foco, lectores de pantalla, contraste), presupuesto de rendimiento (Lighthouse ≥ 90), *smoke tests* de Playwright sobre tres flujos (inscripción, publicar novedad, ingreso por rol), pruebas unitarias de los servicios de autenticación y permisos, Sentry, despliegue a producción con dominio y respaldos automáticos de la base.
**Hecho cuando:** está en producción, con CI que despliega y respaldo diario configurado.

> Las pruebas de esta fase son automatizadas y técnicas (regresión). No son pruebas con usuarios, que están fuera de alcance por decisión del programa.

### Fase 11 — Carga de contenido real · 2 h
Reemplazo de *placeholders* por los textos, fotos y videos que entregue el programa. Depende de insumos externos, no del desarrollo.

---

## 9. Presupuesto de horas

| Fase | Horas |
|---|---|
| Ya invertido (descubrimiento, marca, arquitectura de información, prototipo) | ≈60 |
| 2 · Fundación técnica | 10 |
| 3 · Design system Icesi | 8 |
| 4 · Backend: auth y contenido | 14 |
| 5 · Sitio público | 14 |
| 6 · Inscripción y portal del aspirante | 8 |
| 7 · Panel administrativo | 16 |
| 8 · Portal del estudiante | 6 |
| 9 · Medios | 5 |
| 10 · Endurecimiento y despliegue | 8 |
| **Subtotal desarrollo restante** | **89** |
| 11 · Carga de contenido real (insumos del programa) | 2 |
| **Total del proyecto** | **≈151** |

**Cronograma:** manteniendo el ritmo de 1–2 h/día (≈10,5 h/semana), las 89 h restantes son **≈8,5 semanas**, es decir entrega alrededor de la **segunda semana de enero de 2027**. A 2 h/día sostenidas serían ≈6,5 semanas (finales de diciembre de 2026).

**Orden mínimo para tener algo mostrable antes:** fases 2 → 3 → 4 → 5 (46 h, ≈4,5 semanas) ya dan el sitio público navegable con el sistema visual propio. El admin y los portales llegan después sin rehacer nada.

---

## 10. Riesgos y decisiones abiertas

| Riesgo | Mitigación |
|---|---|
| Comunicaciones objeta el uso de la marca o el acento morado | Todo el color vive en tokens; un cambio de identidad son tres variables. Validar la paleta del programa antes de la Fase 11 |
| ~~Licencia comercial de Plus Jakarta Sans~~ | Cerrado: SIL Open Font License 1.1, permite uso comercial y autoalojamiento |
| Fotos y videos no llegan a tiempo | *Placeholders* desde la Fase 5; la Fase 11 es independiente del desarrollo |
| Datos personales de aspirantes (Ley 1581 de 2012) | Casilla de autorización de tratamiento de datos en el cuestionario, enlace a la política de la Universidad, cifrado en tránsito y en reposo, acceso a la tabla de inscripciones restringido a `ADMIN` |
| El alcance del "portal de estudiantes" crece | Queda escrito como v1 de novedades. Cualquier función académica es un proyecto aparte que requiere integración institucional |
| Costo de infraestructura | Planes gratuitos de Vercel, Railway, Cloudinary y Sentry alcanzan para este tráfico. El techo es el video; si crece, se pasa a Cloudflare R2 + Stream |

**Decisiones pendientes de confirmar con el programa:**

1. Acento de color de Ingeniería de Sistemas (propuesta: morado `#865cf0`).
2. Dominio (subdominio de `icesi.edu.co` o dominio propio del programa).
3. Correos de notificación de registros y inscripciones: **ya no bloquea el desarrollo**. Se
   editan en `/admin/ajustes` → "Avisos por correo" y arrancan vacíos; falta que el programa
   diga qué direcciones poner.
4. Si los estudiantes se cargan por lista o se invitan uno por uno.

---

## 11. Fuera de alcance de la v1 (siguiente iteración)

SSO con la cuenta institucional (Microsoft Entra ID) · versión en inglés · portal académico con integración a sistemas de la Universidad · analítica de embudo de inscripción · notificaciones *push* · firma de documentos de aspirantes · chat con asesor comercial.
