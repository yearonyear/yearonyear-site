// After the build copies the pages into dist/, add a version to every local CSS and JS link,
// so a browser that kept an older copy of a script or stylesheet fetches the new one after each publish.
import { readdirSync, readFileSync, writeFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
const v = (process.env.CF_PAGES_COMMIT_SHA || process.env.COMMIT_REF || String(Date.now())).slice(0, 10);
let files = 0, refs = 0;
function walk(d) {
  for (const n of readdirSync(d)) {
    const p = join(d, n);
    if (statSync(p).isDirectory()) walk(p);
    else if (n.endsWith('.html')) {
      const s = readFileSync(p, 'utf8');
      const t = s.replace(/((?:src|href)=")((?:\/|\.\.\/)?(?:js|css)\/[\w.-]+\.(?:js|css)|[\w-]+\.js)(")/g, (m, a, u, b) => { refs++; return a + u + '?v=' + v + b; });
      if (t !== s) { writeFileSync(p, t); files++; }
    }
  }
}
walk(process.argv[2] || 'dist');
console.log('Stamped ' + refs + ' links in ' + files + ' pages with v=' + v);
