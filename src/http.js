import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, relative, resolve } from 'node:path';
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

const mimeTypes={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.ico':'image/x-icon'};

export function createLocalServer(whatsapp,{token,admin=true,darius=null,adminRoot=null,version='0.1.0'}={}){
  if(!/^[0-9a-f]{64}$/i.test(token??''))throw Error('Token must be 64 hex characters');
  return http.createServer(async(req,res)=>{
    const fail=(code,message)=>{if(!res.headersSent)res.writeHead(code,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify({error:message}));};
    const url=new URL(req.url??'/',`http://${req.headers.host??'127.0.0.1'}`);
    const host=(req.headers.host??'').split(':')[0].toLowerCase();
    if(host&&host!=='127.0.0.1'&&host!=='localhost')return fail(403,'Loopback host required');
    if(req.headers.origin&&!/^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/i.test(req.headers.origin))return fail(403,'Loopback origin required');
    const isAdminApi=admin&&url.pathname.startsWith('/admin/api/');
    const isAdminAsset=admin&&adminRoot&&!isAdminApi&&(url.pathname==='/admin'||url.pathname.startsWith('/admin/'));
    if(url.pathname!=='/mcp'&&url.pathname!=='/health'&&!(admin&&url.pathname==='/pair')&&!isAdminApi&&!isAdminAsset)return fail(404,'Not found');
    if(!isAdminAsset&&!equalToken(req.headers.authorization,'Bearer '+token))return fail(401,'Unauthorized');
    if(isAdminApi&&req.method==='GET'&&url.pathname==='/admin/api/status'){
      res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store'});
      return res.end(JSON.stringify({whatsapp:whatsapp.status?.()??null,darius:darius?.status?.()??null,mcp:{transport:'Streamable HTTP + STDIO',endpoint:'/mcp',tools:15,localOnly:true},application:{version,node:process.version},updatedAt:new Date().toISOString()}));
    }
    if(isAdminApi&&req.method==='GET'&&url.pathname==='/admin/api/qr'){
      try{const png=Buffer.from((await whatsapp.qrcode()).split(',')[1],'base64');res.writeHead(200,{'Content-Type':'image/png','Cache-Control':'no-store'});return res.end(png);}catch{return fail(409,'No active QR');}
    }
    if(isAdminApi&&req.method==='POST'&&url.pathname==='/admin/api/action'){
      try{
        const chunks=[];for await(const chunk of req)chunks.push(chunk);
        const action=JSON.parse(Buffer.concat(chunks).toString('utf8')).action;
        const actions={
          'whatsapp-connect':()=>whatsapp.connect(), 'whatsapp-disconnect':()=>whatsapp.disconnect(),
          'darius-pause':()=>darius?.pause(), 'darius-resume':()=>darius?.resume(),
          'darius-restart':()=>{darius?.stop();return darius?.start();}
        };
        if(!actions[action])return fail(400,'Unsupported administrative action');
        const result=await actions[action]();res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store'});return res.end(JSON.stringify({ok:true,result}));
      }catch(error){return fail(400,error?.message??'Invalid administrative action');}
    }
    if(url.pathname==='/health'&&req.method==='GET'){
      res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store'});
      return res.end(JSON.stringify({whatsapp:whatsapp.status?.()??null,darius:darius?.status?.()??null,memory:process.memoryUsage().rss,uptime:process.uptime()}));
    }
    if(admin&&url.pathname==='/pair'&&req.method==='GET'){
      try{const png=Buffer.from((await whatsapp.qrcode()).split(',')[1],'base64');res.writeHead(200,{'Content-Type':'image/png','Cache-Control':'no-store'});return res.end(png);}
      catch{return fail(409,'No active QR');}
    }
    if(isAdminAsset&&req.method==='GET'){
      const requested=url.pathname==='/admin'||url.pathname==='/admin/'?'/index.html':url.pathname.slice('/admin'.length)||'/index.html';
      const file=resolve(adminRoot,requested.slice(1));
      if(relative(adminRoot,file).startsWith('..'))return fail(403,'Invalid asset path');
      try{const info=await stat(file);if(!info.isFile())throw Error('not file');const body=await readFile(file);res.writeHead(200,{'Content-Type':mimeTypes[extname(file)]??'application/octet-stream','Cache-Control':'no-cache'});return res.end(body);}catch{if(requested!=='/index.html'){const fallback=resolve(adminRoot,'index.html');const body=await readFile(fallback);res.writeHead(200,{'Content-Type':mimeTypes['.html'],'Cache-Control':'no-cache'});return res.end(body);}return fail(404,'Admin panel not built');}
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
  const server=createLocalServer(whatsapp,{token:config.localToken,admin:true,darius,adminRoot:resolve('admin/dist'),version:'0.1.0'});
  await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(config.localPort,'127.0.0.1',resolve);});
  logger.write('info','started',{port:config.localPort,darius:config.dariusEnabled});
  console.error('Aray WhatsApp MCP listening on loopback');
  if(config.autoConnect)await whatsapp.connect();
  let closing=false;
  const stop=()=>{if(closing)return;closing=true;logger.write('info','stopping');darius.stop();whatsapp.disconnect();server.close();store.close();};
  process.once('SIGINT',stop);process.once('SIGTERM',stop);
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href)main().catch(()=>{console.error('Startup failed; verify configuration and ports');process.exitCode=1;});
