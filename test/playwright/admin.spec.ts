import { test, expect } from '@playwright/test';

test('configuração inicial, navegação administrativa e operação sintética', async ({ page }) => {
  await page.request.post('/admin/api/auth/setup', { data: { password:'synthetic-admin-password', bootstrapSecret:'playwright-bootstrap' } });
  await page.goto('/admin/');
  await page.getByLabel('Senha administrativa').fill('synthetic-admin-password');
  await page.getByRole('button', { name:'Acessar painel' }).click();
  await expect(page.getByRole('heading', { name:/pulso do Darius/i })).toBeVisible();
  await page.screenshot({ path:'docs/screenshots/fase-4.1/dashboard-desktop.png', fullPage:true });
  const pages = [['WhatsApp','Aguardando leitura do QR Code'],['Darius','Controle e comportamento'],['Conversas','Selecione um contato'],['Provedores de IA','Estados dos provedores'],['Servidor MCP','15 ferramentas disponíveis'],['Personalidade','Preview seguro'],['Logs e diagnósticos','Eventos locais'],['Configurações','Configuração do Darius']] as const;
  for (const [label, heading] of pages) { await page.getByRole('button', { name:label, exact:true }).click(); await expect(page.getByText(heading, { exact:false })).toBeVisible(); await page.screenshot({ path:`docs/screenshots/fase-4.1/${label.toLowerCase().replaceAll(' ','-')}-desktop.png`, fullPage:true }); }
  await page.getByRole('button', { name:'WhatsApp', exact:true }).click(); await expect(page.getByAltText('QR Code temporário para pareamento do WhatsApp')).toBeVisible();
  await page.getByRole('button', { name:'Configurações', exact:true }).click(); await page.getByLabel('Contexto máximo').fill('9000'); await page.getByRole('button', { name:'Salvar configurações' }).click(); await expect(page.getByText('Configuração persistida')).toBeVisible();
  await page.setViewportSize({ width:390, height:844 }); await page.screenshot({ path:'docs/screenshots/fase-4.1/configuracoes-mobile.png', fullPage:true });
});

test('API administrativa não aceita acesso sem sessão', async ({ request }) => {
  const response = await request.get('/admin/api/status');
  expect(response.status()).toBe(401);
});
