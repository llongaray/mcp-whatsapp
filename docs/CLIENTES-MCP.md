# Clientes MCP locais

Os exemplos abaixo são modelos para execução posterior no computador pessoal.
Use caminhos absolutos e nunca coloque tokens diretamente no arquivo de
configuração. O transporte recomendado é STDIO.

## Codex CLI

```toml
[mcp_servers.aray-whatsapp]
command = "node"
args = ["--env-file=C:/Users/SEU_USUARIO/mcp-whatsapp/.env", "C:/Users/SEU_USUARIO/mcp-whatsapp/src/stdio.js"]
cwd = "C:/Users/SEU_USUARIO/mcp-whatsapp"
```

## Claude Code

Registre o mesmo comando STDIO no cadastro de servidores MCP do Claude Code,
com `command=node`, os mesmos argumentos absolutos e `cwd` do projeto. A
configuração não é aplicada automaticamente e não é alterada neste computador.

O HTTP local autenticado (`127.0.0.1:18765/mcp`) existe para clientes que não
suportam STDIO direto. Ele não aceita origem de navegador e não deve ser
publicado ou encaminhado para fora do computador.
