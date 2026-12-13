// Private summary of the anonymous usage events, for the /stats/ page.
// Needs an environment variable STATS_KEY set in Netlify; the page sends it in a header.
import { getStore } from '@netlify/blobs';
import { timingSafeEqual, createHash } from 'node:crypto';

function same(a, b) {
  const ha = createHash('sha256').update(String(a)).digest();
  const hb = createHash('sha256').update(String(b)).digest();
  return timingSafeEqual(ha, hb);
}
function inc(m, k, by) { if (k === undefined || k === null || k === '') k = '(none)'; m[k] = (m[k] || 0) + (by || 1); }
function top(m, n) { return Object.entries(m).sort((a, b) => b[1] - a[1]).slice(0, n || 20); }
function day(d) { return d.toISOString().slice(0, 10); }

export async function summarise(records, days) {
  const daily = {};
  for (const d of days) daily[d] = { day: d, visitors: new Set(), views: 0 };
  const pages = {}, refs = {}, countries = {}, devices = {}, utm = {}, langs = {};
  const sections = {}, depth = {}, stay = {}, evCount = {}, evProps = {};
  const sessions = {};
  for (const r of records) {
    const d = (r.t || '').slice(0, 10);
    const dd = daily[d];
    if (!dd) continue;
    dd.visitors.add(r.vid);
    const sid = r.sid || r.t;
    const s = sessions[sid] || (sessions[sid] = { path: r.path, sec: new Set() });
    for (const e of r.events || []) {
      inc(evCount, e.n);
      if (e.n === 'pageview') {
        dd.views++; inc(pages, r.path); inc(refs, r.ref || '(direct)'); inc(countries, r.country || '(unknown)');
        inc(devices, r.dev); inc(langs, (r.lang || '').slice(0, 2));
        if (r.utm && r.utm.source) inc(utm, r.utm.source + (r.utm.medium ? ' / ' + r.utm.medium : '') + (r.utm.campaign ? ' / ' + r.utm.campaign : ''));
      } else if (e.n === 'section') {
        const id = (e.p && e.p.id) || '?';
        if (!s.sec.has(id)) { s.sec.add(id); inc(sections, r.path + '#' + id); }
      } else if (e.n === 'scroll') {
        inc(depth, r.path + ' ' + ((e.p && e.p.pct) || '?') + '%');
      } else if (e.n === 'leave') {
        inc(stay, (e.p && e.p.secs) || '?');
      }
      if (e.p && e.n !== 'pageview' && e.n !== 'section' && e.n !== 'scroll') {
        const ep = evProps[e.n] || (evProps[e.n] = {});
        for (const [k, v] of Object.entries(e.p)) inc(ep[k] || (ep[k] = {}), String(v));
      }
    }
  }
  const dailyOut = days.map(d => ({ day: d, visitors: daily[d].visitors.size, views: daily[d].views }));
  const props = {};
  for (const [n, kv] of Object.entries(evProps)) {
    props[n] = {};
    for (const [k, m] of Object.entries(kv)) props[n][k] = top(m, 25);
  }
  return {
    from: days[0], to: days[days.length - 1],
    totals: {
      visitorDays: dailyOut.reduce((a, b) => a + b.visitors, 0),
      views: dailyOut.reduce((a, b) => a + b.views, 0),
      records: records.length
    },
    daily: dailyOut,
    pages: top(pages), referrers: top(refs), countries: top(countries), devices: top(devices),
    languages: top(langs), campaigns: top(utm), sections: top(sections, 60), scroll: top(depth, 40),
    timeOnPage: top(stay), events: top(evCount, 60), props
  };
}

export default async (req) => {
  const want = process.env.STATS_KEY;
  if (!want) return Response.json({ error: 'not_configured' }, { status: 503 });
  const got = req.headers.get('x-stats-key') || '';
  if (!got || !same(got, want)) return Response.json({ error: 'wrong_key' }, { status: 401 });
  const url = new URL(req.url);
  const n = Math.max(1, Math.min(90, parseInt(url.searchParams.get('days') || '30', 10) || 30));
  const days = [];
  for (let i = n - 1; i >= 0; i--) days.push(day(new Date(Date.now() - i * 864e5)));
  const store = getStore('yoy-events');
  const keys = [];
  for (const d of days) {
    const { blobs } = await store.list({ prefix: 'e/' + d + '/' });
    for (const b of blobs) keys.push(b.key);
    if (keys.length > 20000) break;
  }
  const records = [];
  for (let i = 0; i < keys.length; i += 25) {
    const part = await Promise.all(keys.slice(i, i + 25).map(k => store.get(k, { type: 'json' }).catch(() => null)));
    for (const r of part) if (r) records.push(r);
  }
  const out = await summarise(records, days);
  out.truncated = keys.length > 20000;
  return Response.json(out, { headers: { 'cache-control': 'no-store' } });
};

export const config = { path: '/api/stats' };
