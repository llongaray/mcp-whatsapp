$ErrorActionPreference = 'Stop'
$repo = Split-Path -Parent $PSScriptRoot
Set-Location $repo
Write-Host "Node: $(node --version)"
Write-Host "NPM: $(npm --version)"
git status --short --branch
if (Test-Path -LiteralPath '.env') { Write-Host '.env presente (conteúdo não exibido)' } else { Write-Host '.env ausente' }
npm run check
