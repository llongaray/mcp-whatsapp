import test from 'node:test';
import assert from 'node:assert/strict';
import { createStore } from '../src/store.js';
import { createAdminSession, adminSecurityHeaders } from '../src/security/admin-session.js';

test('sessão administrativa usa cookie HttpOnly, CSRF e expiração', () => {
  const store = createStore(':memory:', 'd'.repeat(64));
  const auth = createAdminSession({ store, ttlMs: 20, bootstrapSecret: 'synthetic-bootstrap' });
  assert.equal(auth.status().configured, false); assert.equal(auth.status().setupRequired, true);
  auth.setup('synthetic-admin-password', 'synthetic-bootstrap');
  const login = auth.login('synthetic-admin-password');
  assert.match(login.cookie, /HttpOnly/); assert.match(login.cookie, /SameSite=Strict/); assert.match(login.cookie, /Max-Age/);
  const req = { headers: { cookie: login.cookie.split(';')[0], 'x-csrf-token': login.csrf } };
  assert.equal(auth.authenticate(req), true); assert.equal(auth.authenticate({ headers: req.headers }, { mutate: true }), true);
  assert.equal(auth.authenticate({ headers: { cookie: req.headers.cookie, 'x-csrf-token': 'wrong' } }, { mutate: true }), false);
  return new Promise(resolve => setTimeout(() => { assert.equal(auth.authenticate(req), false); store.close(); resolve(); }, 30));
});

test('SQLite persiste configurações, bloqueios, paginação e versão', () => {
  const store = createStore(':memory:', 'e'.repeat(64)); const jid = '5511999999999@s.whatsapp.net';
  store.setSetting('darius', { maxTurns: 12 }); assert.deepEqual(JSON.parse(store.getSetting('darius')), { maxTurns: 12 });
  store.blockContact(jid); assert.equal(store.isBlocked(jid), true); store.unblockContact(jid); assert.equal(store.isBlocked(jid), false);
  store.saveMessage(jid, 'one', 1, { text: 'synthetic', kind: 'conversation' }); assert.equal(store.messagesPage(jid, 10, 0)[0].text, 'synthetic');
  store.setSchemaVersion('2'); assert.equal(store.schemaVersion(), '2'); store.close();
});

test('headers administrativos impedem framing, MIME sniffing e fontes externas', () => {
  const values = new Map(); const response = { setHeader(name, value) { values.set(name, value); } };
  adminSecurityHeaders(response);
  assert.match(values.get('Content-Security-Policy'), /font-src 'self'/);
  assert.equal(values.get('X-Frame-Options'), 'DENY'); assert.equal(values.get('X-Content-Type-Options'), 'nosniff');
});

test('bootstrap expira, é de uso único e troca de senha invalida sessões', async () => {
  const store=createStore(':memory:','f'.repeat(64));const auth=createAdminSession({store,bootstrapSecret:'synthetic-bootstrap',bootstrapTtlMs:5});await new Promise(resolve=>setTimeout(resolve,10));assert.throws(()=>auth.setup('synthetic-admin-password','synthetic-bootstrap'),/expired/);store.close();
  const nextStore=createStore(':memory:','a'.repeat(64));const next=createAdminSession({store:nextStore,bootstrapSecret:'synthetic-bootstrap'});next.setup('synthetic-admin-password','synthetic-bootstrap');const login=next.login('synthetic-admin-password');assert.equal(next.changePassword('synthetic-admin-password','synthetic-admin-password-2').changed,true);assert.equal(next.authenticate({headers:{cookie:login.cookie.split(';')[0]}}),false);assert.throws(()=>next.setup('another-password','synthetic-bootstrap'),/configured/);nextStore.close();
});
