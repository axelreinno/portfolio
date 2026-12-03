# Contributing

Everyone who works on this repo, human or agent, works on the same foundation: the same tools and versions, the same gates and the same workflow. `pnpm preflight` checks the machine part of it. CI runs the same checks, so "works on my machine" and "works in CI" mean the same thing.

Rules for the code itself (atomic design, motion, styling, SEO, tests) are in [AGENTS.md](AGENTS.md). Read it once; Claude Code loads it automatically.

## Prerequisites

| Tool                | Version                               | Why                                                                         |
| ------------------- | ------------------------------------- | --------------------------------------------------------------------------- |
| Node                | from `.nvmrc` (24), via nvm           | Astro 7 needs ≥ 22.23.4; the git hooks load nvm themselves                  |
| pnpm                | from `packageManager` in package.json | lockfile format and its supply-chain policy (`corepack enable` picks it up) |
| Git                 | any recent                            | hooks live in `.githooks/`, enabled by `pnpm install`                       |
| Playwright Chromium | matches `@playwright/test`            | `pnpm verify` runs browser tests                                            |
| GitHub CLI (`gh`)   | recommended                           | PRs and checks: `gh pr checks <n> --watch`                                  |
| Claude Code + `jq`  | recommended                           | the agent harness in `.claude/` (hooks read JSON with jq)                   |

## Setup

```sh
git clone https://github.com/axelreinno/portfolio.git && cd portfolio
nvm install && nvm use
corepack enable                          # or: npm i -g pnpm@<version in packageManager>
pnpm install                             # also activates the git hooks
pnpm exec playwright install chromium
git config user.email "<address you want public in this repo>"   # repo-local, the repo is public
pnpm preflight                              # must end with "Foundation OK."
pnpm verify                              # the full gate, must be green before you start
```

## Claude Code

Open the folder in Claude Code and accept the prompts once:

- **Plugins**:
  - `svelte` (Svelte MCP, `svelte-file-editor`) and `impeccable` (design: critique, audit, animate, polish) are enabled for this repo, and Claude Code offers to install them.
  - `taste-skill` and `postman` are switched off here, even if you have them globally. taste-skill bans scroll reveals, which this site is built on, and postman has no API to work on here.
  - Keep personal plugins (such as `ponytail`) to yourself. Shared behaviour belongs in `AGENTS.md`, a skill or a check, so every contributor gets it.
- **MCP servers** (`.mcp.json`): `astro-docs`, `playwright`.
- **What runs by itself**:
  - every session starts with `docs/handoff.md`, the active roadmap item and any `pnpm preflight` problems;
  - every edit is formatted and linted;
  - a turn can't end while `pnpm verify` is red.

## Workflow

1. **Pick work** from `docs/roadmap.json`. At most one item is `in_progress`. Agree on it with the owner before starting.
2. **Branch** from `main`: `feat/<thing>`, `fix/<thing>`, `docs/<thing>`, `ci/<thing>`, `chore/<thing>`. `main` is protected: no direct or force pushes.
3. **Commit** with Conventional Commits: `type(scope): subject`, e.g. `feat(hero): add split-text reveal`. The `commit-msg` hook checks the format, and `pre-commit` runs `pnpm check`. Never use `--no-verify`.
4. **Before the PR**:
   - `pnpm verify` is green;
   - visual changes get a screenshot;
   - Claude Code users run the `reviewer` subagent.
5. **PR**: CI runs commitlint, `pnpm verify`, `pnpm preflight` and the Lighthouse budget. Claude reviews it, and Cloudflare builds a preview at `https://<branch>-portfolio.axellreinno.workers.dev/` (slashes in the branch name become dashes).
6. **Merge**: the owner merges once `verify` is green. Agents never merge.
7. **Close the loop**:
   - set the roadmap item to `passing` only with evidence (commit, dated green run, URL, screenshot);
   - overwrite `docs/handoff.md`;
   - log agent mistakes worth remembering in `docs/agent-log.md`.

## Secrets

- Secrets never go in the repo, chat, editor tabs or command lines. Use hidden prompts only: `gh secret set NAME -R axelreinno/portfolio`.
- `.env*` is unreadable to agents by settings.
- If a secret leaks anywhere, rotate it first, then clean up.
