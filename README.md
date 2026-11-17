# Plataforma Ingeniería de Sistemas — Universidad Icesi

Plataforma de información del programa de Ingeniería de Sistemas: sitio público,
portal de aspirantes, portal de estudiantes y panel administrativo de contenido.

El plan completo (fases, alcance, modelo de datos, sistema visual) está en
[PLAN-DESARROLLO.md](PLAN-DESARROLLO.md).

## Stack

| Capa | Tecnología |
|---|---|
| Frontend | Next.js 15 (App Router) · React 19 · TypeScript · Tailwind CSS v4 |
| Backend | NestJS 11 · REST `/api/v1` · Swagger |
| Base de datos | PostgreSQL 16 · Prisma 6 |
| Autenticación | JWT en cookies `httpOnly` · argon2id |
| Monorepo | pnpm workspaces |

## Estructura

```
apps/web        Next.js  — sitio público, portales y panel admin
apps/api        NestJS   — API REST
packages/ui     Design system Icesi (tokens, tipografía, componentes)
packages/types  Esquemas Zod y tipos compartidos
```

## Requisitos

- Node.js >= 22.14.0
- pnpm 10
- Docker (para PostgreSQL en local)

## Arranque

```bash
pnpm install
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env.local
pnpm db:up          # levanta PostgreSQL en Docker
pnpm db:migrate     # aplica migraciones
pnpm db:seed        # carga datos placeholder
pnpm dev            # web en :3000, api en :3001
```

| Servicio | URL |
|---|---|
| Web | http://localhost:3000 |
| API | http://localhost:3001/api/v1 |
| Swagger | http://localhost:3001/docs |

## Scripts

| Comando | Qué hace |
|---|---|
| `pnpm dev` | Levanta web y API en paralelo |
| `pnpm build` | Compila paquetes y aplicaciones |
| `pnpm lint` | ESLint en todo el workspace |
| `pnpm typecheck` | `tsc --noEmit` en todo el workspace |
| `pnpm format` | Prettier |
| `pnpm db:up` / `db:down` | PostgreSQL en Docker |
| `pnpm db:migrate` | Migraciones de Prisma |
| `pnpm db:seed` | Datos de ejemplo |
| `pnpm db:studio` | Prisma Studio |
| `pnpm --filter @plataforma/ui contraste` | Verifica el contraste WCAG de la paleta |

## Sistema visual

Los tokens salen del Manual de identidad Icesi 2026-2 y viven en
`packages/ui/estilos/tokens.css`. La página interna `/design-system` muestra paleta,
escala tipográfica, componentes e iconos.

Reglas que el código hace cumplir:

- El amarillo y el verde solo se usan como fondo con texto negro; nunca como color de texto.
- El morado se permite en titulares (texto grande), no en cuerpo de texto.
- Los iconos son de trazo, con esquinas angulares y terminaciones rectas.
- El texto se alinea a la izquierda y la tipografía es Plus Jakarta Sans.

`pnpm --filter @plataforma/ui contraste` verifica estas combinaciones y corre en CI.

## Autenticación y roles

| Rol | Puede |
|---|---|
| `ADMIN` | Todo: contenido, usuarios, configuración |
| `EDITOR` | Contenido, eventos, galerías, novedades |
| `ESTUDIANTE` | Portal interno y su perfil |
| `ASPIRANTE` | Su inscripción y los eventos en que se registró |

- Contraseñas con argon2id; token de acceso JWT de 15 min y refresco rotatorio, ambos en
  cookies `httpOnly`.
- El guardia JWT es global: todo endpoint exige sesión salvo los marcados `@Publico()`.
- El registro público siempre crea un `ASPIRANTE`. Las cuentas con permisos se crean por
  invitación desde el panel y la contraseña la define quien recibe la invitación.
- Sin `RESEND_API_KEY`, los correos de verificación, recuperación e invitación se escriben en
  el log del servidor con su enlace.

El administrador inicial lo crea el seed con `SEED_ADMIN_EMAIL` y `SEED_ADMIN_PASSWORD`
(ver `apps/api/.env.example`). Cambia esa contraseña después del primer ingreso.

Prueba de humo de los flujos (requiere la API corriendo y el seed cargado):

```bash
bash apps/api/scripts/probar-auth.sh
```
