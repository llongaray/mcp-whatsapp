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
- O serviço local não expõe pareamento nem controles administrativos a clientes
  sem autenticação.
- Envios idênticos concorrentes são coalescidos durante a operação em voo.

## Instalação e operação

No Windows, use `scripts/install.ps1`, `scripts/configure.ps1`, `scripts/start.ps1`,
`scripts/stop.ps1`, `scripts/restart.ps1`, `scripts/update.ps1` e
`scripts/diagnose.ps1`. `uninstall.ps1` remove somente `node_modules`; não
remove código, lockfile, `.env` ou dados.

Nenhum serviço externo, conta real ou publicação de porta é configurado.

## Limitações que exigem homologação

Ainda é necessária validação manual em computador pessoal com uma conta de
teste: pareamento QR, restauração após reinício, `restartRequired`, expiração ou
corrupção de credenciais, mídia, reconexão prolongada e ACL do diretório de
dados. A suíte local não prova compatibilidade com WhatsApp real.

## Auditoria do codex-chatgpt-web

O repositório público analisado está sob licença MIT e declara compatibilidade
com Windows, streaming, MCP e modelos Web dependentes da conta. A arquitetura
usa automação Electron/Playwright do ChatGPT, uma sessão autenticada do
navegador, um daemon local e, no modo completo, um conector/túnel de saída.
Também informa que o estado do navegador e credenciais de túnel são sensíveis.

Conclusão: a integração direta não foi incorporada. Ela exigiria autenticação
de uma conta real, depende de mudanças da interface Web, amplia a superfície de
segredos e conflita com a exigência desta aplicação de operar sem sessão de
navegador e sem serviços adicionais. O projeto possui apenas um adaptador de
comando opt-in (`CHATGPT_WEB_COMMAND`), que não lê cookies, tokens ou perfis.

O Codex CLI local foi identificado como versão `0.173.0`. A CLI expõe
`codex exec`, `--model`, `--sandbox` e `--ephemeral`, mas não fornece na ajuda
um identificador verificável para `GPT-5.6 Luna`; por isso o modelo é uma
configuração explícita (`DARIUS_CODEX_MODEL`) e não um valor presumido.
