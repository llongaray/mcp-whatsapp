$ErrorActionPreference = 'Stop'
$repo = Split-Path -Parent $PSScriptRoot
Set-Location $repo
if (-not (Test-Path -LiteralPath (Join-Path $repo '.env'))) { throw 'Execute configure.ps1 antes.' }
$pidPath=Join-Path $repo 'data\service.pid';if(Test-Path $pidPath){$old=[int](Get-Content $pidPath);if(Get-Process -Id $old -ErrorAction SilentlyContinue){throw "Serviço já está em execução (PID $old)."};Remove-Item -LiteralPath $pidPath -Force}
$envPath=[IO.Path]::GetFullPath((Join-Path $repo '.env'));$entryPath=[IO.Path]::GetFullPath((Join-Path $repo 'src\http.js'))
$process=Start-Process -FilePath 'node.exe' -ArgumentList "--env-file=$envPath",$entryPath -WorkingDirectory $repo -WindowStyle Hidden -PassThru
Set-Content -LiteralPath $pidPath -Value $process.Id -Encoding ascii
Write-Host 'MCP iniciado em segundo plano no loopback.'
