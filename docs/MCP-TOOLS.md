# MCP tools

The server exposes 15 tools. They are available through STDIO or authenticated loopback HTTP.

| Tool | Scope |
|---|---|
| `whatsapp_status` | authorized local client |
| `whatsapp_connect` | local admin |
| `whatsapp_qrcode` | local admin |
| `whatsapp_wait_connection` | local admin |
| `whatsapp_send_message` | authorized recipient |
| `whatsapp_send_file` | authorized recipient |
| `whatsapp_send_image` | authorized recipient |
| `whatsapp_send_audio` | authorized recipient |
| `whatsapp_read_messages` | authorized recipient |
| `whatsapp_list_contacts` | authorized local client |
| `whatsapp_disconnect` | local admin |
| `whatsapp_reconnect` | local admin |
| `whatsapp_agent_status` | authorized local client |
| `whatsapp_agent_pause` | local admin |
| `whatsapp_agent_resume` | local admin |

Schemas, defaults and error contracts are generated from `src/mcp.js`; no client should infer permissions from the UI.
