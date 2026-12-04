param([Parameter(Mandatory=$true)][string]$DedicatedHome,[Parameter(Mandatory=$true)][string]$DedicatedUser)
$ErrorActionPreference='Stop'
Write-Host "Preparação declarativa para $DedicatedUser em $DedicatedHome. Nenhuma conta, ACL ou tarefa é criada automaticamente neste ambiente."
Write-Host 'No computador pessoal: crie uma identidade sem privilégios, aplique ACL exclusiva ao diretório dedicado, remova MCPs herdados e valide com test-codex-isolation.ps1.'
