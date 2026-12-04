$ErrorActionPreference = 'Stop'
$repo = Split-Path -Parent $PSScriptRoot
Set-Location $repo
if ((node --version) -notmatch '^v(2[4-9]|[3-9][0-9])\.') { throw 'Node.js 24 ou superior é necessário.' }
npm ci --no-audit --no-fund
Write-Host 'Dependências instaladas. Configure .env manualmente a partir de .env.example.'
