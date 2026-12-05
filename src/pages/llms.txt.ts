import site from '../site.json';
import { pages, absUrl } from '../lib/pages';

export function GET() {
  const L: string[] = [`# ${site.name}`, '', `> ${site.llms.summary}`, '', site.llms.details.trim(), ''];
  for (const g of site.llms.groups) {
    const items = pages.filter((p) => !p.noindex && (p.group ?? 'Weitere Seiten') === g.key);
    if (!items.length) continue;
    L.push(`## ${g.title}`, '');
    for (const p of items) L.push(`- [${p.nav ?? p.title}](${absUrl(p.path)}): ${p.summary ?? p.description}`);
    L.push('');
  }
  L.push('## Optional', '', `- [Vollständiger Seiteninhalt als Text](${site.url}/llms-full.txt): Alle Inhalte dieser Website in einer Datei.`, `- [Sitemap](${site.url}/sitemap.xml)`, '');
  return new Response(L.join('\n'), { headers: { 'content-type': 'text/plain; charset=utf-8' } });
}
