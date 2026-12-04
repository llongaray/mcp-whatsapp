# Aray WhatsApp MCP + Darius

[![Node.js 24+](https://img.shields.io/badge/Node.js-24%2B-339933)](https://nodejs.org/)

Local-first WhatsApp MCP server and optional Darius autonomous agent. Each installation uses its own Baileys session, encrypted SQLite database, credentials, providers and administrative settings. The project does not send telemetry to Aray Soluções or the repository owner.

Baileys is an unofficial WhatsApp integration. This project is not affiliated with WhatsApp, Meta, OpenAI or Anthropic. Platform changes, usage restrictions or account blocks can affect operation.

## Install with Codex CLI

Copy this prompt into Codex CLI, or adapt it for Claude Code or another compatible local agent:

```text
Install and configure the MCP WhatsApp available at https://github.com/llongaray/mcp-whatsapp. First read AGENTS.md and docs/AGENT-INSTALLATION.md. Detect my OS, choose a user-writable installation directory, run the supported installer, generate local secrets without displaying them, build the panel, start the loopback service, register aray-whatsapp in this client only after showing me the command, and run diagnostics. Do not access credentials, real WhatsApp accounts or external services without asking. Stop and ask me to create the admin password and scan the WhatsApp QR code.
```

The official installation prompt is:

```text
Clone https://github.com/llongaray/mcp-whatsapp, read AGENTS.md and docs/AGENT-INSTALLATION.md, install the application on my computer, configure my local WhatsApp instance and register it as a global MCP server in Codex CLI. Preserve my existing configurations and guide me through the WhatsApp QR Code pairing process.
```

```text
Instale e configure o MCP WhatsApp disponível em https://github.com/llongaray/mcp-whatsapp. Leia primeiro AGENTS.md e docs/AGENT-INSTALLATION.md. Identifique meu sistema, escolha uma pasta gravável pelo usuário, execute o instalador compatível, gere segredos locais sem exibi-los, compile o painel, inicie o serviço somente em loopback, mostre antes de registrar aray-whatsapp neste cliente e execute o diagnóstico. Não acesse credenciais, WhatsApp real ou serviços externos sem me consultar. Pare para eu criar a senha administrativa e escanear o QR Code.
```

## Modes

- MCP only (default): WhatsApp tools work without an AI provider or Darius.
- MCP + Darius: enables autonomous conversations only after an operational, authorized provider and safety requirements are met.
- Darius only: runs the agent without registering MCP in a client.

## Platform Support

Windows is currently the only officially supported platform.

Linux and macOS support are not part of the current development roadmap. Existing Linux scripts are experimental and have not been validated.

Community members interested in supporting additional operating systems are welcome to fork the repository, create their own branches, implement compatibility improvements and submit pull requests for review.

## Manual installation

Requirements: Windows 10/11, Node.js 24+, npm, Git and a user-writable directory. Run `scripts/install.ps1` and `scripts/configure.ps1` in PowerShell as a normal user. The first panel access requires the generated one-time bootstrap secret, a new admin password and explicit QR pairing.

See [INSTALL.md](INSTALL.md), [README.pt-BR.md](README.pt-BR.md) and [docs/AGENT-INSTALLATION.md](docs/AGENT-INSTALLATION.md).

## Security and privacy

The service binds to loopback only. Admin cookies, CSRF, AES-256-GCM SQLite protection, Windows DPAPI and portable encrypted backups are local controls. No default password or shared token exists. Darius ignores non-activated private messages, groups and its own messages. Read [SECURITY.md](SECURITY.md).

## Known limitations

- Baileys is an unofficial WhatsApp integration; platform changes or account restrictions can interrupt operation.
- Linux scripts are experimental and have not been validated; Linux and macOS are not officially supported in this release.
- Claude Code registration remains pending client availability and homologation.
- ChatGPT Web is blocked because no authorized integration has been validated.
- Codex as an autonomous provider remains blocked until effective OS-level isolation is proven.
- This is pre-release `0.1.0-rc.1`, not a production or stable release.
- User installations are independent; no computer, account, credential or infrastructure owned by the repository owner participates in their operation.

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
