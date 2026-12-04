param([switch]$Apply,[string]$Name='aray-whatsapp')
$ErrorActionPreference='Stop';Write-Host "Será removido exclusivamente o servidor MCP '$Name' via codex mcp remove $Name";if($Apply){& codex mcp remove $Name;if($LASTEXITCODE -ne 0){throw "codex mcp remove falhou ($LASTEXITCODE)"}}
