# Handoff

Snapshot for the next session. **Overwrite** at the end of every session that changed something (history lives in git and `docs/agent-log.md`). Loaded automatically at session start by `.claude/hooks/session-start.sh`.

Last updated: 2026-12-04

## Verified now

- Repo `github.com/axelreinno/portfolio` is **public**; `main` at `c442069`, CI green (run 47155916547).
- `main` is protected: PR required, `verify` check required and up to date, applies to admins, no force-push or deletion. Direct pushes are rejected, so every change goes through a PR.
- The gate works end to end. Test PR #1 planted a second `<h1>`: pre-commit passed it (no Playwright locally), CI `verify` failed on `tests/seo.spec.ts:24`, merge was blocked, and the Claude review flagged it as `issue:` at `About.astro:6` with `verdict: fix issues first`. PR closed unmerged.
- Commits in this repo use a repo-local `user.email` (a personal address, not the global work one). Keep it that way.
- Harness: format/lint + verify hooks, ESLint atomic/motion/hex rules, commitlint, MCP (astro-docs, playwright), Svelte plugin, skills, `reviewer`/`test-writer` subagents, CI + Lighthouse + Claude review, roadmap rules, rubric.

## Broken or unverified

- Subagent frontmatter hooks (`guard.sh`) not yet seen firing in a live session; the script itself was checked by hand.
- MCP servers and the Svelte plugin need approval on first start; not yet exercised.
- The first `CLAUDE_CODE_OAUTH_TOKEN` leaked into a chat transcript via an editor selection. Owner to confirm it was rotated (new `claude setup-token` → `gh secret set`) and the old one deleted at claude.ai → Settings → Claude Code.
- Content is placeholder (`src/data/portfolio.ts`, Hero copy); `site` in `astro.config.mjs` is `https://example.com`.

## Next best step

Roadmap item `deploy` (Cloudflare Pages):

0. Blocker first: owner confirms the leaked OAuth token was rotated and the old one deleted (see above).
1. Owner: Cloudflare dashboard → Workers & Pages → Create → Pages → Connect to Git → `axelreinno/portfolio`. Framework preset Astro, build command `pnpm build`, output `dist`. Node comes from `.nvmrc`, pnpm from `packageManager`.
2. Owner decides the domain (custom domain, or `<project>.pages.dev` for now).
3. Agent: set `site` in `astro.config.mjs` to that URL in a PR; CI + SEO spec must stay green.
4. Success check: `main` serves at the domain; a PR gets a preview URL comment from Cloudflare; view-source shows the real domain in canonical/OG; `/sitemap-index.xml` and `/robots.txt` use it. Record the URLs as evidence.

## Commands

```sh
nvm use && pnpm install && pnpm exec playwright install chromium   # fresh clone
astro dev --background        # dev server (stop: astro dev stop)
pnpm verify                   # full gate (also runs on Stop and in CI)
pnpm dlx @lhci/cli@0.16.1 autorun   # Lighthouse budget, after pnpm build
gh pr checks <n> --watch      # wait for CI on a PR
```
