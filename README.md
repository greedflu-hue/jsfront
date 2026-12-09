# JSW Monitoring Platform

Frontend for JSW's monitoring platform — dashboards and reports for live sales, KOL management, content, and campaigns.

> **Taking over this project?** Start with [docs/handover.md](docs/handover.md) (Thai) — setup, every page and its API, intentional decisions, open work, and Figma. Working with Claude Code? It reads [CLAUDE.md](CLAUDE.md) automatically.

## Tech stack

- [React 19](https://react.dev/) + [TypeScript](https://www.typescriptlang.org/)
- [TanStack Start](https://tanstack.com/start) (SPA mode — static shell + client bundle, no runtime server) on top of Vite
- [TanStack Router](https://tanstack.com/router), [Query](https://tanstack.com/query), [Table](https://tanstack.com/table), [Form](https://tanstack.com/form)
- [Tailwind CSS](https://tailwindcss.com/) v4 + [shadcn](https://ui.shadcn.com/) + [Base UI](https://base-ui.com/)
- [Zod](https://zod.dev/) for schema validation
- [Oxlint](https://oxc.rs/docs/guide/usage/linter) for linting

## Getting started

```bash
pnpm install
cp .env.example .env   # fill in the values — see docs/handover.md §2
pnpm dev               # http://localhost:5175 (fixed port — the OAuth redirect URI depends on it)
```

Needs the `jsw-sales-ops/core` backend (port 4000) and the Django auth backend (port 8000) running.

## Scripts

| Command | Description |
| --- | --- |
| `pnpm dev` / `pnpm start` | Start the dev server |
| `pnpm build` | Type-check (`tsc -b`) and build for production (client bundle + prerendered static shell) |
| `pnpm preview` | Preview the production build locally |
| `pnpm lint` | Run Oxlint |

## Project structure

Feature-sliced layout:

```
src/
├── app/         # App shell, routes (TanStack Router, file-based), layout in routes/__root.tsx
├── pages/       # Route-level pages (dashboard, daily-sales, kol-management, ...)
├── widgets/     # Composite UI blocks (sidebar, topbar, kpi-summary-row, live-dashboard, ...)
└── shared/      # api clients, lib (hooks, auth, formatting), ui components
```

## Auth

Authentication uses PKCE OAuth against a Django backend, with session validation and sign-out wired end-to-end (`src/shared/lib/auth/`).
