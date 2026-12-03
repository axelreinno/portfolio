import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { beforeAll, expect, test } from 'vitest';
import Button from './Button.astro';
import RollText from './RollText.astro';

let container: AstroContainer;
beforeAll(async () => {
	container = await AstroContainer.create();
});

test('RollText: screen readers get the plain text, letters are hidden from them', async () => {
	const html = await container.renderToString(RollText, { props: { text: 'Hi you' } });
	expect(html).toMatch(/class="sr-only"[^>]*>Hi you</);
	expect(html).toMatch(/class="roll" aria-hidden="true"/);
	// one span per character, the space kept as a non-breaking space
	expect(html.match(/style="--i:\d+"/g)).toHaveLength(6);
	expect(html).toContain('>\u00a0<');
});

test('Button: solid by default, outline on request', async () => {
	const solid = await container.renderToString(Button, { props: { href: '#', text: 'Go' } });
	expect(solid).toContain('bg-fg');

	const outline = await container.renderToString(Button, { props: { href: '#', text: 'Go', variant: 'outline' } });
	expect(outline).toContain('border-fg');
	expect(outline).not.toContain('bg-fg text-bg');
});

test('Button: a passed class overrides the base padding instead of stacking', async () => {
	const html = await container.renderToString(Button, { props: { href: '#', text: 'Go', class: 'px-8' } });
	expect(html).toContain('px-8');
	expect(html).not.toContain('px-[1.4rem]');
});
