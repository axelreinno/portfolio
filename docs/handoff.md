# Handoff

Snapshot for the next session. **Overwrite** at the end of every session that changed something (history lives in git and `docs/agent-log.md`). Loaded automatically at session start by `.claude/hooks/session-start.sh`.

Last updated: 2026-12-06

## Verified now

- **Live**: https://portfolio.axellreinno.workers.dev/ (Cloudflare Workers, static assets from `dist/`, config in `wrangler.jsonc`). Every push to `main` deploys; every other branch gets a preview at `https://<branch>-portfolio.axellreinno.workers.dev/`, shown as the `Workers Builds: portfolio` check on the PR.
- `main` at `3a3d264` (PR #4 deploy evidence, PR #5 team foundation: `pnpm preflight`, `CONTRIBUTING.md`, team plugins).
- `main` is protected: PR required, checks `verify` **and** `Workers Builds: portfolio` required and up to date (since 2026-12-06), applies to admins, no force-push or deletion.
- Secret scanning and push protection are on (2026-12-06).
- CI on each PR: commitlint, `pnpm preflight`, `pnpm verify`, Lighthouse budget on `index.html`, Claude review.
- Commits use a repo-local personal `user.email`; keep the global work address out of this repo.

## Broken or unverified

- Subagent frontmatter hooks (`guard.sh`) not yet seen firing in a live session (plan step 3 adds tests).
- The agent's Bash tool starts on Node 22; run `. ~/.nvm/nvm.sh && nvm use` first (plan step 5 fixes it).
- The two new settings (required Cloudflare check, push protection) haven't met a real PR yet; the plan PR is the first.
- Content is placeholder: `src/data/portfolio.ts` and the Hero copy (`real-content`, blocked on the owner).

## Next best step

Roadmap item `harness-hardening`, plan `docs/plans/harness-hardening.md`: **PR A** = steps 3–6 + 9 (guard.sh tests, reviewer verifies before `issue:`, Node 24 in the agent shell, Lighthouse covers the sitemap, `/ship` line in `AGENTS.md`). Success checks are in the plan, per step.

When the owner sends content, switch: park `harness-hardening` (status `blocked` or `not_started`), set `real-content` to `in_progress`, and put the content in `src/data/portfolio.ts` + `organisms/Hero.astro`. Its check: `grep -rnE "Your Name|Project One|example\.com|\[City\]|href: '#'" src` returns nothing, `pnpm verify` green.

## Commands

```sh
nvm use && pnpm install && pnpm exec playwright install chromium   # fresh clone
pnpm preflight                # machine matches the shared foundation
astro dev --background        # dev server (stop: astro dev stop)
pnpm verify                   # full gate (also runs on Stop and in CI)
pnpm dlx @lhci/cli@0.16.1 autorun   # Lighthouse budget, after pnpm build
gh pr checks <n> --watch      # wait for CI on a PR
```
