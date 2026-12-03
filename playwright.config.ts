import { defineConfig, devices } from '@playwright/test';

// Runs against the production build (`pnpm build` first), the same files that get deployed.
export default defineConfig({
	testDir: 'tests',
	forbidOnly: !!process.env.CI,
	reporter: process.env.CI ? 'github' : 'list',
	use: { baseURL: 'http://localhost:4322', trace: 'retain-on-failure' },
	projects: [{ name: 'chromium', use: devices['Desktop Chrome'] }],
	webServer: {
		// --ignore-lock keeps it in the foreground: Astro auto-backgrounds preview when run by an agent,
		// and Playwright would read that early exit as a crash.
		command: 'pnpm preview --port 4322 --ignore-lock',
		url: 'http://localhost:4322',
		reuseExistingServer: !process.env.CI,
	},
});
