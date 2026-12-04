import { spawn } from 'node:child_process';

export function createCommandProvider({name,command,args=[],timeoutMs=45_000}={}) {
  if(!name||!command)return null;
  return {name,async complete({system,prompt}) {
    return new Promise((resolve,reject)=>{
      const child=spawn(command,args,{env:{PATH:process.env.PATH,USERPROFILE:process.env.USERPROFILE},stdio:['pipe','pipe','pipe'],windowsHide:true});
      let out='',err='';const timer=setTimeout(()=>{child.kill();reject(new Error(`${name} timeout`));},timeoutMs);
      child.stdout.on('data',chunk=>{out+=chunk;});child.stderr.on('data',chunk=>{err+=chunk;});
      child.on('error',error=>{clearTimeout(timer);reject(error);});
      child.on('close',code=>{clearTimeout(timer);if(code!==0)return reject(new Error(err.trim()||`${name} exited with ${code}`));resolve({text:out.trim()});});
      child.stdin.end(`${system}\n\n${prompt}`);
    });
  }};
}
