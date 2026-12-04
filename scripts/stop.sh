#!/usr/bin/env bash
set -euo pipefail
repo="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"; pid_file="$repo/data/service.pid"; [[ -f "$pid_file" ]] || { echo 'No service PID registered.'; exit 0; }; pid="$(cat "$pid_file")"; if [[ -r "/proc/$pid/cmdline" ]] && tr '\0' ' ' < "/proc/$pid/cmdline" | grep -Fq "$repo/src/http.js"; then kill "$pid"; fi; rm -f "$pid_file"; echo 'Project service stopped.'
