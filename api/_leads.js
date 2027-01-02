/* Leads, company lookup and email. Settings in Vercel > Environment Variables:
     RESEND_API_KEY   from resend.com, sends the emails
     MAIL_FROM        the sender, on a domain verified at Resend, such as Leads <leads@your-domain.com>
     IPGEOLOCATION_API_KEY   from ipgeolocation.io, any paid plan. Names the company
     HUNTER_API_KEY   optional, from hunter.io, adds work and company details
     LEADS_EMAIL      optional, where leads go until an address is saved at /admin, Leads
     CRON_SECRET      any random 16+ characters, protects the weekly report
   Anything not set is simply skipped. Leads are always saved and shown at /admin. */
import { Problem, readJson, writeJson } from './_lib.js';
import { organization, hunterReady } from './_hunter.js';

export const MAX_A_DAY = 60, KEEP = 3000;
export const clean = (v, n) => String(v ?? '').replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, '').trim().slice(0, n);
export const email = v => { const s = clean(v, 200); return /^[^\s@<>"',;:()[\]\\]+@[^\s@<>"',;:()[\]\\]+\.[A-Za-z]{2,}$/.test(s) ? s : ''; };

/* Tries again if someone else saved at the same moment */
export async function edit(name, empty, fn) {
  for (let i = 0; ; i++) {
    const { data, etag } = await readJson(name), next = await fn(data || empty);
    try { await writeJson(name, next, etag); return next; }
    catch (e) { if (e.status !== 409 || i >= 4) throw e; await new Promise(r => setTimeout(r, 100 + Math.random() * 400)); }
  }
}
export const readLeads = async () => (await readJson('leads.json', false)).data || [];
export const readSettings = async () => ({ leadsEmail: process.env.LEADS_EMAIL || '', weekly: true, companyAlerts: true, ...(await readJson('settings.json', false)).data });

/* ---------- The organization that owns an office network ----------
   Home internet, phones, hosting and VPNs return nothing. The IP address is used for the
   lookup and never saved. */
const known = new Map();
/* General details only: city and state from Vercel, and the kind of device */
const plain = (v, n) => String(v || '').replace(/[^\p{L}\p{N} .,\-]/gu, '').slice(0, n);
export function visitor(req, source) {
  let city = ''; try { city = decodeURIComponent(req.headers['x-vercel-ip-city'] || ''); } catch { /* leave blank */ }
  const region = req.headers['x-vercel-ip-country-region'] || req.headers['x-vercel-ip-country'], ua = String(req.headers['user-agent'] || '');
  return { area: plain([city, region].filter(Boolean).join(', '), 60), device: /ipad|tablet/i.test(ua) ? 'Tablet' : /mobi|iphone|android/i.test(ua) ? 'Phone' : 'Computer', source: plain(source, 60) };
}
export const optedOut = req => req.headers['sec-gpc'] === '1' || req.headers.dnt === '1';
export const ipOf = req => String(req.headers['x-real-ip'] || req.headers['x-forwarded-for'] || '').split(',')[0].trim();
export async function company(ip) {
  const token = process.env.IPGEOLOCATION_API_KEY;
  if (!token || !/^[0-9a-f.:]{3,45}$/i.test(ip)) return null;
  if (known.has(ip)) return known.get(ip);
  let found = null;
  try {
    const r = await fetch('https://api.ipgeolocation.io/v3/ipgeo?fields=company&ip=' + encodeURIComponent(ip) + '&apiKey=' + encodeURIComponent(token), { headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(3000) });
    if (!r.ok) { console.error('Company lookup returned', r.status); return null; }
    const d = (await r.json()).company || {}; d.type = String(d.type || '').toLowerCase();
    if (['business', 'education', 'government'].includes(d.type) && clean(d.name, 80)) found = { name: clean(d.name, 80), domain: /^[a-z0-9.-]{3,80}$/i.test(d.domain || '') ? d.domain.toLowerCase() : '', type: d.type };
  } catch (e) { console.error('Company lookup failed', e.name); return null; }
  if (known.size > 500) known.clear();
  known.set(ip, found);
  return found;
}

/* ---------- Automatic company leads ----------
   Made when someone opens the site from an office network. Companies only: no person is
   identified. visits: [{ org: {name, domain, type}, listing }] */
const ABOUT = { area: 'Area', device: 'Device', source: 'Came from', lang: 'Language' };
const INFO = [['industry', 'Industry'], ['size', 'Employees'], ['location', 'Company location'], ['founded', 'Founded'], ['phone', 'Company phone'], ['email', 'Company email']];
export const readCompanies = async () => (await readJson('companies.json', false)).data || [];
export async function companyLeads(visits, listings, site, now = Date.now()) {
  const settings = await readSettings(), canMail = settings.companyAlerts && mailReady(), title = id => (listings.find(l => l.id === id) || {}).title;
  let mails = [];
  /* Company details from Hunter, looked up once and refreshed after 90 days */
  const info = new Map();
  if (hunterReady()) {
    const have = await readCompanies(), ask = [...new Set(visits.map(v => v.org.domain).filter(Boolean))].filter(x => !(now - ((have.find(c => c.id === x) || {}).infoAt || 0) < 90 * 864e5)).slice(0, 5);
    await Promise.all(ask.map(async x => { const o = await organization(x); if (o !== undefined) info.set(x, o); }));
  }
  await edit('companies.json', [], a => {
    mails = [];
    for (const v of visits) {
      const id = v.org.domain || v.org.name.toLowerCase();
      let c = a.find(x => x.id === id);
      if (!c) { c = { id, name: v.org.name, domain: v.org.domain, type: v.org.type, first: now, visits: 0, listings: {}, told: {}, status: 'new' }; a.push(c); }
      c.last = now;
      if (info.has(id)) { c.infoAt = now; if (info.get(id)) c.info = info.get(id); }
      if (!v.listing && v.about) for (const [k, x] of Object.entries(v.about)) if (x) { const o = (c.about ||= {})[k] ||= {}; if (Object.hasOwn(o, x) || Object.keys(o).length < 20) o[x] = (o[x] || 0) + 1; }
      if (!v.listing) c.visits++; else if (title(v.listing)) c.listings[v.listing] = (c.listings[v.listing] || 0) + 1;
      /* At most one alert a day about the company, and one a day to each listing's principal */
      const office = email(settings.leadsEmail).toLowerCase(), l = v.listing && listings.find(x => x.id === v.listing), owner = l ? email(l.principalEmail).toLowerCase() : '';
      const tell = (to, k) => { if (!canMail || !to || now - (c.told[k] || 0) < 864e5) return; c.told[k] = now; mails.push({ to, c }); };
      tell(office, 'office'); if (owner && owner !== office) tell(owner, l.id);
      if (owner && mails.length && mails.at(-1).to === owner) mails.at(-1).only = l.id;
    }
    return a.sort((x, y) => y.last - x.last).slice(0, 1000);
  });
  for (const { to, c, only } of mails.slice(0, 20)) {
    const seen = (only ? [only] : Object.keys(c.listings)).map(title).filter(Boolean);
    await mail({ to, key: 'co-' + now + '-' + c.id.slice(0, 80) + '-' + to.slice(0, 100), subject: c.name + ' opened your ' + (only ? 'listing' : 'website'),
      text: ['Someone on the network of ' + c.name + ' opened ' + (only ? 'your listing.' : 'your website.'), '', 'Company: ' + c.name, c.domain && 'Website: ' + c.domain, ...INFO.map(([k, n]) => c.info && c.info[k] && n + ': ' + c.info[k]), seen.length ? 'Listings viewed: ' + seen.join('; ') : 'Listings viewed: none yet', 'Visits so far: ' + Math.max(1, c.visits) + (c.visits > 1 ? ' (returning)' : ' (new)'), ...Object.entries(ABOUT).map(([k, n]) => c.about && c.about[k] && n + ': ' + Object.keys(c.about[k]).join('; ')), '', 'This shows the company, not the person. ' + (only ? '' : 'Details: ' + site + '/admin')].filter(x => x != null && x !== false).join('\n').trim()
    }).catch(e => console.error('Company alert', e.message));
  }
}

/* ---------- Email ---------- */
export const mailReady = () => !!(process.env.RESEND_API_KEY && process.env.MAIL_FROM);
export async function mail({ to, subject, text, replyTo, key }) {
  if (!mailReady()) throw new Problem(503, 'Email is not connected yet.');
  const r = await fetch('https://api.resend.com/emails', { method: 'POST', signal: AbortSignal.timeout(10000),
    headers: { Authorization: 'Bearer ' + process.env.RESEND_API_KEY, 'Content-Type': 'application/json', ...(key && { 'Idempotency-Key': key }) },
    body: JSON.stringify({ from: process.env.MAIL_FROM, to: [to], subject: subject.replace(/\s+/g, ' ').slice(0, 180), text, ...(replyTo && { reply_to: replyTo }) }) });
  if (!r.ok) { console.error('Email returned', r.status, (await r.text()).slice(0, 300)); throw new Problem(502, 'The email service did not accept the message. Check the Resend settings in Vercel.'); }
}
/* The listing principal, plus the office address if it is someone else */
export const recipients = (l, s) => [...new Set([email(l && l.principalEmail), email(s.leadsEmail)].filter(Boolean).map(x => x.toLowerCase()))];
export const WANT = ['Get the financials', 'Request a showing', 'Ask a question', 'Discuss an offer'];
export const BUYER = ['Investor', 'Owner-operator', 'Agent or broker', 'Other'];
export const WHEN = ['Just looking', 'Within 3 months', '3 to 6 months', 'More than 6 months'];
export function leadText(x, site) {
  return ['New lead for: ' + x.listingTitle, '', 'Wants to: ' + x.want, 'Name: ' + x.name, 'Email: ' + x.email, !!x.phone && 'Phone: ' + x.phone + (x.callOk ? ' (agreed to calls or texts)' : ' (email only, did not agree to calls or texts)'),
    !!x.buyer && 'Buyer type: ' + x.buyer, !!x.when && 'Timeline: ' + x.when, x.work && !!(x.work.title || x.work.company) && 'Work: ' + [x.work.title, x.work.company].filter(Boolean).join(', ') + ' (from Hunter, may be out of date)', x.company && 'Visited from the network of: ' + x.company.name + (x.company.domain ? ' (' + x.company.domain + ')' : ''), x.about && !!x.about.area && 'Area: ' + x.about.area, x.about && 'Device: ' + x.about.device, x.about && 'Came from: ' + (x.about.source || 'Direct or unknown'), 'Language: ' + (x.lang === 'es' ? 'Spanish' : 'English'),
    !!x.message && '\nMessage:\n' + x.message, '', 'Listing: ' + site + '/#listing-' + x.listing, '', 'Reply to this email to answer ' + x.name + ' directly.'].filter(v => v !== false && v != null).join('\n').replace(/\n{3,}/g, '\n\n');
}
