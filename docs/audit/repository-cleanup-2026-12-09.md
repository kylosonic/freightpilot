# FreightPilot Repository Audit and Cleanup Prompt

Use the following prompt to hand the cleanup to a coding agent.

---

You are working in the `supply-chain-logistics-platform` repository. Perform a behavior-preserving cleanup that makes the repository easier to navigate, removes demonstrably dead or legacy code, de-duplicates mixed responsibilities, and reduces local/generated bloat. Do not add product features and do not redesign the UI.

## Mission

Leave the repository smaller, clearer, and easier to navigate while preserving every supported runtime behavior, API contract, deployment path, database migration, security control, and test guarantee. Prefer a series of small, reversible changes over a broad directory rewrite.

The intended end state is:

- A new contributor can identify the four applications, their entry points, test commands, deployment targets, and ownership boundaries within a few minutes.
- Dead code is removed only after consumer, test, public-contract, deployment, and database checks.
- Repeated helpers and service functions have one obvious home.
- Local output, caches, imported tool state, and presentation artifacts no longer obscure the application source tree.
- CI, local commands, deployment scripts, and README instructions describe the same reality.
- The existing test suites and production builds remain green.

## Baseline Audit

The repository was audited on 2026-12-09. Preserve and improve this baseline:

- `apps/platform-api`: 308 tracked files, about 2.6 MB.
- `apps/ops-console`: 147 tracked files, about 1.1 MB.
- `apps/product-web`: 72 tracked files, about 632 KB.
- `apps/desktop`: 14 tracked files, about 112 KB.
- `infra/cloudflare`: 12 tracked files, about 188 KB.
- `docs`: 55 tracked files, about 7.9 MB; `docs/eaii` alone is about 42 MB on disk.
- The working directory is about 8.1 GB. This is mainly ignored local state: `.artifacts` about 4.3 GB, root `.venv` about 865 MB, application `node_modules`, `.next`, `.venv-lockcheck`, Worker virtual environments, and build output.
- Git contains 629 tracked files. There are about 80,000 lines of source, tests, configuration, and locks.
- The only untracked non-ignored path at audit time was the broken symlink `.dsh-import`.
- `.env` and `.artifacts/cloudflare-api-secret.json` exist locally and are ignored. Never print, copy, commit, or inspect their secret values. Do not delete either without explicit user approval. If the artifact contains a real Cloudflare credential, recommend rotation and removal.

Baseline verification already passed:

- Backend: `563 passed, 1 skipped` with the CI command.
- Operations console: `187 passed`.
- Product web: `82 passed`.
- Desktop: `13 passed`.
- Ruff correctness gate and focused mypy gate pass.
- Cloudflare Worker sources compile.
- Ops console and Product web production builds pass.
- Product-web bundle budget passes for all eleven routes.
- `docker compose config --quiet` passes.

## Current Architecture

Treat these as application boundaries unless a stronger reason emerges:

- `apps/platform-api`: FastAPI, SQLAlchemy, Alembic, backend tests.
- `apps/ops-console`: React/Vite operations console.
- `apps/product-web`: Next.js static product and launch site.
- `apps/desktop`: Electron wrapper and onboarding.
- `infra/cloudflare/freightpilot-api`: Worker wrapper and Durable Object routing around the staged backend.
- `infra/cloudflare/freightpilot-ops`: currently managed operations-console redirect Worker.
- `infra/cloudflare/freightpilot`: product redirect Worker that exists but is not referenced by the current deployment script.
- `.github/workflows`: release gates, deployment, and production smoke.
- `docs`: architecture, behavior specifications, design records, ADRs, marketing/research, and EAII pitch material.

Do not flatten these boundaries or rebrand the project. The public product is FreightPilot; some package names still use `supply-chain-*`. Rename packages only if the user explicitly requests it, because package names can affect imports, lockfiles, deployment metadata, and local caches.

## Confirmed or Strong Cleanup Candidates

Validate each item before deleting it. If validation is inconclusive, keep the code and record it as deferred instead of guessing.

### 1. Confirmed orphaned backend helper

- `apps/platform-api/app/api/deps.py` defines `get_db_session`, but no tracked application or test file imports it.
- Safe action: remove the module if a fresh grep and test run confirm zero consumers.

### 2. Test-only activation facade

- `apps/platform-api/app/services/activation/banner.py` exposes `activation_banner_payload`.
- Production code does not call it. It wraps `activation_state_read` and is referenced only by `test_activation_banner_shared.py` through the lazy `activation/__init__.py` export map.
- Safe action: either remove the facade and retarget the test to `activation_state_read`, or move the assertion to the API/state layer. Do not create another wrapper that only serves tests.

### 3. Orphaned metered-event ORM model

