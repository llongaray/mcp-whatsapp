import { timingSafeEqual } from 'node:crypto';
export function equalToken(actual, expected) {
  if (typeof actual !== 'string' || typeof expected !== 'string' || expected.length < 32) return false;
  const a=Buffer.from(actual), b=Buffer.from(expected);
  return a.length===b.length && timingSafeEqual(a,b);
}
export function numberToJid(number) {
  if (!/^[1-9][0-9]{7,14}$/.test(number)) throw Error('Use E.164 digits without +');
  return number+'@s.whatsapp.net';
}
export function allowedJids(raw='') {
  return new Set(raw.split(',').map(x=>x.trim()).filter(Boolean).map(numberToJid));
}
export function requireAllowed(number, allowed) {
  const jid=numberToJid(number);
  if(!allowed.has(jid)) throw Error('Chat not authorized by ALLOWED_NUMBERS');
  return jid;
}
export function mediaBytes(base64) {
  if(typeof base64!=='string' || base64.length>7_000_000 || !/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(base64)) throw Error('Invalid or oversized base64');
  const bytes=Buffer.from(base64,'base64');
  if(!bytes.length || bytes.length>5*1024*1024) throw Error('Media size must be 1 byte to 5 MiB');
  return bytes;
}
