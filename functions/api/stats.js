// Private records for the /stats/ page, which adds them up in the browser.
// Needs a secret called STATS_KEY in Cloudflare; the page sends it in a header.
import { db, day } from '../../lib/stats-db.js';

async function same(a, b) {
  const enc = new TextEncoder();
  const [ha, hb] = await Promise.all([crypto.subtle.digest('SHA-256', enc.encode(String(a))), crypto.subtle.digest('SHA-256', enc.encode(String(b)))]);
  const x = new Uint8Array(ha), y = new Uint8Array(hb);
  let d = 0; for (let i = 0; i < x.length; i++) d |= x[i] ^ y[i];
  return d === 0;
}
const json = (o, status) => new Response(JSON.stringify(o), { status: status || 200, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });

async function handle({ request, env }) {
  const want = env.STATS_KEY;
  if (!want) return json({ error: 'not_configured' }, 503);
  const got = request.headers.get('x-stats-key') || '';
  if (!got || !(await same(got, want))) return json({ error: 'wrong_key' }, 401);
  const n = Math.max(1, Math.min(90, parseInt(new URL(request.url).searchParams.get('days') || '30', 10) || 30));
  const days = [];
  for (let i = n - 1; i >= 0; i--) days.push(day(new Date(Date.now() - i * 864e5)));
  let rows;
  try {
    const DB = await db(env);
    rows = (await DB.prepare('SELECT rec FROM events WHERE day >= ? ORDER BY id LIMIT 20001').bind(days[0]).all()).results || [];
  } catch (e) { return json({ error: 'no_db' }, 503); }
  const truncated = rows.length > 20000;
  if (truncated) rows.length = 20000;
  // Records are stored as JSON text, so they are joined as they are, without parsing each one here.
  const body = '{"days":' + JSON.stringify(days) + ',"truncated":' + truncated + ',"records":[' + rows.map(r => r.rec).join(',') + ']}';
  return new Response(body, { headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
}

export function onRequest(ctx) {
  if (ctx.request.method !== 'GET') return new Response(null, { status: 405 });
  return handle(ctx);
}
