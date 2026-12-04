import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { randomBytes, createCipheriv, createDecipheriv } from 'node:crypto';
import { createCredentialProtection } from './protection.js';

export function createStore(path, keyHex, { protection = createCredentialProtection() } = {}) {
  if (!/^[0-9a-f]{64}$/i.test(keyHex ?? '')) throw Error('SESSION_KEY must be 64 hex characters');
  const key = Buffer.from(keyHex, 'hex');
  if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true, mode: 0o700 });
  const db = new DatabaseSync(path);
  db.exec(`PRAGMA journal_mode=WAL;
    CREATE TABLE IF NOT EXISTS auth (id TEXT PRIMARY KEY, value BLOB NOT NULL);
    CREATE TABLE IF NOT EXISTS messages (jid TEXT NOT NULL, id TEXT NOT NULL, ts INTEGER NOT NULL, value BLOB NOT NULL, PRIMARY KEY(jid,id));
    CREATE TABLE IF NOT EXISTS audit (ts INTEGER NOT NULL, action TEXT NOT NULL, result TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS agent_sessions (jid TEXT PRIMARY KEY, updated_at INTEGER NOT NULL, value BLOB NOT NULL);`);
  function seal(value) {
    const iv=randomBytes(12), cipher=createCipheriv('aes-256-gcm',key,iv);
    const encrypted=Buffer.concat([cipher.update(value,'utf8'),cipher.final()]);
    return protection.protect(Buffer.concat([iv,cipher.getAuthTag(),encrypted]));
  }
  function open(value) {
    const buf=protection.unprotect(value), decipher=createDecipheriv('aes-256-gcm',key,buf.subarray(0,12));
    decipher.setAuthTag(buf.subarray(12,28));
    return Buffer.concat([decipher.update(buf.subarray(28)),decipher.final()]).toString('utf8');
  }
  const put=db.prepare('INSERT INTO auth VALUES (?,?) ON CONFLICT(id) DO UPDATE SET value=excluded.value');
  const del=db.prepare('DELETE FROM auth WHERE id=?');
  return {
    get(id) { const row=db.prepare('SELECT value FROM auth WHERE id=?').get(id); return row ? open(row.value) : null; },
    write(entries) {
      db.exec('BEGIN IMMEDIATE');
      try { for (const [id,value] of entries) value==null ? del.run(id) : put.run(id,seal(value)); db.exec('COMMIT'); }
      catch(e) { db.exec('ROLLBACK'); throw e; }
    },
    saveMessage(jid,id,ts,value) {
      db.prepare('INSERT OR IGNORE INTO messages VALUES (?,?,?,?)').run(jid,id,ts,seal(JSON.stringify(value)));
    },
    messages(jid,limit=30) {
      return db.prepare('SELECT id,ts,value FROM messages WHERE jid=? ORDER BY ts DESC,id DESC LIMIT ?')
        .all(jid,Math.min(100,Math.max(1,limit))).map(r=>({id:r.id,ts:r.ts,...JSON.parse(open(r.value))}));
    },
    getAgentSession(jid) {
      const row=db.prepare('SELECT value FROM agent_sessions WHERE jid=?').get(jid);
      return row ? JSON.parse(open(row.value)) : null;
    },
    saveAgentSession(jid,session) {
      db.prepare('INSERT INTO agent_sessions(jid,updated_at,value) VALUES (?,?,?) ON CONFLICT(jid) DO UPDATE SET updated_at=excluded.updated_at,value=excluded.value')
        .run(jid,Date.now(),seal(JSON.stringify(session)));
    },
    deleteAgentSession(jid) { db.prepare('DELETE FROM agent_sessions WHERE jid=?').run(jid); },
    agentSessions() { return db.prepare('SELECT jid,updated_at FROM agent_sessions ORDER BY updated_at DESC').all(); },
    contacts() { return db.prepare('SELECT jid,MAX(ts) AS last_seen FROM messages GROUP BY jid ORDER BY last_seen DESC').all(); },
    audit(action,result) { db.prepare('INSERT INTO audit VALUES (?,?,?)').run(Date.now(),action,result); },
    close() { db.close(); }
  };
}
