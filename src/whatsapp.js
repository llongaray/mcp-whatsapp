import * as baileys from '@whiskeysockets/baileys';
import pino from 'pino';
import QRCode from 'qrcode';
import { createHash } from 'node:crypto';
import { numberToJid, requireAllowed, mediaBytes } from './policy.js';
import { SerialQueue } from './queue/serial-queue.js';
const { BufferJSON, initAuthCreds, proto, DisconnectReason } = baileys;
const makeSocket=baileys.makeWASocket ?? baileys.default?.default ?? baileys.default;
const encode=x=>JSON.stringify(x,BufferJSON.replacer);
const decode=x=>JSON.parse(x,BufferJSON.reviver);

export function sqliteAuth(store) {
  const saved=store.get('creds');
  const creds=saved ? decode(saved) : initAuthCreds();
  return {
    state:{creds,keys:{
      async get(type,ids) {
        const out={};
        for(const id of ids) {
          const value=store.get('key:'+type+':'+id);
          if(value!==null) {
            let item=decode(value);
            if(type==='app-state-sync-key') item=proto.Message.AppStateSyncKeyData.fromObject(item);
            out[id]=item;
          }
        }
        return out;
      },
      async set(data) {
        const entries=[];
        for(const [type,items] of Object.entries(data))
          for(const [id,value] of Object.entries(items)) entries.push(['key:'+type+':'+id,value==null?null:encode(value)]);
        store.write(entries);
      }
    }},
    saveCreds:()=>store.write([['creds',encode(creds)]])
  };
}
export function createWhatsApp({store,allowed,socketFactory=makeSocket,authFactory=sqliteAuth,onIncoming=null}) {
  let socket=null, state='disconnected', qr=null, timer=null, generation=0, paused=false, attempts=0, starting=false;
  const sendsInFlight=new Map();
  const sendQueue=new SerialQueue({concurrency:4});
  const logger=pino({level:'silent'});
  function status(){return {state,paused,qrAvailable:Boolean(qr),authorizedChats:allowed.size};}
  function cancel(){if(timer)clearTimeout(timer);timer=null;}
  async function connect(){
    if(socket||starting)return status();
    starting=true;cancel();const epoch=++generation;state='connecting';qr=null;
    try{
      const auth=authFactory(store);
      const s=socketFactory({auth:auth.state,logger,markOnlineOnConnect:false,syncFullHistory:false});
      socket=s;
      s.ev.on('creds.update',()=>{if(epoch===generation)auth.saveCreds();});
      s.ev.on('connection.update',u=>{
        if(epoch!==generation)return;
        if(u.qr){qr=u.qr;state='qr';}
        if(u.connection==='open'){qr=null;state='connected';attempts=0;}
        if(u.connection==='close'){
          socket=null;qr=null;state='disconnected';
          const code=u.lastDisconnect?.error?.output?.statusCode;
          if(code===DisconnectReason.loggedOut){state='logged_out';return;}
          const delay=code===DisconnectReason.restartRequired?250:Math.min(30000,1000*2**Math.min(attempts++,5));
          timer=setTimeout(()=>{timer=null;connect().catch(()=>{state='error';});},delay);
          timer.unref?.();
        }
      });
      s.ev.on('messages.upsert',({messages})=>{
        if(epoch!==generation)return;
        for(const m of messages??[]){
          const jid=m.key?.remoteJid,id=m.key?.id;
          if(!jid||!id||m.key?.fromMe||!jid.endsWith('@s.whatsapp.net'))continue;
          const body=m.message?.ephemeralMessage?.message??m.message;
          const text=body?.conversation??body?.extendedTextMessage?.text??body?.imageMessage?.caption??body?.videoMessage?.caption??'';
          const message={fromMe:false,text:String(text),kind:Object.keys(body??{})[0]??'unknown'};
          if(text&&onIncoming)void Promise.resolve(onIncoming({jid,number:jid.split('@',1)[0],id,text:String(text),message})).then(result=>{if(result?.record)store.saveMessage(jid,id,Number(m.messageTimestamp??0),message);}).catch(()=>{});
          else if(!onIncoming)store.saveMessage(jid,id,Number(m.messageTimestamp??0),message);
        }
      });
      s.ev.on('messages.update',updates=>{for(const update of updates??[]){const jid=update.key?.remoteJid,id=update.key?.id;if(!jid||!id||!update.update?.status)continue;const status={0:'failed',1:'queued',2:'sent',3:'delivered',4:'read',5:'read'}[Number(update.update.status)]??'unknown';store.updateMessageStatus?.(jid,id,status);}});
      return status();
    }catch(e){state='error';socket=null;throw e;}finally{starting=false;}
  }
  function disconnect(){++generation;cancel();const old=socket;socket=null;qr=null;state='disconnected';old?.end?.(undefined);return status();}
  function unlink(){disconnect();store.deleteWhatsAppAuth?.();state='disconnected';return status();}
  async function send(number,payload,{source='mcp'}={}){
    const jid=(source==='darius'||source==='admin') ? numberToJid(number) : requireAllowed(number,allowed);
    if(paused)throw Error('Agent paused');
    if(state!=='connected'||!socket)throw Error('WhatsApp not connected');
    const fingerprint=createHash('sha256').update(jid).update(JSON.stringify(payload, (_, value) => Buffer.isBuffer(value) ? value.toString('base64') : value)).digest('hex');
    const previous=sendsInFlight.get(fingerprint);
    if(previous)return previous;
    const operation=sendQueue.run(jid,async()=>{
    try{
      const result=await socket.sendMessage(jid,payload);
      if(result?.key?.id)store.saveMessage(jid,result.key.id,Math.floor(Date.now()/1000),{fromMe:true,text:payload.text??payload.caption??'',kind:Object.keys(payload)[0],status:'sent',origin:source});
      store.audit('send','ok');return {id:result?.key?.id??null};
    }catch(e){store.audit('send','failed');throw e;}
    });
    sendsInFlight.set(fingerprint,operation);
    try{return await operation;}finally{sendsInFlight.delete(fingerprint);}
  }
  return {
    status,connect,disconnect,unlink,
    setIncomingHandler(handler){onIncoming=handler;return status();},
    async reconnect(){disconnect();return connect();},
    async qrcode(){if(!qr)throw Error('No active QR');return QRCode.toDataURL(qr);},
    async waitConnection(seconds=30){const deadline=Date.now()+Math.min(seconds,60)*1000;while(Date.now()<deadline&&state!=='connected'&&state!=='logged_out')await new Promise(r=>setTimeout(r,250));return status();},
    sendText:(n,text,options)=>send(n,{text},options),
    sendMedia:(n,kind,base64,options={})=>{
      const bytes=mediaBytes(base64);
      if(kind==='image')return send(n,{image:bytes,caption:options.caption??''},options);
      if(kind==='audio')return send(n,{audio:bytes,mimetype:options.mime,ptt:false},options);
      return send(n,{document:bytes,mimetype:options.mime,fileName:options.filename},options);
    },
    readMessages:(n,limit)=>store.messages(requireAllowed(n,allowed),limit),
    contacts:()=>store.contacts().filter(c=>allowed.has(c.jid)),
    pause(){paused=true;return status();},resume(){paused=false;return status();}
  };
}
