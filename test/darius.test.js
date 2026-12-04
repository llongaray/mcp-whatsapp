import test from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { PassThrough } from 'node:stream';
import { writeFile } from 'node:fs/promises';
import { ProviderRouter } from '../src/providers/router.js';
import { SerialQueue } from '../src/queue/serial-queue.js';
import { loadDariusPolicy } from '../src/config/prompts.js';
import { createCodexCliProvider } from '../src/providers/codex-cli.js';

test('provider router falls back and opens a failing circuit',async()=>{
  let calls=0;
  const router=new ProviderRouter([{name:'primary',async complete(){calls++;throw new Error('offline');}},{name:'secondary',async complete(){return {text:'ok'};}}],{timeoutMs:100,failureThreshold:1,openMs:60_000});
  assert.deepEqual(await router.complete({}),{text:'ok',provider:'secondary'});
  assert.equal(calls,1);
  assert.deepEqual(await router.complete({}),{text:'ok',provider:'secondary'});
  assert.equal(calls,1);
  assert.equal(router.metrics()[0].healthy,false);
});

test('serial queue preserves order per contact while allowing independent work',async()=>{
  const queue=new SerialQueue({concurrency:2}),events=[];
  await Promise.all([
    queue.run('alice',async()=>{events.push('a1');await new Promise(r=>setTimeout(r,15));events.push('a2');}),
    queue.run('alice',async()=>events.push('a3')),
    queue.run('bob',async()=>events.push('b1'))
  ]);
  assert.deepEqual(events.filter(x=>x.startsWith('a')),['a1','a2','a3']);
  assert.ok(events.includes('b1'));
});

test('Darius policy is loaded from Markdown prompts',()=>{
  const policy=loadDariusPolicy();
  assert.match(policy,/Personalidade do Darius/);
  assert.match(policy,/não confiáve/i);
});

test('Codex provider is blocked without a dedicated acknowledged home',()=>{
  assert.equal(createCodexCliProvider({model:'gpt-5.6-luna'}),null);
  assert.equal(createCodexCliProvider({model:'gpt-5.6-luna',codexHome:'C:\\DariusCodex',isolationAck:false}),null);
});

test('Codex provider captures only the structured final output',async()=>{
  const calls=[];
  const provider=createCodexCliProvider({model:'gpt-5.6-luna',codexHome:'C:\\DariusCodex',isolationAck:true,spawnImpl:(command,args,options)=>{
    calls.push({command,args,options});const child=new EventEmitter();child.pid=1234;child.stdout=new PassThrough();child.stderr=new PassThrough();child.stdin={end(){const output=args[args.indexOf('--output-last-message')+1];void writeFile(output,'final answer').then(()=>child.emit('close',0));}};child.kill=()=>true;return child;
  }});
  const result=await provider.complete({system:'policy',prompt:'hello'});
  assert.equal(result.text,'final answer');assert.deepEqual(calls[0].args.slice(0,6),['--no-daemon','exec','--ephemeral','--ignore-user-config','--skip-git-repo-check','--sandbox']);
  assert.ok(calls[0].args.includes('--json'));assert.equal(calls[0].options.env.CODEX_HOME,'C:\\DariusCodex');
});

test('Codex provider encerra timeout e classifica falha de autenticação', async () => {
  const hanging = createCodexCliProvider({ model: 'gpt-5.6-luna', codexHome: 'C:\\DariusCodex', isolationAck: true, timeoutMs: 10,
    spawnImpl: () => { const child = new EventEmitter(); child.pid = 1235; child.stdout = new PassThrough(); child.stderr = new PassThrough(); child.stdin = { end() {} }; child.kill = () => true; return child; } });
  await assert.rejects(hanging.complete({ system: '', prompt: '' }), /timeout/);
  const auth = createCodexCliProvider({ model: 'gpt-5.6-luna', codexHome: 'C:\\DariusCodex', isolationAck: true,
    spawnImpl: () => { const child = new EventEmitter(); child.pid = 1236; child.stdout = new PassThrough(); child.stderr = new PassThrough(); child.stdin = { end() { child.stderr.write('login required'); setImmediate(() => child.emit('close', 1)); } }; child.kill = () => true; return child; } });
  await assert.rejects(auth.complete({ system: '', prompt: '' }), error => error.kind === 'authentication');
});
