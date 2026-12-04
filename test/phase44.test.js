import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createStore } from '../src/store.js';
import { readConfig } from '../src/config/index.js';

test('instalações limpas sintéticas possuem diretórios, segredos e dados independentes', async()=>{
  const first=await mkdtemp(join(tmpdir(),'aray-mcp-clean-a-'));const second=await mkdtemp(join(tmpdir(),'aray-mcp-clean-b-'));
  const envTemplate=await readFile('.env.example','utf8');await writeFile(join(first,'.env.example'),envTemplate);await writeFile(join(second,'.env.example'),envTemplate);
  const a=createStore(join(first,'a.sqlite'),'1'.repeat(64));const b=createStore(join(second,'b.sqlite'),'2'.repeat(64));a.setSetting('installationMode','mcp-only');b.setSetting('installationMode','mcp-darius');assert.equal(JSON.parse(a.getSetting('installationMode')),'mcp-only');assert.equal(JSON.parse(b.getSetting('installationMode')),'mcp-darius');assert.equal(a.getSetting('installationMode')===b.getSetting('installationMode'),false);assert.equal(readConfig({LOCAL_PORT:'18765',LOCAL_TOKEN:'1'.repeat(64),DARIUS_ENABLED:'false',DARIUS_INACTIVITY_MINUTES:'30'}).dariusEnabled,false);a.close();b.close();
});
