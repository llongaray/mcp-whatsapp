$ErrorActionPreference = 'Stop'
$pidPath=Join-Path $PSScriptRoot '..\data\service.pid'
if(Test-Path -LiteralPath $pidPath){
  $target=[int](Get-Content -LiteralPath $pidPath)
  $entryPath=[IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..\src\http.js'))
  $process=Get-CimInstance Win32_Process -Filter "ProcessId = $target" -ErrorAction SilentlyContinue
  $isProjectProcess=$process -and $process.Name -eq 'node.exe' -and $process.CommandLine -and $process.CommandLine.IndexOf($entryPath,[StringComparison]::OrdinalIgnoreCase) -ge 0
  if($isProjectProcess){Stop-Process -Id $target -ErrorAction SilentlyContinue}
  Remove-Item -LiteralPath $pidPath -Force -ErrorAction SilentlyContinue
}
Write-Host 'Processos do MCP encerrados.'
