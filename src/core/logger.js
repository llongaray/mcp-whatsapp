import { appendFileSync, mkdirSync, renameSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';

export function createRotatingLogger(file,{maxBytes=5*1024*1024,backups=3}={}) {
  mkdirSync(dirname(file),{recursive:true,mode:0o700});
  function rotate(){
    try { if(statSync(file).size<maxBytes)return; } catch{return;}
    for(let i=backups-1;i>=0;i--){const from=i===0?file:`${file}.${i}`;const to=`${file}.${i+1}`;try{renameSync(from,to);}catch{}}
  }
  return {write(level,event,fields={}){rotate();appendFileSync(file,JSON.stringify({ts:new Date().toISOString(),level,event,...fields})+'\n',{mode:0o600});}};
}
