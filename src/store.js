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
    CREATE TABLE IF NOT EXISTS schema_meta (key TEXT PRIMARY KEY, value TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS auth (id TEXT PRIMARY KEY, value BLOB NOT NULL);
    CREATE TABLE IF NOT EXISTS messages (jid TEXT NOT NULL, id TEXT NOT NULL, ts INTEGER NOT NULL, value BLOB NOT NULL, PRIMARY KEY(jid,id));
    CREATE TABLE IF NOT EXISTS audit (ts INTEGER NOT NULL, action TEXT NOT NULL, result TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS agent_sessions (jid TEXT PRIMARY KEY, updated_at INTEGER NOT NULL, value BLOB NOT NULL);
    CREATE TABLE IF NOT EXISTS blocked_contacts (jid TEXT PRIMARY KEY, created_at INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS prompt_versions (id INTEGER PRIMARY KEY AUTOINCREMENT, kind TEXT NOT NULL, content BLOB NOT NULL, created_at INTEGER NOT NULL, origin TEXT NOT NULL);`);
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
    getSetting(id) { const row=db.prepare('SELECT value FROM auth WHERE id=?').get('setting:'+id); return row ? open(row.value) : null; },
    setSetting(id,value) { this.write([['setting:'+id,JSON.stringify(value)]]); },
    deleteSetting(id) { this.write([['setting:'+id,null]]); },
    deleteWhatsAppAuth() { db.prepare("DELETE FROM auth WHERE id='creds' OR id LIKE 'key:%'").run(); },
    write(entries) {
      db.exec('BEGIN IMMEDIATE');
      try { for (const [id,value] of entries) value==null ? del.run(id) : put.run(id,seal(value)); db.exec('COMMIT'); }
      catch(e) { db.exec('ROLLBACK'); throw e; }
    },
    saveMessage(jid,id,ts,value) {
      db.prepare('INSERT OR IGNORE INTO messages VALUES (?,?,?,?)').run(jid,id,ts,seal(JSON.stringify(value)));
    },
    updateMessageStatus(jid,id,status) {
      const row=db.prepare('SELECT value FROM messages WHERE jid=? AND id=?').get(jid,id); if(!row)return false; const value=JSON.parse(open(row.value)); const rank={unknown:0,queued:1,processing:2,sending:3,sent:4,delivered:5,read:6,failed:7}; if((rank[status]??0)<(rank[value.status]??0))return false; value.status=status; db.prepare('UPDATE messages SET value=? WHERE jid=? AND id=?').run(seal(JSON.stringify(value)),jid,id); return true;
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
    messagesPage(jid,limit=50,offset=0) { const safeLimit=Math.min(100,Math.max(1,Number(limit)||50)); const safeOffset=Math.max(0,Number(offset)||0); return db.prepare('SELECT id,ts,value FROM messages WHERE jid=? ORDER BY ts ASC,id ASC LIMIT ? OFFSET ?').all(jid,safeLimit,safeOffset).map(r=>({id:r.id,ts:r.ts,...JSON.parse(open(r.value))})); },
    agentSessions() { return db.prepare('SELECT jid,updated_at FROM agent_sessions ORDER BY updated_at DESC').all(); },
    contacts() { return db.prepare('SELECT jid,MAX(ts) AS last_seen FROM messages GROUP BY jid ORDER BY last_seen DESC'); },
    blockContact(jid) { db.prepare('INSERT OR IGNORE INTO blocked_contacts VALUES (?,?)').run(jid,Date.now()); },
    unblockContact(jid) { db.prepare('DELETE FROM blocked_contacts WHERE jid=?').run(jid); },
    isBlocked(jid) { return Boolean(db.prepare('SELECT 1 FROM blocked_contacts WHERE jid=?').get(jid)); },
    blockedContacts() { return db.prepare('SELECT jid,created_at FROM blocked_contacts ORDER BY created_at DESC').all(); },
    savePromptVersion(kind,content,origin='admin') { db.prepare('INSERT INTO prompt_versions(kind,content,created_at,origin) VALUES (?,?,?,?)').run(kind,seal(String(content)),Date.now(),String(origin).slice(0,80)); },
    promptVersions(kind='personality',limit=30) { return db.prepare('SELECT id,kind,created_at,origin,content FROM prompt_versions WHERE kind=? ORDER BY id DESC LIMIT ?').all(kind,Math.min(100,Math.max(1,Number(limit)||30))).map(row=>({id:row.id,kind:row.kind,created_at:row.created_at,origin:row.origin,content:open(row.content)})); },
    cleanup({messagesDays=90,sessionsDays=30,auditDays=90,promptVersions=30}={}) { const now=Date.now(), result={}; db.exec('BEGIN IMMEDIATE'); try { result.messages=db.prepare('DELETE FROM messages WHERE ts>0 AND ts<?').run(now/1000-Number(messagesDays)*86400).changes; result.sessions=db.prepare('DELETE FROM agent_sessions WHERE updated_at<?').run(now-Number(sessionsDays)*86400000).changes; result.audit=db.prepare('DELETE FROM audit WHERE ts<?').run(now-Number(auditDays)*86400000).changes; result.promptVersions=db.prepare('DELETE FROM prompt_versions WHERE id NOT IN (SELECT id FROM prompt_versions ORDER BY id DESC LIMIT ?)').run(Math.max(1,Number(promptVersions))).changes; db.exec('COMMIT'); return result; } catch(error) { db.exec('ROLLBACK'); throw error; } },
    auditPage(limit=100) { return db.prepare('SELECT ts,action,result FROM audit ORDER BY ts DESC LIMIT ?').all(Math.min(500,Math.max(1,Number(limit)||100))); },
    schemaVersion() { return db.prepare("SELECT value FROM schema_meta WHERE key='version'").get()?.value ?? '1'; },
    setSchemaVersion(value) { db.prepare("INSERT INTO schema_meta(key,value) VALUES ('version',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").run(String(value)); },
    exportSnapshot(selection={}) {
      const data={version:1,settings:{},sessions:[],messages:[],blockedContacts:[],promptVersions:[]};
      if(selection.settings||selection.prompts||selection.providers){for(const row of db.prepare("SELECT id,value FROM auth WHERE id LIKE 'setting:%'").all())data.settings[row.id.slice(8)]=open(row.value);}
      if(selection.sessions)data.sessions=db.prepare('SELECT jid,updated_at,value FROM agent_sessions').all().map(row=>({jid:row.jid,updated_at:row.updated_at,value:open(row.value)}));
      if(selection.messages)data.messages=db.prepare('SELECT jid,id,ts,value FROM messages').all().map(row=>({jid:row.jid,id:row.id,ts:row.ts,value:open(row.value)}));
      if(selection.blockedContacts)data.blockedContacts=db.prepare('SELECT jid,created_at FROM blocked_contacts').all();
      if(selection.prompts)data.promptVersions=db.prepare('SELECT id,kind,created_at,origin,content FROM prompt_versions').all().map(row=>({...row,content:open(row.content)}));
      if(selection.whatsappAuth)data.whatsappAuth=db.prepare("SELECT id,value FROM auth WHERE id='creds' OR id LIKE 'key:%'").all().map(row=>({id:row.id,value:open(row.value)}));
      return data;
    },
    restoreSnapshot(snapshot,selection={}) {
      const data=snapshot.data??snapshot;db.exec('BEGIN IMMEDIATE');try{
        if(selection.settings||selection.prompts||selection.providers){db.prepare("DELETE FROM auth WHERE id LIKE 'setting:%'").run();for(const [id,value] of Object.entries(data.settings??{}))put.run('setting:'+id,seal(value));}
        if(selection.sessions){db.prepare('DELETE FROM agent_sessions').run();for(const row of data.sessions??[])db.prepare('INSERT INTO agent_sessions(jid,updated_at,value) VALUES (?,?,?)').run(row.jid,row.updated_at,seal(row.value));}
        if(selection.messages){db.prepare('DELETE FROM messages').run();for(const row of data.messages??[])db.prepare('INSERT INTO messages(jid,id,ts,value) VALUES (?,?,?,?)').run(row.jid,row.id,row.ts,seal(row.value));}
        if(selection.blockedContacts){db.prepare('DELETE FROM blocked_contacts').run();for(const row of data.blockedContacts??[])db.prepare('INSERT INTO blocked_contacts(jid,created_at) VALUES (?,?)').run(row.jid,row.created_at);}
        if(selection.prompts){db.prepare('DELETE FROM prompt_versions').run();for(const row of data.promptVersions??[])db.prepare('INSERT INTO prompt_versions(id,kind,created_at,origin,content) VALUES (?,?,?,?,?)').run(row.id,row.kind,row.created_at,row.origin,seal(row.content));}
        if(selection.whatsappAuth){db.prepare("DELETE FROM auth WHERE id='creds' OR id LIKE 'key:%'").run();for(const row of data.whatsappAuth??[])put.run(row.id,seal(row.value));}
        db.exec('COMMIT');
      }catch(error){db.exec('ROLLBACK');throw error;}
    },
    audit(action,result) { db.prepare('INSERT INTO audit VALUES (?,?,?)').run(Date.now(),action,result); },
    close() { db.close(); }
  };
}
