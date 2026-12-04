# Auditoria técnica

## Estado atual

O serviço usa Baileys para WhatsApp Web convencional ou Business, SQLite com
AES-256-GCM, MCP SDK, Bearer Token e os transportes STDIO e Streamable HTTP.
Os testes usam somente sockets e dados sintéticos; não há conexão real, QR
escaneado ou envio de mensagens nesta auditoria.

## Segurança e sessões

- A lista `ALLOWED_NUMBERS` bloqueia por padrão leitura e envio.
- O SQLite cifra credenciais, chaves e conteúdo de mensagens.
- No Windows, `src/protection.js` adiciona DPAPI no escopo do usuário atual.
- No Linux, a abstração mantém AES-256-GCM e exige `SESSION_KEY`.
- O gateway remoto não expõe pareamento nem controles administrativos.
- Envios idênticos concorrentes são coalescidos durante a operação em voo.

## Instalação e operação

No Windows, use `scripts/install.ps1`, `scripts/configure.ps1`, `scripts/start.ps1`,
`scripts/stop.ps1`, `scripts/restart.ps1`, `scripts/update.ps1` e
`scripts/diagnose.ps1`. `uninstall.ps1` remove somente `node_modules`; não
remove código, lockfile, `.env` ou dados.

O túnel Cloudflare e o domínio `mcp-zap.aray.com.br` permanecem apenas como
integração futura documentada. Nenhum túnel, serviço global ou conta real é
configurado.

## Limitações que exigem homologação

Ainda é necessária validação manual em computador pessoal com uma conta de
teste: pareamento QR, restauração após reinício, `restartRequired`, expiração ou
corrupção de credenciais, mídia, reconexão prolongada e ACL do diretório de
dados. A suíte local não prova compatibilidade com WhatsApp real.
