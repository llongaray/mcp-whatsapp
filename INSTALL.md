# Installation

## Windows

In a cloned checkout, run in PowerShell as the normal user:

```powershell
.\scripts\install.ps1
.\scripts\configure.ps1
.\scripts\start.ps1
```

The scripts use the checkout directory dynamically, generate independent random secrets and never print them. Open `http://127.0.0.1:18765/admin/`, enter the bootstrap secret from the local setup flow, create the admin password and scan the QR code. Do not copy `.env` to GitHub.

## Linux (experimental, não homologado)

```bash
bash scripts/install.sh
bash scripts/configure.sh
bash scripts/start.sh
```

The Linux scripts are retained for experimentation and community contribution. They are not officially supported or homologated. Do not treat this path as a production installation.

## Updating and removal

Use `update.ps1`/`update.sh` only after reviewing local changes. They preserve `.env`, `data/`, SQLite and WhatsApp authentication. `uninstall.ps1`/`uninstall.sh` remove dependencies or code only and preserve data by default.
