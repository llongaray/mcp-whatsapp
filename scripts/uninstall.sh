#!/usr/bin/env bash
set -euo pipefail
repo="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"; "$repo/scripts/stop.sh"; rm -rf "$repo/node_modules"; echo 'Dependencies removed; source, .env and data were preserved.'
