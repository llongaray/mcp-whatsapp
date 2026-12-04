import test from 'node:test';
import assert from 'node:assert/strict';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import { createLocalServer } from '../src/http.js';
import { createStore } from '../src/store.js';
import { createAdminSession } from '../src/security/admin-session.js';
import { mkdtemp, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
const token='b'.repeat(64);
test('HTTP local auth and MCP discovery/status',async()=>{
  const server=createLocalServer({status:()=>({state:'mock'})},{token});
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const url=new URL('http://127.0.0.1:'+server.address().port+'/mcp');
  const client=new Client({name:'ci',version:'1.0.0'});
  try{
    assert.equal((await fetch(url,{method:'POST',body:'{}'})).status,401);
    const health=await fetch(new URL('/health',url),{headers:{Authorization:'Bearer '+token}});
    assert.equal(health.status,200);assert.deepEqual(Object.keys(await health.json()),['whatsapp','darius','memory','uptime']);
    await client.connect(new StreamableHTTPClientTransport(url,{requestInit:{headers:{Authorization:'Bearer '+token}}}));
    const list=await client.listTools();
    assert.equal(list.tools.length,15);
    assert.ok(list.tools.some(x=>x.name==='whatsapp_qrcode'));
    const result=await client.callTool({name:'whatsapp_status',arguments:{}});
    assert.equal(JSON.parse(result.content[0].text).state,'mock');
  }finally{await client.close();server.closeAllConnections();await new Promise(resolve=>server.close(resolve));}
});

test('painel administrativo local exige token e expõe status/ações no loopback', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'darius-admin-'));
  await writeFile(join(dir, 'index.html'), '<!doctype html><title>Darius</title>');
  const actions = [];
  const whatsapp = { status: () => ({ state: 'connected' }), connect: async () => { actions.push('connect'); }, disconnect: () => { actions.push('disconnect'); } };
  const darius = { status: () => ({ enabled: true }), pause: () => { actions.push('pause'); return {}; }, resume: () => { actions.push('resume'); return {}; }, stop: () => { actions.push('stop'); }, start: () => { actions.push('start'); return {}; } };
  const store = createStore(':memory:', 'c'.repeat(64));
  const server = createLocalServer(whatsapp, { token, darius, store, adminRoot: dir, version: 'test', adminAuth: createAdminSession({ store, bootstrapSecret: 'synthetic-bootstrap' }) });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  try {
    assert.equal((await fetch(`${base}/admin/api/status`)).status, 401);
    assert.equal((await fetch(`${base}/admin/api/status`, { headers: { Authorization: `Bearer ${token}` } })).status, 401);
    const page = await fetch(`${base}/admin/`); assert.equal(page.status, 200); assert.match(await page.text(), /Darius/);
    const password = 'synthetic-admin-password';
    const setup = await fetch(`${base}/admin/api/auth/setup`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password, bootstrapSecret: 'synthetic-bootstrap' }) });
    assert.equal(setup.status, 201);
    const login = await fetch(`${base}/admin/api/auth/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password }) });
    const csrf = (await login.json()).csrf; const cookie = login.headers.get('set-cookie');
    const status = await fetch(`${base}/admin/api/status`, { headers: { Cookie: cookie } });
    assert.equal((await status.json()).mcp.localOnly, true);
    const action = await fetch(`${base}/admin/api/action`, { method: 'POST', headers: { Cookie: cookie, 'X-CSRF-Token': csrf }, body: JSON.stringify({ action: 'darius-pause' }) });
    assert.equal(action.status, 200); assert.deepEqual(actions, ['pause']);
  } finally { store.close(); server.closeAllConnections(); await new Promise(resolve => server.close(resolve)); }
});
