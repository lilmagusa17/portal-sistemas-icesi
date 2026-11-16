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
