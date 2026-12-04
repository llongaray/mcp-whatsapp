$ErrorActionPreference = 'Stop'
$repo = Split-Path -Parent $PSScriptRoot
Set-Location $repo
if ((git status --porcelain)) { throw 'Há alterações locais; atualize/revise manualmente antes de continuar.' }
git pull --ff-only
npm ci --no-audit --no-fund
