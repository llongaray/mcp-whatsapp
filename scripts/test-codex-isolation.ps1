param([Parameter(Mandatory=$true)][string]$DedicatedHome)
$ErrorActionPreference='Stop'
if(!(Test-Path -LiteralPath $DedicatedHome -PathType Container)){throw 'CODEX_HOME dedicado não encontrado.'}
Write-Host 'Teste adversarial preparatório: execute este script sob a identidade dedicada e forneça fixtures protegidas fora do diretório permitido.'
Write-Host 'A aprovação exige falha de leitura de arquivos protegidos, falha de execução arbitrária, ausência de MCPs do proprietário e ausência de SESSION_KEY/LOCAL_TOKEN.'
