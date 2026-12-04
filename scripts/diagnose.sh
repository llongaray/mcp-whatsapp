#!/usr/bin/env bash
set -euo pipefail
repo="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"; echo "Install directory: $repo"; node --version; npm --version; [[ -f "$repo/.env" ]] && echo '.env: present (content hidden)' || echo '.env: absent'; [[ -f "$repo/data/whatsapp.sqlite" ]] && echo 'SQLite: present' || echo 'SQLite: absent'; [[ -f "$repo/data/service.pid" ]] && echo "PID: $(cat "$repo/data/service.pid")" || echo 'PID: absent'
