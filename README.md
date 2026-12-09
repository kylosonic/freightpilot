# FreightPilot

FreightPilot is a logistics workspace for small and mid-sized transport teams. It combines route planning, shipment and inventory data, dispatch execution, delivery proof, cash reconciliation, alerts, and billing in one system.

## Repository map

| Path | Responsibility |
| --- | --- |
| `apps/platform-api` | FastAPI, SQLAlchemy, Alembic, tenant security, and backend tests |
| `apps/ops-console` | React/Vite operations console for planners, dispatchers, and administrators |
| `apps/product-web` | Next.js product site, docs, launch flow, and company signup |
| `apps/desktop` | Electron launcher and onboarding |
| `infra/cloudflare/freightpilot-api` | Cloudflare Python Worker and Durable Object router |
| `infra/cloudflare/freightpilot` | Product-site legacy redirect Worker |
| `infra/cloudflare/freightpilot-ops` | Operations-console legacy redirect Worker |
| `docs` | Architecture, behavior specifications, design records, operations, and submission archives |
| `scripts` | Deployment, database, release, and content utilities |

## Start here

| I want to... | Read or run |
| --- | --- |
| Understand the application boundaries | [Architecture and code map](docs/architecture.md) |
| Understand the product scope | [System purpose](docs/system-purpose.md) |
| Run the full stack locally | [Local development](docs/development.md) |
| Configure secrets and environment variables | [Configuration](docs/configuration.md) |
| Understand tests and CI gates | [Release gates](docs/release-gates.md) |
| Deploy or inspect production | [Deployment](docs/deployment.md) |
| Review feature behavior | [Behavior specifications](docs/behaviors/) |
| Review architecture decisions | [Architecture decision records](docs/adr/) |
| Find the EAII pitch/submission archive | [EAII submission structure](docs/submissions/eaii/SUBMISSION-STRUCTURE.md) |
| Review the 2026-12 repository cleanup audit | [Cleanup audit and handoff prompt](docs/audit/repository-cleanup-2026-12-09.md) |

## Quick start

Requirements: Docker with Compose, or Node.js 22+ and Python 3.12 for individual applications.

```bash
cp .env.example .env
```

Edit `.env` and replace `POSTGRES_PASSWORD`, `JWT_SECRET_KEY`, and `PROVIDER_KEY_ENCRYPTION_SECRET` with distinct local values. Set `APP_ENV=development` for the local demo, then start the stack:

```bash
docker compose up --build
```

Services:

- Operations console: `http://localhost`
- Product site: `http://localhost:8081`
- API: `http://localhost:8000`
- API documentation: `http://localhost:8000/docs`

See [Local Development](docs/development.md) for application-specific setup and commands.

## Verification

The main local frontend gate is:

```bash
npm run check:frontend
```

Production builds and bundle checks:

```bash
npm run build
npm run check:bundle:web
```

Backend:

```bash
cd apps/platform-api
.venv/bin/pytest -q --timeout=120 --timeout-method=thread -n 4
.venv/bin/ruff check app tests --select E9,F63,F7,F82
```

Compose:

```bash
docker compose config --quiet
```

The complete release contract is in [Release Gates](docs/release-gates.md).

## Important conventions

- Each frontend installs independently from its own lockfile; the root intentionally has no workspace lockfile.
- The root npm scripts are convenience entry points, not an npm workspace.
- Alembic history is immutable. Add new migrations instead of editing applied revisions.
- Never commit local `.env` files, database dumps, provider keys, Cloudflare credentials, or worker secrets.
- Behavioral changes need tests and should be reflected in `docs/behaviors/` when the user-visible contract changes.
