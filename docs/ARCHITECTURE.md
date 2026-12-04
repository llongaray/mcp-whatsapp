# Architecture

The central Baileys service owns one socket and one encrypted SQLite store. The MCP server and optional Darius agent submit work to that service. MCP STDIO is a local subprocess transport; Streamable HTTP is loopback-only and Bearer-protected.

`src/security` handles admin sessions, CSRF and credential protection. `src/storage` handles schema, encrypted values, backups and retention. `src/providers` contains independent provider adapters and the router. `admin/` is a compiled React/Vite panel served by the backend.

MCP-only operation does not construct an AI provider or Darius session. Darius is opt-in, contact-isolated and disabled unless a provider is operational and the required safety boundary is approved. No component contacts Aray infrastructure or sends telemetry.
