# Transferência para o computador pessoal

No notebook de desenvolvimento, execute:

```powershell
./scripts/export-bundle.ps1
```

Transfira o arquivo `.bundle` por um meio autorizado. Ele não contém arquivos
ignorados, credenciais, banco SQLite, logs privados ou `node_modules`.

No computador pessoal:

```powershell
git clone C:\caminho\mcp-whatsapp-develop-reconstruction-audit.bundle mcp-whatsapp
cd mcp-whatsapp
git checkout develop/reconstruction-audit
git bundle verify C:\caminho\mcp-whatsapp-develop-reconstruction-audit.bundle
```

Depois da homologação pessoal, configure o remoto e publique sem force push:

```powershell
git remote add origin https://github.com/llongaray/mcp-whatsapp.git
git push -u origin develop/reconstruction-audit
```

A abertura do Pull Request para `main` deve ser feita com autenticação pessoal.
Não execute esses comandos com credenciais corporativas.
