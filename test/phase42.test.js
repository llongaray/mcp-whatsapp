import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createStore } from '../src/store.js';
import { createBackup, restoreBackup } from '../src/storage/backup.js';
import { createOpenAIProvider } from '../src/providers/openai-api.js';

test('backup portátil cifra seleção, valida integridade e restaura transacionalmente',()=>{
  const source=createStore(':memory:','1'.repeat(64));const target=createStore(':memory:','2'.repeat(64));const jid='5511999999999@s.whatsapp.net';
  source.setSetting('darius',{maxTurns:9});source.saveMessage(jid,'m1',Math.floor(Date.now()/1000),{text:'synthetic',status:'sent'});source.blockContact(jid);
  const backup=createBackup(source,{password:'synthetic-backup-password',selection:{settings:true,messages:true,blockedContacts:true,sessions:false,whatsappAuth:false}});
  assert.equal(backup.cipher.data.includes('synthetic'),false);assert.throws(()=>restoreBackup(target,backup,{password:'wrong-password',confirm:true}));
  restoreBackup(target,backup,{password:'synthetic-backup-password',confirm:true});assert.deepEqual(JSON.parse(target.getSetting('darius')),{maxTurns:9});assert.equal(target.messagesPage(jid)[0].status,'sent');assert.equal(target.isBlocked(jid),true);
  backup.manifest.sha256='0'.repeat(64);assert.throws(()=>restoreBackup(target,backup,{password:'synthetic-backup-password',confirm:true}));const tampered=createBackup(source,{password:'synthetic-backup-password'});tampered.manifest.selection.messages=false;tampered.manifest.sha256=createHash('sha256').update(JSON.stringify(tampered.cipher)).digest('hex');assert.throws(()=>restoreBackup(target,tampered,{password:'synthetic-backup-password',confirm:true}));source.close();target.close();
});

test('retenção e versionamento de prompts permanecem persistentes',()=>{const store=createStore(':memory:','3'.repeat(64));store.savePromptVersion('personality','# um','admin');store.savePromptVersion('personality','# dois','admin');assert.equal(store.promptVersions().length,2);const jid='5511888888888@s.whatsapp.net';store.saveAgentSession(jid,{lastActivity:1});const result=store.cleanup({messagesDays:90,sessionsDays:0,auditDays:90,promptVersions:1});assert.equal(result.sessions,1);assert.equal(store.promptVersions().length,1);store.close();});

test('OpenAI API usa contrato oficial somente com chave fornecida e trata resposta sintética',async()=>{let request;const provider=createOpenAIProvider({apiKey:'synthetic-key',fetchImpl:async(url,options)=>{request={url,options};return {ok:true,json:async()=>({output_text:'resposta sintética'})};}});const result=await provider.complete({system:'sistema',prompt:'pergunta'});assert.equal(result.text,'resposta sintética');assert.match(request.url,/\/responses$/);assert.match(request.options.headers.authorization,/Bearer synthetic-key/);const disabled=createOpenAIProvider({fetchImpl:globalThis.fetch});await assert.rejects(()=>disabled.complete({prompt:'x'}),/disabled/);});
