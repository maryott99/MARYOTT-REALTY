/* Hunter lookups. Setting in Vercel: HUNTER_API_KEY, from hunter.io/api-keys.
   Work details only: no photos, social profiles, home area or other personal details are kept. */
import { Problem } from './_lib.js';
import { clean, email } from './_leads.js';
export const hunterReady = () => !!process.env.HUNTER_API_KEY;
const FREE = /^(gmail|googlemail|yahoo|ymail|rocketmail|hotmail|outlook|live|msn|icloud|me|mac|aol|comcast|sbcglobal|att|verizon|charter|wowway|proton|protonmail|gmx|mail|zoho)\./i;
const OFFICE = /^(info|contact|contactus|office|hello|sales|support|admin|inquiries|leasing|help)@/i;
const site = v => { const s = clean(v, 200).toLowerCase().replace(/^https?:\/\//, '').replace(/^www\./, '').split(/[/?#]/)[0]; return /^([a-z0-9-]+\.)+[a-z]{2,}$/.test(s) ? s : ''; };
async function call(path, q) {
  const r = await fetch('https://api.hunter.io/v2/' + path + '?' + new URLSearchParams(q), { signal: AbortSignal.timeout(8000), headers: { 'X-API-KEY': process.env.HUNTER_API_KEY, Accept: 'application/json' } });
  return { status: r.status, data: r.ok ? (await r.json().catch(() => ({}))).data || null : null };
}
const keep = o => { const a = Object.entries(o).filter(x => x[1]); return a.length ? Object.fromEntries(a) : null; };
/* Someone who asked for details and gave a work email */
export async function person(address) {
  if (!hunterReady() || FREE.test(address.split('@')[1] || '')) return null;
  try {
    const { status, data } = await call('people/find', { email: address }), e = (data && data.employment) || {};
    if (!data) { if (status !== 404 && status !== 451) console.error('Hunter person lookup returned', status); return null; }
    return keep({ title: clean(e.title, 100), company: clean(e.name, 100), domain: site(e.domain) });
  } catch (e) { console.error('Hunter person lookup failed', e.name); return null; }
}
/* A company that opened the website. undefined = could not ask, so try again another time */
export async function organization(domain) {
  if (!hunterReady() || !site(domain)) return undefined;
  try {
    const { status, data: d } = await call('companies/find', { domain: site(domain) });
    if (!d) { if (status === 404) return null; console.error('Hunter company lookup returned', status); return undefined; }
    const s = d.site || {}, m = d.metrics || {};
    return keep({ industry: clean((d.category || {}).industry, 80), size: clean(m.employees || m.employeesCount, 40), location: clean(d.location, 120), founded: clean(d.foundedYear, 4), phone: clean(d.phone || (s.phoneNumbers || [])[0], 40), email: email((s.emailAddresses || []).find(x => OFFICE.test(x)) || '') });
  } catch (e) { console.error('Hunter company lookup failed', e.name); return undefined; }
}
/* Only when the owner types a name at /admin. Nothing is saved */
export async function findEmail(b) {
  if (!hunterReady()) throw new Problem(503, 'Hunter is not connected yet.');
  const first = clean(b.first, 60), last = clean(b.last, 60), domain = site(b.domain);
  if (!first || !last || !domain) throw new Problem(400, 'Enter a first name, a last name and the company website.');
  const { status, data } = await call('email-finder', { domain, first_name: first, last_name: last });
  if (status === 401) throw new Problem(502, 'Hunter did not accept the saved key. Save a new one in Vercel and redeploy.');
  if (status === 429) throw new Problem(502, 'Your Hunter plan has no lookups left right now.');
  if (!data && status !== 404 && status !== 451) { console.error('Hunter email finder returned', status); throw new Problem(502, 'Hunter could not run this search (error ' + status + ').'); }
  return data && email(data.email) ? { email: email(data.email), score: Number(data.score) || 0, title: clean(data.position, 100) } : { email: '' };
}
