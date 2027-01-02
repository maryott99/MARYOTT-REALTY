/* Mondays: emails each listing principal a summary of the last 7 days. Started by Vercel. */
import { timingSafeEqual } from 'node:crypto';
import { readJson, readListings, monthOf, today } from './_lib.js';
import { mail, mailReady, readLeads, readSettings, recipients } from './_leads.js';

export function summarize(listings, days, leads, settings) {
  const people = new Map();
  for (const l of listings) for (const to of recipients(l, settings)) people.has(to) ? people.get(to).push(l) : people.set(to, [l]);
  return [...people].map(([to, mine]) => {
    let active = 0;
    const parts = mine.filter(l => l.status === 'live' || leads.some(x => x.listing === l.id)).map(l => {
      const views = days.reduce((n, d) => n + (d.l && d.l[l.id] || 0), 0), orgs = {}, asks = leads.filter(x => x.listing === l.id);
      for (const d of days) for (const [k, n] of Object.entries(d.c && d.c[l.id] || {})) orgs[k] = (orgs[k] || 0) + n;
      active += views + asks.length;
      const top = Object.entries(orgs).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([k]) => k);
      return [l.title, '  Views: ' + views, '  Leads: ' + asks.length + (asks.length ? ' (' + asks.map(x => x.name + ', ' + x.email).join('; ') + ')' : ''), top.length ? '  Organizations that viewed it: ' + top.join(', ') : ''].filter(Boolean).join('\n');
    });
    return { to, active, text: 'Your listings, last 7 days\n\n' + parts.join('\n\n') + '\n\nOrganizations are identified only when someone browses from an office network, so most visitors do not appear.' };
  });
}
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  const want = Buffer.from('Bearer ' + (process.env.CRON_SECRET || '')), got = Buffer.from(String(req.headers.authorization || ''));
  if ((process.env.CRON_SECRET || '').length < 16 || want.length !== got.length || !timingSafeEqual(want, got)) return res.status(401).end();
  try {
    const settings = await readSettings();
    if (!settings.weekly || !mailReady()) return res.json({ sent: 0 });
    const t = today(), dates = Array.from({ length: 7 }, (_, i) => { const d = new Date(t + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() - 1 - i); return d.toISOString().slice(0, 10); });
    const months = Object.assign({}, ...(await Promise.all([...new Set(dates.map(monthOf))].map(m => readJson(m, false)))).map(r => r.data && r.data.days));
    const leads = (await readLeads()).filter(x => x.t > Date.now() - 7 * 864e5), { listings } = await readListings(false);
    let sent = 0;
    for (const m of summarize(listings, dates.map(d => months[d] || {}), leads, settings)) if (m.active) { await mail({ to: m.to, subject: 'Your weekly listing report', text: m.text, key: 'week-' + t + '-' + m.to }); sent++; }
    res.json({ sent });
  } catch (e) { console.error(e); res.status(500).json({ error: 'Report not sent' }); }
}
