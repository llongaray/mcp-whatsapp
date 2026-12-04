# Aray WhatsApp MCP + Darius

Servidor MCP local para WhatsApp e agente autônomo Darius opcional. Cada instalação possui sua própria sessão Baileys, banco SQLite cifrado, credenciais, provedores e configurações. Não existe telemetria obrigatória para a Aray Soluções ou para o proprietário do repositório.

Baileys é uma integração não oficial do WhatsApp. O projeto não é afiliado à WhatsApp, Meta, OpenAI ou Anthropic.

## Instalação por agente de IA

Use o prompt em português disponível no [README.md](README.md) ou siga [docs/AGENT-INSTALLATION.md](docs/AGENT-INSTALLATION.md). O agente deve detectar o sistema operacional, escolher uma pasta gravável, executar o instalador, gerar segredos sem exibi-los, compilar o painel, iniciar somente em localhost, registrar o MCP após confirmação e solicitar participação humana apenas para senha, QR Code e autorizações sensíveis.

## Modos

- Somente MCP, padrão e sem provedor de IA.
- MCP + Darius.
- Somente Darius, sem registro no cliente MCP.

Consulte [INSTALL.md](INSTALL.md), [SECURITY.md](SECURITY.md) e [docs/TROUBLESHOOTING.md](docs/TROUBLESHOOTING.md).
