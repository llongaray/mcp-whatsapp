# Aray WhatsApp MCP + Darius 0.1.0-rc.1

## Experimental public beta

This pre-release distributes a local WhatsApp MCP server and an optional Darius agent. It is intended for synthetic testing and personal homologation before stable use.

### Included

- Windows installer scripts with generated per-installation secrets.
- Experimental Linux installer scripts retained for community work; Linux is not an officially supported platform.
- MCP STDIO and loopback HTTP transports.
- 15 MCP tools with local authorization.
- Optional MCP-only, MCP+Darius and Darius-only modes.
- Local React administrative panel and six-step setup wizard.
- Encrypted SQLite, DPAPI abstraction and AES-256-GCM portable backups.
- Codex CLI registration preparation without token arguments.

### Requirements

Node.js 24+, npm, Git and a user-writable directory. A WhatsApp account is required only for real pairing during personal homologation. AI providers are not required for MCP-only mode.

### Risks and limitations

Baileys is unofficial and WhatsApp platform changes or account restrictions may affect the service. Linux scripts are experimental and unvalidated. Claude Code, real WhatsApp pairing, real AI providers and Windows Codex isolation remain pending homologation. ChatGPT Web is blocked. Do not expose the loopback service or commit local secrets.

### Installation

Use the “Install with Codex CLI” prompt in `README.md`, then follow `docs/AGENT-INSTALLATION.md`. Human checkpoints are required for the admin password, QR pairing and global MCP registration.
