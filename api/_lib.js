/* Shared by the /api functions: storage, listings and sign-in.
   Data lives in the project's private Vercel Blob store. Production and preview
   deployments use separate folders, so a test never changes the live site. */
import { get, head, put, BlobNotFoundError, BlobPreconditionFailedError } from '@vercel/blob';
import { createHmac, randomBytes, scryptSync, timingSafeEqual, createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = (process.env.VERCEL_ENV || 'development') + '/';
export const SESSION_DAYS = 7;

export class Problem extends Error { constructor(status, message) { super(message); this.status = status; } }

/* The etag is read before the content, so a change in between makes the next save fail safely */
export async function readJson(name, forEdit = true) {
  let etag = null;
  if (forEdit) try { etag = (await head(ROOT + name)).etag; } catch (e) { if (e instanceof BlobNotFoundError) return { data: null, etag: null }; throw e; }
  const r = await get(ROOT + name, { access: 'private', useCache: false });
  if (!r || !r.stream) return { data: null, etag: null };
  return { data: JSON.parse(await new Response(r.stream).text()), etag };
}
/* Refuses to overwrite a change someone else saved in the meantime */
export async function writeJson(name, data, etag) {
  try {
    const o = { access: 'private', contentType: 'application/json', addRandomSuffix: false };
    if (etag) { o.allowOverwrite = true; o.ifMatch = etag; }
    return await put(ROOT + name, JSON.stringify(data), o);
  } catch (e) {
    if (e instanceof BlobPreconditionFailedError || /already exists/i.test(e.message)) throw new Problem(409, 'Something changed since this page loaded. Reload and try again.');
    throw e;
  }
}
export const readPhoto = id => get(ROOT + 'photos/' + id, { access: 'private' });
export const writePhoto = (id, bytes, type) => put(ROOT + 'photos/' + id, bytes, { access: 'private', contentType: type, addRandomSuffix: false });

/* Until the first save, the listings are the copy in listings.js */
function seed() {
  const t = readFileSync(join(process.cwd(), 'listings.js'), 'utf8');
  return JSON.parse(t.slice(t.indexOf('=', t.indexOf('MARYOTT_LISTINGS')) + 1).trim().replace(/;$/, ''));
}
export async function readListings(forEdit = true) {
  const r = await readJson('listings.json', forEdit);
  return r.data ? { listings: r.data, etag: r.etag } : { listings: seed(), etag: null };
}

/* ---------- Password and session ---------- */
const sha = s => createHash('sha256').update(s).digest('hex');
const same = (a, b) => { const x = Buffer.from(a), y = Buffer.from(b); return x.length === y.length && timingSafeEqual(x, y); };
const hash = (password, salt) => scryptSync(password.normalize('NFKC'), salt, 64, { N: 32768, r: 8, p: 1, maxmem: 67108864 }).toString('hex');

export const readAuth = () => readJson('auth.json');
export function checkPassword(auth, password) { return same(hash(password, auth.salt), auth.hash); }
/* Each setup code works once. To reset a lost password, change ADMIN_SETUP_CODE and redeploy. */
export function setupOpen(auth) { const c = process.env.ADMIN_SETUP_CODE; return !!c && (!auth || auth.usedCode !== sha(c)); }
export function checkCode(code) { return same(sha(code), sha(process.env.ADMIN_SETUP_CODE || randomBytes(16).toString('hex'))); }
export async function savePassword(password, current, etag) {
  if (typeof password !== 'string' || password.length < 12 || password.length > 200) throw new Problem(400, 'Use a password of at least 12 characters.');
  const salt = randomBytes(16).toString('hex');
  /* A new secret signs out every other device */
  const auth = { salt, hash: hash(password, salt), secret: randomBytes(32).toString('hex'), usedCode: process.env.ADMIN_SETUP_CODE ? sha(process.env.ADMIN_SETUP_CODE) : current && current.usedCode };
  await writeJson('auth.json', auth, etag);
  return auth;
}
const sign = (secret, v) => createHmac('sha256', secret).update(v).digest('hex');
export function startSession(res, auth) {
  const until = String(Date.now() + SESSION_DAYS * 864e5);
  res.setHeader('Set-Cookie', `mlex_admin=${until}.${sign(auth.secret, until)}; Path=/api; Max-Age=${SESSION_DAYS * 86400}; HttpOnly; Secure; SameSite=Strict`);
}
export function endSession(res) { res.setHeader('Set-Cookie', 'mlex_admin=; Path=/api; Max-Age=0; HttpOnly; Secure; SameSite=Strict'); }
export function signedIn(req, auth) {
  const m = /(?:^|;\s*)mlex_admin=(\d+)\.([0-9a-f]{64})(?:;|$)/.exec(req.headers.cookie || '');
  return !!(auth && m && Number(m[1]) > Date.now() && same(m[2], sign(auth.secret, m[1])));
}
export function sameSite(req) {
  let host = ''; try { host = new URL(req.headers.origin).host; } catch { /* no origin */ }
  return host !== '' && host === (req.headers['x-forwarded-host'] || req.headers.host);
}
export const monthOf = day => 'stats/' + day.slice(0, 7) + '.json';
export const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Detroit' }).format(new Date());
