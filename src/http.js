import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { mkdir, writeFile } from 'node:fs/promises';
import { extname, relative, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import { createStore } from './store.js';
import { createWhatsApp } from './whatsapp.js';
import { allowedJids,equalToken } from './policy.js';
import { buildServer } from './mcp.js';
import { specs } from './mcp.js';
import { readConfig } from './config/index.js';
import { createDarius } from './darius/agent.js';
import { ProviderRouter, StaticProvider } from './providers/router.js';
import { createCodexCliProvider } from './providers/codex-cli.js';
import { createChatgptWebProvider } from './providers/chatgpt-web.js';
import { createOpenAIProvider } from './providers/openai-api.js';
import { createRotatingLogger } from './core/logger.js';
import { loadDariusPolicy } from './config/prompts.js';
import { adminSecurityHeaders, createAdminSession } from './security/admin-session.js';
import { backupBytes, createBackup, parseBackup, restoreBackup } from './storage/backup.js';

const mimeTypes={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.ico':'image/x-icon'};

export function createLocalServer(whatsapp,{token,admin=true,darius=null,adminRoot=null,version='0.1.0',store=null,dataDir='data',adminAuth=createAdminSession({ store, bootstrapSecret: process.env.ADMIN_BOOTSTRAP_SECRET??'' })}={}){
  if(!/^[0-9a-f]{64}$/i.test(token??''))throw Error('Token must be 64 hex characters');
  return http.createServer(async(req,res)=>{
    adminSecurityHeaders(res);
    const fail=(code,message)=>{if(!res.headersSent)res.writeHead(code,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify({error:message}));};
    const url=new URL(req.url??'/',`http://${req.headers.host??'127.0.0.1'}`);
    const host=(req.headers.host??'').split(':')[0].toLowerCase();
    if(host!=='127.0.0.1'&&host!=='localhost')return fail(403,'Loopback host required');
    if(req.headers.origin&&!/^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/i.test(req.headers.origin))return fail(403,'Loopback origin required');
    const isAdminApi=admin&&url.pathname.startsWith('/admin/api/');
    const isAdminAsset=admin&&adminRoot&&!isAdminApi&&(url.pathname==='/admin'||url.pathname.startsWith('/admin/'));
    const isAdminAuth=isAdminApi&&url.pathname.startsWith('/admin/api/auth/');
    const readJson=async(maxBytes=1_000_000)=>{const chunks=[];let size=0;for await(const chunk of req){size+=chunk.length;if(size>maxBytes)throw Object.assign(Error('Request body too large'),{statusCode:413});chunks.push(chunk);}return JSON.parse(Buffer.concat(chunks).toString('utf8')||'{}');};
    if(url.pathname!=='/mcp'&&url.pathname!=='/health'&&!(admin&&url.pathname==='/pair')&&!isAdminApi&&!isAdminAsset)return fail(404,'Not found');
    if(!isAdminAsset&&!isAdminApi&&!equalToken(req.headers.authorization,'Bearer '+token))return fail(401,'Unauthorized');
    if(isAdminApi&&isAdminAuth&&req.method==='GET'&&url.pathname==='/admin/api/auth/status'){res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store'});return res.end(JSON.stringify(adminAuth.status()));}
    if(isAdminApi&&isAdminAuth&&req.method==='POST'&&url.pathname==='/admin/api/auth/setup'){
      try{const body=await readJson();const result=adminAuth.setup(body.password,body.bootstrapSecret);res.writeHead(201,{'Content-Type':'application/json','Cache-Control':'no-store'});return res.end(JSON.stringify(result));}catch(error){return fail(error.statusCode??400,error.message);}
    }
    if(isAdminApi&&isAdminAuth&&req.method==='POST'&&url.pathname==='/admin/api/auth/login'){
      try{const body=await readJson();const result=adminAuth.login(body.password,host);res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store','Set-Cookie':result.cookie});return res.end(JSON.stringify({csrf:result.csrf,expiresAt:result.expiresAt}));}catch(error){return fail(error.statusCode??401,error.message);}
    }
    if(isAdminApi&&isAdminAuth&&req.method==='POST'&&url.pathname==='/admin/api/auth/logout'){
      if(!adminAuth.authenticate(req,{mutate:true}))return fail(403,'Invalid admin session or CSRF token');res.writeHead(204,{'Set-Cookie':adminAuth.logout(req)});return res.end();
    }
    if(isAdminApi&&isAdminAuth&&req.method==='POST'&&url.pathname==='/admin/api/auth/password'){
      if(!adminAuth.authenticate(req,{mutate:true}))return fail(403,'Invalid admin session or CSRF token');try{const body=await readJson();return res.end(JSON.stringify(adminAuth.changePassword(body.currentPassword,body.newPassword)));}catch(error){return fail(error.statusCode??400,error.message);}
    }
    if(isAdminApi&&!adminAuth.authenticate(req,{mutate:req.method!=='GET'}))return fail(401,'Admin session required');
    if(isAdminApi&&req.method==='GET'&&url.pathname==='/admin/api/config'){
      const saved=store?.getSetting?.('darius')??null;return res.end(JSON.stringify({darius:saved?JSON.parse(saved):darius?.status?.().config??null,blocked:store?.blockedContacts?.()??[],schemaVersion:store?.schemaVersion?.()??'1'}));
    }
    if(isAdminApi&&req.method==='PUT'&&url.pathname==='/admin/api/config'){
      try{const body=await readJson();const current=darius?.status?.().config??{};const next={...current,...body.darius};
        const numeric=['inactivityMs','maxTurns','maxContextChars','maxInboundChars','rateLimitPerMinute','providerTimeoutMs','concurrency'];for(const key of numeric)if(next[key]!==undefined&&(!Number.isFinite(Number(next[key]))||Number(next[key])<=0))throw Error(`Invalid ${key}`);
        if(next.activationWord!==undefined&&!/^[\p{L}\p{N}_-]{1,32}$/u.test(next.activationWord))throw Error('Invalid activation word');
        for(const key of ['unavailableMessage','stopMessage'])if(next[key]!==undefined&& (typeof next[key]!=='string'||next[key].length>1000))throw Error(`Invalid ${key}`);
        const restartRequired=next.concurrency!==undefined&&next.concurrency!==current.concurrency;store?.setSetting?.('darius',next);darius?.updateConfig?.(next);res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store'});return res.end(JSON.stringify({ok:true,darius:next,restartRequired}));
      }catch(error){return fail(400,error.message);}
    }
    if(isAdminApi&&req.method==='GET'&&url.pathname==='/admin/api/providers'){
      const saved=store?.getSetting?.('providers');return res.end(JSON.stringify({configured:saved?JSON.parse(saved):{},status:darius?.status?.().providers??[],chatgptWeb:{state:'blocked'},openaiApi:{state:'disabled'}}));
    }
    if(isAdminApi&&req.method==='PUT'&&url.pathname==='/admin/api/providers'){
      try{const body=await readJson();if(body.codex?.enabled&&!body.codex?.isolationValidated)throw Error('Codex remains blocked until technical isolation is validated');store?.setSetting?.('providers',body);res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store'});return res.end(JSON.stringify({ok:true,configured:body}));}catch(error){return fail(400,error.message);}
    }
    if(isAdminApi&&req.method==='GET'&&url.pathname==='/admin/api/mcp/tools'){
      return res.end(JSON.stringify({tools:specs.map(([name,description,inputSchema,adminOnly])=>({name,description,parameters:Object.keys(inputSchema),permissions:adminOnly?'admin':'authorized-chat',example:{name,arguments:{}}}))}));
    }
    if(isAdminApi&&req.method==='GET'&&url.pathname==='/admin/api/logs')return res.end(JSON.stringify({logs:store?.auditPage?.(Number(url.searchParams.get('limit')??100))??[],sanitized:true}));
    if(isAdminApi&&req.method==='POST'&&url.pathname==='/admin/api/backup'){
      try{const body=await readJson(64*1024*1024);const backup=createBackup(store,{password:body.password,selection:body.selection});const bytes=backupBytes(backup);res.writeHead(200,{'Content-Type':'application/json','Content-Disposition':'attachment; filename="aray-whatsapp-backup.json"','Cache-Control':'no-store'});return res.end(bytes);}catch(error){return fail(error.statusCode??400,error.message);}
    }
    if(isAdminApi&&req.method==='PUT'&&url.pathname==='/admin/api/backup'){
      let body;try{body=await readJson(64*1024*1024);if(body.confirm!==true)throw Error('Explicit backup restore confirmation required');const selection={...body.backup?.manifest?.selection,...(body.selection??{})};if(selection.whatsappAuth&&!body.confirmWhatsAppAuth)throw Error('Explicit WhatsApp authentication confirmation required');const safety=createBackup(store,{password:body.password,selection:{...selection,whatsappAuth:Boolean(selection.whatsappAuth)}});await mkdir(resolve(dataDir,'backups'),{recursive:true});const safetyPath=resolve(dataDir,'backups',`pre-restore-${Date.now()}.json`);await writeFile(safetyPath,backupBytes(safety),{flag:'wx'});const active=darius?.status?.().enabled;darius?.stop?.();whatsapp.disconnect?.();try{const result=restoreBackup(store,parseBackup(body.backup),{password:body.password,selection,confirm:true});if(active)darius?.start?.();return res.end(JSON.stringify({...result,safetyBackup:safetyPath}));}catch(error){restoreBackup(store,safety,{password:body.password,selection:{...selection,whatsappAuth:Boolean(selection.whatsappAuth)},confirm:true});if(active)darius?.start?.();throw error;}}catch(error){return fail(error.statusCode??400,error.message);}
    }
    if(isAdminApi&&req.method==='GET'&&url.pathname==='/admin/api/prompts'){
      return res.end(JSON.stringify({personality:store?.getSetting?.('prompt:personality')??null,versions:store?.promptVersions?.()??[],policy:'protected',editable:['personality','tone','language','objectives','businessRules','additionalInstructions']}));
    }
    if(isAdminApi&&req.method==='PUT'&&url.pathname==='/admin/api/prompts'){
      try{const body=await readJson();if(typeof body.personality!=='string'||body.personality.length>20_000)throw Error('Invalid personality markdown');store?.setSetting?.('prompt:personality',body.personality);store?.savePromptVersion?.('personality',body.personality,'admin');darius?.updatePolicy?.(body.personality);res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store'});return res.end(JSON.stringify({ok:true,policy:'protected'}));}catch(error){return fail(400,error.message);}
    }
    if(isAdminApi&&req.method==='GET'&&url.pathname==='/admin/api/conversations'){
      const q=(url.searchParams.get('q')??'').toLowerCase();const sessions=(store?.agentSessions?.()??[]).filter(item=>!q||item.jid.toLowerCase().includes(q));return res.end(JSON.stringify({items:sessions.map(item=>({...item,blocked:store?.isBlocked?.(item.jid)??false,session:store?.getAgentSession?.(item.jid)})),total:sessions.length}));
    }
    if(isAdminApi&&req.method==='GET'&&url.pathname.startsWith('/admin/api/conversations/')&&url.pathname.endsWith('/messages')){
      const jid=decodeURIComponent(url.pathname.slice('/admin/api/conversations/'.length,-'/messages'.length));if(!/^\d{8,15}@s\.whatsapp\.net$/.test(jid))return fail(400,'Invalid conversation');if(!store?.getAgentSession?.(jid))return fail(404,'Conversation not activated');return res.end(JSON.stringify({jid,messages:store.messagesPage?.(jid,url.searchParams.get('limit'),url.searchParams.get('offset'))??[]}));
    }
    if(isAdminApi&&req.method==='GET'&&url.pathname==='/admin/api/status'){
      res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store'});
      return res.end(JSON.stringify({whatsapp:whatsapp.status?.()??null,darius:darius?.status?.()??null,mcp:{transport:'Streamable HTTP + STDIO',endpoint:'/mcp',tools:15,localOnly:true},application:{version,node:process.version},updatedAt:new Date().toISOString()}));
    }
    if(isAdminApi&&req.method==='GET'&&url.pathname==='/admin/api/wizard'){
      const saved=store?.getSetting?.('wizard');const progress=saved?JSON.parse(saved):{};const providerStatus=darius?.status?.().providers??[];const operational=providerStatus.some(item=>item.healthy&&item.name==='openai-api');return res.end(JSON.stringify({progress,steps:{administration:Boolean(adminAuth.status().configured),whatsapp:whatsapp.status?.().state==='connected',providers:operational,darius:Boolean(darius?.status?.().enabled),mcp:true,diagnostics:true},optional:['whatsapp','providers','darius']}));
    }
    if(isAdminApi&&req.method==='PUT'&&url.pathname==='/admin/api/wizard'){
      try{const body=await readJson();if(!body||typeof body.progress!=='object')throw Error('Invalid wizard progress');if(body.mode&&!['mcp-only','mcp-darius','darius-only'].includes(body.mode))throw Error('Invalid installation mode');const progress={...body.progress,...(body.mode?{mode:body.mode}:{})};store?.setSetting?.('wizard',progress);return res.end(JSON.stringify({ok:true,progress}));}catch(error){return fail(400,error.message);}
    }
    if(isAdminApi&&req.method==='GET'&&url.pathname==='/admin/api/qr'){
      try{const png=Buffer.from((await whatsapp.qrcode()).split(',')[1],'base64');res.writeHead(200,{'Content-Type':'image/png','Cache-Control':'no-store'});return res.end(png);}catch{return fail(409,'No active QR');}
    }
    if(isAdminApi&&req.method==='POST'&&url.pathname==='/admin/api/action'){
      try{
        const body=await readJson(); const action=body.action;
        const actions={
          'whatsapp-connect':()=>whatsapp.connect(), 'whatsapp-disconnect':()=>whatsapp.disconnect(),
          'whatsapp-unlink':()=>{if(body.confirm!==true)throw Error('Explicit confirmation required');return whatsapp.unlink?.();},
          'darius-pause':()=>darius?.pause(), 'darius-resume':()=>darius?.resume(),
          'darius-restart':()=>{darius?.stop();return darius?.start();},
          'conversation-close':()=>{if(!/^\d{8,15}@s\.whatsapp\.net$/.test(body.jid))throw Error('Invalid conversation');return darius?.closeConversation?.(body.jid)??{closed:false};},
          'conversation-pause':()=>{if(!/^\d{8,15}@s\.whatsapp\.net$/.test(body.jid))throw Error('Invalid conversation');return darius?.pauseConversation?.(body.jid);},
          'conversation-resume':()=>{if(!/^\d{8,15}@s\.whatsapp\.net$/.test(body.jid))throw Error('Invalid conversation');return darius?.resumeConversation?.(body.jid);},
          'contact-block':()=>{if(!/^\d{8,15}@s\.whatsapp\.net$/.test(body.jid))throw Error('Invalid contact');store?.blockContact?.(body.jid);return {blocked:true};},
          'contact-unblock':()=>{if(!/^\d{8,15}@s\.whatsapp\.net$/.test(body.jid))throw Error('Invalid contact');store?.unblockContact?.(body.jid);return {blocked:false};},
          'manual-send':()=>{if(!/^\d{8,15}$/.test(body.number)||typeof body.text!=='string'||!body.text.trim())throw Error('Invalid manual message');darius?.pauseConversation?.(`${body.number}@s.whatsapp.net`);return whatsapp.sendText(body.number,body.text,{source:'admin'});}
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
    config.openaiApiKey ? createOpenAIProvider({apiKey:config.openaiApiKey,model:config.openaiModel,timeoutMs:config.providerTimeoutMs}) : (config.dariusEnabled && config.codexIsolationAck && config.codexModel ? new StaticProvider() : null)
  ],{timeoutMs:config.providerTimeoutMs});
  const savedDarius=store.getSetting('darius');const persisted=savedDarius?JSON.parse(savedDarius):{};
  const dariusEnabled=config.dariusEnabled && Boolean(config.openaiApiKey || (config.codexIsolationAck && config.codexModel));
  const darius=createDarius({store,whatsapp,provider,enabled:dariusEnabled,inactivityMs:persisted.inactivityMs??config.dariusInactivityMs,maxTurns:persisted.maxTurns??config.maxTurns,maxContextChars:persisted.maxContextChars??config.maxContextChars,maxInboundChars:persisted.maxInboundChars??config.maxInboundChars,rateLimitPerMinute:persisted.rateLimitPerMinute??config.rateLimitPerMinute,concurrency:persisted.concurrency??4,policy:loadDariusPolicy()});
  if(dariusEnabled)darius.start();
  const server=createLocalServer(whatsapp,{token:config.localToken,admin:true,darius,store,dataDir:config.dataDir,adminRoot:resolve('admin/dist'),version:'0.1.0',adminAuth:createAdminSession({store,bootstrapSecret:config.adminBootstrapSecret})});
  await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(config.localPort,'127.0.0.1',resolve);});
  logger.write('info','started',{port:config.localPort,darius:config.dariusEnabled});
  console.error('Aray WhatsApp MCP listening on loopback');
  if(config.autoConnect)await whatsapp.connect();
  let closing=false;
  const stop=()=>{if(closing)return;closing=true;logger.write('info','stopping');darius.stop();whatsapp.disconnect();server.close();store.close();};
  const retentionTimer=setInterval(()=>{try{const retention={messagesDays:90,sessionsDays:30,auditDays:90,promptVersions:30,...(store.getSetting('retention')?JSON.parse(store.getSetting('retention')):{})};const result=store.cleanup(retention);store.audit('retention',JSON.stringify(result));}catch(error){store.audit('retention','failed');}},60*60*1000);retentionTimer.unref?.();
  const originalStop=stop;const safeStop=()=>{clearInterval(retentionTimer);originalStop();};
  process.once('SIGINT',safeStop);process.once('SIGTERM',safeStop);
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href)main().catch(()=>{console.error('Startup failed; verify configuration and ports');process.exitCode=1;});
