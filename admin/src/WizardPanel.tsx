import { useEffect, useState } from 'react';

const labels=['Administração local','Pareamento WhatsApp','Provedores de IA','Configuração do Darius','Integração MCP','Diagnóstico final'];
export function WizardPanel({ api }: { api:<T>(path:string,options?:RequestInit)=>Promise<T> }) {
  const [data,setData]=useState<any>(null);const [step,setStep]=useState(0);const [message,setMessage]=useState('');
  const load=async()=>setData(await api<any>('/admin/api/wizard'));useEffect(()=>{void load();},[]);
  if(!data)return <article className="panel"><h2>Assistente de configuração</h2><p>Carregando estado real…</p></article>;
  const keys=['administration','whatsapp','providers','darius','mcp','diagnostics'];const current=keys[step];const complete=Boolean(data.steps[current]);
  const save=async(next:number)=>{await api('/admin/api/wizard',{method:'PUT',body:JSON.stringify({progress:{...data.progress,lastStep:next,skipped:[...(data.progress?.skipped??[])]}})});setStep(next);setMessage('Progresso salvo no SQLite.');await load();};
  return <article className="panel wizard" aria-labelledby="wizard-title"><div className="panel-heading"><div><p className="eyebrow">Configuração inicial</p><h2 id="wizard-title">Assistente operacional</h2></div><span>{step+1}/6</span></div><ol>{labels.map((label,index)=><li key={label} className={index===step?'active':''}><button className="button quiet" onClick={()=>setStep(index)}>{label} — {data.steps[keys[index]]?'concluído':data.optional.includes(keys[index])?'opcional':'pendente'}</button></li>)}</ol><p>{complete?'O componente informa estado operacional real.':'Esta etapa ainda não está concluída; não será apresentada como operacional.'}</p><div className="actions"><button className="button quiet" disabled={step===0} onClick={()=>setStep(step-1)}>Anterior</button><button className="button primary" onClick={()=>void save(Math.min(5,step+1))}>{step===5?'Concluir':'Salvar e continuar'}</button>{data.optional.includes(current)&&<button className="button quiet" onClick={()=>void save(Math.min(5,step+1))}>Pular etapa opcional</button>}</div>{message&&<p className="form-feedback">{message}</p>}</article>;
}
