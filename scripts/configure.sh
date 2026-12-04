#!/usr/bin/env bash
set -euo pipefail
repo="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"; env_file="$repo/.env"
if [[ -e "$env_file" ]]; then echo '.env already exists; refusing to overwrite.' >&2; exit 1; fi
openssl_bin="$(command -v openssl || true)"; if [[ -n "$openssl_bin" ]]; then rand(){ "$openssl_bin" rand -hex 32; }; else rand(){ node -e 'console.log(require("node:crypto").randomBytes(32).toString("hex"))'; }; fi
sed -e "s/GENERATE_SESSION_KEY/$(rand)/" -e "s/GENERATE_LOCAL_TOKEN/$(rand)/" -e "s/GENERATE_A_ONE_TIME_SECRET/$(rand)/" "$repo/.env.example" > "$env_file"
chmod 600 "$env_file"; echo 'Local .env created with hidden random secrets.'
