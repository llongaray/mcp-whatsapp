import http from 'node:http';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import { createStore } from './store.js';
import { createWhatsApp } from './whatsapp.js';
import { allowedJids,equalToken } from './policy.js';
import { buildServer } from './mcp.js';
import { readConfig } from './config/index.js';
import { createDarius } from './darius/agent.js';
import { ProviderRouter, StaticProvider } from './providers/router.js';
import { createCodexCliProvider } from './providers/codex-cli.js';
import { createChatgptWebProvider } from './providers/chatgpt-web.js';
import { createRotatingLogger } from './core/logger.js';
import { loadDariusPolicy } from './config/prompts.js';

export function createLocalServer(whatsapp,{token,admin=true,darius=null}){
  if(!/^[0-9a-f]{64}$/i.test(token??''))throw Error('Token must be 64 hex characters');
  return http.createServer(async(req,res)=>{
    const fail=(code,message)=>{if(!res.headersSent)res.writeHead(code,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify({error:message}));};
    if(req.url!=='/mcp' && req.url!=='/health' && !(admin&&req.url==='/pair'))return fail(404,'Not found');
    if(req.headers.origin)return fail(403,'Browser origins are not accepted');
    if(!equalToken(req.headers.authorization,'Bearer '+token))return fail(401,'Unauthorized');
    if(req.url==='/health'&&req.method==='GET'){
      res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store'});
      return res.end(JSON.stringify({whatsapp:whatsapp.status?.()??null,darius:darius?.status?.()??null,memory:process.memoryUsage().rss,uptime:process.uptime()}));
    }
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
      const server=buildServer(whatsapp,{admin,darius});
      res.once('close',()=>{void server.close().catch(()=>{});});
      await server.connect(transport);
      await transport.handleRequest(req,res,body);
    }catch{if(!res.headersSent)fail(400,'Invalid request');else res.end();}
  });
}
export async function main(){
  const config=readConfig();
  const logger=createRotatingLogger(resolve(config.dataDir,'darius.log'));
  const allowed=allowedJids(config.allowedNumbers);
  const store=createStore(resolve(config.dataDir,'whatsapp.sqlite'),process.env.SESSION_KEY);
  const whatsapp=createWhatsApp({store,allowed});
  const provider=new ProviderRouter([
    createChatgptWebProvider(),
    createCodexCliProvider({model:config.codexModel,reasoningEffort:config.reasoningEffort,codexHome:config.codexHome,isolationAck:config.codexIsolationAck,timeoutMs:config.providerTimeoutMs}),
    config.dariusEnabled ? new StaticProvider() : null
  ],{timeoutMs:config.providerTimeoutMs});
  const darius=createDarius({store,whatsapp,provider,enabled:config.dariusEnabled,inactivityMs:config.dariusInactivityMs,maxTurns:config.maxTurns,maxContextChars:config.maxContextChars,maxInboundChars:config.maxInboundChars,rateLimitPerMinute:config.rateLimitPerMinute,policy:loadDariusPolicy()});
  if(config.dariusEnabled)darius.start();
  const server=createLocalServer(whatsapp,{token:config.localToken,admin:true,darius});
  await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(config.localPort,'127.0.0.1',resolve);});
  logger.write('info','started',{port:config.localPort,darius:config.dariusEnabled});
  console.error('Aray WhatsApp MCP listening on loopback');
  if(config.autoConnect)await whatsapp.connect();
  let closing=false;
  const stop=()=>{if(closing)return;closing=true;logger.write('info','stopping');darius.stop();whatsapp.disconnect();server.close();store.close();};
  process.once('SIGINT',stop);process.once('SIGTERM',stop);
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href)main().catch(()=>{console.error('Startup failed; verify configuration and ports');process.exitCode=1;});
