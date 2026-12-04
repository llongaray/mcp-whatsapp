# Aray WhatsApp MCP + Darius

[![Node.js 24+](https://img.shields.io/badge/Node.js-24%2B-339933)](https://nodejs.org/)

Local-first WhatsApp MCP server and optional Darius autonomous agent. Each installation uses its own Baileys session, encrypted SQLite database, credentials, providers and administrative settings. The project does not send telemetry to Aray Soluções or the repository owner.

Baileys is an unofficial WhatsApp integration. This project is not affiliated with WhatsApp, Meta, OpenAI or Anthropic. Platform changes, usage restrictions or account blocks can affect operation.

## Install with your AI coding agent

Copy one of these prompts into Codex CLI, Claude Code or another compatible local agent:

```text
Install and configure the MCP WhatsApp available at https://github.com/llongaray/mcp-whatsapp. First read AGENTS.md and docs/AGENT-INSTALLATION.md. Detect my OS, choose a user-writable installation directory, run the supported installer, generate local secrets without displaying them, build the panel, start the loopback service, register aray-whatsapp in this client only after showing me the command, and run diagnostics. Do not access credentials, real WhatsApp accounts or external services without asking. Stop and ask me to create the admin password and scan the WhatsApp QR code.
```

```text
Instale e configure o MCP WhatsApp disponível em https://github.com/llongaray/mcp-whatsapp. Leia primeiro AGENTS.md e docs/AGENT-INSTALLATION.md. Identifique meu sistema, escolha uma pasta gravável pelo usuário, execute o instalador compatível, gere segredos locais sem exibi-los, compile o painel, inicie o serviço somente em loopback, mostre antes de registrar aray-whatsapp neste cliente e execute o diagnóstico. Não acesse credenciais, WhatsApp real ou serviços externos sem me consultar. Pare para eu criar a senha administrativa e escanear o QR Code.
```

## Modes

- MCP only (default): WhatsApp tools work without an AI provider or Darius.
- MCP + Darius: enables autonomous conversations only after an operational, authorized provider and safety requirements are met.
- Darius only: runs the agent without registering MCP in a client.

## Manual installation

Requirements: Node.js 24+, npm, Git and a user-writable directory. Windows users can run `scripts/install.ps1` and `scripts/configure.ps1`; Linux users can run `bash scripts/install.sh` and `bash scripts/configure.sh`. Start with the corresponding `start` script and open the printed localhost URL. The first panel access requires the generated one-time bootstrap secret, a new admin password and explicit QR pairing.

See [INSTALL.md](INSTALL.md), [README.pt-BR.md](README.pt-BR.md) and [docs/AGENT-INSTALLATION.md](docs/AGENT-INSTALLATION.md).

## Security and privacy

The service binds to loopback only. Admin cookies, CSRF, AES-256-GCM SQLite protection, Windows DPAPI and portable encrypted backups are local controls. No default password or shared token exists. Darius ignores non-activated private messages, groups and its own messages. Read [SECURITY.md](SECURITY.md).

## Development

```bash
npm ci
npm run check
npm run admin:check
npm run admin:build
npm test
npm run test:e2e
npm audit --audit-level=high
```

Contributions must preserve local-only operation, never include `.env`, SQLite databases, WhatsApp sessions, credentials or private logs, and must include synthetic tests for security-sensitive changes. See [CONTRIBUTING.md](CONTRIBUTING.md).
