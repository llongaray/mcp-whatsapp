import { spawn } from 'node:child_process';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { isAbsolute, join, resolve } from 'node:path';
import { terminateChild } from './command.js';
import { ProviderUnavailable } from './router.js';

const allowedEfforts=new Set(['none','minimal','low','medium','high','xhigh','max']);

export function createCodexCliProvider({command='codex',model,reasoningEffort='low',codexHome,isolationAck=false,timeoutMs=45_000,spawnImpl=spawn}={}) {
  if(!model||!codexHome||!isAbsolute(codexHome)||!isolationAck||!allowedEfforts.has(reasoningEffort))return null;
  return {name:'codex-cli',isolation:'read-only-dedicated-home',async complete({system,prompt,signal}) {
    const cwd=await mkdtemp(join(tmpdir(),'darius-codex-')),outputFile=join(cwd,'final-response.txt');
    return new Promise((resolveResult,reject)=>{
      const args=['--no-daemon','exec','--ephemeral','--ignore-user-config','--skip-git-repo-check','--sandbox','read-only','--model',model,'--config',`model_reasoning_effort=${reasoningEffort}`,'--json','--output-last-message',outputFile,'-C',cwd,'-'];
      const env={PATH:process.env.PATH??'',SystemRoot:process.env.SystemRoot,TEMP:process.env.TEMP,TMP:process.env.TMP,ComSpec:process.env.ComSpec,CODEX_HOME:resolve(codexHome)};
      const child=spawnImpl(command,args,{cwd,env,stdio:['pipe','pipe','pipe'],windowsHide:true,detached:process.platform!=='win32'});
      let stderr='',settled=false;
      const finish=async(error,result)=>{if(settled)return;settled=true;clearTimeout(timer);await rm(cwd,{recursive:true,force:true});error?reject(error):resolveResult(result);};
      const timer=setTimeout(()=>{terminateChild(child);void finish(new ProviderUnavailable('Codex provider timeout',{kind:'timeout'}));},timeoutMs);
      const abort=()=>{terminateChild(child);void finish(new ProviderUnavailable('Codex provider cancelled',{kind:'timeout'}));};
      signal?.addEventListener('abort',abort,{once:true});
      child.stdout.on('data',()=>{});child.stderr.on('data',chunk=>{stderr+=chunk.toString().slice(0,64*1024);});
      child.on('error',error=>void finish(new ProviderUnavailable(error.message,{kind:'internal'})));
      child.on('close',async code=>{
        signal?.removeEventListener('abort',abort);
        if(code!==0)return finish(new ProviderUnavailable(stderr.trim()||`Codex exited with ${code}`,{kind:classifyCodexError(stderr)}));
        try{const text=(await readFile(outputFile,'utf8')).trim();if(!text)throw new Error('Codex returned an empty final response');await finish(null,{text});}
        catch(error){await finish(new ProviderUnavailable(error.message,{kind:'invalid_response'}));}
      });
      child.stdin.end(`${system}\n\n${prompt}`);
    });
  }};
}

function classifyCodexError(text) {
  const value=String(text).toLowerCase();
  if(value.includes('auth')||value.includes('login'))return 'authentication';
  if(value.includes('rate')||value.includes('limit')||value.includes('quota'))return 'rate_limit';
  if(value.includes('model')&&value.includes('available'))return 'model_unavailable';
  if(value.includes('network')||value.includes('connect'))return 'network';
  return 'internal';
}
