#!/usr/bin/env bash
set -euo pipefail
repo="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"; cd "$repo"; git diff --quiet || { echo 'Local changes exist; review before update.' >&2; exit 1; }; git pull --ff-only; npm ci --no-audit --no-fund; npm run admin:build