- `apps/platform-api/app/models/metered_event.py` defines `MeteredEvent`, and the model registry mentions it, but no application query uses it.
- The `metered_events` table still exists in history through migrations `0010` and `0012`; current usage metering uses `organization_usage_counters` instead.
- Do not edit historical migrations.
- If product/data ownership confirms the old table is obsolete, remove the ORM/registry entry and add a new reviewed Alembic migration that drops the table with a tested downgrade path. If there is any uncertainty about retained production data, leave the table/model alone and record the issue as deferred.

### 4. Test-only frontend utility in production services

- `apps/ops-console/src/services/contrastRatio.ts` is not reachable from the application entry point and is used only by its colocated test.
- Safe action: move the implementation into a test utility/test file or inline it in the test. Production `src/services` should contain runtime service code only.

### 5. Over-exported frontend symbols

- `queueKey` in `components/driver-mobile/driverStorage.ts` is exported but used only inside that module.
- Several exported types are unused according to a current source graph. Recheck with Knip or the TypeScript compiler before removing them; do not remove an intentionally exported public/domain type merely because it is only consumed as part of a barrel.

### 6. Duplicate frontend service functions

- Provider-key functions exist in both `billingApi.ts` and `logisticsApi.ts`.
- Driver roster functions exist in both `dispatchApi.ts` and `logisticsApi.ts`.
- Current consumers use both copies in different pages. Choose one domain boundary, update imports, and preserve request payloads and response types.
- Good target: provider operations in `billingApi.ts` or a dedicated `providersApi.ts`, and fleet/driver operations in one fleet/driver service. Avoid creating a generic `apiHelpers.ts` dumping ground.
- `logisticsApi.ts` mixes routes, weather, shipments, ingestion, alerts, planning, drivers, cash, providers, invoices, and feedback. Split it only where the split creates an obvious domain/service owner and can be verified mechanically. A reasonable direction is separate services for shipments, alerts, planning, ingestion, fleet/cash, and providers.

### 7. Repeated backend helpers

- `_as_utc` appears in several modules with four distinct bodies and different fallback semantics.
- `limit` is duplicated identically in auth and team endpoints.
- `_as_date`, `_dominant_factor`, repository listing helpers, and whitespace validators also repeat.
- Extract a shared helper only when semantics are demonstrably identical. Preserve None/fallback behavior; do not force subtly different timezone logic into one function.

### 8. Cloudflare redirect deployment mismatch

- `infra/cloudflare/freightpilot/src/redirect.js` is the product-site legacy redirect Worker.
- `infra/cloudflare/freightpilot-ops/src/redirect.js` is the operations-console legacy redirect Worker.
- `package.json` deploys only the operations-console redirect.
- Production smoke tests both legacy Worker addresses, and README says redirect Workers are deployed.
- Decide and implement one consistent outcome:
  1. Preferred: manage both redirects through explicit scripts and CI, for example `cloudflare:deploy:redirects`, so the existing smoke expectations match what the repository deploys.
  2. If the product redirect is intentionally retired, remove its smoke checks and documentation only after confirming it is no longer required operationally.
- Do not simply delete the unreferenced product Worker while leaving production smoke tests that require it.

### 9. Documentation and presentation bloat

- Core docs are already useful: `README.md`, `docs/architecture.md`, `docs/system-purpose.md`, ADRs, behavior specs, design records, release gates, and the security audit.
- Historical competition/pitch material is mixed into `docs` under `docs/eaii`.
- Three copies of the same PDF and three copies of the same PPTX are tracked.
- Keep one canonical deck source and generate deployment copies only when the hosted pitch page requires exact filenames.
- Move historical or external-submission material into a clearly named area such as `docs/archive/eaii` or a top-level `submissions/eaii`, but update every referenced URL/path. Preserve small poster/thumbnail assets that the live pitch site actually references.

### 10. Local and generated weight

- Do not commit build environments or output.
- Safe generated locations include application `node_modules`, `.next`, `out`, `dist`, `.venv`, `.venv-lockcheck`, Worker `.venv*`, `.pytest_cache`, `.mypy_cache`, `.ruff_cache`, `.wrangler`, and reproducible build/log output.
- `.artifacts` is not uniformly disposable: it contains logs, local databases, screenshots, evidence, and a suspicious secret file. Clean it only with a dry-run, an explicit allowlist of regenerable files, and user approval for anything that looks like evidence or credentials.
- `.dsh-import` is a broken untracked symlink. Add it or a general imported-tool-state pattern to `.gitignore`; remove the link only if the user confirms it is unnecessary.
- Consider ignoring `supabase/.temp/` if the empty legacy Supabase scaffolding is not an active deployment path.
- A root `node_modules` exists even though the root package declares no dependencies. Confirm nothing local depends on it before removing it.
- Add a repeatable `scripts/clean_local.sh` with dry-run by default or documented `--apply` behavior if that improves safety. It must never traverse the home directory or use an unresolved broad path.

