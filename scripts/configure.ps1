param([string]$InstallDir=(Split-Path -Parent $PSScriptRoot))
$ErrorActionPreference = 'Stop'
$repo = [IO.Path]::GetFullPath($InstallDir)
$envPath = Join-Path $repo '.env'
if (Test-Path -LiteralPath $envPath) { throw '.env já existe; não será sobrescrito.' }
Copy-Item -LiteralPath (Join-Path $repo '.env.example') -Destination $envPath
$bytes=New-Object byte[] 32;$rng=[Security.Cryptography.RandomNumberGenerator]::Create();$rng.GetBytes($bytes);$sessionKey=([BitConverter]::ToString($bytes)-replace '-','').ToLowerInvariant();$rng.GetBytes($bytes);$localToken=([BitConverter]::ToString($bytes)-replace '-','').ToLowerInvariant();$rng.GetBytes($bytes);$bootstrap=([BitConverter]::ToString($bytes)-replace '-','').ToLowerInvariant();$content=Get-Content -LiteralPath $envPath -Raw;$content=$content.Replace('GENERATE_SESSION_KEY',$sessionKey).Replace('GENERATE_LOCAL_TOKEN',$localToken).Replace('GENERATE_A_ONE_TIME_SECRET',$bootstrap);[IO.File]::WriteAllText($envPath,$content,(New-Object Text.UTF8Encoding($false)))
Write-Host 'Arquivo .env criado como modelo. Preencha-o manualmente e mantenha ACL restrita ao usuário.'
