# Painel administrativo local

O painel é servido pelo mesmo processo do MCP em `/admin/`, exclusivamente em
`127.0.0.1`. Ele não cria uma segunda conexão Baileys nem um segundo servidor
permanente.

## Acesso

Abra `http://127.0.0.1:18765/admin/` após iniciar o serviço e informe o mesmo
Bearer Token local configurado para o MCP. O token é mantido apenas no
`localStorage` do navegador. A API administrativa continua protegida por
`Authorization: Bearer` e rejeita hosts ou origens externos.

## Estado atual

Implementado e alimentado pelo backend:

- dashboard com WhatsApp, Darius, MCP, memória, uptime e circuit breakers;
- controle de conexão/desconexão do WhatsApp;
- pausa, retomada e reinício do Darius;
- autenticação administrativa local;
- navegação responsiva por Dashboard, WhatsApp, Darius, Conversas, Provedores,
  MCP, Personalidade, Logs e Configurações;
- estado real dos provedores e das 15 ferramentas MCP.

As telas de Conversas, Logs, Personalidade e Configurações exibem estado de
preparação até que existam endpoints seguros para paginação, retenção, edição
versionada e persistência de configurações. Elas não exibem dados fictícios.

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
