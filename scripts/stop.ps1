$ErrorActionPreference = 'Stop'
if(Test-Path (Join-Path $PSScriptRoot '..\data\service.pid')){$pidPath=Join-Path $PSScriptRoot '..\data\service.pid';$target=[int](Get-Content $pidPath);$process=Get-CimInstance Win32_Process -Filter "ProcessId = $target" -ErrorAction SilentlyContinue;if($process -and $process.Name -eq 'node.exe' -and $process.CommandLine -like "*mcp-whatsapp*src/http.js*"){Stop-Process -Id $target -ErrorAction SilentlyContinue};Remove-Item -LiteralPath $pidPath -Force -ErrorAction SilentlyContinue}
Write-Host 'Processos do MCP encerrados.'
