import { pages, absUrl } from '../lib/pages';
import { img, src } from '../lib/images';
import site from '../site.json';

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
export function GET() {
  const urls = pages.filter((p) => !p.noindex).map((p) => {
    const imgs = [...new Set([p.image, ...p.blocks.flatMap((b) => [b.image, ...(b.items ?? []).map((i: any) => i?.image), ...(b.members ?? []).map((m: any) => m.image), ...(b.images ?? [])])].filter(Boolean))] as string[];
    return `  <url>\n    <loc>${esc(absUrl(p.path))}</loc>\n    <lastmod>${p.updated ?? site.updated}</lastmod>\n    <priority>${(p.priority ?? (p.path === '/' ? 1 : 0.7)).toFixed(1)}</priority>\n${imgs
      .map((n) => `    <image:image><image:loc>${site.url}${src(img(n)!)}</image:loc></image:image>`).join('\n')}\n  </url>`;
  });
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${urls.join('\n')}\n</urlset>\n`;
  return new Response(xml, { headers: { 'content-type': 'application/xml; charset=utf-8' } });
}
