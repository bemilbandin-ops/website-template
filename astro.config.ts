import node from '@astrojs/node';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'astro/config';
import keystatic from '@keystatic/astro';

import react from '@astrojs/react';
import markdoc from '@astrojs/markdoc';

export default defineConfig({
  site: 'https://example.com',
  output: 'server',
  devToolbar: { enabled: false },
  adapter: node({ mode: 'standalone' }),
  integrations: [sitemap(), react(), markdoc(), keystatic()],
  vite: { plugins: [tailwindcss()] },
});
