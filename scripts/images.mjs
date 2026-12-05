// Erzeugt optimierte Bilder aus _source/images gemäß images.config.json
// → public/img/<name>-<breite>.webp, public/img/<name>-og.jpg und src/data/images.json
import sharp from 'sharp';
import fs from 'node:fs/promises';
import path from 'node:path';

const cfg = JSON.parse(await fs.readFile('images.config.json', 'utf8'));
const out = 'public/img';
await fs.mkdir(out, { recursive: true });
await fs.mkdir('src/data', { recursive: true });
const WIDTHS = [480, 800, 1200, 1800, 2400];
const manifest = {};
for (const it of cfg.images) {
  const file = path.join('_source/images', it.src);
  const base = sharp(file, { failOn: 'none' }).rotate();
  const meta = await base.metadata();
  let w = meta.width, h = meta.height;
  if (meta.orientation >= 5) [w, h] = [h, w];
  const max = Math.min(w, it.max ?? 2400);
  const widths = WIDTHS.filter((x) => x < max).concat(max).filter((x, i, a) => a.indexOf(x) === i).slice(-4);
  for (const width of widths) {
    const target = `${out}/${it.name}-${width}.webp`;
    try { await fs.access(target); } catch {
      await sharp(file, { failOn: 'none' }).rotate().resize({ width }).webp({ quality: it.quality ?? 74, effort: 5 }).toFile(target);
    }
  }
  const og = `${out}/${it.name}-og.jpg`;
  try { await fs.access(og); } catch {
    await sharp(file, { failOn: 'none' }).rotate().resize(1200, 630, { fit: 'cover', position: it.position ?? 'attention' }).jpeg({ quality: 78, mozjpeg: true }).toFile(og);
  }
  manifest[it.name] = { name: it.name, alt: it.alt, w: max, h: Math.round((h / w) * max), widths };
}
await fs.writeFile('src/data/images.json', JSON.stringify(manifest, null, 2));
// Favicons aus public/favicon.svg
try {
  const svg = await fs.readFile('public/favicon.svg');
  await sharp(svg, { density: 400 }).resize(180, 180).flatten({ background: cfg.iconBackground ?? '#ffffff' }).png().toFile('public/apple-touch-icon.png');
  await sharp(svg, { density: 400 }).resize(512, 512).png().toFile('public/icon-512.png');
} catch (e) { console.warn('Favicon:', e.message); }
console.log(`${Object.keys(manifest).length} Bilder verarbeitet`);
