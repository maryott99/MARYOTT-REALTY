/* Counts visits. Keeps daily totals only: no names, emails, IP addresses or visit ids.
   When a visit comes from an office network, the organization is saved as a company lead.
   The IP address is used for that lookup and then dropped.
   Visits are saved in batches, at most MAX_WRITES times a month. The free Vercel plan
   shuts storage off for 30 days past its limit, which would take the listings with it. */
import { waitUntil } from '@vercel/functions';
import { readJson, writeJson, monthOf, today, sameSite } from './_lib.js';
import { readListings } from './_lib.js';
import { company, companyLeads, ipOf, optedOut } from './_leads.js';
export const MAX_WRITES = 1200;
const WAIT = Number(process.env.TRACK_WAIT_MS || 15000);
const TYPES = ['visit', 'view', 'save', 'inquiry', 'message', 'signup'];
let queue = [], timer = false, resting = 0;

const text = (v, n) => String(v || '').replace(/[^\p{L}\p{N} .,\-]/gu, '').slice(0, n);
function add(o, k) { if (!k) return; if (!Object.hasOwn(o, k) && Object.keys(o).length >= 200) k = 'Other'; o[k] = (Object.hasOwn(o, k) ? o[k] : 0) + 1; }

async function flush() {
  await new Promise(r => setTimeout(r, WAIT));
  const batch = queue; queue = []; timer = false;
  for (const e of batch.filter(e => e.ip).slice(0, 60)) e.org = await company(e.ip);
  const found = batch.filter(e => e.org).map(e => ({ org: e.org, listing: e.type === 'view' ? e.listing : '' }));
  const day = today(), name = monthOf(day);
  for (let i = 0; i < 4; i++) {
    const { data, etag } = await readJson(name);
    const s = data || { writes: 0, days: {}, sources: {}, areas: {}, devices: {}, listings: {} };
    if (s.writes >= MAX_WRITES) { resting = Date.now() + 216e5; return; }
    s.writes += found.length ? 2 : 1;
    const d = s.days[day] ||= {};
    for (const e of batch) {
      d[e.type] = (d[e.type] || 0) + 1;
      if (e.type === 'visit') { add(s.sources, e.source || 'Direct or unknown'); add(s.areas, e.area); add(s.devices, e.device); }
      if (e.type === 'view' && e.listing) { add(s.listings, e.listing); add(d.l ||= {}, e.listing); if (e.org) { const c = d.c ||= {}; if (Object.hasOwn(c, e.listing) || Object.keys(c).length < 200) add(c[e.listing] ||= {}, e.org.name); } }
    }
    try { await writeJson(name, s, etag); if (found.length) await companyLeads(found, (await readListings(false)).listings, batch[0].site); if (process.env.VERCEL_ENV === 'preview') console.log('Visits saved', JSON.stringify(s)); return; }
    catch (e) { if (e.status !== 409) throw e; console.warn('Visits: save conflict, try', i + 1, etag); await new Promise(r => setTimeout(r, 200 + Math.random() * 800)); }
  }
}
export default async function handler(req, res) {
  if (req.method !== 'POST' || !sameSite(req)) return res.status(405).end();
  const b = req.body || {}, ua = String(req.headers['user-agent'] || '');
  res.status(204).end();
  if (!TYPES.includes(b.type) || Date.now() < resting || queue.length >= 500 || process.env.VERCEL_ENV !== 'preview' && /bot|crawl|spider|headless|preview/i.test(ua)) return;
  let city = ''; try { city = decodeURIComponent(req.headers['x-vercel-ip-city'] || ''); } catch { /* leave blank */ }
  const region = req.headers['x-vercel-ip-country-region'] || req.headers['x-vercel-ip-country'];
  queue.push({ type: b.type, site: 'https://' + (req.headers['x-forwarded-host'] || req.headers.host), ip: ['visit', 'view'].includes(b.type) && !optedOut(req) ? ipOf(req) : '', listing: /^[0-9a-f-]{36}$/.test(b.listing) ? b.listing : '', source: text(b.source, 60),
    area: text([city, region].filter(Boolean).join(', '), 60), device: /ipad|tablet/i.test(ua) ? 'Tablet' : /mobi|iphone|android/i.test(ua) ? 'Phone' : 'Computer' });
  if (!timer) { timer = true; waitUntil(flush().catch(e => console.error('Visits not saved', e))); }
}
