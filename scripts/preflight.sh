#!/bin/sh
# Checks that this machine has the shared foundation (CONTRIBUTING.md → Prerequisites).
# `pnpm preflight` prints every check; `--quiet` prints only FAIL and warn lines (used by the SessionStart hook).
# Exit 1 if a required check fails. Recommended checks only warn.

cd "$(dirname "$0")/.." || exit 1
quiet=false
[ "$1" = "--quiet" ] && quiet=true
failed=0

ok() { $quiet || printf '  ok    %s\n' "$1"; }
fail() { printf '  FAIL  %s\n        fix: %s\n' "$1" "$2"; failed=1; }
warn() { printf '  warn  %s\n        fix: %s\n' "$1" "$2"; }

# Required: what `pnpm verify` and the git hooks need.
want_node=$(tr -d 'v \n' <.nvmrc)
have_node=$(node -v 2>/dev/null | sed 's/^v//; s/\..*//')
if [ "$have_node" = "$want_node" ]; then ok "Node $want_node"; else fail "Node ${have_node:-missing}, need $want_node (.nvmrc)" "nvm install && nvm use"; fi

want_pnpm=$(sed -n 's/.*"packageManager": "pnpm@\([^"]*\)".*/\1/p' package.json)
have_pnpm=$(pnpm -v 2>/dev/null)
if [ "$have_pnpm" = "$want_pnpm" ]; then ok "pnpm $want_pnpm"; else fail "pnpm ${have_pnpm:-missing}, need $want_pnpm (packageManager)" "corepack enable, or npm i -g pnpm@$want_pnpm"; fi

if [ -d node_modules ]; then ok "dependencies installed"; else fail "dependencies not installed" "pnpm install"; fi

if [ "$(git config core.hooksPath)" = ".githooks" ]; then ok "git hooks (pre-commit, commit-msg)"; else fail "git hooks not active" "pnpm install (its prepare script sets core.hooksPath)"; fi

# Headless tests run on chromium_headless_shell-<rev>; the full chromium-<rev> is enough too.
if node --input-type=module -e "
	import { chromium } from '@playwright/test';
	import { existsSync } from 'node:fs';
	const full = chromium.executablePath();
	const [cache, rev] = full.split(/chromium-(\d+)/);
	process.exit(existsSync(full) || existsSync(cache + 'chromium_headless_shell-' + rev) ? 0 : 1);
" 2>/dev/null; then
	ok "Playwright Chromium"
else
	fail "Playwright Chromium not installed" "pnpm exec playwright install chromium"
fi

# Recommended: the team workflow and the agent harness.
if [ -n "$(git config --local user.email)" ]; then ok "repo-local git user.email"; else warn "no repo-local git user.email" "git config user.email <the address you want public in this repo>"; fi
if gh auth status >/dev/null 2>&1; then ok "GitHub CLI signed in"; else warn "GitHub CLI missing or signed out (PRs, checks)" "brew install gh && gh auth login"; fi
if command -v claude >/dev/null 2>&1; then ok "Claude Code"; else warn "Claude Code not installed (agent harness in .claude/)" "https://docs.claude.com/en/docs/claude-code/setup"; fi
if command -v jq >/dev/null 2>&1; then ok "jq (used by Claude Code hooks)"; else warn "jq missing: Claude Code hooks can't read the roadmap" "brew install jq"; fi

$quiet || { [ "$failed" = 0 ] && echo "Foundation OK." || echo "Fix the FAIL lines above, then run pnpm preflight again."; }
exit "$failed"
