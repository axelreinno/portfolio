# Handoff

Snapshot for the next session. **Overwrite** at the end of every session that changed something (history lives in git and `docs/agent-log.md`). Loaded automatically at session start by `.claude/hooks/session-start.sh`.

Last updated: 2026-12-04

## Verified now

- **Live**: https://portfolio.axellreinno.workers.dev/ (Cloudflare Workers, static assets from `dist/`, config in `wrangler.jsonc`). Every push to `main` deploys; every other branch gets a preview at `https://<branch>-portfolio.axellreinno.workers.dev/`, shown as the `Workers Builds: portfolio` check on the PR. Checked with curl on 2026-12-04: home 200; unknown URL 404 with the `noindex` 404 page; canonical, OG, robots.txt and sitemap use the live URL.
- Repo `github.com/axelreinno/portfolio` is public, `main` at `b471c6e` (PR #3). `main` is protected: PR required, `verify` check required and up to date, applies to admins, no force-push or deletion.
- The gate works end to end (test PR #1: CI red, merge blocked, Claude review flagged it).
- CI on each PR: commitlint, `pnpm verify` (9 Playwright specs incl. 404 + first-screen CTA reveal), Lighthouse budget on `index.html`, Claude review.
- Commits use a repo-local personal `user.email`; keep the global work address out of this repo.
- Harness: format/lint + verify hooks, ESLint atomic/motion/hex rules, commitlint, MCP (astro-docs, playwright), Svelte plugin, skills, `reviewer`/`test-writer` subagents, roadmap rules, rubric.

## Broken or unverified

- Subagent frontmatter hooks (`guard.sh`) not yet seen firing in a live session; the script itself was checked by hand.
- MCP servers and the Svelte plugin need approval on first start; not yet exercised.
- Content is placeholder: `src/data/portfolio.ts` and the Hero copy ("Your Name", "[City]", `#` socials).
- Cloudflare doesn't post the preview URL on the PR; it comes from the pattern above.

## Next best step

Roadmap item `real-content`. It is blocked on the owner, who has to provide the name, role, city, 3–6 projects (title, year, tags, link, image), email and socials.

1. Put everything in `src/data/portfolio.ts`, and the Hero copy in `organisms/Hero.astro`.
2. Success check: `grep -rnE "Your Name|Project One|example\.com|\[City\]|href: '#'" src` returns nothing; `pnpm verify` green; preview URL screenshot looks right.

If content isn't ready, `design-direction` (miscstudio.nl techniques only) can go first.

## Commands

```sh
nvm use && pnpm install && pnpm exec playwright install chromium   # fresh clone
astro dev --background        # dev server (stop: astro dev stop)
pnpm verify                   # full gate (also runs on Stop and in CI)
pnpm dlx @lhci/cli@0.16.1 autorun   # Lighthouse budget, after pnpm build
pnpm dlx wrangler@4.170.0 deploy --dry-run   # check wrangler.jsonc, after pnpm build
gh pr checks <n> --watch      # wait for CI on a PR
```
