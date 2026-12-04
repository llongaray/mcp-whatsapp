export class ProviderUnavailable extends Error {
  constructor(message='Provider unavailable',{kind='internal',retryable=true}={}) {
    super(message);this.name='ProviderUnavailable';this.kind=kind;this.retryable=retryable;
  }
}

export function classifyProviderError(error) {
  if(error?.kind)return error.kind;
  const message=String(error?.message??error).toLowerCase();
  if(message.includes('auth')||message.includes('unauthorized')||message.includes('login'))return 'authentication';
  if(message.includes('rate')||message.includes('limit')||message.includes('quota'))return 'rate_limit';
  if(message.includes('timeout')||message.includes('timed out'))return 'timeout';
  if(message.includes('network')||message.includes('fetch')||message.includes('econn'))return 'network';
  if(message.includes('model')&&message.includes('available'))return 'model_unavailable';
  if(message.includes('empty')||message.includes('invalid response'))return 'invalid_response';
  return 'internal';
}

export class ProviderRouter {
  constructor(providers=[],{timeoutMs=30_000,failureThreshold=3,openMs=60_000,retryAttempts=2,now=()=>Date.now()}={}) {
    this.providers=providers.filter(Boolean).map(provider=>({provider,failures:0,openUntil:0,halfOpen:false,requests:0,failuresTotal:0,lastError:null,lastProviderUse:0}));
    this.timeoutMs=timeoutMs;this.failureThreshold=failureThreshold;this.openMs=openMs;this.retryAttempts=Math.max(1,retryAttempts);this.now=now;this.lastProvider=null;
  }
  async complete(request) {
    let last;
    for(const entry of this.providers){
      const now=this.now();
      if(entry.openUntil>now)continue;
      if(entry.openUntil>0&&!entry.halfOpen)entry.halfOpen=true;
      for(let attempt=0;attempt<this.retryAttempts;attempt++){
        entry.requests++;const controller=new AbortController();
        const timer=setTimeout(()=>controller.abort(new ProviderUnavailable('Provider timeout',{kind:'timeout'})),this.timeoutMs);
        try {
          const result=await entry.provider.complete({...request,signal:controller.signal});
          clearTimeout(timer);if(!result||typeof result.text!=='string'||!result.text.trim())throw new ProviderUnavailable('Invalid provider response',{kind:'invalid_response'});
          entry.failures=0;entry.openUntil=0;entry.halfOpen=false;entry.lastError=null;entry.lastProviderUse=this.now();this.lastProvider=entry.provider.name;
          return {...result,provider:entry.provider.name};
        } catch(error) {
          clearTimeout(timer);last=error;entry.failures++;entry.failuresTotal++;entry.lastError=classifyProviderError(error);
          if(entry.failures>=this.failureThreshold){entry.openUntil=this.now()+this.openMs;entry.halfOpen=false;break;}
        }
      }
    }
    throw new ProviderUnavailable(last?.message??'No AI provider available',{kind:classifyProviderError(last)});
  }
  metrics(){
    const now=this.now();
    return this.providers.map(({provider,failures,openUntil,halfOpen,requests,failuresTotal,lastError,lastProviderUse})=>({
      name:provider.name,requests,failures:failuresTotal,lastError,lastProviderUse,
      state:openUntil>now?'open':halfOpen?'half-open':'closed',healthy:openUntil<=now&&failures<this.failureThreshold
    }));
  }
}

export class StaticProvider {
  constructor(response='Darius está temporariamente indisponível. Tente novamente em alguns instantes.'){this.name='unavailable';this.response=response;}
  async complete(){return {text:this.response};}
}
