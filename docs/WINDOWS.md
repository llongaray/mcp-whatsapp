# Operação no Windows

Os scripts PowerShell não dependem de WSL, Docker ou serviço externo. Para
preparar início após login, execute manualmente no computador pessoal:

```powershell
$repo = 'C:\Users\SEU_USUARIO\mcp-whatsapp'
$action = New-ScheduledTaskAction -Execute 'powershell.exe' -Argument "-NoProfile -WindowStyle Hidden -File `"$repo\scripts\start.ps1`""
$trigger = New-ScheduledTaskTrigger -AtLogOn
Register-ScheduledTask -TaskName 'Aray WhatsApp MCP' -Action $action -Trigger $trigger -Description 'Inicia o MCP local após login'
```

O registro da tarefa não é executado neste notebook. A remoção deve ser feita
com `Unregister-ScheduledTask -TaskName 'Aray WhatsApp MCP'` no computador
pessoal. A tarefa opera com o usuário atual e não requer elevação administrativa.
