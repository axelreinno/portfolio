// @ts-check
import { defineConfig, fontProviders } from 'astro/config';

import svelte from '@astrojs/svelte';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';

// https://astro.build/config
export default defineConfig({
	// Canonical URLs, Open Graph, sitemap and robots.txt all derive from it. Change when a custom domain is added.
	site: 'https://portfolio.axellreinno.workers.dev',
	integrations: [svelte(), sitemap()],
	vite: { plugins: [tailwindcss()] },
	// Self-hosted at build time, with metric-matched fallbacks. Mapped to Tailwind's font-sans/font-serif in global.css.
	fonts: [
		{
			provider: fontProviders.fontshare(),
			name: 'Satoshi',
			cssVariable: '--font-satoshi',
			weights: [400, 500, 700],
			fallbacks: ['sans-serif'],
		},
		{
			provider: fontProviders.google(),
			name: 'Cormorant Garamond',
			cssVariable: '--font-cormorant',
			weights: [400],
			styles: ['italic'],
			fallbacks: ['serif'],
		},
	],
});
