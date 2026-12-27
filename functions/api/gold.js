// Today's world gold price and rupee rate, for the Gold today page.
// World price: gold-api.com (free; its terms allow commercial use; no accuracy guarantee).
// Rupee: European Central Bank daily reference rates (free to reuse with credit), USD/INR = (INR per EUR) / (USD per EUR).
// The answer is cached for 30 minutes so the outside services are asked rarely.
const OZ = 31.1035;
async function ecb() {
  // Daily reference rates file: <Cube time="YYYY-MM-DD"> <Cube currency="USD" rate=".."/> ... </Cube>
  const r = await fetch('https://www.ecb.europa.eu/stats/eurofxref/eurofxref-daily.xml', { cf: { cacheTtl: 1800 } });
  if (!r.ok) throw new Error('ecb ' + r.status);
  const x = await r.text();
  const date = (x.match(/time=['"](\d{4}-\d{2}-\d{2})['"]/) || [])[1];
  const rate = c => { const m = x.match(new RegExp("currency=['\"]" + c + "['\"]\\s+rate=['\"]([0-9.]+)['\"]")); return m ? +m[1] : NaN; };
  return { inr: rate('INR'), usd: rate('USD'), date };
}
export async function onRequestGet({ request, env, waitUntil }) {
  const cache = caches.default;
  const ck = new Request(new URL('/api/gold?v=1', request.url).toString());
  const hit = await cache.match(ck);
  if (hit) return hit;
  try {
    const [g, fx] = await Promise.all([
      fetch('https://api.gold-api.com/price/XAU', { cf: { cacheTtl: 900 } }).then(r => { if (!r.ok) throw new Error('gold ' + r.status); return r.json(); }),
      ecb()
    ]);
    let duty = { bcdPct: 10, aidcPct: 5 };
    try { const d = await env.ASSETS.fetch(new URL('/data/gold.json', request.url)); if (d.ok) { const j = await d.json(); if (j.bcdPct >= 0 && j.aidcPct >= 0) duty = { bcdPct: j.bcdPct, aidcPct: j.aidcPct }; } } catch (e) {}
    const usdPerOz = +g.price, usdInr = fx.inr / fx.usd;
    if (!(usdPerOz > 500 && usdPerOz < 20000 && usdInr > 40 && usdInr < 200)) throw new Error('out of range');
    const world10g = usdPerOz / OZ * 10 * usdInr;
    const rate24Per10g = Math.round(world10g * (1 + (duty.bcdPct + duty.aidcPct) / 100));
    const body = JSON.stringify({ ok: true, usdPerOz: Math.round(usdPerOz * 100) / 100, usdInr: Math.round(usdInr * 10000) / 10000, fxDate: fx.date, priceTime: g.updatedAt || null, world10g: Math.round(world10g), rate24Per10g, bcdPct: duty.bcdPct, aidcPct: duty.aidcPct });
    const res = new Response(body, { headers: { 'content-type': 'application/json', 'cache-control': 'public, max-age=1800' } });
    waitUntil(cache.put(ck, res.clone()));
    return res;
  } catch (e) {
    return new Response(JSON.stringify({ ok: false }), { status: 503, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
  }
}
