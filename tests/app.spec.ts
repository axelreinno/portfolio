import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const visibility = (page: Page, selector: string) =>
	page
		.locator(selector)
		.first()
		.evaluate((el) => getComputedStyle(el).visibility);

test('loads without console errors', async ({ page }) => {
	const errors: string[] = [];
	page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
	page.on('pageerror', (e) => errors.push(e.message));
	await page.goto('/');
	await page.waitForLoadState('networkidle');
	expect(errors).toEqual([]);
});

test('smooth scroll is on and content reveals on scroll', async ({ page }) => {
	await page.goto('/');
	await expect(page.locator('html')).toHaveClass(/\bmotion\b/);
	await expect(page.locator('html')).toHaveClass(/\blenis\b/);

	// Hero is in view, so it reveals straight away; the work grid waits below the fold.
	await expect.poll(() => visibility(page, 'main h1 > span')).toBe('visible');
	// The CTA at the bottom of the first screen must not wait for a scroll.
	await expect.poll(() => visibility(page, 'main a[href="#contact"]')).toBe('visible');
	expect(await visibility(page, '#work li')).toBe('hidden');

	await page.mouse.move(600, 400);
	for (let i = 0; i < 12; i++) await page.mouse.wheel(0, 120);
	await expect.poll(() => visibility(page, '#work li')).toBe('visible');
});

test('nav letters roll on hover', async ({ page }) => {
	await page.goto('/');
	const letter = page.locator('header nav a .roll > span').first();
	await page.locator('header nav a').first().hover();
	await expect.poll(() => letter.evaluate((el) => getComputedStyle(el).translate)).not.toBe('none');
});

test.describe('reduced motion', () => {
	test.use({ reducedMotion: 'reduce' });

	test('shows everything at once, without smooth scroll', async ({ page }) => {
		await page.goto('/');
		await expect(page.locator('html')).not.toHaveClass(/\bmotion\b/);
		expect(await visibility(page, '#work li')).toBe('visible');
		expect(await visibility(page, '#contact h2')).toBe('visible');
	});
});

test.describe('mobile', () => {
	test.use({ viewport: { width: 390, height: 844 } });

	test('no horizontal overflow', async ({ page }) => {
		await page.goto('/');
		expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
	});
});

test.describe('accessibility', () => {
	// Reveals start hidden; with reduced motion axe sees the page as it ends up.
	test.use({ reducedMotion: 'reduce' });

	test('no WCAG 2.2 A/AA violations', async ({ page }) => {
		await page.goto('/');
		const axe = () => new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']);
		const list = (r: Awaited<ReturnType<AxeBuilder['analyze']>>) =>
			r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(', ')}`);

		expect(list(await axe().exclude('header').analyze())).toEqual([]);
		// The header is white text under mix-blend-difference, which renders near-black on the light page.
		// axe can't compute blend modes and reports white-on-cream, so contrast is the one rule skipped there.
		expect(list(await axe().include('header').disableRules(['color-contrast']).analyze())).toEqual([]);
	});
});
