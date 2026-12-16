# FRC Learning Platform

Gamified learning platform for FIRST Robotics Competition teams (Software, Mechanical, Electronics, PR).
See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for architecture, decisions and phases.

## Requirements

- Node.js 24+ (the API runs TypeScript directly via Node's built-in type stripping)
- npm 11+ (install scripts are limited to the packages listed under `allowScripts` in `package.json`)
- PostgreSQL 15+

## Getting started

```bash
npm install
cp apps/api/.env.example apps/api/.env      # then adjust DATABASE_URL / TEST_DATABASE_URL
npm run db:deploy --workspace=@frc/api       # apply migrations
npm run content:import                       # import learning content from content/ (re-run after editing it)
npm run dev                                  # API on :3000, web on :5173 (proxies /api to the API)
```

Local PostgreSQL on Arch-based systems:

```bash
sudo pacman -S postgresql
sudo -iu postgres initdb -D /var/lib/postgres/data
sudo systemctl enable --now postgresql
sudo -iu postgres psql -c "CREATE ROLE frc WITH LOGIN CREATEDB PASSWORD 'frc_dev_password';"
sudo -iu postgres createdb -O frc frc_learn
```

The integration test database (`frc_learn_test`) is created and migrated automatically by the test run.

## Scripts

| Script | Description |
|--------|-------------|
| `npm run dev` | Start API and web dev servers |
| `npm run dev:api` / `npm run dev:web` | Start one of them |
| `npm run typecheck` | Type-check all workspaces |
| `npm run lint` | ESLint over the repository |
| `npm test` | Run all Vitest projects (integration tests need PostgreSQL) |
| `npm run test:unit` | Unit tests only, no database needed |
| `npm run test:integration` | API integration tests against `TEST_DATABASE_URL` |
| `npm run test:e2e` | Playwright E2E + axe accessibility scans; starts its own servers (ports 3100, 5174) and uses the `<TEST_DATABASE_URL>_e2e` database (or `E2E_DATABASE_URL`). First run: `npx playwright install chromium` |
| `npm run build` | Production build of the web app |
| `npm run admin:grant --workspace=@frc/api -- <username>` | Give a user the admin role (`admin:revoke` removes it) |
| `npm run db:migrate --workspace=@frc/api` | Create/apply a migration after editing `prisma/schema.prisma` |

## Deployment and CI

Production runs on one server with Docker Compose (`deploy/`: the app image, PostgreSQL, Caddy for HTTPS and nightly
backups): see [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) for the step-by-step server setup, the first admin, monitoring,
backups, restore and updates. GitHub Actions (`.github/workflows/ci.yml`) runs typecheck, lint, unit tests, the content
check, integration tests, Playwright E2E and a rehearsal of the whole production stack on every push.

## Workspaces

- `apps/web` – React + Vite frontend
- `apps/api` – Fastify backend
- `packages/shared` – code shared by web and api
- `content/` – learning content sources (from Phase 2; authored with the `frc-content-author` skill)
