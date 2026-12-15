// Fails if any script on the site would not parse: the js/ files, play/engine.js,
// and every inline <script> on every page (JSON-LD blocks are parsed as JSON).
// A single stray quote can stop a whole page's script, so run this before every preview.
// Usage: node checks/syntax.mjs [site folder]
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import vm from 'node:vm';
const root = process.argv[2] ? resolve(process.argv[2]) : new URL('..', import.meta.url).pathname;
let bad = 0, n = 0;
function check(code, where) { n++; try { new vm.Script(code, { filename: where }); } catch (e) { bad++; console.log('Does not parse:', where, '-', e.message); } }
for (const d of ['js', 'play']) for (const f of readdirSync(join(root, d))) if (f.endsWith('.js')) check(readFileSync(join(root, d, f), 'utf8'), d + '/' + f);
const pages = ['index.html', ...readdirSync(root).filter(d => !d.startsWith('.') && d !== 'node_modules' && statSync(join(root, d)).isDirectory()).map(d => d + '/index.html')];
for (const p of pages) {
  let s; try { s = readFileSync(join(root, p), 'utf8'); } catch { continue; }
  const re = /<script(?![^>]*\bsrc=)([^>]*)>([\s\S]*?)<\/script>/g; let m, i = 0;
  while ((m = re.exec(s))) {
    i++; if (!m[2].trim()) continue;
    if (/ld\+json/.test(m[1])) { n++; try { JSON.parse(m[2]); } catch (e) { bad++; console.log('Bad JSON-LD:', p, e.message); } }
    else check(m[2], p + ' script ' + i);
  }
}
console.log(bad ? `Scripts: ${bad} of ${n} do not parse` : `Scripts: ${n} parse OK`);
process.exit(bad ? 1 : 0);
