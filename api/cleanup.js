// Runs once a day (see vercel.json) and deletes shared trees older than SHARE_DAYS.
import { list, del } from '@vercel/blob';

const DAYS = Number(process.env.SHARE_DAYS) || 30;

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  const secret = process.env.CRON_SECRET;
  const fromCron = secret
    ? req.headers.authorization === `Bearer ${secret}`
    : String(req.headers['user-agent'] || '').startsWith('vercel-cron');
  if (!fromCron) return res.status(401).json({ error: 'Unauthorized' });

  const cutoff = Date.now() - DAYS * 864e5;
  let cursor;
  let removed = 0;
  try {
    do {
      const page = await list({ prefix: 'trees/', cursor, limit: 1000 });
      const old = page.blobs.filter((b) => new Date(b.uploadedAt).getTime() < cutoff).map((b) => b.url);
      if (old.length) {
        await del(old);
        removed += old.length;
      }
      cursor = page.hasMore ? page.cursor : undefined;
    } while (cursor);
    return res.status(200).json({ removed });
  } catch (err) {
    console.error('cleanup failed', err);
    return res.status(500).json({ error: 'cleanup failed', removed });
  }
}
