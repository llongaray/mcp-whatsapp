import test from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { createStore } from '../src/store.js';
import { allowedJids,requireAllowed,mediaBytes,equalToken } from '../src/policy.js';
import { createWhatsApp,sqliteAuth } from '../src/whatsapp.js';
import { createCredentialProtection } from '../src/protection.js';
import { specs } from '../src/mcp.js';
import { hasActivation,isStopCommand } from '../src/darius/activation.js';
import { createDarius } from '../src/darius/agent.js';
const key='a'.repeat(64), number='5511999999999', jid=number+'@s.whatsapp.net';
test('encrypted SQLite auth round-trip and duplicate suppression',async()=>{
  const s=createStore(':memory:',key);
  s.write([['x','secret']]);assert.equal(s.get('x'),'secret');
  const auth=sqliteAuth(s);auth.saveCreds();
  await auth.state.keys.set({'session':{example:Buffer.from('hello')}});
  assert.deepEqual((await sqliteAuth(s).state.keys.get('session',['example'])).example,Buffer.from('hello'));
  s.saveMessage(jid,'id',1,{text:'first'});s.saveMessage(jid,'id',2,{text:'duplicate'});
  assert.equal(s.messages(jid).length,1);assert.equal(s.messages(jid)[0].text,'first');s.close();
});
test('deny by default and reject invalid media',()=>{
  assert.throws(()=>requireAllowed(number,allowedJids()));
  assert.equal(requireAllowed(number,allowedJids(number)),jid);
  assert.throws(()=>mediaBytes('!!!!'));assert.equal(mediaBytes('YQ==').toString(),'a');
  assert.equal(equalToken('x'.repeat(64),'x'.repeat(64)),true);
  assert.equal(equalToken('wrong','x'.repeat(64)),false);
});
test('credential protection uses the portable AES layer on Linux',()=>{
  const protection=createCredentialProtection('linux'), value=Buffer.from('credential fixture');
  assert.equal(protection.mode,'aes-256-gcm');
  assert.deepEqual(protection.unprotect(protection.protect(value)),value);
});
test('mock WhatsApp: QR, incoming, outgoing, pause, disconnect',async()=>{
  const s=createStore(':memory:',key),ev=new EventEmitter(),incoming=[];
  let sent=0;
  const w=createWhatsApp({store:s,allowed:allowedJids(number),onIncoming:m=>incoming.push(m),socketFactory:()=>({ev,end(){},async sendMessage(){sent++;return {key:{id:'out'}};}}),authFactory:()=>({state:{},saveCreds(){}})});
  await w.connect();ev.emit('connection.update',{qr:'example'});
  assert.match(await w.qrcode(),/^data:image\/png;base64,/);
  ev.emit('connection.update',{connection:'open'});
  ev.emit('messages.upsert',{messages:[{key:{remoteJid:jid,id:'in'},messageTimestamp:1,message:{conversation:'hello'}},{key:{remoteJid:'123@s.whatsapp.net',id:'no'},message:{conversation:'private'}},{key:{remoteJid:jid,id:'self',fromMe:true},message:{conversation:'loop'}},{key:{remoteJid:'123@g.us',id:'group'},message:{conversation:'group'}}]});
  assert.equal(w.readMessages(number,10)[0].text,'hello');
  assert.equal(incoming.length,2);assert.equal(incoming[0].number,number);
  await w.sendText(number,'reply');assert.equal(sent,1);
  w.pause();await assert.rejects(w.sendText(number,'blocked'));assert.equal(sent,1);
  w.disconnect();assert.equal(w.status().state,'disconnected');s.close();
});
test('coalesces concurrent duplicate sends',async()=>{
  const s=createStore(':memory:',key),ev=new EventEmitter(); let sent=0;
  const w=createWhatsApp({store:s,allowed:allowedJids(number),socketFactory:()=>({ev,end(){},async sendMessage(){await new Promise(r=>setTimeout(r,10));sent++;return {key:{id:'same'}};}}),authFactory:()=>({state:{},saveCreds(){}})});
  await w.connect(); ev.emit('connection.update',{connection:'open'});
  await Promise.all([w.sendText(number,'same'),w.sendText(number,'same')]);
  assert.equal(sent,1); s.close();
});
test('Darius activates only on an isolated word and persists isolated sessions',async()=>{
  assert.equal(hasActivation('Oi Darius, preciso de ajuda.'),true);
  assert.equal(hasActivation('dariusia não'),false);
  assert.equal(isStopCommand('Darius, parar'),true);
  const s=createStore(':memory:',key),sent=[];
  const provider={name:'fixture',async complete({prompt}){return {text:prompt.includes('alice')?'resposta alice':'resposta bob'};}};
  const whatsapp={setIncomingHandler(handler){this.handler=handler;},async sendText(n,t,o){sent.push({n,t,o});}};
  const agent=createDarius({store:s,whatsapp,provider,inactivityMs:60_000});agent.start();
  await whatsapp.handler({jid:'5511000000001@s.whatsapp.net',number:'5511000000001',text:'sem ativação'});
  assert.equal(sent.length,0);
  await whatsapp.handler({jid:'5511000000001@s.whatsapp.net',number:'5511000000001',text:'Oi Darius'});
  await whatsapp.handler({jid:'5511000000002@s.whatsapp.net',number:'5511000000002',text:'Darius'});
  await whatsapp.handler({jid:'5511000000001@s.whatsapp.net',number:'5511000000001',text:'continue'});
  assert.equal(sent.length,3);
  assert.equal(s.agentSessions().length,2);
  await whatsapp.handler({jid:'5511000000001@s.whatsapp.net',number:'5511000000001',text:'Darius, sair'});
  assert.equal(s.getAgentSession('5511000000001@s.whatsapp.net'),null);s.close();
});
test('15 tools; administrative controls are local-only',()=>{
  assert.equal(specs.length,15);assert.equal(specs.filter(x=>!x[3]).length,8);
  assert.equal(specs.find(x=>x[0]==='whatsapp_qrcode')[3],true);
  for(const [name,description,inputSchema,adminOnly,fn] of specs){
    assert.match(name,/^whatsapp_[a-z_]+$/);assert.ok(description);assert.equal(typeof inputSchema,'object');
    assert.equal(typeof adminOnly,'boolean');assert.equal(typeof fn,'function');
  }
});
