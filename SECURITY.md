# Security policy

The project is local-first and binds administrative HTTP to loopback. Do not expose it through port forwarding, tunnels or reverse proxies. Never report `.env`, cookies, QR codes, tokens, session files or SQLite databases.

Admin authentication is separate from MCP Bearer authentication. Bootstrap uses a short-lived one-time secret; passwords are stored as scrypt-derived hashes. SQLite values use AES-256-GCM and Windows adds DPAPI where available. Portable backups use password-derived AES-256-GCM with authenticated manifest metadata.

Darius receives only activated private conversation context. Its provider cannot choose a destination, call MCP tools or access the installation filesystem. Codex remains blocked for third-party conversations until a dedicated OS identity and ACL isolation are independently validated.

Report a vulnerability privately to the repository maintainers. Do not open a public issue containing an exploit, secret or personal data.
