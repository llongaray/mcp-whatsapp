import { useState } from 'react';

let csrfTokenRef = '';
export function SetupLogin({ setupRequired, onLogin, api }: { setupRequired: boolean; onLogin: (csrf: string) => void; api: <T>(path: string, options?: RequestInit) => Promise<T> }) {
  const [bootstrap, setBootstrap] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [error, setError] = useState('');
  const submit = async () => {
    try {
      if (setupRequired) {
        if (!bootstrap) throw Error('Informe o segredo temporário de bootstrap.');
        if (password.length < 12) throw Error('Use uma senha com pelo menos 12 caracteres.');
        if (password !== confirmation) throw Error('A confirmação da senha não confere.');
        await api('/admin/api/auth/setup', { method: 'POST', body: JSON.stringify({ bootstrapSecret: bootstrap, password }) });
      }
      const result = await api<{ csrf: string }>('/admin/api/auth/login', { method: 'POST', body: JSON.stringify({ password }) });
      csrfTokenRef = result.csrf;
      onLogin(csrfTokenRef);
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Falha de autenticação'); }
  };
  return <main className="login"><div className="login-box"><div className="brand"><div className="brand-mark">D</div><div><strong>Darius</strong><span>control room</span></div></div><p className="eyebrow">{setupRequired ? 'Configuração inicial' : 'Acesso administrativo local'}</p><h1>{setupRequired ? 'Crie o acesso local.' : 'Entrar na sala de controle.'}</h1><p className="muted">{setupRequired ? 'O segredo temporário expira e só pode ser usado uma vez.' : 'A sessão usa cookie HttpOnly e expira automaticamente.'}</p>{setupRequired && <label className="login-label">Segredo temporário<input type="password" value={bootstrap} onChange={event => setBootstrap(event.target.value)} autoComplete="one-time-code" /></label>}<label className="login-label">Senha administrativa<input type="password" value={password} onChange={event => setPassword(event.target.value)} autoComplete={setupRequired ? 'new-password' : 'current-password'} /></label>{setupRequired && <label className="login-label">Confirme a senha<input type="password" value={confirmation} onChange={event => setConfirmation(event.target.value)} autoComplete="new-password" /></label>}{error && <p className="form-error" role="alert">{error}</p>}<button className="button primary login-button" disabled={!password || (setupRequired && (!bootstrap || !confirmation))} onClick={() => void submit()}>{setupRequired ? 'Criar acesso' : 'Acessar painel'}</button><small>Somente 127.0.0.1; nenhum token MCP no navegador.</small></div></main>;
}
