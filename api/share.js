// Saves one shared tree. The browser locks (encrypts) the tree and its photos before
// sending, and keeps the key in the link, so this server only ever sees locked bytes.
import { put } from '@vercel/blob';
import { randomBytes } from 'node:crypto';

const MAX_BYTES = 4 * 1024 * 1024; // Vercel functions accept bodies up to 4.5 MB
const ACCESS = process.env.BLOB_ACCESS === 'public' ? 'public' : 'private';
const DAYS = Number(process.env.SHARE_DAYS) || 30;
const ALPHABET = 'abcdefghijkmnpqrstuvwxyz23456789';

function newId() {
  let id = '';
  for (const b of randomBytes(12)) id += ALPHABET[b % ALPHABET.length];
  return id;
}

async function readBody(req) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > MAX_BYTES) {
      const err = new Error('too big');
      err.status = 413;
      throw err;
    }
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Use POST' });
  }
  // Only the tree's own page may save trees.
  const origin = req.headers.origin;
  if (origin) {
    let host = '';
    try { host = new URL(origin).host; } catch {}
    if (host !== req.headers.host) return res.status(403).json({ error: 'Sharing only works from the tree page' });
  }
  try {
    const body = await readBody(req);
    if (body.length < 29) return res.status(400).json({ error: 'Nothing to share' });
    const id = newId();
    await put(`trees/${id}.bin`, body, {
      access: ACCESS,
      contentType: 'application/octet-stream',
      addRandomSuffix: false,
    });
    return res.status(200).json({ id, days: DAYS });
  } catch (err) {
    if (err.status === 413) return res.status(413).json({ error: 'This tree is too big to share. Try fewer photos.' });
    console.error('share failed', err);
    return res.status(500).json({ error: "Your tree couldn't be saved. Please try again." });
  }
}
