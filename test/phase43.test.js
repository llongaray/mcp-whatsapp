import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { createLocalServer } from '../src/http.js';
import { mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

test('MCP STDIO real inicia subprocesso fora do diretório do projeto e envia mock', async () => {
  const token='9'.repeat(64); const sent=[];
  const whatsapp={status:()=>({state:'connected'}),sendText:async(n,t)=>{sent.push({n,t});return {id:'synthetic-id'};},sendMedia:async()=>({id:'synthetic-media'}),contacts:()=>[],readMessages:()=>[]};
  const server=createLocalServer(whatsapp,{token}); await new Promise(resolveServer=>server.listen(0,'127.0.0.1',resolveServer));
  const cwd=await mkdtemp(join(tmpdir(),'mcp-stdio-')); const port=server.address().port;
  const transport=new StdioClientTransport({command:process.execPath,args:[resolve('src/stdio.js')],cwd,env:{PATH:process.env.PATH,Path:process.env.Path,LOCAL_TOKEN:token,LOCAL_PORT:String(port)}});
  const client=new Client({name:'synthetic-stdio-client',version:'1.0.0'});
  try { await client.connect(transport); const list=await client.listTools();assert.equal(list.tools.length,15);const status=await client.callTool({name:'whatsapp_status',arguments:{}});assert.match(status.content[0].text,/connected/);const result=await client.callTool({name:'whatsapp_send_message',arguments:{number:'5511999999999',text:'synthetic'}});assert.equal(result.isError,undefined);assert.deepEqual(sent,[{n:'5511999999999',t:'synthetic'}]); }
  finally { await client.close().catch(()=>{}); server.closeAllConnections(); await new Promise(resolveServer=>server.close(resolveServer)); }
});

test('MCP STDIO rejeita token inválido sem produzir protocolo falso', async()=>{const transport=new StdioClientTransport({command:process.execPath,args:[resolve('src/stdio.js')],cwd:await mkdtemp(join(tmpdir(),'mcp-stdio-invalid-')),env:{PATH:process.env.PATH,Path:process.env.Path,LOCAL_TOKEN:'0'.repeat(64),LOCAL_PORT:'1'}});const client=new Client({name:'invalid',version:'1'});await assert.rejects(()=>client.connect(transport));await client.close().catch(()=>{});});
