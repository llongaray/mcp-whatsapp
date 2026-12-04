# Aray WhatsApp MCP + Darius

Implementação local para Windows e Linux baseada em Baileys, SQLite, MCP SDK,
Bearer Token local, AES-256-GCM e DPAPI no Windows. Não usa a API oficial da
Meta e não expõe portas na internet.

## Modos independentes

- **WhatsApp MCP Server**: transporte STDIO para Codex CLI, Claude Code e
  outros clientes MCP locais. O transporte HTTP opcional escuta somente em
  `127.0.0.1` e exige `LOCAL_TOKEN`.
- **Darius Autonomous Agent**: recebe mensagens privadas que contenham a
  palavra `Darius` como palavra isolada, mantém sessões independentes por
  contato por 30 minutos por padrão e responde através do mesmo socket Baileys.

As duas modalidades compartilham uma única instância e uma única sessão do
WhatsApp. Mensagens sem ativação não são enviadas a provedores de IA. Grupos,
canais, status, broadcasts e mensagens próprias são ignorados.

## Instalação

No Windows:

```powershell
./scripts/install.ps1
./scripts/configure.ps1
```

`configure.ps1` gera `SESSION_KEY`, `LOCAL_TOKEN` e `ADMIN_BOOTSTRAP_SECRET` com
RNG criptográfico sem exibir os valores. Gere valores independentes para `SESSION_KEY` e
`LOCAL_TOKEN` com `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`.
`ALLOWED_NUMBERS` controla os envios solicitados via MCP; o Darius usa a
autorização explícita da ativação privada e não exige cadastro prévio.

Inicie com `./scripts/start.ps1` ou diretamente com `npm start`. Para o STDIO,
use `npm run stdio` em uma entrada MCP local com caminho absoluto. Os templates
de configuração para Codex CLI e Claude Code estão em `docs/CLIENTES-MCP.md`;
eles não são aplicados neste notebook.

## Provedores

O provedor ChatGPT Web permanece bloqueado. A investigação do repositório
`codex-chatgpt-web` identificou automação não oficial de navegador autenticado,
armazenamento de sessão e dependência da interface Web. Ele não foi incorporado,
e o projeto não lê cookies, perfis, tokens ou sessões do navegador. Uma
alternativa futura deverá usar uma API oficial/autorizada, com autenticação
explícita no computador pessoal.

O fallback Codex CLI usa `codex exec` em modo efêmero, sandbox somente leitura,
sem configuração MCP herdada e em diretório temporário. O identificador do
modelo é configurado por `DARIUS_CODEX_MODEL`; não há um nome presumido para
GPT-5.6 Luna. Se nenhum provedor estiver configurado, o Darius permanece sem
responder automaticamente.

## Segurança

O painel administrativo local é servido em `/admin/` pelo mesmo processo e não
usa o token MCP no navegador. Na primeira abertura, informe o segredo temporário
gerado pelo instalador e crie/ confirme uma senha local;
armazenada cifrada no SQLite; as sessões seguintes usam cookie HttpOnly,
SameSite=Strict, CSRF e expiração. Em HTTP loopback o cookie não recebe
`Secure`, pois não há TLS; Host e Origin continuam restritos ao loopback.

O painel apresenta estado real do WhatsApp, Darius, provedores, MCP, conversas,
prompts e auditoria. O Codex continua bloqueado para terceiros sem validação
técnica de isolamento. Operações destrutivas, como desvincular a conta, exigem
confirmação explícita.

Credenciais, chaves Baileys, mensagens e sessões Darius são cifradas no SQLite.
No Windows, DPAPI de usuário adiciona uma camada de proteção; no Linux a
abstração usa AES-256-GCM com `SESSION_KEY`. O Darius não possui ferramentas,
acesso a arquivos, terminal ou contexto de outros contatos. O conteúdo recebido
é delimitado como dado não confiável para reduzir prompt injection.

## Operação

Use `start.ps1`, `stop.ps1`, `restart.ps1`, `update.ps1`, `diagnose.ps1` e
`uninstall.ps1`. A inicialização automática após login pode ser preparada com
o script documentado em `docs/WINDOWS.md`, mas não é habilitada neste notebook.
Não existe modo de exposição pública nesta arquitetura.

## Testes

```powershell
npm ci
npm run check
npm test
npm audit --omit=dev --audit-level=high
```

Todos os testes usam sockets Baileys simulados, provedores falsos e dados
sintéticos. Pareamento, reconexão e mensagens reais exigem homologação posterior
em computador pessoal com conta de teste.
