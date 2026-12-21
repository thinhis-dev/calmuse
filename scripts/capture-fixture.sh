#!/usr/bin/env bash
# Dumps one region of the open recon page and saves it as a sanitized fixture.
#
# Usage: scripts/capture-fixture.sh <fixture-name> '<JS expression that returns an Element>'
# Example: scripts/capture-fixture.sh stories 'document.querySelector("[role=region][aria-label=Stories]")'
#
# Needs a running agent-browser recon session (see docs/selector-recon.md). Read-only:
# it only reads outerHTML. Review every fixture by hand before committing it.
set -euo pipefail

name="${1:?fixture name}"
expr="${2:?JS expression returning an Element}"
root="$(cd "$(dirname "$0")/.." && pwd)"
out="$root/tests/fixtures/$name.html"
export AGENT_BROWSER_SESSION="${AGENT_BROWSER_SESSION:-calmuse-recon}"

raw="$(agent-browser eval "(() => { const el = ($expr); if (!el) throw new Error('no element'); return el.outerHTML; })()")"
mkdir -p "$root/tests/fixtures"
printf '%s' "$raw" | node "$root/scripts/sanitize-fixture.ts" > "$out"
echo "Saved tests/fixtures/$name.html ($(wc -c < "$out") bytes)"
