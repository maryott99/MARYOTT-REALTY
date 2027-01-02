/* Sends "Request details" leads to Sierra Interactive. The API key is kept in Vercel
   Connect, linked to this project, and never appears here. */
import { randomBytes } from 'node:crypto';
import { getToken } from '@vercel/connect';
import { Problem } from './_lib.js';
const CONNECTOR = process.env.SIERRA_CONNECTOR || 'scl_YcCg2B4a0mci5PUM47Ah2g';
const API = 'https://api.sierrainteractivedev.com';

async function call(method, path, body) {
  let key; try { key = await getToken(CONNECTOR, { subject: { type: 'app' } }); } catch (e) { console.error('Sierra key not available:', e.name); throw new Problem(502, 'The saved Sierra key could not be used. Check the connector in Vercel.'); }
  const r = await fetch(API + path, { method, signal: AbortSignal.timeout(12000), headers: { 'Sierra-ApiKey': key, 'Content-Type': 'application/json' }, ...(body && { body: JSON.stringify(body) }) });
  const d = await r.json().catch(() => ({}));
  return { ok: r.ok && d.success !== false, status: r.status, data: d.data, error: String(d.errorMessage || d.message || '').replaceAll(key, '[key]').slice(0, 200) };
}
/* Only checks that Sierra accepts the key. Creates nothing. */
export async function sierraCheck() {
  const r = await call('GET', '/users');
  if (!r.ok) { console.error('Sierra check returned', r.status, r.error); throw new Problem(502, r.status === 401 || r.status === 403 ? 'Sierra did not accept the saved key. Save a new one in Vercel.' : 'Sierra answered with error ' + r.status + (r.error ? ': ' + r.error : ', with no reason given.')); }
}
export async function sierraLead(x, details) {
  const who = '/leads/get/' + encodeURIComponent(x.email), found = await call('GET', who);
  if (!found.ok && found.status >= 500 || [401, 403, 429].includes(found.status)) throw new Error('Sierra lookup returned ' + found.status);
  if (found.ok && found.data) {
    const n = await call('POST', '/leads/' + encodeURIComponent(x.email) + '/note', { message: details });
    if (!n.ok) throw new Error('Sierra note returned ' + n.status + ' ' + n.error);
    return 'note';
  }
  const names = x.name.split(' '), last = names.length > 1 ? names.pop() : '';
  const n = await call('POST', '/leads', { firstName: names.join(' '), lastName: last, email: x.email, password: randomBytes(18).toString('base64url'),
    ...(x.phone && x.callOk && { phone: x.phone }), leadType: 1, leadStatus: 'New', source: 'MLEX website', sendRegistrationEmail: false, tags: ['MLEX listing request'], note: details });
  if (!n.ok) throw new Error('Sierra add returned ' + n.status + ' ' + n.error);
  return 'added';
}