### 11. Configuration/documentation drift

- README currently combines quick start, architecture, configuration, testing, migration, and deployment.
- Root `.env.example`, backend `.env.example`, Compose defaults, Worker environment forwarding, and `Settings` contain overlapping but drifting key sets.
- README hardcodes the current migration head in several places.
- Documentation describes more than one redirect Worker while the deployment script manages one.
- Create a single configuration matrix or link to one source-of-truth document. Keep secret placeholders usable and never add real values. Ensure every documented deploy script actually exists and does what its name says.

## Candidate Classification Rules

Before deleting or moving anything, classify it as one of:

- **Dead in production and unowned anywhere**: remove with a regression check.
- **Test-only utility**: move under a test namespace or inline in the test.
- **Legacy but externally reachable**: retain until an external contract/deprecation plan exists.
- **Historical migration**: always retain; make schema changes in a new migration.
- **Generated locally**: remove only after confirming it is reproducible and not user evidence.
- **Generated/tracked but required by deployment naming**: retain one canonical source and generate copies.
- **Unused in current UI but part of public API**: retain unless there is an explicit API deprecation decision.
- **Unused model with persisted data**: retain until a data-retention decision and migration exist.
- **Deployment/runtime asset not found by import analysis**: retain until Cloudflare, Next.js App Router, Vite, service worker, or Electron entry-point analysis proves otherwise.

Never treat “not imported by TypeScript/Python” as sufficient evidence by itself. Dynamic imports, route files, PWA assets, Worker bindings, Alembic discovery, and public API endpoints routinely appear unused to simple graph scanners.

## Execution Plan

### Phase 0: Establish a reversible baseline

1. Confirm a clean worktree or explicitly preserve unrelated user changes. At audit time only `.dsh-import` was untracked.
2. Create a dedicated `codex/repo-cleanup` branch.
3. Record the baseline commands and counts above.
4. Do not modify lockfiles or dependencies unless required by a specific cleanup and justified in the PR.

### Phase 1: Stop future noise and reclaim safe local space

1. Improve ignore rules for imported tool state and remaining generated directories.
2. Produce a dry-run inventory of local cache/build directories and their sizes.
3. Remove only reproducible generated output after the dry-run review.
4. Protect `.env`, `.artifacts/cloudflare-api-secret.json`, databases, logs that may be evidence, and user-created media.
5. Do not commit any removal of ignored local state as an application change.

### Phase 2: Build an evidence inventory

1. Map application entry points and imports for backend, ops console, product web, desktop, and Worker wrapper.
2. Produce an API route inventory with consumers, tests, and external-contract notes.
3. Run static analyzers such as Ruff, Knip, TypeScript, Vulture, and the existing test suites. Treat their results as candidates, not verdicts.
4. Identify exports that are used only within their defining file and remove the unnecessary `export` keyword before deleting functionality.
5. Record deferred candidates with a reason instead of silently leaving ambiguous code.

### Phase 3: Remove confirmed orphans

1. Remove `api/deps.py` if still unimported.
2. Resolve the activation banner facade without weakening the shared-state assertion.
3. Resolve `MeteredEvent` only with database/data-ownership evidence. Use a new migration if the table is dropped.
4. Move the contrast utility out of production services.
5. Remove genuinely unused exported types and parameters, but preserve API request/response shapes and compatibility fields.
6. Run focused tests after each removal. Do not batch unrelated risky deletions into one commit.

### Phase 4: Consolidate duplication

1. Pick one service owner for provider keys and one for driver roster/cash operations.
2. Update all imports and tests; verify request payloads remain identical.
3. Extract only identical backend helpers. Leave intentionally nuanced timezone/input helpers colocated until semantics are unified.
4. Do not introduce generic utility modules for one-off helpers.
5. Keep public API routes stable during frontend cleanups.

### Phase 5: Improve navigation with minimal moves

1. Rewrite the root README as a concise landing page: what the product is, four app map, quick local start, test commands, and links to deeper docs.
2. Split detailed material into clear docs such as `docs/development.md`, `docs/configuration.md`, and `docs/deployment.md` if the root README remains too dense.
3. Expand `docs/architecture.md` into or pair it with a “where do I change X?” map covering routes, domain types, API clients, models, services, tests, and deployment files.
4. Group pitch/submission material away from core engineering docs.
5. Split mixed `scripts/` files by intent only if references can be updated reliably: for example database, deployment, and content/release utilities.
6. Split `logisticsApi.ts` by domain only after duplicate functions are removed and all imports are enumerated.
7. Preserve app directory names unless a rename provides a clear navigation win and all Docker, CI, npm, Worker, and documentation references are updated atomically.

