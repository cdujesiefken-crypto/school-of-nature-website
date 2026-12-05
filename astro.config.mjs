import { defineConfig } from 'astro/config';
import site from './src/site.json' with { type: 'json' };

export default defineConfig({
  site: site.url,
  trailingSlash: 'never',
  build: { format: 'file', inlineStylesheets: 'auto' },
  compressHTML: true,
});
