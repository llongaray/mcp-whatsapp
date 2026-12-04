export function createOpenAIProvider({ apiKey, model='gpt-4.1-mini', baseUrl='https://api.openai.com/v1', timeoutMs=45_000, fetchImpl=globalThis.fetch }={}) {
  return {
    name:'openai-api',
    async complete({system='',prompt='',signal}={}) {
      if(!apiKey) throw Object.assign(new Error('OpenAI API is disabled or not configured'),{code:'AUTHENTICATION'});
      const controller=new AbortController();const timer=setTimeout(()=>controller.abort(),timeoutMs);const onAbort=()=>controller.abort();signal?.addEventListener('abort',onAbort,{once:true});
      try { const response=await fetchImpl(`${baseUrl.replace(/\/$/,'')}/responses`,{method:'POST',headers:{authorization:`Bearer ${apiKey}`,'content-type':'application/json'},body:JSON.stringify({model,input:[{role:'system',content:system},{role:'user',content:prompt}]}),signal:controller.signal}); if(!response.ok){const error=new Error(`OpenAI API returned ${response.status}`);error.code=response.status===401?'AUTHENTICATION':response.status===429?'RATE_LIMIT':response.status>=500?'NETWORK':'PROVIDER';throw error;} const body=await response.json();const text=body.output_text??body.output?.flatMap(item=>item.content??[]).map(item=>item.text??'').join('')??'';if(!text.trim())throw Object.assign(new Error('OpenAI API returned an empty response'),{code:'INVALID_RESPONSE'});return {text,provider:'openai-api',model}; }
      catch(error){if(error.name==='AbortError')throw Object.assign(new Error('OpenAI API timeout'),{code:'TIMEOUT'});throw error;} finally {clearTimeout(timer);signal?.removeEventListener('abort',onAbort);}
    }
  };
}
