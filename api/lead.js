/* A visitor asks about a listing. Saves the lead, then emails the listing principal. */
import { randomUUID } from 'node:crypto';
import { waitUntil } from '@vercel/functions';
import { Problem, readListings, sameSite } from './_lib.js';
import { MAX_A_DAY, KEEP, WANT, BUYER, WHEN, clean, email, edit, company, visitor, optedOut, ipOf, mail, mailReady, recipients, readSettings, leadText } from './_leads.js';

import { person } from './_hunter.js';
import { sierraLead } from './_sierra.js';

const recent = new Map(); /* per server: 6 requests an hour from one connection */
function pace(ip) {
  const now = Date.now(), a = (recent.get(ip) || []).filter(t => now - t < 36e5);
  if (a.length >= 6) throw new Problem(429, 'Too many requests. Please try again later or call 313-807-3133.');
  if (recent.size > 2000) recent.clear();
  recent.set(ip, [...a, now]);
}
async function notify(lead, l, site) {
  const work = lead.about && await person(lead.email); /* skipped if the browser asks not to be tracked */
  if (work) lead.work = work;
  const settings = await readSettings(), to = mailReady() ? recipients(l, settings) : [], text = leadText(lead, site), flags = work ? { work } : {};
  const sent = await Promise.allSettled(to.map((t, i) => mail({ to: t, replyTo: lead.email, key: 'lead-' + lead.id + '-' + i, subject: 'New lead: ' + lead.name + ', ' + lead.listingTitle, text })));
  if (sent.some(r => r.status === 'rejected')) flags.emailFailed = true;
  if (settings.sierra === true) try { flags.sierra = await sierraLead(lead, text.replace(/\n\nReply to this email.*$/s, '')); } catch (e) { console.error(e.message); flags.sierra = 'failed'; }
  if (Object.keys(flags).length) await edit('leads.json', [], a => { const x = a.find(y => y.id === lead.id); if (x) Object.assign(x, flags); return a; });
}
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  try {
    if (req.method !== 'POST' || !sameSite(req) || !/^application\/json/.test(req.headers['content-type'] || '')) throw new Problem(405, 'Not allowed.');
    const b = req.body || {};
    if (b.website) return res.json({ ok: true }); /* filled in by a robot */
    const pick = (v, a, other = '') => a.includes(v) ? v : other;
    const x = { id: randomUUID(), t: Date.now(), status: 'new', listing: clean(b.listing, 40), want: pick(b.want, WANT, WANT[2]), name: clean(b.name, 100).replace(/\s+/g, ' '), email: email(b.email), phone: clean(b.phone, 40), callOk: b.callOk === true, buyer: pick(b.buyer, BUYER), when: pick(b.when, WHEN), message: clean(b.message, 3000), lang: b.lang === 'es' ? 'es' : 'en' };
    if (!x.name || !x.email || b.share !== true) throw new Problem(400, 'Please enter your name and a valid email, and agree to share them.');
    const l = (await readListings(false)).listings.find(y => y.id === x.listing && y.status === 'live');
    if (!l) throw new Problem(404, 'This listing is no longer available.');
    pace(ipOf(req));
    x.listingTitle = l.title;
    if (!optedOut(req)) { x.company = await company(ipOf(req)) || undefined; x.about = visitor(req, b.source); }
    await edit('leads.json', [], a => {
      if (a.filter(y => y.t > Date.now() - 864e5).length >= MAX_A_DAY) throw new Problem(429, 'We could not take your request right now. Please call 313-807-3133.');
      return [x, ...a].slice(0, KEEP);
    });
    res.json({ ok: true });
    waitUntil(notify(x, l, 'https://' + (req.headers['x-forwarded-host'] || req.headers.host)).catch(e => console.error('Lead email', e)));
  } catch (e) {
    if (!e.status) console.error(e);
    res.status(e.status || 503).json({ error: e.status ? e.message : 'Something went wrong.' });
  }
}
