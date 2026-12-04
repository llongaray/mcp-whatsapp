param([Parameter(Mandatory=$true)][string]$Output,[Parameter(Mandatory=$true)][string]$Password,[string]$BaseUrl='http://127.0.0.1:18765')
$ErrorActionPreference='Stop'
if($Password.Length -lt 12){throw 'A senha portátil deve possuir ao menos 12 caracteres.'}
Write-Host 'Este script requer uma sessão administrativa já autenticada no painel; para uso automatizado, utilize o endpoint somente com cookie HttpOnly obtido pelo administrador.'
throw 'Por segurança, a exportação automatizada sem sessão administrativa não é habilitada. Use Configurações > Backup no painel local.'
