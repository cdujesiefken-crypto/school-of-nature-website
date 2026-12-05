import { parse } from 'yaml';
import { marked } from 'marked';
import site from '../site.json';

export type Block = Record<string, any> & { type: string };
export type Page = {
  path: string; title: string; description: string; h1?: string; nav?: string;
  group?: string; order?: number; summary?: string; image?: string; noindex?: boolean;
  updated?: string; published?: string; pageType?: string; priority?: number;
  breadcrumb?: { name: string; path: string }[]; jsonld?: any[]; blocks: Block[]; file: string;
};

const files = import.meta.glob('../content/pages/*.yaml', { eager: true, query: '?raw', import: 'default' }) as Record<string, string>;

export const pages: Page[] = Object.entries(files)
  .map(([file, raw]) => ({ ...(parse(raw) as Page), file }))
  .sort((a, b) => (a.order ?? 50) - (b.order ?? 50) || a.path.localeCompare(b.path));

const seen = new Set<string>();
for (const p of pages) {
  if (!p.path?.startsWith('/')) throw new Error(`${p.file}: path fehlt`);
  if (seen.has(p.path)) throw new Error(`Doppelter Pfad ${p.path}`);
  seen.add(p.path);
  if (!p.title || !p.description) throw new Error(`${p.file}: title/description fehlt`);
}

export const absUrl = (path: string) => site.url + (path === '/' ? '' : encodeURI(path));
export const href = (path: string) => (path.startsWith('/') && !path.startsWith('//') ? encodeURI(decodeURI(path)) : path);
export const md = (s?: string) => (s ? (marked.parse(s, { async: false, breaks: true }) as string) : '');
export const mdInline = (s?: string) => (s ? (marked.parseInline(s, { async: false }) as string) : '');
export const pageByPath = (p: string) => pages.find((x) => x.path === p);
export const h1Of = (p: Page) => p.h1 ?? p.blocks.find((b) => b.type === 'hero')?.title ?? p.title;
