# Painel administrativo local

O painel é servido pelo mesmo processo do MCP em `/admin/`, exclusivamente em
`127.0.0.1`. Ele não cria uma segunda conexão Baileys nem um segundo servidor
permanente.

## Acesso

Abra `http://127.0.0.1:18765/admin/` após iniciar o serviço e crie uma senha
administrativa local (ou informe a senha já configurada). A senha é armazenada
cifrada no SQLite e a sessão usa cookie `HttpOnly`, `SameSite=Strict` e
expiração de 30 minutos. O token Bearer do MCP não é usado pelo painel.

Como o serviço local opera em HTTP sem TLS, o cookie não recebe o atributo
`Secure`; restringir Host/origem a loopback e usar `SameSite=Strict` evita enviar
essa sessão para hosts externos. Em uma futura instalação HTTPS local, `Secure`
deverá ser habilitado.

## Estado atual

Implementado e alimentado pelo backend:

- dashboard com WhatsApp, Darius, MCP, memória, uptime e circuit breakers;
- controle de conexão/desconexão do WhatsApp;
- pausa, retomada e reinício do Darius;
- autenticação administrativa local;
- navegação responsiva por Dashboard, WhatsApp, Darius, Conversas, Provedores,
  MCP, Personalidade, Logs e Configurações;
- estado real dos provedores e das 15 ferramentas MCP;
- caixa de entrada de sessões ativadas, bloqueios e histórico paginado;
- editor de personalidade com preview textual seguro;
- auditoria sanitizada com exportação JSON;
- formulários Darius/configurações persistidos no SQLite.

Retenção avançada, comparação visual de versões Markdown, backup/restauração
criptografados e dados de entrega do WhatsApp permanecem limitados pelo que o
backend Baileys/SQLite fornece neste momento; a interface não inventa esses
estados.

O painel não oferece ainda desvinculação da conta, edição de prompts, alteração
persistente de limites ou teste real de provedor. Essas operações exigem
confirmação, auditoria e cobertura específica antes de serem habilitadas.

## Desenvolvimento

```powershell
npm run admin:check
npm run admin:build
```

O build é servido automaticamente por `src/http.js` quando a pasta
`admin/dist` existe. A configuração de produção não altera configurações
globais do Codex, Claude Code ou Windows.
