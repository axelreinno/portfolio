---
name: fix-failing-test
description: Diagnose and fix a red test in this portfolio (Vitest or Playwright) at its root cause, then re-run until green. Use when pnpm check / pnpm verify / CI fails on a test, or a test is flaky.
---

# Fixing a failing test

1. **Reproduce** the smallest failing run:
   - Vitest: `pnpm exec vitest run <file> -t "<name>"`.
   - Playwright: `pnpm build && pnpm exec playwright test <file> -g "<name>"`. Playwright tests the **production build**: a stale `dist/` is a common false red.
2. **Read the evidence**, not just the message: the Playwright trace (`pnpm exec playwright show-trace test-results/**/trace.zip`), the error-context snapshot, console errors.
3. **Classify the root cause** before touching anything:
   - **App bug** → fix the app code.
   - **Test is outdated** (behaviour changed on purpose) → update the test and say which change made it outdated.
   - **Flake**: almost always timing. Here that means a reveal not finished (`autoAlpha` still animating), Lenis not settled after scroll, or fonts shifting layout. Fix with `expect.poll` / auto-waiting assertions on the end state; never `waitForTimeout`, never `retries`.
   - **Environment**: wrong Node (`nvm use`), Playwright browser missing (`pnpm exec playwright install chromium`), port 4322 busy.
4. **Fix minimally**, following `AGENTS.md`.
5. **Re-run** the single test, then `pnpm verify`.

## Never

- Weaken an assertion, widen a tolerance, add `.skip`/`.fixme`/`test.only`, or delete a test to get green.
- Disable an axe rule globally. The one documented exception (header contrast under `mix-blend-difference`) is scoped to `header`.
- Change only one motion mode: anything animated is asserted in default **and** `reducedMotion: 'reduce'`.

## Report

Which test failed, the root cause class, what changed (`file:line`), and the green run. If the cause was surprising, add it to `docs/agent-log.md`.
