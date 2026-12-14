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

// What a visit shows about what someone wants from their money, read from what they chose to play with.
// Nobody is asked anything; each visit counts once per interest.
const GOAL_NAMES = { safety: 'A safety net', home: 'Buying a home', edu: "A child's education", debt: 'Getting out of debt', retire: 'Retirement', learn: 'Understanding money' };
export function interestsOf(e) {
  const p = e.p || {}, out = [];
  if ((e.n === 'goal_pick' || e.n === 'plan_calc') && GOAL_NAMES[p.goal]) out.push(GOAL_NAMES[p.goal]);
  if (e.n === 'debt_calc') out.push('Getting out of debt');
  if (e.n === 'puzzle_answer' || e.n === 'puzzle_own') {
    if (p.id === 'card') out.push('Getting out of debt');
    if (p.id === 'tip') out.push('Avoiding scams');
    if (p.id === 'early' || p.id === 'compound') out.push('Growing money');
    if (p.id === 'prices') out.push('Rising prices');
  }
  if (e.n === 'sim_draw') out.push('A safety net');
  if (e.n === 'sim_scam') out.push('Avoiding scams');
  if (e.n === 'tm_guess' || e.n === 'plan_way') out.push('Growing money');
  if (e.n === 'game_end') out.push('Planning a whole life');
  if (e.n === 'hero_calc') out.push('Lifetime earnings');
  if (e.n === 'grow_guess' || e.n === 'grow_years' || e.n === 'grow_step' || e.n === 'grow_stay' || e.n === 'grow_look') out.push('Growing money');
  if (e.n === 'grow_stay' || e.n === 'grow_look') out.push('Staying calm in a fall');
  if (e.n === 'home_mode' && e.p && e.p.m === 'buys') out.push('Inflation and buying power');
  return out;
}

export async function summarise(records, days) {
  const daily = {};
  for (const d of days) daily[d] = { day: d, visitors: new Set(), views: 0 };
  const pages = {}, refs = {}, countries = {}, devices = {}, utm = {}, langs = {};
  const sections = {}, depth = {}, stay = {}, evCount = {}, evProps = {};
  const sessions = {}, nums = {}, rows = [];
  const INPUT_EVENTS = new Set(['hero_calc', 'puzzle_answer', 'puzzle_own', 'sim_draw', 'sim_scam', 'game_setup', 'game_end', 'goal_pick', 'plan_calc', 'debt_calc', 'tm_guess', 'grow_guess', 'grow_step', 'grow_stay']);
  const interests = {};
  for (const r of records) {
    const d = (r.t || '').slice(0, 10);
    const dd = daily[d];
    if (!dd) continue;
    dd.visitors.add(r.vid);
    const sid = r.sid || r.t;
    const s = sessions[sid] || (sessions[sid] = { path: r.path, sec: new Set(), int: new Set() });
    for (const e of r.events || []) {
      inc(evCount, e.n);
      for (const k of interestsOf(e)) if (!s.int.has(k)) { s.int.add(k); inc(interests, k); }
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
        for (const [k, v] of Object.entries(e.p)) {
          if (typeof v === 'number') { const ne = nums[e.n] || (nums[e.n] = {}); (ne[k] || (ne[k] = [])).push(v); }
          else inc(ep[k] || (ep[k] = {}), String(v));
        }
        if (INPUT_EVENTS.has(e.n) && rows.length < 5000) rows.push({ t: r.t, vid: r.vid, event: e.n, ...e.p });
      }
    }
  }
  const dailyOut = days.map(d => ({ day: d, visitors: daily[d].visitors.size, views: daily[d].views }));
  const props = {};
  for (const [n, kv] of Object.entries(evProps)) {
    props[n] = {};
    for (const [k, m] of Object.entries(kv)) props[n][k] = top(m, 25);
  }
  const numbers = {};
  for (const [n, kv] of Object.entries(nums)) {
    numbers[n] = {};
    for (const [k, arr] of Object.entries(kv)) {
      arr.sort((a, b) => a - b);
      const q = f => arr[Math.min(arr.length - 1, Math.floor(f * (arr.length - 1) + 0.5))];
      numbers[n][k] = { count: arr.length, min: arr[0], p25: q(0.25), median: q(0.5), p75: q(0.75), max: arr[arr.length - 1] };
    }
  }
  rows.sort((a, b) => (a.t < b.t ? 1 : -1));
  return {
    numbers, rows, interests: top(interests, 20),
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
