# Deployment

Production runs on Cloudflare and Neon PostgreSQL. The API uses a Cloudflare Hyperdrive binding for pooled database access.

Public surfaces:

- Product site: `https://freightpilot.pages.dev`
- Operations console: `https://freightpilot-ops.pages.dev`
- API: `https://freightpilot-api.freightpilot.workers.dev`

## Automatic release flow

A push to `master` reruns CI. After the `release-gate` succeeds, `deploy-production`:

1. Applies pending Alembic migrations to Neon.
2. Builds both frontends with production API URLs.
3. Deploys the API Worker and waits for database/schema health.
4. Deploys the product site, operations console, product legacy redirect, and console legacy redirect.
5. Runs the production smoke workflow.

Pull requests run the same CI jobs without production credentials. Configure these in the GitHub `production` environment:

- `CLOUDFLARE_API_TOKEN`
- `CLOUDFLARE_ACCOUNT_ID`
- `PRODUCTION_DATABASE_URL`

The database URL used for migrations must not be persisted into later deployment steps.

## Manual deployment

The emergency all-in-one command is:

```bash
npm run cloudflare:deploy
```

Focused commands:

```bash
npm run cloudflare:deploy:web
npm run cloudflare:deploy:console
npm run cloudflare:deploy:redirects
npm run cloudflare:deploy:api
```

`cloudflare:deploy:redirects` deploys both managed legacy redirect Workers. The shorter `cloudflare:deploy:redirect` remains as a compatibility alias.

The API deployment stages `apps/platform-api` into the Worker project before deploying. Production API secrets are managed as Worker secrets:

```bash
npx wrangler secret put JWT_SECRET_KEY --config infra/cloudflare/freightpilot-api/wrangler.jsonc
npx wrangler secret put PROVIDER_KEY_ENCRYPTION_SECRET --config infra/cloudflare/freightpilot-api/wrangler.jsonc
npx wrangler secret put PLATFORM_ADMIN_EMAILS --config infra/cloudflare/freightpilot-api/wrangler.jsonc
```

## Database migrations

Check and apply migrations from the backend directory:

```bash
cd apps/platform-api
python -m alembic current
python -m alembic heads
python -m alembic upgrade head
```

Migration history is immutable. Schema fixes and legacy-table removals require a new forward migration with a reviewed recovery path.

For a credentialed emergency deployment that includes a migration, run `scripts/apply_production_migrations.ps1` before the API deployment.

## Smoke checks

`.github/workflows/production-smoke.yml` checks API health, schema revision, both Pages sites, CORS, security headers, public dispatch endpoints, and both legacy redirects. It runs after deployment, nightly, and on manual dispatch.

The root API `/health` response must report `status: ok`, `db: ok`, `schema: current`, and matching `revision` and `expected_revision` values.
