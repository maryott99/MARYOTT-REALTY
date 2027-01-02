/* Public: the live listings only. Hidden ones never leave the server. */
import { readListings } from './_lib.js';
export default async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).end();
  try {
    const { listings } = await readListings(false);
    res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate');
    res.setHeader('Vercel-CDN-Cache-Control', 'max-age=300');
    res.setHeader('Vercel-Cache-Tag', 'listings');
    res.status(200).json({ listings: listings.filter(l => l.status === 'live').map(({ principalEmail, ...l }) => l) });
  } catch (e) { console.error(e); res.setHeader('Cache-Control', 'no-store'); res.status(503).json({ error: 'Listings are not available right now.' }); }
}
