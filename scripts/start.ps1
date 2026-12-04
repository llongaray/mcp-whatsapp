$ErrorActionPreference = 'Stop'
$repo = Split-Path -Parent $PSScriptRoot
Set-Location $repo
if (-not (Test-Path -LiteralPath (Join-Path $repo '.env'))) { throw 'Execute configure.ps1 antes.' }
Start-Process -FilePath 'node.exe' -ArgumentList '--env-file=.env','src/http.js' -WorkingDirectory $repo -WindowStyle Hidden
Write-Host 'MCP iniciado em segundo plano no loopback.'
