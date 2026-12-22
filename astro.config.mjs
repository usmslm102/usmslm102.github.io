// @ts-check

import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import { defineConfig } from 'astro/config';

// https://astro.build/config
export default defineConfig({
	site: 'https://usamaansari.com',
	integrations: [mdx(), sitemap()],
	// Fetch a page when its link is hovered or focused, so opening it feels instant.
	prefetch: { prefetchAll: true },
});
