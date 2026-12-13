#!/usr/bin/env bash
# SPDX-License-Identifier: AGPL-3.0-or-later
# Copyright (c) 2026 Sricharan Suresh (github.com/verycareful)

# Every check the site must pass, in order, stopping at the first failure.
# Prints the version label first, so a captured run shows which tree it tested.
# Usage: tools/gates.sh [--no-e2e]
#   --no-e2e  skips the Playwright specs, for a machine with no browser.
# KERNSITE_CONTENT=fixtures builds from tools/content/fixtures/ instead of GitHub.

set -euo pipefail
cd "$(dirname "$0")/.."

run_e2e=1
[[ "${1:-}" == "--no-e2e" ]] && run_e2e=0

echo "== label $(cat VERSION)"

gate() {
    echo "== gate: $1"
    shift
    "$@"
}

gate "python tests" bash -c 'for t in tools/test_*.py; do python3 -I "$t"; done'
gate "licence headers" python3 -I tools/check_headers.py
gate "no em dashes or double hyphens" python3 -I tools/check_prose.py
gate "content" node tools/content/fetch.ts
gate "types" npm run --silent typecheck
gate "lint" npm run --silent lint
gate "format" npm run --silent format:check
gate "build" npm run --silent build
gate "internal links" node tools/check_links.ts dist
gate "unit tests" env KERNSITE_REQUIRE_DIST=1 npx vitest run
if [[ $run_e2e -eq 1 ]]; then
    gate "browser tests" npx playwright test
else
    echo "== gate: browser tests skipped (--no-e2e)"
fi
echo "== all gates passed"
