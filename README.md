# mcp-whatsapp — ARAY WhatsApp MCP

MCP para Codex e futuramente Claude. Reconstrução independente do WhatsApp-Codex: cliente WhatsApp Web não oficial (Baileys), sem Meta Cloud API. Risco de incompatibilidade e restrições da conta; não automatizar disparos em massa. Não é integração oficial.

## Arquitetura
- Node.js 24+, SQLite nativo e AES-256-GCM para credenciais, chaves e conteúdo das mensagens; metadados (JID, ID, horário) permanecem em claro.
- Serviço persistente HTTP em 127.0.0.1:18765/mcp; ponte STDIO para Codex; QR local com token; gateway remoto separado em 127.0.0.1:8765/mcp (opt-in).
- 15 ferramentas locais, 8 remotas. O gateway remoto não expõe QR, pareamento ou controles de sessão.
- Allowlist explícita de números E.164 sem +: vazia bloqueia envio e armazenamento de mensagens. Sem envio autônomo, sem leitura de grupos, sem download de anexos recebidos. Só registros recebidos pelo serviço enquanto conectado.
- Sessão anterior não é importada automaticamente. Não rode dois clientes com a mesma sessão.

## Instalação no Windows
Clone, instale Node 24, execute npm install e copie .env.example para .env. Gere três segredos independentes executando três vezes:
```powershell
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```
Preencha SESSION_KEY, LOCAL_TOKEN e REMOTE_TOKEN; configure ALLOWED_NUMBERS. Mantenha .env e data sob ACL restrita ao seu usuário Windows e faça backup seguro da chave separadamente. Não publique QR, tokens, logs ou banco. Esta versão usa AES com chave no .env, não DPAPI: migrar para DPAPI antes de exposição permanente.
```powershell
npm install
npm test
npm start
```
Configure o MCP STDIO global em ~/.codex/config.toml, usando caminhos absolutos:
```toml
[mcp_servers.aray-whatsapp]
command = "node"
args = ["--env-file=E:/ARAY-Tools/mcp-whatsapp/.env", "E:/ARAY-Tools/mcp-whatsapp/src/stdio.js"]
cwd = "E:/ARAY-Tools/mcp-whatsapp"
```
Com o serviço iniciado, chame whatsapp_connect e whatsapp_qrcode. Escaneie no WhatsApp Business em dispositivos conectados, depois whatsapp_wait_connection. Reiniciar o serviço e conectar novamente deve restaurar sessão. Não use o QR em ambientes públicos. O endpoint /pair exige Authorization: Bearer LOCAL_TOKEN e devolve PNG (não é página aberta).

## Remote (futuro, desabilitado por padrão)
Após revisão de segurança: REMOTE_ENABLED=true, configure Cloudflare Tunnel apontando exclusivamente para http://127.0.0.1:8765, nunca para 18765. Exponha somente /mcp em mcp-zap.aray.com.br e aplique Cloudflare Access conforme compatibilidade do cliente. Não exponha portas no roteador. O cliente precisa conseguir fornecer o header Authorization: Bearer REMOTE_TOKEN. Não é OAuth; compatibilidade com ChatGPT/Claude remoto ainda não validada. Rotacione tokens se necessário.

## CI
GitHub Actions roda instalação, checagem sintática, testes de SQLite, política, socket simulado e descoberta MCP HTTP em Ubuntu e Windows. Nenhum QR real, token, número real ou conexão de WhatsApp é usado. Sem lockfile inicial: gerar e revisar package-lock.json, trocar para npm ci e fixar dependências transitivas antes da release.

## Ferramentas
whatsapp_status, whatsapp_connect, whatsapp_qrcode, whatsapp_wait_connection, whatsapp_send_message, whatsapp_send_file, whatsapp_send_image, whatsapp_send_audio, whatsapp_read_messages, whatsapp_list_contacts, whatsapp_disconnect, whatsapp_reconnect, whatsapp_agent_status, whatsapp_agent_pause, whatsapp_agent_resume.

## Limitações e revisão
Base 0.1.0; ainda precisa de validação real de pareamento, restartRequired, mensagens e mídia em aparelho de teste, testes STDIO end-to-end, reconexão e corrupção de credenciais, proteção contra duplicação de envios, retenção do histórico, ACL/DPAPI e instalação como serviço Windows. Não é cópia exata do projeto local antigo; o Named Pipe foi substituído por HTTP loopback autenticado para simplificar os dois transportes. Não habilite o túnel sem revisão.
