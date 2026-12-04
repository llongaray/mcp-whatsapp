export function readConfig(env=process.env) {
  const inactivityMinutes=Number(env.DARIUS_INACTIVITY_MINUTES??30);
  if(!Number.isFinite(inactivityMinutes)||inactivityMinutes<1||inactivityMinutes>24*60)throw Error('DARIUS_INACTIVITY_MINUTES must be between 1 and 1440');
  const localPort=Number(env.LOCAL_PORT??18765);
  if(!Number.isInteger(localPort)||localPort<1024||localPort>65535)throw Error('LOCAL_PORT is invalid');
  const numeric={providerTimeoutMs:Number(env.DARIUS_PROVIDER_TIMEOUT_MS??45_000),maxContextChars:Number(env.DARIUS_MAX_CONTEXT_CHARS??12_000),maxInboundChars:Number(env.DARIUS_MAX_INBOUND_CHARS??4_096),maxTurns:Number(env.DARIUS_MAX_TURNS??20),rateLimitPerMinute:Number(env.DARIUS_RATE_LIMIT_PER_MINUTE??10)};
  if(Object.values(numeric).some(value=>!Number.isFinite(value)||value<=0))throw Error('Darius numeric configuration is invalid');
  return {
    dataDir:env.DATA_DIR??'data',localPort,localToken:env.LOCAL_TOKEN,adminBootstrapSecret:env.ADMIN_BOOTSTRAP_SECRET??'',
    allowedNumbers:env.ALLOWED_NUMBERS??'',autoConnect:env.AUTO_CONNECT==='true',
    dariusEnabled:env.DARIUS_ENABLED==='true',dariusInactivityMs:inactivityMinutes*60_000,
    codexModel:env.DARIUS_CODEX_MODEL,reasoningEffort:env.DARIUS_CODEX_REASONING_EFFORT??'low',
    codexHome:env.DARIUS_CODEX_HOME,codexIsolationAck:env.DARIUS_CODEX_ISOLATION_ACK==='true',openaiApiKey:env.OPENAI_API_KEY??'',openaiModel:env.OPENAI_MODEL??'gpt-4.1-mini',
    providerTimeoutMs:Number(env.DARIUS_PROVIDER_TIMEOUT_MS??45_000),maxContextChars:Number(env.DARIUS_MAX_CONTEXT_CHARS??12_000),
    maxInboundChars:Number(env.DARIUS_MAX_INBOUND_CHARS??4_096),maxTurns:Number(env.DARIUS_MAX_TURNS??20),rateLimitPerMinute:Number(env.DARIUS_RATE_LIMIT_PER_MINUTE??10)
  };
}
