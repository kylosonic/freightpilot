"""Repository wiring checks that are easy to break during cleanup."""

from __future__ import annotations

import json
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[3]


def test_both_legacy_redirect_workers_are_managed_by_one_deploy_target() -> None:
    package = json.loads((REPO_ROOT / 'package.json').read_text(encoding='utf-8'))
    scripts = package['scripts']

    assert 'infra/cloudflare/freightpilot/wrangler.jsonc' in scripts['cloudflare:deploy:redirect:web']
    assert 'infra/cloudflare/freightpilot-ops/wrangler.jsonc' in scripts['cloudflare:deploy:redirect:console']
    assert 'cloudflare:deploy:redirect:web' in scripts['cloudflare:deploy:redirects']
    assert 'cloudflare:deploy:redirect:console' in scripts['cloudflare:deploy:redirects']

    workflow = (REPO_ROOT / '.github/workflows/ci.yml').read_text(encoding='utf-8')
    assert 'npm run cloudflare:deploy:redirects' in workflow


def test_submission_material_stays_separate_from_engineering_docs() -> None:
    assert (REPO_ROOT / 'docs/submissions/eaii/SUBMISSION-STRUCTURE.md').is_file()
    assert not (REPO_ROOT / 'docs/eaii').exists()


def test_pitch_page_keeps_compatibility_redirects_without_duplicate_decks() -> None:
    pitch_page = REPO_ROOT / 'docs/submissions/eaii/pitch-page'
    config = json.loads((pitch_page / 'vercel.json').read_text(encoding='utf-8'))
    redirects = {row['source']: row['destination'] for row in config['redirects']}

    assert redirects['/deck/deck.pdf'] == '/deck.pdf'
    assert redirects['/deck/deck.pptx'] == '/deck.pptx'
    assert (pitch_page / 'deck.pdf').is_file()
    assert (pitch_page / 'deck.pptx').is_file()
    assert not (pitch_page / 'deck/deck.pdf').exists()
    assert not (pitch_page / 'deck/deck.pptx').exists()
