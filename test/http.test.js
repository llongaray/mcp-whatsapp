import test from 'node:test';
import assert from 'node:assert/strict';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import { createLocalServer } from '../src/http.js';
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
