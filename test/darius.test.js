import test from 'node:test';
import assert from 'node:assert/strict';
import { ProviderRouter } from '../src/providers/router.js';
import { SerialQueue } from '../src/queue/serial-queue.js';
import { loadDariusPolicy } from '../src/config/prompts.js';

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
