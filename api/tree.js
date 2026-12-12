// Sends back one shared tree, still locked. Only a browser with the link's key can open it.
import { get } from '@vercel/blob';

const ACCESS = process.env.BLOB_ACCESS === 'public' ? 'public' : 'private';
const DAYS = Number(process.env.SHARE_DAYS) || 30;

export default async function handler(req, res) {
  const id = String((req.query && req.query.id) || new URL(req.url, 'http://x').searchParams.get('id') || '');
  if (!/^[a-z2-9]{12}$/.test(id)) {
    res.setHeader('Cache-Control', 'no-store');
    return res.status(400).json({ error: 'Not a tree link' });
  }
  try {
    const found = await get(`trees/${id}.bin`, { access: ACCESS });
    if (!found || found.statusCode !== 200) {
      res.setHeader('Cache-Control', 'no-store');
      return res.status(404).json({ error: 'gone' });
    }
    const uploaded = new Date(found.blob.uploadedAt).getTime();
    const expires = uploaded + DAYS * 864e5;
    if (Date.now() > expires) {
      res.setHeader('Cache-Control', 'no-store');
      return res.status(410).json({ error: 'gone' });
    }
    const body = Buffer.from(await new Response(found.stream).arrayBuffer());
    // A shared tree never changes, so the CDN may keep it for a day.
    res.setHeader('Cache-Control', 'public, max-age=3600, s-maxage=86400');
    res.setHeader('Content-Type', 'application/octet-stream');
    res.setHeader('X-Tree-Expires', new Date(expires).toISOString());
    return res.status(200).send(body);
  } catch (err) {
    console.error('load failed', err);
    res.setHeader('Cache-Control', 'no-store');
    return res.status(500).json({ error: 'load' });
  }
}
