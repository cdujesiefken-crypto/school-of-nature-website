import site from '../site.json';
import { pages } from '../lib/pages';
import { pageToMarkdown } from '../lib/text';

export function GET() {
  const body = [`# ${site.name} – vollständiger Inhalt`, `> ${site.llms.summary}`, site.llms.details.trim(),
    ...pages.filter((p) => !p.noindex && !p.group?.startsWith('Rechtliches')).map(pageToMarkdown)].join('\n\n---\n\n');
  return new Response(body + '\n', { headers: { 'content-type': 'text/plain; charset=utf-8' } });
}
