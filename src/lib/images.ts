import manifest from '../data/images.json';
export type ImgInfo = { name: string; alt: string; w: number; h: number; widths: number[]; og?: string };
const m = manifest as Record<string, ImgInfo>;
export function img(name?: string): ImgInfo | undefined {
  if (!name) return undefined;
  const i = m[name];
  if (!i) throw new Error(`Bild nicht gefunden: ${name}`);
  return i;
}
export const srcset = (i: ImgInfo) => i.widths.map((w) => `/img/${i.name}-${w}.webp ${w}w`).join(', ');
export const src = (i: ImgInfo, w?: number) => `/img/${i.name}-${w ?? i.widths[i.widths.length - 1]}.webp`;
export const ogSrc = (i: ImgInfo) => `/img/${i.name}-og.jpg`;
