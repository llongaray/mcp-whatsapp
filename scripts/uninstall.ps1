$ErrorActionPreference = 'Stop'
$repo = Split-Path -Parent $PSScriptRoot
& (Join-Path $PSScriptRoot 'stop.ps1')
Remove-Item -LiteralPath (Join-Path $repo 'node_modules') -Recurse -Force -ErrorAction SilentlyContinue
Write-Host 'Dependências locais removidas. Código, lockfile, .env e data foram preservados.'
