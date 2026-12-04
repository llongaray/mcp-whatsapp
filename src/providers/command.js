import { spawn, execFile } from 'node:child_process';

function runtimeEnv(extra={}) {
  return {PATH:process.env.PATH??'',SystemRoot:process.env.SystemRoot,TEMP:process.env.TEMP,TMP:process.env.TMP,ComSpec:process.env.ComSpec,...extra};
}

export function terminateChild(child) {
  if(!child?.pid)return;
  if(process.platform==='win32'){
    child.kill();
    execFile('taskkill.exe',['/PID',String(child.pid),'/T','/F'],{windowsHide:true},()=>{});
  } else {
    try{process.kill(-child.pid,'SIGTERM');}catch{child.kill('SIGTERM');}
  }
}

export function createCommandProvider({name,command,args=[],timeoutMs=45_000,spawnImpl=spawn}={}) {
  if(!name||!command)return null;
  return {name,async complete({system,prompt,signal}) {
    return new Promise((resolve,reject)=>{
      const child=spawnImpl(command,args,{env:runtimeEnv(),stdio:['pipe','pipe','pipe'],windowsHide:true,detached:process.platform!=='win32'});
      let out='',err='',settled=false;
      const finish=(error,result)=>{if(settled)return;settled=true;clearTimeout(timer);error?reject(error):resolve(result);};
      const timer=setTimeout(()=>{terminateChild(child);finish(new Error(`${name} timeout`));},timeoutMs);
      const abort=()=>{terminateChild(child);finish(new Error(`${name} cancelled`));};
      signal?.addEventListener('abort',abort,{once:true});
      child.stdout.on('data',chunk=>{out+=chunk;});child.stderr.on('data',chunk=>{err+=chunk;});
      child.on('error',error=>finish(error));
      child.on('close',code=>{signal?.removeEventListener('abort',abort);if(code!==0)return finish(new Error(err.trim()||`${name} exited with ${code}`));finish(null,{text:out.trim()});});
      child.stdin.end(`${system}\n\n${prompt}`);
    });
  }};
}
