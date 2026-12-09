# Scripts

| Script | Purpose |
| --- | --- |
| `apply_production_migrations.ps1` | Apply Alembic migrations with production credentials |
| `db_backup.ps1`, `db_backup.sh` | Back up PostgreSQL |
| `db_restore.ps1`, `db_restore.sh` | Restore PostgreSQL |
| `neon_restore_drill.ps1` | Exercise and verify a Neon restore |
| `setup_neon_production.ps1` | Prepare the Neon production database |
| `rotate_and_deploy.ps1` | Rotate supported secrets and deploy the API |
| `verify_production_funnel.py` | Exercise the public signup and activation path |
| `build_pitch_deck_pptx.py` | Regenerate the EAII pitch deck |
| `clean_local.sh` | Preview or remove only reproducible build and test output |

Run database and deployment scripts only against the intended environment. Review their parameters and required environment variables before execution. The generated pitch deck belongs under `docs/submissions/eaii/` and is not part of the application deployment.
