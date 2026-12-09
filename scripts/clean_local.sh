#!/usr/bin/env bash
set -euo pipefail

repo_root="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd -P)"
mode="${1:---dry-run}"

if [[ "$mode" != "--dry-run" && "$mode" != "--apply" ]]; then
  echo "usage: $0 [--dry-run|--apply]" >&2
  exit 2
fi

# Only reproducible build and test output belongs here. Local dependencies,
# evidence, database files, logs, and .artifacts are intentionally preserved.
targets=(
  "apps/ops-console/dist"
  "apps/product-web/.next"
  "apps/product-web/out"
  "apps/product-web/dist"
  "apps/platform-api/.pytest_cache"
  "apps/platform-api/.mypy_cache"
  "apps/platform-api/.ruff_cache"
  "apps/platform-api/.pytest-retest-temp"
  "apps/platform-api/.pytest-security-temp"
  "apps/platform-api/.venv-lockcheck"
  ".mypy_cache"
  ".ruff_cache"
  ".wrangler"
  "infra/cloudflare/freightpilot-api/.wrangler"
)

echo "Repository: $repo_root"
echo "Mode: $mode"

for relative_path in "${targets[@]}"; do
  target="$repo_root/$relative_path"
  case "$target" in
    "$repo_root"/*) ;;
    *)
      echo "Refusing path outside repository: $target" >&2
      exit 1
      ;;
  esac

  if [[ ! -e "$target" && ! -L "$target" ]]; then
    continue
  fi

  echo "$(du -sh -- "$target" 2>/dev/null | cut -f1)  $relative_path"
  if [[ "$mode" == "--apply" ]]; then
    rm -rf -- "$target"
  fi
done

if [[ "$mode" == "--dry-run" ]]; then
  echo "Dry run only. Re-run with --apply to remove the listed paths."
fi
