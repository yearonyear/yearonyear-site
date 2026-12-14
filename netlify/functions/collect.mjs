// Receives anonymous usage events from /js/track.js and stores each batch in Netlify Blobs.
// No cookies. The visitor's IP address is never stored: it is mixed with a random salt that
// changes every day and hashed, so the same visitor can be counted once per day and not tracked
// across days. Numbers typed into the calculator, puzzles and game arrive as typed (see privacy page).
import { getStore } from '@netlify/blobs';
import { createHash, randomBytes } from 'node:crypto';

const BOT = /bot|crawl|spider|slurp|headless|lighthouse|preview|facebookexternalhit|whatsapp|monitor|curl|wget|python|axios/i;
const NAME = /^[a-z][a-z0-9_]{0,39}$/;
const KEY = /^[a-z][a-z0-9_]{0,29}$/;

function clean(v) {
  if (typeof v === 'number') return Number.isFinite(v) ? Math.round(v * 100) / 100 : null;
  if (typeof v === 'boolean') return v;
  if (typeof v === 'string') return v.slice(0, 80);
  return null;
}
function cleanProps(p) {
  const out = {};
  if (!p || typeof p !== 'object') return out;
  let n = 0;
  for (const k of Object.keys(p)) {
    if (n >= 24) break;
    if (!KEY.test(k)) continue;
    const v = clean(p[k]);
    if (v === null) continue;
    out[k] = v; n++;
  }
  return out;
}
function day(d) { return d.toISOString().slice(0, 10); }

async function saltFor(meta, today) {
  const key = 'salt/' + today;
  let s = await meta.get(key);
  if (!s) {
    s = randomBytes(16).toString('hex');
    await meta.set(key, s);
    // forget old salts so old visitor hashes can never be linked again
    try {
      const { blobs } = await meta.list({ prefix: 'salt/' });
      const keep = new Set([key, 'salt/' + day(new Date(Date.now() - 864e5))]);
      await Promise.all(blobs.filter(b => !keep.has(b.key)).map(b => meta.delete(b.key)));
    } catch (e) { /* not critical */ }
  }
  return s;
}

export default async (req, context) => {
  if (req.method !== 'POST') return new Response(null, { status: 405 });
  const ua = req.headers.get('user-agent') || '';
  if (BOT.test(ua)) return new Response(null, { status: 204 });
  let text;
  try { text = await req.text(); } catch (e) { return new Response(null, { status: 400 }); }
  if (!text || text.length > 16000) return new Response(null, { status: 413 });
  let body;
  try { body = JSON.parse(text); } catch (e) { return new Response(null, { status: 400 }); }
  if (!body || !Array.isArray(body.events)) return new Response(null, { status: 400 });

  const events = [];
  for (const e of body.events.slice(0, 100)) {
    if (!e || !NAME.test(e.n)) continue;
    events.push({ n: e.n, p: cleanProps(e.p), s: Math.max(0, Math.min(86400, Math.round(+e.s || 0))) });
  }
  if (!events.length) return new Response(null, { status: 204 });

  const now = new Date();
  const today = day(now);
  const meta = getStore('yoy-meta');
  const salt = await saltFor(meta, today);
  const ip = context.ip || req.headers.get('x-nf-client-connection-ip') || '';
  const vid = createHash('sha256').update(salt + '|' + ip + '|' + ua).digest('hex').slice(0, 16);

  const rec = {
    v: 1,
    t: now.toISOString(),
    vid,
    sid: String(body.sid || '').replace(/[^a-z0-9]/gi, '').slice(0, 16),
    path: String(body.path || '/').slice(0, 120),
    ref: String(body.ref || '').replace(/[^a-z0-9.\-]/gi, '').slice(0, 80),
    utm: cleanProps(body.utm),
    dev: ['mobile', 'tablet', 'desktop'].includes(body.dev) ? body.dev : 'other',
    lang: String(body.lang || '').slice(0, 12),
    country: (context.geo && context.geo.country && context.geo.country.code) || '',
    events
  };
  const store = getStore('yoy-events');
  const key = 'e/' + today + '/' + now.toISOString().slice(11, 23).replace(/[:.]/g, '') + '-' + randomBytes(4).toString('hex');
  await store.setJSON(key, rec);
  return new Response(null, { status: 204 });
};

export const config = { path: '/api/collect' };
