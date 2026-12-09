# Configuration

Environment examples are colocated with the application that reads them:

- Root Compose: `.env.example`
- Backend: `apps/platform-api/.env.example`
- Operations console: `apps/ops-console/.env.example`
- Product site: `apps/product-web/.env.example`

Never commit real secrets. Production rejects missing secrets, known placeholders, and incomplete collection-account settings.

## Backend

The primary backend settings are:

- `DATABASE_URL`: PostgreSQL connection used outside the Cloudflare Worker. The deployed Worker uses its Hyperdrive binding.
- `JWT_SECRET_KEY`: signs login and driver/tracking tokens.
- `PROVIDER_KEY_ENCRYPTION_SECRET`: encrypts stored provider API keys.
- `PROVIDER_KEY_ENCRYPTION_PREVIOUS_SECRET`: temporary key used during a staged rotation.
- `PLATFORM_ADMIN_EMAILS`: comma-separated platform-review allowlist.
- `PLATFORM_ADMIN_BOOTSTRAP_ENABLED`: local-demo shortcut; keep false in production.
- `CONSOLE_URL`: public operations-console origin used in invitation, tracking, and driver links.
- `PROOF_ORG_QUOTA_BYTES`: delivery-proof storage limit per workspace.
- `RECEIPT_EXTRACTION_MODE`: receipt extraction adapter (`real` or `zero_confidence` outside development/test).
- `SMTP_*`: invitation email delivery.
- `SMS_GATEWAY_*`: escalation SMS delivery.

The backend application reads `apps/platform-api/.env.example`; Compose forwards only the variables listed in `docker-compose.yml`.

## Operations console

- `VITE_API_BASE_URL`: platform API root, including `/api/v1`.
- `VITE_SIGNUP_URL`: public company-signup URL.

## Product site

- `NEXT_PUBLIC_PLATFORM_API_URL`
- `NEXT_PUBLIC_APP_CONSOLE_URL`
- `NEXT_PUBLIC_CONTACT_EMAIL`
- `NEXT_PUBLIC_CONTACT_FORM_ENDPOINT`
- `NEXT_PUBLIC_DOCS_URL`
- `NEXT_PUBLIC_DESKTOP_DOWNLOAD_URL`
- `NEXT_PUBLIC_SITE_URL`

## Provider-key rotation

Stored provider keys use `MultiFernet`, so rotation does not invalidate existing encrypted rows.

1. Copy the current value to `PROVIDER_KEY_ENCRYPTION_PREVIOUS_SECRET` and deploy.
2. Generate and deploy a new `PROVIDER_KEY_ENCRYPTION_SECRET` while the previous value remains configured.
3. Run provider-key tests to verify both old and new ciphertext remain readable.
4. Keep the previous secret until a reviewed data migration re-encrypts every stored key.

`scripts/rotate_and_deploy.ps1` does not re-encrypt provider keys, and the repository does not yet include an automated re-encryption command.
