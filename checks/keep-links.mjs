// Fails the build if a contact or social link disappears from a page.
// To remove a link on purpose, delete it from this list in the same change.
import { readFileSync, existsSync } from 'node:fs';

const SOCIAL = [
  'https://www.instagram.com/yearonyearllp/',
  'https://www.youtube.com/@yearonyearllp',
  'https://x.com/yearonyearllp',
];
const EMAIL = 'mailto:info@yearonyear.in';
const WHATSAPP = 'https://chat.whatsapp.com/E9TbHKom80sGqCtiqYQUb0';

const FOOTER_PAGES = ['index.html', 'about', 'disclaimer', 'goals', 'grow', 'puzzles', 'ready', 'safe', 'time-machine', 'loan', 'family', 'financial-health', 'gold', 'calendar', 'scam-alert'];
const need = {};
for (const p of FOOTER_PAGES) need[p] = [...SOCIAL, EMAIL];
need['index.html'].push(WHATSAPP);

let bad = 0;
for (const [p, links] of Object.entries(need)) {
  const f = p.endsWith('.html') ? p : p + '/index.html';
  if (!existsSync(f)) { console.error('MISSING PAGE ' + f); bad++; continue; }
  const h = readFileSync(f, 'utf8');
  const ft = h.slice(h.lastIndexOf('<footer'));
  for (const l of links) {
    const inFooter = l === WHATSAPP ? h.includes('href="' + l + '"') : ft.includes('href="' + l + '"');
    if (!inFooter) { console.error('LINK GONE ' + f + ': ' + l); bad++; }
  }
}
const home = readFileSync('index.html', 'utf8');
for (const l of SOCIAL) if (!home.includes('"' + l + '"')) { console.error('sameAs GONE: ' + l); bad++; }
if (bad) { console.error(bad + ' link check(s) failed. Restore the link, or remove it from checks/keep-links.mjs if that was asked for.'); process.exit(1); }
console.log('Links kept: ' + Object.keys(need).length + ' pages OK');
