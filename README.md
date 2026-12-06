# Portfolio

Personal portfolio: Astro 7 (static) + Svelte 5 islands + Tailwind v4, with GSAP + Lenis motion. Live at https://portfolio.axellreinno.workers.dev/ (Cloudflare Workers, static assets).

It is also a working example of an agent harness: rules in [AGENTS.md](AGENTS.md), hooks, skills and subagents in [.claude/](.claude/), and CI gates in [.github/workflows/](.github/workflows/).

## Quick start

```sh
nvm use && corepack enable && pnpm install && pnpm exec playwright install chromium
pnpm preflight    # checks this machine has the shared foundation
pnpm dev       # http://localhost:4321
```

Full setup, workflow and rules: [CONTRIBUTING.md](CONTRIBUTING.md).

## Commands

| Command          | Runs                                                                |
| ---------------- | ------------------------------------------------------------------- |
| `pnpm dev`       | dev server                                                          |
| `pnpm preflight` | checks Node, pnpm, git hooks, Playwright, gh, Claude Code           |
| `pnpm check`     | types · lint · format check · unit tests (also the pre-commit hook) |
| `pnpm verify`    | `check` + build + Playwright (app, axe a11y, SEO): the full gate    |
| `pnpm format`    | Prettier, including Tailwind class order                            |

## Docs

- [docs/roadmap.json](docs/roadmap.json): what's done (with evidence) and what's next.
- [docs/handoff.md](docs/handoff.md): state at the end of the last session.
- [docs/agent-log.md](docs/agent-log.md): agent mistakes and the rules they became.
