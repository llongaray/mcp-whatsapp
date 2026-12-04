# Contributing

1. Fork or create a branch from `main`.
2. Read `AGENTS.md`, `docs/ARCHITECTURE.md` and `SECURITY.md`.
3. Keep all services local and use synthetic mocks only.
4. Do not add telemetry, shared credentials, external tunnels or user-specific paths.
5. Add a focused test before or with behavior changes.
6. Run `npm ci`, syntax/type checks, build, `npm test`, Playwright, audits and PowerShell/Linux script validation.
7. Do not commit `.env`, SQLite files, session data, logs, screenshots with personal information or `node_modules`.

Pull requests must explain security impact, migration compatibility, test evidence and any manual homologation still required.
