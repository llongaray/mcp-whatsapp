# Release Candidate 1 — Matriz de requisitos

## Estado local

Branch `develop/reconstruction-audit`, sem push remoto. Esta RC foi validada somente com mocks, fixtures e loopback.

| Funcionalidade | Estado | Evidência/pendência |
|---|---|---|
| Painel administrativo local | TESTADA COM MOCK | Playwright navega páginas e estados sintéticos |
| Bootstrap pela interface | TESTADA COM MOCK | Playwright preenche segredo, senha e confirmação |
| Sessão, CSRF, logout e troca de senha | PARCIAL | Endpoints existem; troca de senha ainda requer cenário Playwright dedicado |
| Wizard de seis etapas | IMPLEMENTADA | Endpoint persistente e componente integrado às configurações |
| WhatsApp/QR/reconexão | TESTADA COM MOCK | Sem conta real neste notebook |
| Darius/contexto/isolamento | TESTADA COM MOCK | Codex permanece bloqueado |
| Backup/restauração/rollback | TESTADA COM MOCK | AES-GCM, AAD, seleção e corrupção cobertos |
| Retenção SQLite | TESTADA COM MOCK | Limpeza transacional; rotação de logs/backups requer homologação operacional |
| Estados Baileys de mensagens | TESTADA COM MOCK | `messages.update`; eventos reais pendentes |
| OpenAI API | TESTADA COM MOCK | Nenhuma chave ou chamada real |
| ChatGPT Web | BLOQUEADA | Sem integração autorizada |
| Codex para terceiros | BLOQUEADA | Isolamento Windows dedicado não comprovado |
| MCP HTTP local | TESTADA COM MOCK | Host loopback e Bearer |
| MCP STDIO subprocesso | TESTADA COM MOCK | `test/phase43.test.js`, 15 ferramentas e envio sintético |
| Registro Codex | PENDENTE | Comando validado localmente; script não aplicado globalmente |
| Registro Claude | PENDENTE | Claude CLI ausente neste ambiente |
| Scripts PowerShell | TESTADA COM MOCK | Parser PowerShell; instalação real pessoal pendente |
| Cobertura | PARCIAL | 90,57% linhas; 73,13% branches; 72,29% funções |
| GitHub Actions | PENDENTE | Workflow revisado, sem execução remota aprovada |
| WhatsApp/IA em produção | PENDENTE | Homologação exclusiva no computador pessoal |

## Critério de RC

Não criar tag `v0.1.0-rc.1` enquanto branches/funções permanecerem abaixo das metas, o CI remoto não for aprovado e o isolamento Windows não for homologado. O bundle continua sendo o artefato de transferência.

## Git SHA-256

O repositório local confirma `git rev-parse --show-object-format = sha256`. O GitHub documenta SHA-256 como preview público, incompatível para push/fetch entre repositórios SHA-1 e SHA-256, e informa que a escolha do algoritmo não pode ser alterada depois da criação. Portanto, antes do push pessoal, deve ser criado/verificado um repositório GitHub SHA-256; se o destino já for SHA-1, será necessária uma migração/reconstrução não executada nesta máquina. [Documentação oficial sobre repositórios SHA-256](https://docs.github.com/en/repositories/creating-and-managing-repositories/about-repositories).
