import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';

const number=z.string().regex(/^[1-9][0-9]{7,14}$/);
const data=z.string().min(4).max(7_000_000);
const mime=z.string().regex(/^[a-zA-Z0-9.+-]+\/[a-zA-Z0-9.+-]+$/);
const filename=z.string().min(1).max(200).regex(/^[^\\/:*?"<>|\x00-\x1f]+$/);
export const specs=[
  ['whatsapp_status','Connection status',{},false,(w)=>w.status()],
  ['whatsapp_connect','Start pairing or restore session',{},true,(w)=>w.connect()],
  ['whatsapp_qrcode','Get current QR image (local admin only)',{},true,(w)=>w.qrcode()],
  ['whatsapp_wait_connection','Wait for connection',{seconds:z.number().int().min(1).max(60).default(30)},true,(w,a)=>w.waitConnection(a.seconds)],
  ['whatsapp_send_message','Send one explicitly requested message to an authorized chat',{number,text:z.string().min(1).max(4096)},false,(w,a)=>w.sendText(a.number,a.text)],
  ['whatsapp_send_file','Send a base64 document',{number,base64:data,mime,filename},false,(w,a)=>w.sendMedia(a.number,'file',a.base64,a)],
  ['whatsapp_send_image','Send base64 image',{number,base64:data,caption:z.string().max(1024).optional()},false,(w,a)=>w.sendMedia(a.number,'image',a.base64,a)],
  ['whatsapp_send_audio','Send base64 audio',{number,base64:data,mime},false,(w,a)=>w.sendMedia(a.number,'audio',a.base64,a)],
  ['whatsapp_read_messages','Read locally recorded messages for an authorized chat',{number,limit:z.number().int().min(1).max(100).default(30)},false,(w,a)=>w.readMessages(a.number,a.limit)],
  ['whatsapp_list_contacts','List authorized chats observed locally',{},false,(w)=>w.contacts()],
  ['whatsapp_disconnect','Close socket without unlinking device',{},true,(w)=>w.disconnect()],
  ['whatsapp_reconnect','Reconnect without deleting credentials',{},true,(w)=>w.reconnect()],
  ['whatsapp_agent_status','Agent pause and connection status',{},false,(w)=>w.status()],
  ['whatsapp_agent_pause','Block outgoing sends',{},true,(w)=>w.pause()],
  ['whatsapp_agent_resume','Allow outgoing sends again',{},true,(w)=>w.resume()]
];
export function buildServer(whatsapp,{admin=false,forward=null,darius=null}={}){
  const server=new McpServer({name:'aray-whatsapp',version:'0.1.0'});
  for(const [name,description,inputSchema,adminOnly,fn] of specs){
    if(adminOnly&&!admin)continue;
    server.registerTool(name,{description,inputSchema},async args=>{
      try{
        if(forward)return await forward(name,args);
        const target=darius&&name.startsWith('whatsapp_agent_')?darius:whatsapp;
        const result=await fn(target,args??{});
        if(name==='whatsapp_qrcode')return {content:[{type:'image',mimeType:'image/png',data:result.split(',')[1]}]};
        return {content:[{type:'text',text:JSON.stringify(result)}]};
      }catch(e){return {isError:true,content:[{type:'text',text:e?.message??'Operation failed'}]};}
    });
  }
  return server;
}
