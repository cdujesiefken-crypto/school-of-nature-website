// Qualitätsprüfung nach dem Build: interne Links, Bilder, Title/Description/H1-Regeln, Redirect-Ziele
import fs from 'node:fs/promises';
import path from 'node:path';

const dist = 'dist';
const files = [];
async function walk(d) { for (const e of await fs.readdir(d, { withFileTypes: true })) { const p = path.join(d, e.name); e.isDirectory() ? await walk(p) : files.push(p); } }
await walk(dist);
const exists = new Set(files.map((f) => '/' + path.relative(dist, f).split(path.sep).join('/')));
const resolve = (u) => {
  let p = decodeURI(u.split('#')[0].split('?')[0]);
  if (p === '' || p === '/') return exists.has('/index.html');
  return exists.has(p) || exists.has(p + '.html') || exists.has(p + '/index.html');
};
const redirects = (await fs.readFile(path.join(dist, '_redirects'), 'utf8').catch(() => '')).split('\n').filter((l) => l.trim() && !l.startsWith('#')).map((l) => l.trim().split(/\s+/));
const redirectFrom = new Set(redirects.map((r) => decodeURI(r[0])));
const errors = [], warn = [];
const titles = new Map(), descs = new Map();
for (const f of files.filter((f) => f.endsWith('.html'))) {
  const html = await fs.readFile(f, 'utf8');
  const rel = '/' + path.relative(dist, f);
  const title = html.match(/<title>([^<]*)<\/title>/)?.[1] ?? '';
  const desc = html.match(/<meta name="description" content="([^"]*)"/)?.[1] ?? '';
  const h1 = (html.match(/<h1[\s>]/g) || []).length;
  const noindex = /content="noindex/.test(html);
  if (!noindex) {
    if (h1 !== 1) errors.push(`${rel}: ${h1}× H1`);
    if (title.length < 25 || title.length > 65) warn.push(`${rel}: Title ${title.length} Zeichen`);
    if (desc.length < 110 || desc.length > 165) warn.push(`${rel}: Description ${desc.length} Zeichen`);
    if (titles.has(title)) errors.push(`${rel}: doppelter Title mit ${titles.get(title)}`); titles.set(title, rel);
    if (descs.has(desc)) errors.push(`${rel}: doppelte Description mit ${descs.get(desc)}`); descs.set(desc, rel);
  }
  for (const m of html.matchAll(/(?:href|src)="(\/[^"]*)"/g)) {
    const u = m[1].replace(/&amp;/g, '&');
    if (u.startsWith('//') || u.startsWith('/api/')) continue;
    if (!resolve(u)) errors.push(`${rel}: toter Link ${u}${redirectFrom.has(decodeURI(u)) ? ' (nur Redirect)' : ''}`);
  }
  for (const m of html.matchAll(/<img [^>]*>/g)) if (!/ alt="[^"]+"/.test(m[0])) errors.push(`${rel}: Bild ohne Alt-Text`);
}
for (const [from, to] of redirects) if (!to.startsWith('http') && !resolve(to)) errors.push(`_redirects: Ziel fehlt ${from} → ${to}`);
console.log(`Geprüft: ${files.filter((f) => f.endsWith('.html')).length} HTML-Seiten, ${redirects.length} Redirects`);
warn.forEach((w) => console.log('  Hinweis:', w));
if (errors.length) { errors.forEach((e) => console.error('  FEHLER:', e)); process.exit(1); }
console.log('  Alles in Ordnung ✓');
