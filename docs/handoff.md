# Handoff

Snapshot for the next session. **Overwrite** at the end of every session that changed something (history lives in git and `docs/agent-log.md`). Loaded automatically at session start by `.claude/hooks/session-start.sh`.

Last updated: 2026-12-03

## Verified now

- `pnpm verify` green (types, lint, format, unit incl. roadmap rules, build, 8 Playwright specs) and Lighthouse budget passes locally — 2026-12-03.
- Branch `main`, one commit (Astro init). All harness work is **uncommitted**.
- Harness in place: format/lint + verify hooks, ESLint atomic/motion/hex rules, commitlint, `.mcp.json` (astro-docs, playwright), Svelte plugin, skills (`new-section`, `add-animation`, `fix-failing-test`, gsap-\*), subagents (`reviewer`, `test-writer`), CI + Claude review workflows, roadmap + rubric.

## Broken or unverified

- Subagent frontmatter hooks (`guard.sh`) not yet seen firing in a live session; the script itself was checked by hand.
- `.github/workflows/*` never ran: no GitHub remote yet.
- MCP servers and the Svelte plugin need approval on first start; not yet exercised.
- Content is placeholder (`src/data/portfolio.ts`, Hero copy); `site` in `astro.config.mjs` is `https://example.com`.

## Next best step

Roadmap item `github-ci`:

1. Commit the harness (`chore: add agent harness` — commit-msg hook checks the format), create the GitHub repo, push `main`.
2. In Claude Code: `/install-github-app` (creates the `CLAUDE_CODE_OAUTH_TOKEN` secret).
3. Protect `main` (needs `gh auth login`; replace OWNER/REPO):
   ```sh
   gh api -X PUT repos/OWNER/REPO/branches/main/protection --input - <<'EOF'
   { "required_status_checks": { "strict": true, "contexts": ["verify"] },
     "enforce_admins": true, "required_pull_request_reviews": { "required_approving_review_count": 0 },
     "restrictions": null, "allow_force_pushes": false, "allow_deletions": false }
   EOF
   ```
4. Open a test PR with a deliberate bug (e.g. a second `<h1>`): CI must go red, merge must be blocked, Claude review should flag it. Then mark `github-ci` passing with the PR URL as evidence.

## Commands

```sh
nvm use && pnpm install && pnpm exec playwright install chromium   # fresh clone
astro dev --background        # dev server (stop: astro dev stop)
pnpm verify                   # full gate (also runs on Stop and in CI)
pnpm dlx @lhci/cli@0.16.1 autorun   # Lighthouse budget, after pnpm build
```
