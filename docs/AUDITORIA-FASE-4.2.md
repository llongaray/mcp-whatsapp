# Auditoria técnica da Fase 4.2

## Resultado

O serviço permanece restrito a `127.0.0.1`/`localhost`. A administração usa sessão em cookie `HttpOnly`, `SameSite=Strict`, CSRF em memória e autenticação separada do Bearer Token MCP. Como o serviço local usa HTTP, o atributo `Secure` não é aplicado; em computador pessoal com TLS local ele deve ser habilitado.

O bootstrap exige `ADMIN_BOOTSTRAP_SECRET`, é de uso único porque a senha cifrada passa a existir no SQLite, e a senha é armazenada somente como derivação scrypt com salt. O segredo não deve ser impresso em logs.

## Matriz resumida

| Área | Estado | Evidência/limitação |
|---|---|---|
| Backup AES-256-GCM portátil | TESTADA COM MOCK | `test/phase42.test.js`; restauração exige confirmação e valida digest |
| Retenção SQLite | IMPLEMENTADA | limpeza transacional e versões de prompt |
| Estados de mensagens | TESTADA COM MOCK | `messages.update` mapeia eventos Baileys; entrega/leitura só por evento |
| Bootstrap/sessão administrativa | TESTADA COM MOCK | `test/phase41.test.js`, cookie/CSRF/expiração |
| OpenAI API | TESTADA COM MOCK | adaptador oficial desabilitado sem chave; nenhuma chamada real |
| Codex isolado | BLOQUEADA | isolamento Windows efetivo depende de identidade/ACL no computador pessoal |
| ChatGPT Web | BLOQUEADA | sem integração autorizada; não extrai cookies/sessões |
| WhatsApp real | PENDENTE | apenas mocks neste notebook |
| CI remoto | PENDENTE | workflow revisado, sem execução GitHub autenticada neste ambiente |

Não são armazenadas mensagens recebidas sem ativação do Darius. O token MCP não autentica endpoints administrativos.
