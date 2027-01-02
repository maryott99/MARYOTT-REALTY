/* Everything the /admin page does. All but status, setup and login need a session. */
import { randomUUID } from 'node:crypto';
import { invalidateByTag } from '@vercel/functions';
import { Problem, readAuth, setupOpen, checkCode, checkPassword, savePassword, startSession, endSession, signedIn, sameSite, readListings, writeJson, writePhoto, readJson, monthOf, today } from './_lib.js';
import { MAX_WRITES } from './track.js';
import { findEmail, hunterReady } from './_hunter.js';
import { sierraCheck } from './_sierra.js';
import { email, edit, readLeads, readCompanies, readSettings, mail, mailReady } from './_leads.js';

/* Slows guessing: 5 wrong tries, then a 15 minute wait. Kept per server instance. */
const tries = new Map();
function guard(req) {
  const ip = String(req.headers['x-real-ip'] || req.headers['x-forwarded-for'] || ''), now = Date.now();
  if (tries.size > 1000) tries.clear();
  const t = tries.get(ip);
  if (t && now - t.at > 9e5) tries.delete(ip);
  else if (t && t.n >= 5) throw new Problem(429, 'Too many tries. Wait 15 minutes and try again.');
  return { fail() { const x = tries.get(ip) || { n: 0 }; tries.set(ip, { n: x.n + 1, at: now }); }, ok() { tries.delete(ip); } };
}
const str = (v, max, name, need) => { v = String(v ?? '').trim(); if (need && !v) throw new Problem(400, name + ' is required.'); if (v.length > max) throw new Problem(400, name + ' is too long.'); return v; };
const FACTS = ['Units', 'Beds', 'Baths', 'Sq ft', 'Condition', 'Annual revenue', 'Annual cash flow', 'Year established', 'Equipment and assets included'];

function apply(l, d) {
  const price = Number(d.price);
  if (d.price === '' || d.price == null || !Number.isFinite(price) || price < 0) throw new Problem(400, 'Enter the asking price as a number.');
  const next = { kind: d.kind === 'Business' ? 'Business' : 'Property', title: str(d.title, 200, 'Headline', true), category: str(d.category, 100, 'Type', true), city: str(d.city, 100, 'City', true), price, details: str(d.details, 10000, 'Description', true) };
  /* Spanish belongs to the old wording, so it goes when the English changes */
  if (l.es) for (const k of ['title', 'category', 'details']) if (next[k] !== l[k]) delete l.es[k];
  Object.assign(l, next);
  if ('principalEmail' in d) { const p = str(d.principalEmail, 200, 'Listing principal’s email'); if (p && !email(p)) throw new Problem(400, 'Check the listing principal’s email.'); if (p) l.principalEmail = p; else delete l.principalEmail; }
  l.facts = { ...l.facts };
  for (const k of FACTS) if (d.facts && k in d.facts) { const v = str(d.facts[k], 200, k); if (v) l.facts[k] = v; else delete l.facts[k]; }
  return l;
}
function photo(data) {
  const m = /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$/.exec(String(data));
  if (!m) throw new Problem(400, 'Choose a JPG, PNG or WebP photo.');
  const bytes = Buffer.from(m[2], 'base64');
  const real = bytes[0] === 0xff && bytes[1] === 0xd8 ? 'jpeg' : bytes.toString('latin1', 1, 4) === 'PNG' ? 'png' : bytes.toString('latin1', 8, 12) === 'WEBP' ? 'webp' : '';
  if (real !== m[1] || bytes.length > 3e6) throw new Problem(400, 'That photo could not be used. Try a smaller JPG.');
  return { bytes, type: 'image/' + real, id: randomUUID() + '.' + (real === 'jpeg' ? 'jpg' : real) };
}
async function change(edit) {
  const { listings, etag } = await readListings();
  const next = await edit(listings) || listings;
  await writeJson('listings.json', next, etag);
  try { await invalidateByTag('listings'); } catch (e) { console.error('Cache not cleared; listings update within 5 minutes', e); }
  return { listings: next };
}
const find = (a, id) => { const l = a.find(x => x.id === id); if (!l) throw new Problem(404, 'That record no longer exists. Reload the page.'); return l; };

