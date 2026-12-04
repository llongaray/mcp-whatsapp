#!/usr/bin/env bash
set -euo pipefail
repo="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"; cd "$repo"; [[ -f .env ]] || { echo 'Run configure.sh first.' >&2; exit 1; }; mkdir -p data logs
pid_file="$repo/data/service.pid"; if [[ -f "$pid_file" ]] && kill -0 "$(cat "$pid_file")" 2>/dev/null; then echo 'Service already running.' >&2; exit 1; fi
nohup node --env-file="$repo/.env" "$repo/src/http.js" >logs/service.stdout.log 2>logs/service.stderr.log & echo $! > "$pid_file"; echo "Service started on loopback (PID $(cat "$pid_file"))."
