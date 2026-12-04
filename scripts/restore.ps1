param([Parameter(Mandatory=$true)][string]$Input,[string]$BaseUrl='http://127.0.0.1:18765',[switch]$IncludeWhatsAppAuth)
$ErrorActionPreference='Stop'
if(!(Test-Path -LiteralPath $Input -PathType Leaf)){throw 'Arquivo de backup não encontrado.'}
$secure=Read-Host 'Senha administrativa/backup' -AsSecureString
$ptr=[Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
try{$password=[Runtime.InteropServices.Marshal]::PtrToStringBSTR($ptr)}finally{[Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ptr)}
if($password.Length -lt 12){throw 'A senha deve possuir ao menos 12 caracteres.'}
if($IncludeWhatsAppAuth -and ((Read-Host 'Digite RESTAURAR-WHATSAPP para confirmar') -ne 'RESTAURAR-WHATSAPP')){throw 'Confirmação da autenticação WhatsApp não fornecida.'}
$backup=Get-Content -LiteralPath $Input -Raw|ConvertFrom-Json
$session=New-Object Microsoft.PowerShell.Commands.WebRequestSession
$login=Invoke-WebRequest -Method Post -Uri "$BaseUrl/admin/api/auth/login" -WebSession $session -ContentType 'application/json' -Body (@{password=$password}|ConvertTo-Json -Compress)
$csrf=($login.Content|ConvertFrom-Json).csrf
$headers=@{'X-CSRF-Token'=$csrf}
$body=@{password=$password;backup=$backup;confirm=$true;confirmWhatsAppAuth=[bool]$IncludeWhatsAppAuth}
if($IncludeWhatsAppAuth){Write-Warning 'A sessão WhatsApp será substituída conforme o conteúdo selecionado.'}
Invoke-WebRequest -Method Put -Uri "$BaseUrl/admin/api/backup" -WebSession $session -Headers $headers -ContentType 'application/json' -Body ($body|ConvertTo-Json -Depth 20 -Compress)|Out-Null
Write-Host 'Restauração concluída; o serviço criou backup de segurança antes da substituição.'
