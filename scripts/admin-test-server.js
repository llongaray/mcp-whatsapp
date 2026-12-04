import { createStore } from '../src/store.js';
import { createLocalServer } from '../src/http.js';
import { createAdminSession } from '../src/security/admin-session.js';

const token='f'.repeat(64);const store=createStore(':memory:','a'.repeat(64));
const whatsapp={status:()=>({state:'qr',qrAvailable:true,authorizedChats:0}),qrcode:async()=> 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',connect:async()=>({}),disconnect:()=>({})};
const darius={status:()=>({enabled:false,sessions:0,processed:0,rejected:0,errors:0,queue:0,averageResponseMs:0,memory:1_000_000,uptime:10,providers:[],config:{inactivityMs:1_800_000,maxContextChars:12_000,maxInboundChars:4_096,maxTurns:20,rateLimitPerMinute:10,providerTimeoutMs:45_000}}),pause:()=>({}),resume:()=>({}),stop:()=>({}),start:()=>({}),updateConfig:()=>({})};
const adminAuth=createAdminSession({store,bootstrapSecret:'playwright-bootstrap'});adminAuth.setup('synthetic-admin-password','playwright-bootstrap');
const server=createLocalServer(whatsapp,{token,store,darius,adminRoot:process.cwd()+'/admin/dist',version:'test',adminAuth});server.listen(18767,'127.0.0.1');
const stop=()=>{server.close();store.close();};process.once('SIGTERM',stop);process.once('SIGINT',stop);
