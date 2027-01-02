/* Hunter lookups. Setting in Vercel: HUNTER_API_KEY, from hunter.io/api-keys.
   Work details only: no photos, social profiles, home area or other personal details are kept. */
import { Problem } from './_lib.js';
import { clean, email } from './_leads.js';
export const hunterReady = () => !!process.env.HUNTER_API_KEY;
const FREE = /^(gmail|googlemail|yahoo|ymail|rocketmail|hotmail|outlook|live|msn|icloud|me|mac|aol|comcast|sbcglobal|att|verizon|charter|wowway|proton|protonmail|gmx|mail|zoho)\./i;
const OFFICE = /^(info|contact|contactus|office|hello|sales|support|admin|inquiries|leasing|help)@/i;
const site = v => { const s = clean(v, 200).toLowerCase().replace(/^https?:\/\//, '').replace(/^www\./, '').split(/[/?#]/)[0]; return /^([a-z0-9-]+\.)+[a-z]{2,}$/.test(s) ? s : ''; };
async function call(path, q, body) {
  const r = await fetch('https://api.hunter.io/v2/' + path + '?' + new URLSearchParams(q), { signal: AbortSignal.timeout(body ? 20000 : 12000), headers: { 'X-API-KEY': process.env.HUNTER_API_KEY, Accept: 'application/json', ...(body && { 'Content-Type': 'application/json' }) }, ...(body && { method: 'POST', body: JSON.stringify(body) }) });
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
/* Searches the signed-in owner runs at /admin. Nothing is saved. Returns lines to show */
const SURE = { valid: 'Good to use', accept_all: 'Might work. This company accepts every address, so it cannot be confirmed', webmail: 'Personal email service, so it cannot be confirmed', disposable: 'Throwaway address. Do not use', invalid: 'Does not work. Do not use', unknown: 'Could not be checked' };
async function ask(path, q, body) {
  const { status, data } = await call(path, q, body);
  if (status === 401) throw new Problem(502, 'Hunter did not accept the saved key. Save a new one in Vercel and redeploy.');
  if (status === 429 || status === 403) throw new Problem(502, 'Hunter says your plan has no searches left, or too many were made at once.');
  if (status === 202) throw new Problem(503, 'Hunter is still checking. Try again in a minute.');
  if (!data && status !== 404 && status !== 451) { console.error('Hunter', path, 'returned', status); throw new Problem(502, 'Hunter could not run this search (error ' + status + ').'); }
  return data;
}
const need = (ok, text) => { if (!ok) throw new Problem(400, text); };
const SEARCH = {
  async person(b) {
    const first_name = clean(b.first, 60), last_name = clean(b.last, 60), domain = site(b.domain);
    need(first_name && last_name && domain, 'Enter a first name, a last name and the company website, such as company.com.');
    const d = await ask('email-finder', { domain, first_name, last_name });
    return d && email(d.email) ? [{ main: email(d.email), more: [clean(d.position, 100), (Number(d.score) || 0) + '% sure'] }] : [];
  },
  async company(b) {
    const domain = site(b.domain); need(domain, 'Enter the company website, such as company.com.');
    const d = await ask('domain-search', { domain, limit: 10 });
    return ((d && d.emails) || []).filter(x => email(x.value)).map(x => ({ main: email(x.value), more: [clean([x.first_name, x.last_name].filter(Boolean).join(' '), 100), clean(x.position, 100), (Number(x.confidence) || 0) + '% sure'] }));
  },
  async discover(b) {
    const query = clean(b.query, 300); need(query.length > 2, 'Describe the companies you want.');
    const d = await ask('discover', {}, { query });
    return (Array.isArray(d) ? d : []).slice(0, 50).map(x => ({ main: clean(x.organization, 120) || site(x.domain), more: [site(x.domain), x.emails_count ? (Number(x.emails_count.total) || 0) + ' emails on file' : ''] })).filter(x => x.main);
  },
  async verify(b) {
    const address = email(b.email); need(address, 'Enter a full email address.');
    const d = await ask('email-verifier', { email: address });
    return d ? [{ main: address, more: [SURE[d.status] || SURE.unknown] }] : [];
  }
};
export async function search(b) {
  if (!hunterReady()) throw new Problem(503, 'Hunter is not connected yet. Save HUNTER_API_KEY in Vercel and redeploy.');
  need(Object.hasOwn(SEARCH, b.kind), 'Unknown search.');
  try { return { found: (await SEARCH[b.kind](b)).map(x => ({ main: x.main, more: x.more.filter(Boolean) })) }; }
  catch (e) { if (e.status) throw e; console.error('Hunter search failed', e.name); throw new Problem(502, 'Hunter did not answer. Please try again.'); }
}
