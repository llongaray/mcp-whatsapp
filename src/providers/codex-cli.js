import { spawn } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

export function createCodexCliProvider({command='codex',model,reasoningEffort='low',timeoutMs=45_000}={}) {
  if(!model)return null;
  return {name:'codex-cli',async complete({system,prompt}) {
    const cwd=await mkdtemp(join(tmpdir(),'darius-'));
    return new Promise((resolve,reject)=>{
      const child=spawn(command,['exec','--ephemeral','--ignore-user-config','--skip-git-repo-check','--sandbox','read-only','--model',model,'-c',`model_reasoning_effort=${reasoningEffort}`,'-C',cwd,'-'],{cwd,env:{PATH:process.env.PATH,HOME:process.env.HOME,USERPROFILE:process.env.USERPROFILE},stdio:['pipe','pipe','pipe'],windowsHide:true});
      let out='',err='',settled=false;
      const finish=(error,result)=>{if(settled)return;settled=true;clearTimeout(timer);void rm(cwd,{recursive:true,force:true}).finally(()=>error?reject(error):resolve(result));};
      const timer=setTimeout(()=>{child.kill();finish(new Error('Codex provider timeout'));},timeoutMs);
      child.stdout.on('data',chunk=>{out+=chunk;});child.stderr.on('data',chunk=>{err+=chunk;});
      child.on('error',error=>finish(error));
      child.on('close',code=>{if(code!==0)return finish(new Error(err.trim()||`Codex exited with ${code}`));finish(null,{text:out.trim()});});
      child.stdin.end(`${system}\n\n${prompt}`);
    });
  }};
}
