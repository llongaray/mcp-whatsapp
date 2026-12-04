param([Parameter(Mandatory=$true)][string]$Output,[string]$BaseUrl='http://127.0.0.1:18765')
$ErrorActionPreference='Stop'
$secure=Read-Host 'Senha administrativa/backup' -AsSecureString
$ptr=[Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
try{$password=[Runtime.InteropServices.Marshal]::PtrToStringBSTR($ptr)}finally{[Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ptr)}
if($password.Length -lt 12){throw 'A senha deve possuir ao menos 12 caracteres.'}
$session=New-Object Microsoft.PowerShell.Commands.WebRequestSession
$login=Invoke-WebRequest -Method Post -Uri "$BaseUrl/admin/api/auth/login" -WebSession $session -ContentType 'application/json' -Body (@{password=$password}|ConvertTo-Json -Compress)
$csrf=($login.Content|ConvertFrom-Json).csrf
$headers=@{'X-CSRF-Token'=$csrf}
$selection=@{settings=$true;prompts=$true;sessions=$true;messages=$true;blockedContacts=$true;providers=$true;whatsappAuth=$false}
$response=Invoke-WebRequest -Method Post -Uri "$BaseUrl/admin/api/backup" -WebSession $session -Headers $headers -ContentType 'application/json' -Body (@{password=$password;selection=$selection}|ConvertTo-Json -Compress)
[IO.File]::WriteAllText([IO.Path]::GetFullPath($Output),$response.Content,(New-Object Text.UTF8Encoding($false)))
Write-Host "Backup criado em $([IO.Path]::GetFullPath($Output))"
