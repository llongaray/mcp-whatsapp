export class ProviderUnavailable extends Error { constructor(message='Provider unavailable'){super(message);this.name='ProviderUnavailable';} }

export class ProviderRouter {
  constructor(providers=[],{timeoutMs=30_000,failureThreshold=3,openMs=60_000,retryAttempts=2}={}) {
    this.providers=providers.filter(Boolean).map(provider=>({provider,failures:0,openUntil:0,requests:0,failuresTotal:0}));
    this.timeoutMs=timeoutMs;this.failureThreshold=failureThreshold;this.openMs=openMs;this.retryAttempts=Math.max(1,retryAttempts);
  }
  async complete(request) {
    let last;
    for(const entry of this.providers){
      if(entry.openUntil>Date.now())continue;
      for(let attempt=0;attempt<this.retryAttempts;attempt++){
        entry.requests++;
        try {
          const result=await Promise.race([entry.provider.complete(request),new Promise((_,reject)=>setTimeout(()=>reject(new ProviderUnavailable('Provider timeout')),this.timeoutMs))]);
          entry.failures=0;return {...result,provider:entry.provider.name};
        } catch(error) {
          last=error;entry.failures++;entry.failuresTotal++;
          if(entry.failures>=this.failureThreshold){entry.openUntil=Date.now()+this.openMs;break;}
        }
      }
    }
    throw new ProviderUnavailable(last?.message??'No AI provider available');
  }
  metrics(){return this.providers.map(({provider,failures,openUntil,requests,failuresTotal})=>({name:provider.name,requests,failures:failuresTotal,healthy:openUntil<=Date.now()&&failures< this.failureThreshold}));}
}

export class StaticProvider {
  constructor(response='Darius está configurado, mas nenhum provedor de IA está disponível.'){this.name='static';this.response=response;}
  async complete(){return {text:this.response};}
}