const ACTIONS = {
  list: async () => ({ listings: (await readListings()).listings }),
  save: async b => {
    const p = b.photo ? photo(b.photo) : null;
    return change(async a => {
      const l = b.id ? find(a, b.id) : { id: randomUUID(), status: b.status === 'hidden' ? 'hidden' : 'live', facts: {} };
      apply(l, b);
      if (p) { await writePhoto(p.id, p.bytes, p.type); l.photo = '/api/photo?id=' + p.id; }
      if (!b.id) { if (!l.photo) throw new Problem(400, 'Add a cover photo.'); a.unshift(l); }
    });
  },
  show: b => change(a => { find(a, b.id).status = b.live ? 'live' : 'hidden'; }),
  remove: b => change(a => { find(a, b.id); return a.filter(x => x.id !== b.id); }),
  leads: async () => ({ leads: await readLeads(), companies: await readCompanies(), settings: await readSettings(), mailReady: mailReady(), hunterReady: hunterReady(), lookupReady: !!process.env.IPGEOLOCATION_API_KEY, reportReady: (process.env.CRON_SECRET || '').length >= 16 }),
  leadStatus: async b => {
    if (!['new', 'contacted', 'closed'].includes(b.status)) throw new Problem(400, 'Unknown status.');
    return { leads: await edit('leads.json', [], a => { find(a, b.id).status = b.status; return a; }) };
  },
  leadRemove: async b => ({ leads: await edit('leads.json', [], a => a.filter(x => x.id !== b.id)) }),
  companyStatus: async b => {
    if (!['new', 'contacted', 'closed'].includes(b.status)) throw new Problem(400, 'Unknown status.');
    return { companies: await edit('companies.json', [], a => { find(a, b.id).status = b.status; return a; }) };
  },
  companyRemove: async b => ({ companies: await edit('companies.json', [], a => a.filter(x => x.id !== b.id)) }),
  leadSettings: async b => {
    const to = str(b.leadsEmail, 200, 'Email'); if (to && !email(to)) throw new Problem(400, 'Check the email address.');
    return { settings: await edit('settings.json', {}, () => ({ leadsEmail: to, weekly: b.weekly === true, companyAlerts: b.companyAlerts === true, sierra: b.sierra === true })) };
  },
  findEmail: async b => findEmail(b),
  sierraCheck: async () => { await sierraCheck(); return { ok: true }; },
  leadTest: async () => {
    const s = await readSettings(); if (!s.leadsEmail) throw new Problem(400, 'Save an email address first.');
    await mail({ to: s.leadsEmail, subject: 'Test: lead emails are working', text: 'This is a test from your admin page. New leads will arrive at this address.' }); return { ok: true };
  },
  stats: async () => {
    const t = today(), prev = new Date(t.slice(0, 7) + '-01T12:00:00Z'); prev.setUTCDate(0);
    const [now, before] = await Promise.all([readJson(monthOf(t)), readJson(monthOf(prev.toISOString()))]);
    return { today: t, month: now.data, last: before.data, paused: !!now.data && now.data.writes >= MAX_WRITES };
  }
};
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  try {
    if (req.method !== 'POST' || !sameSite(req) || !/^application\/json/.test(req.headers['content-type'] || '')) throw new Problem(405, 'Not allowed.');
    const b = req.body || {}, { data: auth, etag } = await readAuth();
    if (b.action === 'status') return res.json({ signedIn: signedIn(req, auth), ready: !!auth });
    if (b.action === 'setup') {
      const g = guard(req);
      if (!setupOpen(auth)) throw new Problem(403, 'This setup link was already used. Sign in with your password.');
      if (!checkCode(String(b.code || ''))) { g.fail(); throw new Problem(403, 'This setup link is not valid.'); }
      startSession(res, await savePassword(b.password, auth, etag)); g.ok();
      return res.json({ ok: true });
    }
    if (b.action === 'login') {
      const g = guard(req);
      if (!auth || !checkPassword(auth, String(b.password || '').slice(0, 200))) { g.fail(); throw new Problem(401, 'That password is not right.'); }
      g.ok(); startSession(res, auth); return res.json({ ok: true });
    }
    if (b.action === 'logout') { endSession(res); return res.json({ ok: true }); }
    if (!signedIn(req, auth)) throw new Problem(401, 'Please sign in.');
    if (b.action === 'password') {
      const g = guard(req);
      if (!checkPassword(auth, String(b.current || '').slice(0, 200))) { g.fail(); throw new Problem(403, 'Your current password is not right.'); }
      startSession(res, await savePassword(b.password, auth, etag)); g.ok(); return res.json({ ok: true });
    }
    if (!Object.hasOwn(ACTIONS, b.action)) throw new Problem(400, 'Unknown action.');
    res.json(await ACTIONS[b.action](b));
  } catch (e) {
    if (!e.status) console.error(e);
    res.status(e.status || 500).json({ error: e.status ? e.message : 'Something went wrong. Please try again.' });
  }
}
