# Tilbo

A shared shopping list and offer search for the family.

- One shared list per group, with notes, who added an item and when
- Search this week's offers from Danish shops
- See where the items on the list are cheapest

Status: phase 1 (auth and groups) in progress. The API has accounts, groups, invitations and the shopping list; the web app has sign up and log in. Offer search is not built yet. See [docs/plan.md](docs/plan.md).

## Stack

Node 24, TypeScript, Fastify, Drizzle, React, Vite, TanStack Query. pnpm monorepo. The database is PGlite for now.

Planned: PostgreSQL, TanStack Router, Zustand, Tailwind, shadcn/ui, and Docker Compose with Caddy on DigitalOcean.

## Run locally

Needs Node 24.15 or a later 24.x (see `.nvmrc`, e.g. via `fnm`) and pnpm via `corepack enable pnpm`.

```bash
pnpm install
cp .env.example .env   # then set JWT_SECRET, e.g. openssl rand -base64 48
pnpm dev
```

- Web: http://localhost:5173
- API: http://localhost:3000/api/health

Check everything: `pnpm typecheck && pnpm test && pnpm build`.

## Folders

```
apps/api        backend
apps/web        frontend
packages/shared shared types
docs/           plan and decisions
```
