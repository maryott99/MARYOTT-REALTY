import { Readable } from 'node:stream';
import { readPhoto } from './_lib.js';
export default async function handler(req, res) {
  const id = String(req.query.id || '');
  if (req.method !== 'GET' || !/^[0-9a-f-]{36}\.(jpg|png|webp)$/.test(id)) return res.status(404).end();
  try {
    const r = await readPhoto(id);
    if (!r || !r.stream) return res.status(404).end();
    res.setHeader('Content-Type', { jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp' }[id.split('.')[1]]);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    res.setHeader('Vercel-CDN-Cache-Control', 'max-age=31536000');
    Readable.fromWeb(r.stream).pipe(res);
  } catch (e) { console.error(e); res.status(503).end(); }
}
