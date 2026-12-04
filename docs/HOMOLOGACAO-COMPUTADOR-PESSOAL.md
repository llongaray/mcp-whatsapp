# Homologação no computador pessoal

1. Copie `mcp-whatsapp-develop-reconstruction-audit.bundle` e valide o SHA-256 informado no relatório.
2. Execute `git bundle verify` e importe com `git clone --branch develop/reconstruction-audit <bundle> mcp-whatsapp`.
3. No repositório importado, crie `.env` a partir de `.env.example`, gere `SESSION_KEY`, `LOCAL_TOKEN` e o segredo temporário administrativo com um gerador local. Nunca publique esses valores.
4. Execute `npm ci`, `npm run check`, `npm test`, `npm run admin:build` e `npm run test:e2e`.
5. Inicie o serviço local, crie a administração usando o segredo temporário e troque a senha. Confirme que logout invalida a sessão.
6. Pareie o WhatsApp Business por QR Code, valide reconexão e confirme que a sessão persiste após reinício.
7. Configure um provedor autorizado. Mantenha Codex bloqueado até concluir os testes de identidade dedicada/ACL descritos em `scripts/configure-codex-isolation.ps1`.
8. Ative o Darius, teste ativação, expiração, isolamento entre contatos, pausa manual e mensagens simultâneas com números controlados.
9. Registre MCP no Codex/Claude usando os scripts preparados, sem sobrescrever servidores existentes. Teste uma notificação solicitada pelo proprietário.
10. Faça backup portátil, valide restauração em cópia e teste rollback. Nunca inclua autenticação WhatsApp sem necessidade.
11. Para o RC1, valide `npm test`, `npm run test:e2e`, `npm audit --audit-level=high` e confirme a matriz em `docs/RELEASE-CANDIDATE-1.md`. Não crie a tag RC enquanto as metas de cobertura e o isolamento Windows permanecerem pendentes.

Critérios de aprovação: todos os comandos acima passam; nenhum endpoint administrativo responde sem cookie/CSRF; o serviço escuta somente loopback; nenhuma credencial aparece em logs; o Codex externo falha ao acessar fixtures protegidas; e o GitHub Actions aprova a revisão exata enviada pelo proprietário.
