// Receives anonymous usage events from /js/track.js and stores each batch in Cloudflare D1.
// Same rules as before: no cookies, and the visitor's IP address is never stored. It is mixed with a
// random value that changes every day and hashed, so a visitor is counted once per day and not across days.
import { db, day } from '../../lib/stats-db.js';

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
function hex(buf) { return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join(''); }
function rand(n) { const a = new Uint8Array(n); crypto.getRandomValues(a); return hex(a); }

async function saltFor(DB, today) {
  const row = await DB.prepare('SELECT salt FROM salts WHERE day = ?').bind(today).first();
  if (row) return row.salt;
  const s = rand(16);
  await DB.prepare('INSERT OR IGNORE INTO salts (day, salt) VALUES (?, ?)').bind(today, s).run();
  // Forget old daily values so old visitor codes can never be linked again.
  const yesterday = day(new Date(Date.now() - 864e5));
  await DB.prepare('DELETE FROM salts WHERE day < ?').bind(yesterday).run().catch(() => {});
  const again = await DB.prepare('SELECT salt FROM salts WHERE day = ?').bind(today).first();
  return again ? again.salt : s;
}

async function handle({ request, env }) {
  const ua = request.headers.get('user-agent') || '';
  if (BOT.test(ua)) return new Response(null, { status: 204 });
  let text;
  try { text = await request.text(); } catch (e) { return new Response(null, { status: 400 }); }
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

  try {
    const DB = await db(env);
    const now = new Date();
    const today = day(now);
    const salt = await saltFor(DB, today);
    const ip = request.headers.get('cf-connecting-ip') || '';
    const vid = hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(salt + '|' + ip + '|' + ua))).slice(0, 16);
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
      country: (request.cf && request.cf.country) || '',
      events
    };
    await DB.prepare('INSERT INTO events (day, rec) VALUES (?, ?)').bind(today, JSON.stringify(rec)).run();
  } catch (e) {
    // Counting must never break a visit. If storage is down or full, drop this batch quietly.
  }
  return new Response(null, { status: 204 });
}

export function onRequest(ctx) {
  if (ctx.request.method !== 'POST') return new Response(null, { status: 405 });
  return handle(ctx);
}
