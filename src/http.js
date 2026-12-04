import http from 'node:http';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import { createStore } from './store.js';
import { createWhatsApp } from './whatsapp.js';
import { allowedJids,equalToken } from './policy.js';
import { buildServer } from './mcp.js';

export function createGateway(whatsapp,{token,admin=false}){
  if(!/^[0-9a-f]{64}$/i.test(token??''))throw Error('Token must be 64 hex characters');
  return http.createServer(async(req,res)=>{
    const fail=(code,message)=>{if(!res.headersSent)res.writeHead(code,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify({error:message}));};
    if(req.url!=='/mcp' && !(admin&&req.url==='/pair'))return fail(404,'Not found');
    if(req.headers.origin)return fail(403,'Browser origins are not accepted');
    if(!equalToken(req.headers.authorization,'Bearer '+token))return fail(401,'Unauthorized');
    if(admin&&req.url==='/pair'&&req.method==='GET'){
      try{const png=Buffer.from((await whatsapp.qrcode()).split(',')[1],'base64');res.writeHead(200,{'Content-Type':'image/png','Cache-Control':'no-store'});return res.end(png);}
      catch{return fail(409,'No active QR');}
    }
    if(req.method!=='POST')return fail(405,'Stateless transport accepts POST only');
    const chunks=[];let size=0;
    try{
      for await(const chunk of req){size+=chunk.length;if(size>8*1024*1024){fail(413,'Body too large');return;}chunks.push(chunk);}
      const body=JSON.parse(Buffer.concat(chunks).toString('utf8'));
      const transport=new StreamableHTTPServerTransport({sessionIdGenerator:undefined,enableJsonResponse:true});
      const server=buildServer(whatsapp,{admin});
      res.once('close',()=>{void server.close().catch(()=>{});});
      await server.connect(transport);
      await transport.handleRequest(req,res,body);
    }catch{if(!res.headersSent)fail(400,'Invalid request');else res.end();}
  });
}
export async function main(){
  const localToken=process.env.LOCAL_TOKEN,remoteToken=process.env.REMOTE_TOKEN;
  const remote=process.env.REMOTE_ENABLED==='true';
  if(remote&&(!remoteToken||remoteToken===localToken))throw Error('Remote requires a different token');
  const allowed=allowedJids(process.env.ALLOWED_NUMBERS);
  const store=createStore(resolve(process.env.DATA_DIR??'data','whatsapp.sqlite'),process.env.SESSION_KEY);
  const whatsapp=createWhatsApp({store,allowed});
  const servers=[createGateway(whatsapp,{token:localToken,admin:true})];
  if(remote)servers.push(createGateway(whatsapp,{token:remoteToken}));
  const ports=[Number(process.env.LOCAL_PORT??18765),Number(process.env.REMOTE_PORT??8765)];
  for(let i=0;i<servers.length;i++)await new Promise((resolve,reject)=>{servers[i].once('error',reject);servers[i].listen(ports[i],'127.0.0.1',resolve);});
  console.error('Aray WhatsApp MCP listening on loopback');
  if(process.env.AUTO_CONNECT==='true')await whatsapp.connect();
  let closing=false;
  const stop=()=>{if(closing)return;closing=true;whatsapp.disconnect();for(const s of servers)s.close();store.close();};
  process.once('SIGINT',stop);process.once('SIGTERM',stop);
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href)main().catch(()=>{console.error('Startup failed; verify configuration and ports');process.exitCode=1;});
