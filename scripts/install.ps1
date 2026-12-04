param([string]$InstallDir=(Split-Path -Parent $PSScriptRoot))
$ErrorActionPreference = 'Stop'
$repo = [IO.Path]::GetFullPath($InstallDir)
if(!(Test-Path -LiteralPath (Join-Path $repo 'package.json'))){throw "Diretório de instalação não contém um checkout Git: $repo"}
Set-Location $repo
if ((node --version) -notmatch '^v(2[4-9]|[3-9][0-9])\.') { throw 'Node.js 24 ou superior é necessário.' }
npm ci --no-audit --no-fund
npm run admin:build
New-Item -ItemType Directory -Force -Path (Join-Path $repo 'data'),(Join-Path $repo 'logs') | Out-Null
Write-Host 'Dependências instaladas. Configure .env manualmente a partir de .env.example.'
