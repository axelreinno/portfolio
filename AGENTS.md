## Project rules

Portfolio site: Astro 7 (static) + Svelte 5 islands + Tailwind v4. Design and motion reference: miscstudio.nl (techniques only — never copy its text, logo, images or identity).

- **Node 24** (`.nvmrc`). Astro 7 needs Node ≥ 22.23.4; run `nvm use` first.
- **Components are atomic**: `src/components/atoms` → `molecules` → `organisms`; `src/layouts` is the template layer, `src/pages` composes organisms only. A component imports only from its own level or below.
- **Content lives in `src/data/portfolio.ts`**, not hard-coded in components (moves to a content collection once projects get detail pages).
- **Styling**: Tailwind utilities with the tokens in `src/styles/global.css` (`bg-bg`, `text-muted`, `border-line`, `px-pad`, `ease-expo`, `font-serif`). No raw hex colors in components; add a token instead. Merge classes with `cn()` from `src/lib/utils.ts`; components that accept `class` pass it through `cn()` last. Variants use `cva` (see `atoms/Button.astro`).
- **Svelte only for state** (tabs, slider, forms). Animation goes in Astro `<script>`, not in a Svelte component.
- **Motion**: Lenis + GSAP ScrollTrigger are set up once in `layouts/Layout.astro`, the only file allowed to import `gsap`/`lenis` (ESLint). Reveal with `data-reveal` (element) or `data-stagger` (its children); don't write new per-section reveal code. Every effect must respect `prefers-reduced-motion`, and the page must read fully with JS off. Heavy libs (three) load with dynamic `import()` only when their section is near.
- **SEO**: every page uses `Layout` with a unique `title` (≤ 60 chars) and `description` (50–160 chars); exactly one `<h1>` per page. Canonical, Open Graph, JSON-LD, sitemap and robots.txt derive from `site` in `astro.config.mjs`.
- **Tests**: logic in `src/lib` and atoms gets a Vitest unit test next to it (`*.test.ts`; render Astro components with the Container API, see `atoms/atoms.test.ts`). Behaviour users see (motion, reveal, reduced-motion, a11y, SEO) is covered by Playwright in `tests/`. A new section or page adds to those specs.

## Checks and harness

| Command          | Runs                                                                                       |
| ---------------- | ------------------------------------------------------------------------------------------ |
| `pnpm check`     | astro check (types) · eslint · prettier --check · vitest                                   |
| `pnpm verify`    | `check` + production build + Playwright (app, axe a11y, SEO)                               |
| `pnpm preflight` | machine has the shared foundation (Node, pnpm, git hooks, Playwright; gh, Claude Code, jq) |
| `pnpm format`    | prettier --write (also sorts Tailwind classes, inside `cn()`/`cva()` too)                  |

ESLint enforces the atomic import direction, the motion boundary and bans raw hex colors (`eslint.config.js`); don't disable those rules to get past them, fix the code.

Enforced automatically:

- **Claude Code** (`.claude/settings.json`): every edited file is formatted and linted (lint errors come back to the agent); before a turn ends, `pnpm verify` runs if anything changed since the last green run, and the turn can't end red. `.env*` can't be read or edited; editing `global.css` (tokens) and `git push` ask first; `--no-verify` and force-push are denied.
- **Git**: `pre-commit` runs `pnpm check`; `commit-msg` runs commitlint (`.githooks/`, enabled by `pnpm install`). Commits follow Conventional Commits: `type(scope): subject`, e.g. `feat(hero): add split-text reveal`, `fix(nav): focus ring on mobile`.
- **CI** (`.github/workflows/`): every PR runs commitlint, `pnpm verify` and a Lighthouse budget (`lighthouserc.json`), and gets a read-only Claude review. Branch: `main`.
- **Done** means `pnpm verify` is green. For visual changes also look at the page in a browser (Playwright MCP screenshot): tests prove behaviour, not taste.

## Agent tooling

- **MCP** (`.mcp.json`): `astro-docs` (look up Astro APIs instead of guessing), `playwright` (open the running site, screenshot, click). Svelte MCP comes with the `svelte` plugin.
- **Setup**: [CONTRIBUTING.md](CONTRIBUTING.md) is the shared foundation (tools, versions, workflow). `pnpm preflight` checks a machine against it; the SessionStart hook shows its problems.
- **Plugins** (`.claude/settings.json`, same for everyone): `svelte`, `impeccable` (design work: `critique`, `audit`, `animate`, `polish`; this site is its "Experience" mode, and `AGENTS.md` wins where they differ). `taste-skill` and `postman` are off here: taste-skill bans scroll reveals, which this site is built on.
- **Skills** (`.claude/skills/`): `new-section`, `add-animation`, `fix-failing-test` (project-specific; they win over generic ones), and `gsap-core`, `gsap-scrolltrigger`, `gsap-performance` (vendored from greensock/gsap-skills).
- **Subagents** (`.claude/agents/`): `reviewer` (read-only; labels `issue:` / `suggestion:` / `nit:`) before committing, `test-writer` (may only write tests). Svelte files go to the plugin's `svelte-file-editor`.
- **Agent log**: when an agent makes a mistake worth remembering, add it to `docs/agent-log.md`; a repeat becomes a rule, skill step or check.

## Sessions

- **Start**: `docs/handoff.md` and the active item of `docs/roadmap.json` are loaded automatically (SessionStart hook). Work on that one item.
- **Roadmap rules** (checked by `docs/roadmap.test.ts`): at most one item `in_progress`; `passing` only with evidence (commit, dated green `pnpm verify`, CI run URL, screenshot). A claim is not evidence.
- **End** of a session that changed something: update the item's status/evidence, then **overwrite** `docs/handoff.md` (verified now · broken or unverified · next best step with a success check). Optionally score the session with `docs/rubric.md`.

## Development

When starting the dev server, use background mode:

```
astro dev --background
```

Manage the background server with `astro dev stop`, `astro dev status`, and `astro dev logs`.

## Documentation

Full documentation: https://docs.astro.build

Consult these guides before working on related tasks:

- [Adding pages, dynamic routes, or middleware](https://docs.astro.build/en/guides/routing/)
- [Working with Astro components](https://docs.astro.build/en/basics/astro-components/)
- [Using React, Vue, Svelte, or other framework components](https://docs.astro.build/en/guides/framework-components/)
- [Adding or managing content](https://docs.astro.build/en/guides/content-collections/)
- [Adding styles or using Tailwind](https://docs.astro.build/en/guides/styling/)
- [Supporting multiple languages](https://docs.astro.build/en/guides/internationalization/)
