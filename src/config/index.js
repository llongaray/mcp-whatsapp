export function readConfig(env=process.env) {
  const inactivityMinutes=Number(env.DARIUS_INACTIVITY_MINUTES??30);
  if(!Number.isFinite(inactivityMinutes)||inactivityMinutes<1||inactivityMinutes>24*60)throw Error('DARIUS_INACTIVITY_MINUTES must be between 1 and 1440');
  const localPort=Number(env.LOCAL_PORT??18765);
  if(!Number.isInteger(localPort)||localPort<1024||localPort>65535)throw Error('LOCAL_PORT is invalid');
  return {
    dataDir:env.DATA_DIR??'data',localPort,localToken:env.LOCAL_TOKEN,
    allowedNumbers:env.ALLOWED_NUMBERS??'',autoConnect:env.AUTO_CONNECT==='true',
    dariusEnabled:env.DARIUS_ENABLED==='true',dariusInactivityMs:inactivityMinutes*60_000,
    codexModel:env.DARIUS_CODEX_MODEL,reasoningEffort:env.DARIUS_CODEX_REASONING_EFFORT??'low',
    providerTimeoutMs:Number(env.DARIUS_PROVIDER_TIMEOUT_MS??45_000)
  };
}
