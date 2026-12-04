import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';

const PASSWORD_KEY = 'admin:password:v1';
const COOKIE = 'darius_admin_session';
const TTL_MS = 30 * 60 * 1000;

function digest(password, salt = randomBytes(16)) {
  return `${salt.toString('hex')}:${scryptSync(String(password), salt, 32).toString('hex')}`;
}
function validPassword(password, stored) {
  const [saltHex, hashHex] = String(stored ?? '').split(':');
  if (!/^[0-9a-f]{32}$/.test(saltHex) || !/^[0-9a-f]{64}$/.test(hashHex)) return false;
  const actual = scryptSync(String(password), Buffer.from(saltHex, 'hex'), 32);
  return timingSafeEqual(actual, Buffer.from(hashHex, 'hex'));
}
function cookies(header = '') { return Object.fromEntries(header.split(';').map(item => item.trim().split('=').map(decodeURIComponent)).filter(pair => pair.length === 2)); }
function cookie(name, value, maxAge) { return `${name}=${encodeURIComponent(value)}; HttpOnly; SameSite=Strict; Path=/admin; Max-Age=${maxAge}`; }

export function createAdminSession({ store, ttlMs = TTL_MS, bootstrapSecret = '', bootstrapTtlMs = 15 * 60 * 1000 } = {}) {
  const sessions = new Map();
  const attempts = new Map();
  const bootstrapExpiresAt = Date.now() + bootstrapTtlMs;
  let bootstrapUsed = false;
  const getPassword = () => store?.get(PASSWORD_KEY) ?? null;
  const limited = ip => {
    const now = Date.now(); const recent = (attempts.get(ip) ?? []).filter(time => now - time < 60_000);
    if (recent.length >= 8) return true; recent.push(now); attempts.set(ip, recent); return false;
  };
  const setup = (password, suppliedSecret) => {
    if (getPassword() || bootstrapUsed) throw Error('Admin authentication is already configured');
    if (Date.now() >= bootstrapExpiresAt) throw Object.assign(Error('Bootstrap secret expired'), { statusCode: 410 });
    const expected=Buffer.from(String(bootstrapSecret)), actual=Buffer.from(String(suppliedSecret??''));
    if (!bootstrapSecret || expected.length!==actual.length || !timingSafeEqual(expected,actual)) throw Object.assign(Error('Invalid or unavailable bootstrap secret'), { statusCode: 403 });
    if (typeof password !== 'string' || password.length < 12) throw Error('Admin password must contain at least 12 characters');
    if (!store?.write) throw Error('Encrypted admin storage is unavailable');
    store.write([[PASSWORD_KEY, digest(password)]]);
    bootstrapUsed = true;
    return { configured: true };
  };
  const invalidateAll = () => sessions.clear();
  const changePassword = (password, nextPassword) => { if (!validPassword(password, getPassword())) throw Object.assign(Error('Invalid admin credentials'), { statusCode: 401 }); if (typeof nextPassword !== 'string' || nextPassword.length < 12) throw Error('Admin password must contain at least 12 characters'); store.write([[PASSWORD_KEY, digest(nextPassword)] ]); invalidateAll(); return { changed: true }; };
  const login = (password, ip = 'loopback') => {
    if (limited(ip)) throw Object.assign(Error('Too many authentication attempts'), { statusCode: 429 });
    if (!getPassword() || !validPassword(password, getPassword())) throw Object.assign(Error('Invalid admin credentials'), { statusCode: 401 });
    const id = randomBytes(32).toString('base64url'); const csrf = randomBytes(24).toString('base64url');
    sessions.set(id, { csrf, expiresAt: Date.now() + ttlMs });
    return { cookie: cookie(COOKIE, id, Math.floor(ttlMs / 1000)), csrf, expiresAt: Date.now() + ttlMs };
  };
  const authenticate = (req, { mutate = false } = {}) => {
    const id = cookies(req.headers.cookie)[COOKIE]; const session = sessions.get(id);
    if (!id || !session || session.expiresAt <= Date.now()) { if (id) sessions.delete(id); return false; }
    if (mutate && req.headers['x-csrf-token'] !== session.csrf) return false;
    session.expiresAt = Date.now() + ttlMs; return true;
  };
  const logout = req => { const id = cookies(req.headers.cookie)[COOKIE]; sessions.delete(id); return cookie(COOKIE, '', 0); };
  const status = () => ({ configured: Boolean(getPassword()), setupRequired: !getPassword() && !bootstrapUsed && Date.now() < bootstrapExpiresAt, bootstrapExpiresAt, ttlMinutes: Math.floor(ttlMs / 60_000) });
  return { setup, login, authenticate, logout, status, invalidateAll, changePassword, cookieName: COOKIE };
}

export function adminSecurityHeaders(res) {
  res.setHeader('Content-Security-Policy', "default-src 'self'; connect-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; script-src 'self'; font-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'");
  res.setHeader('X-Content-Type-Options', 'nosniff'); res.setHeader('X-Frame-Options', 'DENY'); res.setHeader('Referrer-Policy', 'no-referrer'); res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
}
