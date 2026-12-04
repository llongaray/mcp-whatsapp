param(
  [string]$Output = (Join-Path (Split-Path -Parent $PSScriptRoot) '..\mcp-whatsapp-develop-reconstruction-audit.bundle')
)
$ErrorActionPreference = 'Stop'
$repo = Resolve-Path (Join-Path $PSScriptRoot '..')
$target = [IO.Path]::GetFullPath($Output)
Write-Host "Criando bundle Git versionado em $target"
git -C $repo bundle create $target develop/reconstruction-audit
git -C $repo bundle verify $target
Write-Host 'Bundle validado. Ele contém apenas objetos Git versionados.'
