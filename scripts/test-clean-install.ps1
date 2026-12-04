param([string]$Source=(Split-Path -Parent $PSScriptRoot))
$ErrorActionPreference='Stop'
$temp=Join-Path ([IO.Path]::GetTempPath()) ('aray-clean-install-'+[guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Path $temp | Out-Null
try {
  $archive=Join-Path ([IO.Path]::GetTempPath()) ('aray-clean-install-'+[guid]::NewGuid().ToString('N')+'.tar')
  git -C $Source archive --format=tar --output=$archive HEAD
  tar -xf $archive -C $temp
  Remove-Item -LiteralPath $archive -Force
  & (Join-Path $temp 'scripts\install.ps1') -InstallDir $temp
  & (Join-Path $temp 'scripts\configure.ps1') -InstallDir $temp
  if(!(Test-Path (Join-Path $temp '.env'))){throw '.env was not generated'}
  & (Join-Path $temp 'scripts\start.ps1')
  Start-Sleep -Milliseconds 500
  & (Join-Path $temp 'scripts\stop.ps1')
  if(Test-Path (Join-Path $temp 'data\service.pid')){throw 'service PID was not cleaned'}
  Write-Host 'Clean Windows installation script test passed.'
} finally { Remove-Item -LiteralPath $temp -Recurse -Force -ErrorAction SilentlyContinue }
