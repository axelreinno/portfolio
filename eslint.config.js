// @ts-check
import js from '@eslint/js';
import ts from 'typescript-eslint';
import astro from 'eslint-plugin-astro';
import svelte from 'eslint-plugin-svelte';
import globals from 'globals';
import { defineConfig } from 'eslint/config';

/** Motion boundary: GSAP and Lenis are set up once, in src/layouts/Layout.astro. */
const motionOnly = {
	group: ['gsap', 'gsap/*', 'lenis', 'lenis/*'],
	message:
		'Motion rule: GSAP/Lenis live only in src/layouts/Layout.astro. Use data-reveal / data-stagger, or add a data-* effect there (skill: add-animation).',
};

/**
 * Bans the motion libraries everywhere, plus (for atomic levels) imports from higher levels.
 * One rule entry, because a later `no-restricted-imports` replaces an earlier one instead of merging.
 * @param {string[]} [levels] folders this file may not import from
 * @param {string} [why]
 * @returns {import('eslint').Linter.RulesRecord}
 */
const forbidImports = (levels = [], why = '') => ({
	'no-restricted-imports': [
		'error',
		{
			patterns: [
				motionOnly,
				...(levels.length ? [{ regex: `/(${levels.join('|')})/`, message: `Atomic rule: ${why}` }] : []),
			],
		},
	],
});

/**
 * Colors come from tokens in src/styles/global.css, never raw hex in markup (e.g. `bg-[#fff]`).
 * @type {import('eslint').Linter.RulesRecord}
 */
const noRawHex = {
	'no-restricted-syntax': [
		'error',
		{
			selector: 'Literal[value=/\\[#[0-9a-fA-F]{3,8}\\]/]',
			message: 'Raw hex color: add a token in src/styles/global.css and use it (bg-fg, text-muted…).',
		},
		{
			selector: 'TemplateElement[value.raw=/\\[#[0-9a-fA-F]{3,8}\\]/]',
			message: 'Raw hex color: add a token in src/styles/global.css and use it (bg-fg, text-muted…).',
		},
	],
};

export default defineConfig(
	{ ignores: ['dist/', '.astro/', 'node_modules/', 'playwright-report/', 'test-results/'] },
	js.configs.recommended,
	...ts.configs.recommended,
	...astro.configs.recommended,
	...svelte.configs.recommended,
	{
		files: ['**/*.svelte', '**/*.svelte.ts'],
		languageOptions: { parserOptions: { parser: ts.parser, extraFileExtensions: ['.svelte'] } },
	},
	{ languageOptions: { globals: { ...globals.browser, ...globals.node } } },
	{ files: ['src/**/*.{astro,svelte,ts}'], rules: noRawHex },
	{
		files: ['src/**/*.{astro,svelte,ts}'],
		// `<script>` blocks are linted as virtual files under the .astro path, hence the second glob.
		ignores: ['src/layouts/Layout.astro', 'src/layouts/Layout.astro/**'],
		rules: forbidImports(),
	},
	{
		files: ['src/components/atoms/**'],
		rules: forbidImports(['molecules', 'organisms'], 'atoms import only atoms.'),
	},
	{
		files: ['src/components/molecules/**'],
		rules: forbidImports(['organisms'], 'molecules import only atoms and molecules.'),
	},
	{
		files: ['src/pages/**'],
		rules: forbidImports(['atoms', 'molecules'], 'pages compose organisms; wrap atoms/molecules in an organism.'),
	},
);
