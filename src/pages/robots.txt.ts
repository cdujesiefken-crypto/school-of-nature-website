import site from '../site.json';
// Suchmaschinen UND KI-Crawler ausdrücklich willkommen (Sichtbarkeit in ChatGPT, Claude, Perplexity, Gemini, Copilot …)
const ai = ['GPTBot', 'OAI-SearchBot', 'ChatGPT-User', 'ClaudeBot', 'Claude-SearchBot', 'Claude-User', 'anthropic-ai', 'PerplexityBot', 'Perplexity-User',
  'Google-Extended', 'Applebot', 'Applebot-Extended', 'Bingbot', 'DuckAssistBot', 'meta-externalagent', 'MistralAI-User', 'cohere-ai', 'CCBot'];
export function GET() {
  const txt = [
    'User-agent: *', 'Allow: /', 'Disallow: /api/', '',
    ...ai.flatMap((a) => [`User-agent: ${a}`, 'Allow: /', 'Disallow: /api/', '']),
    `Sitemap: ${site.url}/sitemap.xml`, '',
    `# LLM-Übersicht: ${site.url}/llms.txt`, `# Volltext für LLMs: ${site.url}/llms-full.txt`, '',
  ].join('\n');
  return new Response(txt, { headers: { 'content-type': 'text/plain; charset=utf-8' } });
}
