# Local Development

This repository contains four independently installed applications. Use the application matching the surface you are changing.

## Requirements

- Docker with Compose for the full local stack.
- Python 3.12 for backend work outside Docker.
- Node.js 22 or newer for the web and desktop applications.

## Full stack with Docker

Create a local environment file and replace the required secrets:

```bash
cp .env.example .env
python -c "import secrets; print(secrets.token_urlsafe(48))"
```

Set distinct generated values for `POSTGRES_PASSWORD`, `JWT_SECRET_KEY`, and `PROVIDER_KEY_ENCRYPTION_SECRET`. For local use, set `APP_ENV=development`.

```bash
docker compose up --build
```

Default addresses:

- Operations console: `http://localhost`
- Product site: `http://localhost:8081`
- API: `http://localhost:8000`
- API documentation: `http://localhost:8000/docs`
- PostgreSQL: `127.0.0.1:5432`

Check readiness:

```bash
curl --fail http://localhost:8000/health
```

A healthy response reports `status: ok`, `db: ok`, and `schema: current`.

Stop the stack with:

```bash
docker compose down
```

## Run applications separately

Install each frontend from its own lockfile:

```bash
npm --prefix apps/ops-console ci
npm --prefix apps/product-web ci
npm --prefix apps/desktop ci
```

Start the operations console and product site in separate terminals:

```bash
npm --prefix apps/ops-console run dev
npm --prefix apps/product-web run dev
```

- Operations console: `http://localhost:5173`
- Product site: `http://localhost:5174`

Run the desktop shell and verify its Electron runtime:

```bash
npm --prefix apps/desktop run start
npm --prefix apps/desktop run doctor
```

## Backend outside Docker

```bash
cd apps/platform-api
python -m venv .venv
source .venv/bin/activate
python -m pip install -e ".[dev]"
cp .env.example .env
python -m alembic upgrade head
python scripts/seed_data.py
uvicorn app.main:app --reload --port 8000
```

Set `DATABASE_URL` in `apps/platform-api/.env` before running migrations. The database must be PostgreSQL outside tests. Alembic is the only schema path.

## Verification

Root frontend gate:

```bash
npm run check:frontend
```

Backend gate:

```bash
cd apps/platform-api
.venv/bin/pytest -q --timeout=120 --timeout-method=thread -n 4
.venv/bin/ruff check app tests --select E9,F63,F7,F82
```

Production builds and bundle budget:

```bash
npm run build
npm run check:bundle:web
```

Compose validation:

```bash
docker compose config --quiet
```

See [release-gates.md](release-gates.md) for the exact CI jobs and deployment requirements.
