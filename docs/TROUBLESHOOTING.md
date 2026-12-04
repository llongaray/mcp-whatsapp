# Troubleshooting

## Service will not start

Check Node.js 24+, `.env` presence, unique `LOCAL_PORT`, valid 64-hex `SESSION_KEY`/`LOCAL_TOKEN`, and `data/service.pid`. Run the diagnose script; do not kill unrelated Node processes.

## Admin bootstrap expired

Stop the service, run the local configuration/recovery procedure and create a new bootstrap secret. Existing WhatsApp data is preserved; recovery must not delete the SQLite database.

## QR unavailable

Confirm the service is connected to loopback, click reconnect, and inspect only sanitized logs. Never put QR content in tickets or terminal output.

## MCP client cannot discover tools

Verify the absolute `node` and `src/stdio.js` paths, `.env` ownership, client registration and whether a new client session is required. Run `codex mcp get aray-whatsapp` when Codex is installed.

## Darius does not answer

Confirm the mode is MCP+Darius, the activation word is isolated, the contact is private/unblocked, a provider is operational, and Codex isolation is approved. MCP-only installations intentionally do not answer autonomously.
