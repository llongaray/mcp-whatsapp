#!/usr/bin/env bash
set -euo pipefail
repo="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
command -v node >/dev/null || { echo 'Node.js 24+ is required.' >&2; exit 1; }
node -e 'const major=Number(process.versions.node.split(".")[0]); if(major<24)process.exit(1)'
cd "$repo"
npm ci --no-audit --no-fund
npm run admin:build
mkdir -p "$repo/data" "$repo/logs"
echo 'Dependencies installed and panel built. Run scripts/configure.sh next.'
