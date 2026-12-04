# Agent installation manual

This document is the authoritative procedure for Codex CLI, Claude Code and compatible local agents.

## Safe sequence

1. Identify OS, architecture, Node.js (24+), npm and Git without reading secrets. Continue with the official installer only on Windows; Linux scripts are experimental and macOS is unsupported.
2. Ask for or choose a user-writable installation directory; never assume a username or drive.
3. Clone `https://github.com/llongaray/mcp-whatsapp.git` or import an authorized bundle.
4. Read `AGENTS.md`, `INSTALL.md` and this document before executing scripts.
5. Detect an existing installation. Preserve `.env`, `data/`, `logs/`, SQLite and auth; do not overwrite them.
6. Run the Windows PowerShell installer and configuration script. Secret values must be generated locally and never printed.
7. Start the loopback service, open `/admin/`, create the admin password and scan QR only after the human confirms.
8. Select MCP-only, MCP+Darius or Darius-only. AI providers are optional for MCP-only.
9. Show the exact client registration command and ask for confirmation. Use the client’s native `mcp add` command where available.
10. Run diagnostics, list tools and report only sanitized status.

## Human checkpoints

Human participation is required for the admin password, QR pairing, provider/API authorization, Codex/Claude global registration, and destructive unlink/restore operations. Agents must not read browser cookies, `.env`, tokens, private keys or WhatsApp session files.

## Recovery

Run the diagnose script first. Stop only the process identified by the installation PID. Use encrypted backup/restore from the panel or scripts. Preserve the pre-restore safety backup. Never delete `data/` during repair without explicit confirmation.
