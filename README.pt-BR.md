# Aray WhatsApp MCP + Darius

Servidor MCP local para WhatsApp e agente autônomo Darius opcional. Cada instalação possui sua própria sessão Baileys, banco SQLite cifrado, credenciais, provedores e configurações. Não existe telemetria obrigatória para a Aray Soluções ou para o proprietário do repositório.

Baileys é uma integração não oficial do WhatsApp. O projeto não é afiliado à WhatsApp, Meta, OpenAI ou Anthropic.

## Instalação com Codex CLI

Use este prompt em português no Codex CLI, Claude Code ou outro agente compatível:

```text
Clone https://github.com/llongaray/mcp-whatsapp, leia AGENTS.md e docs/AGENT-INSTALLATION.md, instale a aplicação no meu computador, configure minha instância local do WhatsApp e registre-a como servidor MCP global no Codex CLI. Preserve minhas configurações existentes e me oriente durante o pareamento do WhatsApp pelo QR Code.
```

O agente deve detectar o sistema operacional, escolher uma pasta gravável, executar o instalador, gerar segredos sem exibi-los, compilar o painel, iniciar somente em localhost, registrar o MCP após confirmação e solicitar participação humana apenas para senha, QR Code e autorizações sensíveis.

## Modos

- Somente MCP, padrão e sem provedor de IA.
- MCP + Darius.
- Somente Darius, sem registro no cliente MCP.

## Suporte de plataformas

Atualmente, o Windows é a única plataforma oficialmente suportada.

O suporte a Linux e macOS não faz parte do roadmap atual de desenvolvimento. Os scripts Linux existentes são experimentais e não foram homologados.

Pessoas da comunidade interessadas em apoiar outros sistemas operacionais podem fazer fork do repositório, criar suas próprias branches, implementar melhorias de compatibilidade e enviar pull requests para avaliação.

Consulte [INSTALL.md](INSTALL.md), [SECURITY.md](SECURITY.md) e [docs/TROUBLESHOOTING.md](docs/TROUBLESHOOTING.md).

## Limitações conhecidas

- Baileys é uma integração não oficial; alterações da plataforma ou restrições de conta podem interromper o funcionamento.
- Os scripts Linux são experimentais e não foram homologados; Linux e macOS não são oficialmente suportados nesta versão.
- O registro no Claude Code depende da disponibilidade e homologação do cliente.
- ChatGPT Web permanece bloqueado por não existir integração autorizada validada.
- O Codex como provedor autônomo permanece bloqueado até comprovação de isolamento efetivo do sistema operacional.
- Esta é a pré-release `0.1.0-rc.1`, não uma versão estável ou de produção.
- Cada instalação é independente; nenhum computador, conta, credencial ou infraestrutura do proprietário participa da operação dos usuários.