### Phase 6: Make deployment truth consistent

1. Resolve the product redirect Worker mismatch.
2. Ensure root npm scripts, CI deployment, production smoke, and README describe exactly the same URL/Worker set.
3. Keep the current Cloudflare Pages project names and public URLs.
4. Do not alter Hyperdrive, Durable Object migrations, secret names, or the current Alembic head as part of general cleanup.
5. If documentation keeps a migration head, add a test or generation step that prevents it from drifting, or link to `alembic heads` rather than repeating it.

### Phase 7: Final verification

Run all relevant checks from the repository root or the exact CI working directories:

```bash
git diff --check
npm run check:frontend
npm run build
npm run check:bundle:web
docker compose config --quiet
```

Backend and Worker gates:

```bash
cd apps/platform-api
.venv/bin/pytest -q --timeout=120 --timeout-method=thread -n 4
.venv/bin/ruff check app tests --select E9,F63,F7,F82
.venv/bin/mypy --follow-imports=skip \
  app/db/custom_types.py \
  app/services/security.py \
  app/services/activation/ingest.py \
  app/services/activation/state.py \
  app/services/activation/freecap.py \
  app/services/billing/receipts/queue.py \
  app/services/cash_ledger.py \
  app/services/forecasting.py \
  app/services/metering.py \
  app/services/rerouting.py
cd ../..
python -m py_compile \
  infra/cloudflare/freightpilot-api/src/entry.py \
  infra/cloudflare/freightpilot-api/src/worker_app.py
```

If Docker/PostgreSQL is available, also run the Compose stack, apply migrations, and execute the PostgreSQL-backed regression tests from CI. If deployment scripts changed, validate both redirect Workers and explain any check that requires production credentials.

## Guardrails

- Do not edit or squash existing Alembic migrations.
- Do not drop a persisted table, column, or endpoint without data/consumer evidence and a rollback plan.
- Do not change public URLs, Cloudflare project names, Durable Object class names, Hyperdrive bindings, or production environment variables during a navigation-only cleanup.
- Do not remove tests merely to make the suite pass.
- Do not remove `.env`, local databases, evidence logs, or secret-looking artifacts without explicit approval.
- Do not run recursive deletion against the home directory, repository root, or unresolved variables.
- Do not perform unrelated dependency upgrades, framework rewrites, UI redesigns, or rebranding.
- Do not move files with a broad shell loop until every reference type has been searched: imports, tests, HTML, CSS, Docker, npm, CI, Markdown, Wrangler, Vercel, and runtime strings.
- Keep each commit focused and reversible.

## Acceptance Criteria

- All baseline tests and builds pass, with no reduction in test coverage or deleted behavioral assertions.
- `git diff --check` is clean and no new generated files are tracked.
- `api/deps.py` is gone, or a concrete consumer is documented.
- The activation banner facade is either gone or justified as a production abstraction.
- `MeteredEvent` is either removed with a reviewed migration or explicitly documented as retained legacy data.
- Provider/driver service duplication is eliminated or each copy has a documented distinct purpose.
- Production-only service folders no longer contain test-only utilities.
- The root README is a reliable navigation entry point and every command it lists works.
- Core engineering docs, historical research, and submission/pitch material have clear separate homes.
- Local cleanup reclaims space from reproducible output without deleting protected user/evidence data.
- Redirect deployment scripts, CI, smoke tests, and README agree.
- The final report states: files removed/moved, tracked bytes or LOC reduced, local disk reclaimed, behavior tests run, unresolved candidates, and any item intentionally deferred.

## Final Deliverable

Return a concise cleanup report plus the implementation. The report should list the final directory map, the evidence used for each deletion, verification results, and any remaining ambiguity. Prefer a draft pull request unless the user explicitly asks you to merge or deploy.

## Execution Outcome

The initial cleanup pass was implemented on branch `codex/repo-cleanup` on 2026-12-09:

- Removed the unused backend dependency helper and the test-only activation banner facade.
- Moved the contrast-ratio helper into its test, narrowed unnecessary exports, and split fleet/cash and provider API clients from the mixed logistics/billing services.
- Moved EAII submission material to `docs/submissions/eaii`, removed duplicate nested deck binaries in favor of compatibility redirects, and updated references.
- Added focused local development, configuration, and deployment guides; reduced the root README to a navigation and quick-start page.
- Made the deployment workflow manage both legacy redirect Workers and added a repository contract test for that wiring.
- Added a dry-run-first local cleanup script with a narrow allowlist for reproducible build and test output.
- Retained the historical `metered_events` table and ORM model pending a product/data-retention decision. Dropping persisted data was intentionally outside this cleanup pass.
- Retained `.artifacts`, `.env`, local databases, evidence logs, and secret-looking local files. These require explicit user approval and, for credentials, rotation.
