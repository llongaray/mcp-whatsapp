param([switch]$Apply,[string]$Name='aray-whatsapp')
$ErrorActionPreference='Stop';$repo=[IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'));$node=(Get-Command node.exe -ErrorAction Stop).Source;$stdio=Join-Path $repo 'src\stdio.js';$envFile=Join-Path $repo '.env'
if(!(Test-Path -LiteralPath $envFile)){throw 'Configure .env no computador pessoal antes do registro.'}
Write-Host "Comando validado: codex mcp add $Name -- $node --env-file=$envFile $stdio"
if($Apply){& codex mcp add $Name -- $node "--env-file=$envFile" $stdio;if($LASTEXITCODE -ne 0){throw "codex mcp add falhou ($LASTEXITCODE). Nenhuma configuração existente foi removida."};& codex mcp get $Name}
