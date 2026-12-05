// Wandelt Seitenblöcke in sauberes Markdown um (für llms-full.txt und .md-Ausgaben)
import type { Page, Block } from './pages';
import { absUrl, h1Of } from './pages';

const strip = (s = '') => s.replace(/<[^>]+>/g, '').trim();
const link = (h?: string) => (h ? (h.startsWith('/') ? absUrl(h) : h) : '');

function block(b: Block): string {
  const out: string[] = [];
  const head = (t?: string, lvl = 2) => t && out.push(`${'#'.repeat(lvl)} ${strip(t)}`);
  switch (b.type) {
    case 'hero':
      if (b.eyebrow) out.push(`*${b.eyebrow}*`);
      if (b.lead) out.push(b.lead);
      break;
    case 'faq':
      head(b.title ?? 'Häufige Fragen');
      for (const i of b.items ?? []) out.push(`### ${i.q}\n${i.a}`);
      break;
    case 'quote':
      out.push(`> ${b.text}${b.author ? `\n> — ${b.author}` : ''}`);
      break;
    case 'facts':
      head(b.title);
      if (b.intro) out.push(b.intro);
      out.push((b.items ?? []).map((i: any) => `- **${i.label}:** ${i.value}`).join('\n'));
      if (b.note) out.push(b.note);
      break;
    case 'team':
      head(b.title);
      if (b.intro) out.push(b.intro);
      for (const m of b.members ?? []) out.push(`### ${m.name}${m.role ? ` – ${m.role}` : ''}\n${m.body ?? ''}${m.link ? `\nMehr: ${m.link}` : ''}`);
      break;
    case 'contact':
      head(b.title);
      if (b.intro) out.push(b.intro);
      break;
    default:
      if (b.eyebrow && b.type !== 'cta') out.push(`*${b.eyebrow}*`);
      head(b.title);
      for (const k of ['intro', 'body']) if (b[k]) out.push(b[k]);
      if (b.list) out.push(b.list.map((l: string) => `- ${l}`).join('\n'));
      for (const i of b.items ?? []) {
        if (typeof i === 'string') { out.push(`- ${i}`); continue; }
        const t = [i.kicker, i.title].filter(Boolean).join(': ');
        out.push(`### ${t}${i.href ? ` (${link(i.href)})` : ''}\n${i.body ?? ''}${i.list ? '\n' + i.list.map((l: string) => `- ${l}`).join('\n') : ''}`);
      }
      if (b.button) out.push(`→ ${b.button.label}: ${link(b.button.href)}`);
  }
  return out.filter(Boolean).join('\n\n');
}

export function pageToMarkdown(p: Page): string {
  return [`# ${strip(h1Of(p))}`, `URL: ${absUrl(p.path)}`, `> ${p.description}`, ...p.blocks.map(block)]
    .filter(Boolean)
    .join('\n\n')
    .replace(/\n{3,}/g, '\n\n');
}
