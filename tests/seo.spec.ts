import { expect, test } from '@playwright/test';

test('home page has complete metadata', async ({ page }) => {
	await page.goto('/');
	const head = page.locator('head');
	const meta = (sel: string) => head.locator(sel).getAttribute('content');

	const title = await page.title();
	expect(title.length).toBeGreaterThan(10);
	expect(title.length).toBeLessThanOrEqual(60);

	const description = (await meta('meta[name="description"]')) ?? '';
	expect(description.length).toBeGreaterThanOrEqual(50);
	expect(description.length).toBeLessThanOrEqual(160);

	const canonical = await head.locator('link[rel="canonical"]').getAttribute('href');
	expect(canonical).toMatch(/^https:\/\//);

	expect(await meta('meta[property="og:title"]')).toBe(title);
	expect(await meta('meta[property="og:description"]')).toBe(description);
	expect(await meta('meta[property="og:url"]')).toBe(canonical);

	await expect(page.locator('html')).toHaveAttribute('lang', /.+/);
	await expect(page.locator('h1')).toHaveCount(1);

	const jsonLd = JSON.parse((await head.locator('script[type="application/ld+json"]').textContent()) ?? '');
	expect(jsonLd['@type']).toBe('Person');
	expect(jsonLd.name).toBeTruthy();
});

test('unknown URLs get the 404 page with a 404 status', async ({ page }) => {
	const response = await page.goto('/does-not-exist');
	expect(response?.status()).toBe(404);
	await expect(page.locator('h1')).toHaveCount(1);
	await expect(page.locator('h1')).toBeVisible();
	await expect(page.locator('main a[href="/"]')).toBeVisible();
	await expect(page.locator('head meta[name="robots"]')).toHaveAttribute('content', 'noindex');
	await expect(page.locator('head link[rel="canonical"]')).toHaveCount(0);
});

test('robots.txt points at the sitemap, and the sitemap lists the home page', async ({ request }) => {
	const robots = await (await request.get('/robots.txt')).text();
	expect(robots).toMatch(/^Sitemap: https:\/\/.+\/sitemap-index\.xml$/m);

	const index = await request.get('/sitemap-index.xml');
	expect(index.ok()).toBe(true);
	const sitemap = await (await request.get('/sitemap-0.xml')).text();
	expect(sitemap).toContain('<loc>');
	expect(sitemap).not.toContain('404');
});
