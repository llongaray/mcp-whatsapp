$ErrorActionPreference = 'Stop'
$repo = Split-Path -Parent $PSScriptRoot
$envPath = Join-Path $repo '.env'
if (Test-Path -LiteralPath $envPath) { throw '.env já existe; não será sobrescrito.' }
Copy-Item -LiteralPath (Join-Path $repo '.env.example') -Destination $envPath
Write-Host 'Arquivo .env criado como modelo. Preencha-o manualmente e mantenha ACL restrita ao usuário.'
