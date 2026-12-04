param([switch]$Apply)
$ErrorActionPreference='Stop';$repo=[IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'));$node=(Get-Command node.exe -ErrorAction Stop).Source;$stdio=Join-Path $repo 'src\stdio.js';$envFile=Join-Path $repo '.env'
if(!(Test-Path -LiteralPath $envFile)){throw 'Configure .env no computador pessoal antes do registro.'}
Write-Host "Claude Code não está instalado neste ambiente. Configuração preparada: command=$node args=--env-file=$envFile,$stdio";if($Apply){throw 'Registro Claude não executado: cliente não disponível para validação.'}
