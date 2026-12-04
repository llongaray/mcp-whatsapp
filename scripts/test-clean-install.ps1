param([string]$Source=(Split-Path -Parent $PSScriptRoot))
$ErrorActionPreference='Stop'
$temp=Join-Path ([IO.Path]::GetTempPath()) ('aray-clean-install-'+[guid]::NewGuid().ToString('N'))
$startedPid=$null
New-Item -ItemType Directory -Path $temp | Out-Null
try {
  $archive=Join-Path ([IO.Path]::GetTempPath()) ('aray-clean-install-'+[guid]::NewGuid().ToString('N')+'.tar')
  git -C $Source archive --format=tar --output=$archive HEAD
  tar -xf $archive -C $temp
  Remove-Item -LiteralPath $archive -Force
  & (Join-Path $temp 'scripts\install.ps1') -InstallDir $temp
  & (Join-Path $temp 'scripts\configure.ps1') -InstallDir $temp
  if(!(Test-Path (Join-Path $temp '.env'))){throw '.env was not generated'}
  $port=18766
  while(Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue){$port++}
  $envPath=Join-Path $temp '.env';$envText=Get-Content -LiteralPath $envPath -Raw;$envText=$envText.Replace('LOCAL_PORT=18765',"LOCAL_PORT=$port");[IO.File]::WriteAllText($envPath,$envText,(New-Object Text.UTF8Encoding($false)))
  & (Join-Path $temp 'scripts\start.ps1')
  Start-Sleep -Milliseconds 500
  $pidPath=Join-Path $temp 'data\service.pid';if(!(Test-Path $pidPath)){throw 'service PID was not created'}
  $startedPid=[int](Get-Content -LiteralPath $pidPath);if(!(Get-Process -Id $startedPid -ErrorAction SilentlyContinue)){throw 'service process did not remain running'}
  & (Join-Path $temp 'scripts\stop.ps1')
  if(Test-Path (Join-Path $temp 'data\service.pid')){throw 'service PID was not cleaned'}
  Write-Host 'Clean Windows installation script test passed.'
} finally {
  if($startedPid -and (Get-Process -Id $startedPid -ErrorAction SilentlyContinue)){
    & (Join-Path $temp 'scripts\stop.ps1') 2>$null
  }
  Remove-Item -LiteralPath $temp -Recurse -Force -ErrorAction SilentlyContinue
}
