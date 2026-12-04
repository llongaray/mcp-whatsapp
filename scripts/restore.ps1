param([Parameter(Mandatory=$true)][string]$Input,[Parameter(Mandatory=$true)][string]$Password,[switch]$IncludeWhatsAppAuth)
$ErrorActionPreference='Stop'
if(!(Test-Path -LiteralPath $Input -PathType Leaf)){throw 'Arquivo de backup não encontrado.'}
if($Password.Length -lt 12){throw 'A senha portátil deve possuir ao menos 12 caracteres.'}
if($IncludeWhatsAppAuth){Write-Warning 'A restauração de autenticação WhatsApp substitui a sessão local e exige confirmação explícita no painel.'}
Write-Host 'A restauração é executada pelo painel local para garantir CSRF, backup de segurança, rollback e confirmação explícita.'
throw 'Use Configurações > Restaurar no painel local.'
