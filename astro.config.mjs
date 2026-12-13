// @ts-check
import { readFileSync } from 'node:fs';
import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';
import sitemap from '@astrojs/sitemap';
import yaml from '@rollup/plugin-yaml';
import cloudflare from '@astrojs/cloudflare';
import { parse } from 'yaml';
import { storeDirAbs, storeName } from './store.config.mjs';

// La tienda activa (STORE) define su URL, contenido e imágenes.
const storeYml = parse(readFileSync(`${storeDirAbs}store.yml`, 'utf8'));

export default defineConfig({
  site: storeYml.url,
  output: 'static',
  publicDir: `${storeDirAbs}public`,

  vite: {
    plugins: [tailwindcss(), yaml()],
    resolve: {
      alias: { '@store': storeDirAbs.replace(/\/$/, '') },
    },
    define: { 'import.meta.env.STORE': JSON.stringify(storeName) },
    build: { cssMinify: 'lightningcss' },
  },

  build: { inlineStylesheets: 'auto' },

  // /buscar es noindex: fuera del sitemap.
  integrations: [sitemap({ filter: (page) => !new URL(page).pathname.startsWith('/buscar') })],

  adapter: cloudflare({
    // Imágenes optimizadas a WebP en el build.
    imageService: 'compile',
  }),
});
