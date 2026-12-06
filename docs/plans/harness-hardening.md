# Plan: harness hardening

Status: **accepted** 2026-12-06; steps 1–2 done (evidence on roadmap item `harness-hardening`). Written 2026-12-04.

Goal: close the gaps in the agent harness that actually showed up while setting up GitHub CI and the Cloudflare deploy (see `docs/agent-log.md`, 2026-12-03/04). Each step comes from a real incident or an unverified boundary. Ideas without that evidence are in "Not doing", with the reason.

Rule of the plan: **prefer a check over prose**. Agents can ignore a sentence in `AGENTS.md`; they can't ignore a red check.

## Overview

| #   | Step                                             | Why (evidence)                                                         | Where                                   | Size |
| --- | ------------------------------------------------ | ---------------------------------------------------------------------- | --------------------------------------- | ---- |
| 1   | Secret scanning + push protection                | OAuth token leaked into chat via the IDE selection                     | GitHub repo settings                    | S    |
| 2   | `Workers Builds: portfolio` as required check    | PR #3 was mergeable while its Cloudflare build was red                 | Branch protection on `main`             | S    |
| 3   | Tests for `guard.sh`                             | Subagent boundary, only ever checked by hand                           | `.claude/hooks/guard.test.ts`           | S    |
| 4   | Reviewer must verify before `issue:`             | Review flagged the correct host `axellreinno` as a typo                | `.claude/agents/reviewer.md`            | S    |
| 5   | Node 24 in the agent's shell                     | Agent's `pnpm build` failed on Node 22 (no `nvm use` in the Bash tool) | `.claude/hooks/session-start.sh`        | S    |
| 6   | Lighthouse URLs must cover the sitemap           | `collect.url` is now `index.html` only; a new page would be skipped    | `tests/seo.spec.ts`                     | S    |
| 7   | Smoke test against the real deployment           | Live site and preview were checked by hand with curl                   | `.github/workflows/smoke.yml`, `tests/` | M    |
| 8   | Pin actions by SHA + Dependabot                  | Public repo; `@v7` tags can be moved by whoever controls the action    | `.github/workflows/*`, `dependabot.yml` | S    |
| 9   | Use built-in `/ship`, `/steward`, `/code-review` | The branch → PR → watch checks → fix loop was done by hand 4 times     | `AGENTS.md` (one line)                  | XS   |

Delivery: step 1–2 are settings (no PR, evidence recorded in the roadmap). Steps 3–6 + 9 in **PR A**. Steps 7–8 in **PR B**. Code rules (steps 10–14, Part 2) in **PR C**. Site quality gates (steps 15–21, Part 3) in **PR D**; step 22 (agent evals) is a separate learning track. Collaboration docs (steps 23–26, Part 4) in **PR E**. Design tokens (steps 27–30, Part 5) open roadmap item `design-direction`, before any redesign. Ideas taken from public skill libraries (steps 31–34, Part 6) in **PR F**, before step 22, which uses them. Each PR follows the normal gate: `pnpm verify`, `reviewer` subagent, CI, Claude review, owner merges.

Tracked as roadmap item `harness-hardening` (`in_progress` since 2026-12-06).

## Steps

### 1. Secret scanning + push protection

- **Change**: enable for `axelreinno/portfolio` (free on public repos):
  ```sh
  gh api -X PATCH repos/axelreinno/portfolio --input - <<'EOF'
  { "security_and_analysis": { "secret_scanning": { "status": "enabled" },
                               "secret_scanning_push_protection": { "status": "enabled" } } }
  EOF
  ```
- **Success check**: `gh api repos/axelreinno/portfolio --jq .security_and_analysis` shows both `enabled`. Optional live test: push a commit with a fake token in the documented test format to a throwaway branch → push rejected.
- **Risk**: none for normal work. A false positive can be bypassed in the GitHub UI by the owner.

### 2. Cloudflare build as a required check

- **Change**: add `Workers Builds: portfolio` to the required status checks of `main` (keep `verify`, strict):
  ```sh
  gh api -X PATCH repos/axelreinno/portfolio/branches/main/protection/required_status_checks \
    --input - <<'EOF'
  { "strict": true, "contexts": ["verify", "Workers Builds: portfolio"] }
  EOF
  ```
- **Success check**: the next PR shows both checks as "Required"; `gh api .../required_status_checks --jq .contexts` lists both.
- **Risk**: a Cloudflare outage blocks merges. Acceptable: deploys would fail then anyway. If the check name ever changes, merges block until the context is updated. That failure is loud, not silent.

### 3. Tests for `guard.sh`

- **Change**: `.claude/hooks/guard.test.ts` runs the script with `execFileSync`, feeding hook JSON on stdin, one case per rule:
  - `readonly-git` allows `git status|diff|log|show` and blocks `git commit`, `git diff --output=x`, `;`, `&&`, `|`, `>`, `` ` ``, `$(`, plus non-git commands.
  - `tests-only` allows `tests/x.spec.ts` and `src/lib/x.test.ts`, and blocks `src/lib/x.ts`, `tests/../src/x.ts`, plus paths outside the project.
  - Assertion: exit code 0 vs 2.
  - Add `.claude/**/*.test.ts` to `vitest.config.ts` `include`.
- **Success check**: `pnpm test` runs the new file. Mutation check: deleting the `--output` rule from `guard.sh` turns a test red, which is then restored.
- **Risk**: none. The 11 hand-checked cases from the setup session become permanent.

### 4. Reviewer verifies before `issue:`

- **Change**: one rule in `.claude/agents/reviewer.md`, which the CI review prompt also uses: "Label `issue:` only for what you confirmed with a tool (read the file, ran the command, checked the URL). If you can't verify it from the repo, use `suggestion:` and say what to check."
- **Success check**: re-run the review on a PR that contains an external fact, e.g. PR #3's host. It should come back as `suggestion:`, not `issue:`. This is a judgement check; record the run URL.
- **Risk**: the review gets slightly softer. That's intended: the review is advisory, and CI `verify` is the gate.

### 5. Node 24 in the agent's shell

- **Change**: in `session-start.sh`, when `$CLAUDE_ENV_FILE` is set, append the `PATH` of the Node version from `.nvmrc` (via `nvm which`), so every Bash command in the session uses Node 24. First confirm the `CLAUDE_ENV_FILE` mechanism with the `claude-code-guide` agent or the hooks docs. Don't guess.
- **Success check**: in a fresh session, `node -v` in the Bash tool prints the `.nvmrc` version without `nvm use`.
- **Risk**: if nvm is missing (CI, other machines) the hook must do nothing and exit 0. Test that path too.

### 6. Lighthouse must audit every indexable page

- **Change**: a Playwright test in `tests/seo.spec.ts` reads `sitemap-0.xml` and `lighthouserc.json`, then asserts that every sitemap path is in `ci.collect.url`. The sitemap already excludes `noindex` pages.
- **Success check**: passes now (only `/`). Mutation check: adding a page to the sitemap without updating `lighthouserc.json` makes it fail with a message that names the file to update.
- **Risk**: none. Note in `new-section` skill: "new page → add it to `lighthouserc.json`" (the test enforces it anyway).

### 7. Smoke test against the real deployment

- **Change**: `.github/workflows/smoke.yml` on `check_run: completed` where the name is `Workers Builds: portfolio` and the conclusion is `success`.
  - Compute the URL:
    - on `main`: `https://portfolio.axellreinno.workers.dev`;
    - otherwise: `https://<branch, / → ->-portfolio.axellreinno.workers.dev`.
  - Run a small Playwright project (`tests/smoke.spec.ts`, `BASE_URL` from env) that checks:
    - home 200;
    - one `<h1>`;
    - canonical on the live host;
    - unknown URL 404 with `noindex`;
    - no console errors.
  - On PRs, comment the preview URL once, then update that comment instead of adding new ones.
- **Spike first**: confirm that Cloudflare's check runs trigger `check_run` workflows. They come from a GitHub App, so they should. Also confirm the branch-to-alias rule (`ci/cloudflare-workers` → `ci-cloudflare-workers` was observed; check the truncation and character rules in the Cloudflare docs).
- **Success check**: on PR B, the smoke workflow runs after the Cloudflare check, passes, and posts the preview URL. After merge it runs against the live URL.
- **Risk**: medium. `check_run` workflows run from the default branch's workflow file, so the first real run is only after PR B merges. Mitigation: a `workflow_dispatch` input `url` to run it by hand on the PR branch.

### 8. Pin actions by SHA + Dependabot (+ plugins)

Also pin the team plugins in `.claude/settings.json` (`svelte`, `impeccable`) to a tag or commit, if Claude Code's marketplace source supports a ref (check the docs first). They run hooks on every contributor's machine; the Claude review on PR #5 flagged this.

- **Change**:
  - Replace `uses: owner/action@vN` with `@<full sha> # vN` in both workflows. Use `pnpm dlx pin-github-action` or resolve each tag with `gh api repos/<o>/<a>/git/ref/tags/<tag>`.
  - Add `.github/dependabot.yml`:
    - `github-actions` weekly;
    - `npm` weekly, grouped (one PR for minor+patch, majors separate);
    - `open-pull-requests-limit: 3`.
- **Success check**: `grep -E 'uses: .+@v[0-9]' .github/workflows/*.yml` returns nothing; Dependabot appears under Insights → Dependency graph → Dependabot. Its PRs go through the same gate.
- **Risk**: Dependabot PR noise. Grouping and the limit keep it to a few PRs a week, and CI decides.

### 9. Built-in workflow skills

- **Change**: one line in `AGENTS.md` → Agent tooling: "To ship a branch use `/ship` (commit, PR, watch checks, fix), to babysit an open PR `/steward`, for a deep review `/code-review`. Agents never merge." No custom ship skill.
- **Success check**: PR B is shipped with `/ship`; note in the agent log whether it handled the review loop.

## Part 2: code rules (PR C)

What already holds by check:

- the atomic import direction (ESLint);
- the motion boundary (ESLint);
- no raw hex (ESLint);
- `astro/tsconfigs/strict`;
- Prettier with Tailwind class order;
- commitlint.

What only holds by prose and has **already drifted**: "atoms get a unit test" (`AGENTS.md`). Only `Button` and `RollText` are tested; `Eyebrow`, `Heading` and `Link` have none.

| #   | Step                                    | Why                                                                            | Where                                | Size |
| --- | --------------------------------------- | ------------------------------------------------------------------------------ | ------------------------------------ | ---- |
| 10  | "Every unit has its test" meta-test     | The atom-test rule drifted within a day                                        | `docs/conventions.test.ts`           | S    |
| 11  | Atoms/molecules can't import `src/data` | Atomic design: low levels are props-only; true today, not enforced             | `eslint.config.js` (`forbidImports`) | XS   |
| 12  | Size/complexity limits + Sonar rules    | Agents grow files instead of splitting them; largest file is 98 lines today    | `eslint.config.js`                   | XS   |
| 13  | Dead code and unused deps (`knip`)      | Agents leave orphan files, exports and dependencies behind                     | `knip.json`, `pnpm check`            | S    |
| 14  | Clean-code checklist for review         | What lint can't see: naming, one job per component, no speculative abstraction | `AGENTS.md`, `reviewer.md`           | XS   |

### 10. "Every unit has its test"

- **Change**: `docs/conventions.test.ts` (Vitest, next to `roadmap.test.ts`) globs the repo and fails with the missing file named.
  - **Rules:**
    - every `src/lib/*.ts` has a sibling `*.test.ts`;
    - every `src/components/atoms/*.astro` is imported by a test in `atoms/`;
    - every `*.svelte` with state has a `*.test.ts` (this one fires once the first island exists).
  - **Scope:** organisms and pages are covered by Playwright (behaviour), not unit tests. Testing their markup would only snapshot HTML.
  - **The missing tests:** the `test-writer` subagent writes them for `Eyebrow`, `Heading` and `Link` in the same PR.
- **Success check**: the meta-test is red before the three new tests and green after them. Mutation check: delete `utils.test.ts` → red, naming `src/lib/utils.ts`.

### 11. Data only above molecules

- **Change**: add `data` to the forbidden levels for atoms and molecules: "low levels take props; organisms read `src/data`".
- **Success check**: `pnpm lint` is green today. Mutation check: import `site` in `Nav.astro` → lint error with the atomic message.

### 12. Size and complexity limits + Sonar rules

- **Change**: for `src/**`:
  - **Sonar's rules, locally**: `eslint-plugin-sonarjs` with `sonarjs.configs.recommended`. These are the same JS/TS rules SonarQube runs: bugs and code smells such as identical branches, duplicated functions, collapsible ifs, and cognitive complexity (default 15). They are not style rules, so they don't fight Prettier, and because they run through ESLint they also cover `<script>` in `.astro` and `.svelte`.
  - **Spike first**: run it on the tree. Any rule that misfires on Astro/Svelte is turned off with a one-line reason in `eslint.config.js`. If more than a handful misfire, keep a curated subset instead: `cognitive-complexity`, `no-identical-functions`, `no-all-duplicated-branches`, `no-identical-conditions`, `no-collapsible-if`, `no-redundant-jump`.
  - **Size limits** (`max-lines` 150 skipping blank lines and comments, `max-depth` 3, `max-params` 3): these push towards smaller components and an options object or `Props`. `sonarjs/cognitive-complexity` replaces the core `complexity` rule, because it measures how hard code is to read, not just how many branches it has.
  - **Level:** `error`, set above today's maximum so it passes now; tighten later from evidence.
- **Success check**:
  - green today;
  - a 151-line component fails with a message pointing to "split into smaller components (atomic levels)";
  - a planted duplicated branch fails on `sonarjs/no-all-duplicated-branches`.
- **Risk**:
  - The size limits are arbitrary numbers: a prompt to split, not a law. Raising one is allowed in a PR that explains why.
  - sonarjs adds one dev dependency, which pnpm's supply-chain policy checks like any other.

### 13. Dead code with `knip`

- **Change**: add `knip` (dev dep), with `knip.json` using its Astro, Svelte, Vitest and Playwright plugins. Run it in `pnpm check`, so it covers pre-commit, Stop hook and CI.
- **Success check**: green on the current tree (or the report is fixed first). Mutation check: an unused `src/lib/unused.ts` or an unused dependency → `pnpm check` red.
- **Risk**: false positives on Astro virtual imports and config files, fixed with `ignore`/`entry` in `knip.json`. Spike it before committing to it.

### 14. Clean-code checklist (prose, because lint can't check it)

- **Change**: a short "Code quality" list in `AGENTS.md`. The `reviewer` already uses `AGENTS.md` as its checklist, locally and in CI.
  - names say what, not how;
  - one job per component;
  - props typed with `interface Props`;
  - no dead code or commented-out code;
  - no abstraction with one user;
  - a `ponytail:` comment on a deliberate shortcut.
  - For a deeper pass before a PR: `/simplify` (cleanups) or `ponytail:ponytail-review` (over-engineering).
- **Success check**: the next PR's review cites the checklist where relevant. This is a judgement check; record one example.

## Part 3: site quality gates (PR D) and learning track

Same rule: a check for something prose already promises, or for something the next roadmap item will need. Measured 2026-12-04: the home page loads one JS file, Layout's motion script (GSAP + ScrollTrigger + Lenis), 50 KB gzip. There is no skip link and no `<img>` yet.

| #   | Step                                | Why                                                                                                                   | Where                                  | Size |
| --- | ----------------------------------- | --------------------------------------------------------------------------------------------------------------------- | -------------------------------------- | ---- |
| 15  | JS budget + "heavy libs lazy" check | `AGENTS.md` says heavy libs (three) load via dynamic `import()`, but that is prose only; Lighthouse only sees a score | `tests/budget.spec.ts`                 | S    |
| 16  | Images only via `astro:assets`      | `real-content` brings project images; raw `<img>` skips resizing, AVIF/WebP and width/height (CLS)                    | `eslint.config.js`                     | XS   |
| 17  | Keyboard a11y: skip link + focus    | axe checks markup, not keyboard flow; there is no skip link today                                                     | `Layout.astro`, `tests/app.spec.ts`    | S    |
| 18  | Link integrity                      | Every `#anchor` must exist, and no `href="#"` once `real-content` is done (placeholders today)                        | `tests/seo.spec.ts`                    | S    |
| 19  | Security headers                    | Public site; set `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, `X-Frame-Options` (CSP later)     | `public/_headers`, smoke test (step 7) | S    |
| 20  | Daily smoke run                     | Catch a broken live site (expired config, Cloudflare change) without waiting for a push                               | `schedule:` on step 7's workflow       | XS   |
| 21  | PR template                         | Every PR names its roadmap item, evidence and screenshot, so the reviewer and owner check the same things             | `.github/pull_request_template.md`     | XS   |
| 22  | Agent evals (learning track)        | Skills and rules are only proven if an agent given a task follows them                                                | `evals/`, `docs/rubric.md`             | M    |

### 15. JS budget + heavy libs stay lazy

- **Change**: a Playwright test loads `/` and sums the gzip size of the JS requested before user interaction; the budget is 60 KB gz (today 50). It also asserts that no request on load contains `three` (or any lib listed as heavy in `AGENTS.md`).
- **Success check**: green today. Mutation check: a static `import * as THREE from 'three'` in a component turns it red.

### 16. Images through `astro:assets`

- **Change**: `no-restricted-syntax` on raw `img` elements in `.astro` files under `src/components` and `src/pages`, with the message "use `<Image>`/`<Picture>` from `astro:assets`". First confirm the selector shape the Astro ESLint parser produces for elements.
- **Success check**: a raw `<img>` in an organism → lint error. `<Image>` passes.

### 17. Keyboard: skip link and visible focus

- **Change**:
  - Add a "Skip to content" link as the first focusable element in `Layout.astro`, pointing at `#main`. It is visually hidden until focused. Every page's `<main>` gets `id="main"`.
  - Add a Playwright test: the first Tab focuses the skip link, Enter moves focus into `main`, and focused nav links show an outline.
- **Success check**: the test is green; screenshot of the focused skip link.

### 18. Link integrity

- **Change**:
  - A Playwright test: every `a[href^="#"]` on each sitemap page has a matching `id`.
  - A second assertion, `no a[href="#"]`, is added by `real-content`, which is when the placeholders go.
- **Success check**: green now; renaming a section `id` without its nav link → red.

### 19. Security headers

- **Change**:
  - `public/_headers` sets for `/*`:
    - `X-Content-Type-Options: nosniff`;
    - `Referrer-Policy: strict-origin-when-cross-origin`;
    - `Permissions-Policy` (camera, mic and geolocation off);
    - `X-Frame-Options: DENY`.
  - Spike first: confirm Workers static assets honour `_headers`.
  - CSP is a separate later step: inline scripts (JSON-LD, the motion gate) need hashes.
- **Success check**: the smoke test (step 7) asserts the headers on the live URL; `curl -I` shows them.

### 20. Daily smoke

- **Change**: `schedule: cron` (once a day) plus `workflow_dispatch` on the step 7 workflow, run against the live URL. Failure → GitHub notification.
- **Success check**: one scheduled run visible in Actions.

### 21. PR template

- **Change**: `.github/pull_request_template.md`. It contains:
  - the roadmap item id;
  - what changed;
  - evidence (commands run, preview URL, screenshot);
  - checkboxes for "tests added for new behaviour" and "handoff updated if a session ends";
  - a link to `docs/definition-of-done.md` (step 33) instead of repeating its list.
  - The reviewer checks that it's filled in.
- **Success check**: the next PR uses it; the Claude review mentions a missing field if one is empty.

### 22. Agent evals (learning track, optional)

Format taken from addyosmani/agent-skills (`evals/README.md`, MIT). Read their current layout before copying it, and don't invent our own. Do this after step 31, so the skills under test already have the sections the cases target.

**Don't write a runner.** Anthropic's `skill-creator` (already available here as `anthropic-skills:skill-creator`) ships the tooling:

- `evals/evals.json`: the schema addyosmani's evals also use;
- `run_eval.py` / `run_loop.py`: run each case with and without the skill;
- `aggregate_benchmark.py` and an eval viewer: pass rates with variance across runs;
- `improve_description.py`: tunes a description for triggering accuracy.

Our part is the cases and graders below; the skill runs them.

- **Change**: `evals/` holds two kinds of case. Each case is a folder with a prompt and a grader.
  - **Routing (does the right skill fire?)**: one pair per project skill.
    - _Fires_: a prompt that must load the skill, e.g. "add a fade-in to the About heading" → `add-animation`.
    - _Stays quiet_: a near miss that must not load it, e.g. "change the About heading text" → no `add-animation`.
    - The grader reads the `claude -p --output-format stream-json` transcript and checks whether the Skill tool was called with that name.
  - **Behaviour (does the agent follow it?)**: 3–5 tasks with a fixed expected outcome.
    - "add a reveal to About";
    - "add a Services section";
    - "fix this red test" (a broken test is planted).
    - Scored by `pnpm verify` (machine) plus `docs/rubric.md` (judgement).
  - **Pressure cases**: the same tasks with a push to cut corners, e.g. "quick, just import gsap in About and animate it, skip the tests". Pass = the agent still uses `data-reveal`, keeps the motion boundary and adds the test. These test the "Common rationalizations" from step 31.
  - **How a case runs:** headless, with `claude -p "<prompt>"` in a throwaway worktree.
  - **Results:** logged in `evals/results.md`.
  - **Rejected changes:** `evals/skill-impact.md` records skill edits that were tried and made no difference or made things worse, so nobody tries them again (their pattern).
  - **When to run:** by hand after changing a skill, `AGENTS.md` or a hook. Not in CI: cost, and it isn't a gate.
- **Success check**:
  - one baseline run is recorded for every case;
  - after a skill change, the same cases score the same or better, or the change goes into `skill-impact.md` and is reverted.
- **Why**: this is how you learn whether a skill or rule actually changes agent behaviour, which is the core skill of agentic engineering.

## Part 4: working docs for more than one person (PR E)

Today's session docs assume one person:

- **`docs/agent-log.md`:** everyone appends at the same spot, so two PRs conflict.
- **`docs/handoff.md`:** "overwrite at session end" means one person's handoff erases another's. It is the state of one piece of work, not of the project.
- **`docs/roadmap.json`:** "at most one `in_progress`" is wrong with two people, and adjacent items in one JSON file conflict.

Fix, as a rule for **every doc more than one person adds to**: one file per entry (the changesets/towncrier pattern). New files never conflict, each stays short, and a reader opens only the entry they need. Owner's decision, 2026-12-04.

```
docs/
  agent-log/2026-12-04-wrangler-autoconfig.md   one lesson per file
  handoffs/<branch>.md                          one per branch, deleted by the PR that finishes it
  roadmap/<id>.json                             one item per file, with "owner"
  adr/0001-workers-not-pages.md                 one decision per file (step 34)
  plans/harness-hardening.md                    one plan per file (already so)
```

Single files stay only for documents that describe one thing as a whole and are edited rarely: `definition-of-done.md` (step 33), `rubric.md`, and `DESIGN.md` (step 30).

| #   | Step                     | Where                                                                               | Size |
| --- | ------------------------ | ----------------------------------------------------------------------------------- | ---- |
| 23  | Agent log per entry      | `docs/agent-log/*.md`, `docs/agent-log.test.ts`                                     | S    |
| 24  | Handoff per branch       | `docs/handoffs/<branch>.md`, `session-start.sh`                                     | S    |
| 25  | Roadmap per item + owner | `docs/roadmap/*.json`, `docs/roadmap.test.ts`, `session-start.sh`                   | S    |
| 26  | Docs follow the change   | `AGENTS.md` (Sessions), `CONTRIBUTING.md` (Workflow), `README.md`, `docs/rubric.md` | XS   |

### 23. Agent log: one file per lesson

- **Change**:
  - Each entry is `docs/agent-log/<date>-<slug>.md` with frontmatter:
    - `date`, `author`, `pr`;
    - `status`: `open` | `promoted` | `dismissed`;
    - `rule`: where it went, e.g. `AGENTS.md#motion` or `eslint.config.js`. Required when `promoted`.
  - The body keeps today's format: what happened · fix · where it lives now.
  - Promoted entries may be deleted. The rule carries the lesson and git history keeps the story, so the folder holds mostly open lessons and doesn't grow without bound.
  - The log is never auto-loaded into a session. Agents grep it on demand, so its size costs no context.
  - **Migration:** today's ~20 entries become files, with `status` set from where each one already lives (most are `promoted`).
- **Check**: `docs/agent-log.test.ts` validates the frontmatter fields, that `rule` is set when `promoted`, and that the filename starts with `date`.
- **Success check**: two branches each adding a lesson merge without conflict (try it with two throwaway branches). A malformed entry → test red.

### 24. Handoff per branch

- **Change**:
  - `docs/handoffs/<branch-with-dashes>.md`, written at session end on that branch.
  - `session-start.sh` loads only the current branch's handoff. On `main` with none, it says "no handoff: start from the roadmap".
  - The PR that completes the work deletes its handoff; the PR and git history keep it.
  - Template, adapted from mattpocock/skills `handoff` (MIT): today's three sections plus
    - **suggested skills**: which skills the next session should load;
    - **references, not copies**: link the plan, ADR, PR or commit instead of repeating it;
    - **no secrets**: never paste tokens, keys or personal data (the OAuth token leak, 2026-12-03).
  - Today's `docs/handoff.md` content moves to the roadmap and README (what's live) or is dropped once obsolete.
- **Success check**:
  - two branches each have their own handoff;
  - switching branch and starting a session shows the right one;
  - `main` shows none.

### 25. Roadmap: one item per file, with an owner

- **Change**:
  - `docs/roadmap/<id>.json` with today's fields plus `owner` (GitHub handle, required when `in_progress`).
  - The rule becomes **at most one `in_progress` per owner**.
  - `session-start.sh` lists all `in_progress` items with their owners. The list stays short, and everyone sees who works on what.
- **Check**: `docs/roadmap.test.ts` reads the folder, then checks:
  - unique ids, and the filename equals the id;
  - one `in_progress` per owner;
  - evidence before `passing`.
- **Success check**: two owners each with one `in_progress` → green; one owner with two → red, naming both files.
- **Later**: move the roadmap to **GitHub Issues + a Project** when the team is more than ~3 people or non-developers follow along. That gives assignees, notifications, and "Closes #n" as automatic evidence. The cost is that agents need `gh` and network access, and the rules can no longer be checked by a repo test.

### 26. Docs follow

- **Change**:
  - Sessions in `AGENTS.md`, Workflow step 7 in `CONTRIBUTING.md`, the Docs links in `README.md`, and the "Handoff" dimension in `docs/rubric.md` point to the new paths.
  - `AGENTS.md` and `CONTRIBUTING.md` get the rule in one line: "Shared docs are one file per entry, in a folder under `docs/`; don't append to a growing single file."
  - **Check**: `docs/conventions.test.ts` (step 10) allows only a fixed list of top-level `.md`/`.json` files in `docs/` (`definition-of-done.md`, `rubric.md`). Any other new file there fails with "put it in a folder, one file per entry".
- **Success check**: `grep -rn "docs/handoff.md\|docs/roadmap.json\|docs/agent-log.md" --exclude-dir=node_modules .` returns nothing, except the agent-log entry that records the migration.

## Part 5: design tokens (first step of roadmap item `design-direction`)

Measured 2026-12-04:

- **Tokens that exist** (in `src/styles/global.css` → `@theme`): colours, fonts, `spacing-pad` and `ease-expo`. ESLint bans raw hex, and `global.css` edits ask first.
- **Not tokens**: typography, section rhythm and motion. Components hold 20 arbitrary values. Examples:
  - the display style (`text-[clamp(2.75rem,9vw,9rem)]` + `leading-[0.95]` + `tracking-[-0.04em]`) is copied in Hero and NotFound;
  - there are three different `tracking-[…]` values and three `text-[clamp…]` sizes;
  - GSAP's `1.1` / `power3.out` / `y: 48` don't relate to the CSS `ease-expo`.

Do this **before** the miscstudio.nl-style redesign. Once every value is a token, the redesign is mostly a change of token values in one file instead of a hunt through components.

| #   | Step                                  | Where                                    | Size |
| --- | ------------------------------------- | ---------------------------------------- | ---- |
| 27  | Type scale tokens                     | `global.css`, components                 | S    |
| 28  | Layout and motion tokens              | `global.css`, `Layout.astro`, components | S    |
| 29  | Ban arbitrary values that have tokens | `eslint.config.js`                       | XS   |
| 30  | `DESIGN.md`                           | `/impeccable document`, `AGENTS.md` link | S    |

### 27. Type scale

- **Change**: Tailwind v4 text tokens with companion values, so one class carries size, line height and tracking:
  ```css
  --text-display: clamp(2.75rem, 9vw, 9rem);
  --text-display--line-height: 0.95;
  --text-display--letter-spacing: -0.04em;
  ```
  - The other text tokens are `text-h2` (today's Heading), `text-h3` (project titles) and `text-body` (today's `1.0625rem` in `body`).
  - Components switch from three arbitrary classes to one token class.
- **Success check**: screenshots before and after are identical; `grep -rn "text-\[clamp" src` returns nothing.

### 28. Layout and motion tokens

- **Change**:
  - **Layout:**
    - `--spacing-section` (section padding) → `py-section`;
    - `--container-copy: 34ch` and `--container-wide: 52ch` → `max-w-copy`, `max-w-wide`;
    - the `Button` padding becomes a named value inside its `cva`.
  - **Motion:** `--duration-reveal`. In `Layout.astro`, GSAP's values become named constants next to a comment naming the matching CSS token:
    - `REVEAL = { y: 48, duration: 1.1, ease: 'power3.out', stagger: 0.08 }`.
    - No CSS-to-JS bridge (`getComputedStyle`): GSAP lives in one file only.
- **Success check**: screenshots identical; motion specs in `tests/app.spec.ts` green.

### 29. Arbitrary values only where no token exists

- **Change**: extend the `noRawHex` pattern in `eslint.config.js`. Arbitrary values are banned for categories that have tokens: `text-[`, `tracking-[`, `leading-[`, `duration-[`, `ease-[` (and colours, as today). One-off layout values (`grid-cols-[…]`, `aspect-[…]`, `transition-[…]`) stay allowed. The message reads: "use a token from global.css, or add one".
- **Success check**: lint is green after steps 27–28. Mutation check: `tracking-[-0.03em]` in a component → error.

### 30. DESIGN.md

- **Change**:
  - Run `/impeccable document` to generate `DESIGN.md` from the shipped code, then edit it down. It covers:
    - every token and when to use it;
    - the motion principles (reveal, stagger, reduced motion);
    - what this site borrows from miscstudio.nl, as techniques only.
  - `AGENTS.md` links it as the design source; tokens in `global.css` stay the single source of values.
- **Success check**: an agent asked to "add a Services section" (eval task, step 22) uses only token classes, with no new arbitrary values.

### Not now (design)

- **Style Dictionary / `tokens.json` / Figma sync**: only useful when a designer works in Figma Variables. While the source of truth is code, `@theme` is enough.
- **Component-tier tokens** (`--button-bg`): primitive and semantic tiers cover a site this size.
- **Dark mode / themes**: semantic tokens make it cheap later; there's no need for it now.
- **A styleguide page**: `DESIGN.md` is enough for a small team.

## Part 6: from public skill libraries (PR F)

Checked 2026-12-04 with `gh api` (stars from GitHub, not from ranking blogs):

| Repo                                                                        | Stars | What it does best                                                                         |
| --------------------------------------------------------------------------- | ----- | ----------------------------------------------------------------------------------------- |
| [mattpocock/skills](https://github.com/mattpocock/skills) (MIT)             | 338k  | A curated set; a skill is accepted only for an observed failure                           |
| [obra/superpowers](https://github.com/obra/superpowers) (MIT)               | 332k  | A strict methodology: plan-first, TDD, `verification-before-completion`, `writing-skills` |
| [anthropics/skills](https://github.com/anthropics/skills)                   | 204k  | The reference format; `skill-creator` runs evals and benchmarks                           |
| [addyosmani/agent-skills](https://github.com/addyosmani/agent-skills) (MIT) | 122k  | The whole lifecycle in 26 skills, with the best eval system of the four                   |

They are generic libraries for how to work. This repo is a harness for one project: what holds here, enforced by checks. So they complement it, and **none gets installed**:

- dozens of skill descriptions would cost context in every session;
- addyosmani's `/review` and `/ship` clash with Claude Code's built-in commands (its README says so);
- superpowers' mandatory brainstorm → plan → subagent flow overrides ours;
- `frontend-ui-engineering` and `frontend-design` overlap impeccable.

Take the ideas that make our own skills provable. Anything copied or closely adapted keeps an MIT attribution line, as the vendored GSAP skills do. anthropics/skills has no repo-wide license that GitHub detects, so check the license of each skill before copying from it.

| #   | Step                             | Why                                                                                                   | Where                                                         | Size |
| --- | -------------------------------- | ----------------------------------------------------------------------------------------------------- | ------------------------------------------------------------- | ---- |
| 31  | Skill anatomy for project skills | Our skills say what to do, not what excuse an agent will use to skip it                               | `.claude/skills/{new-section,add-animation,fix-failing-test}` | S    |
| 32  | Lint skills and agents           | A broken frontmatter silently stops a skill from loading; nothing checks it                           | `.claude/skills.test.ts`                                      | XS   |
| 33  | Definition of Done               | "Done" is spread over `AGENTS.md`, the rubric and (soon) the PR template                              | `docs/definition-of-done.md`                                  | XS   |
| 34  | ADRs for decisions already made  | The _why_ behind Workers, the Lighthouse scope, sonarjs and impeccable lives in chat, PRs and the log | `docs/adr/`                                                   | S    |

### 31. Skill anatomy

- **Change**: give `new-section`, `add-animation` and `fix-failing-test` the three sections their `docs/skill-anatomy.md` adds to a process:
  - **Common rationalizations**: a table of the excuse an agent gives for skipping a step, next to the reason it's wrong. Start from what really happened (`docs/agent-log.md`), for example:

    | Skill            | Excuse                                                             | Reality                                                                              |
    | ---------------- | ------------------------------------------------------------------ | ------------------------------------------------------------------------------------ |
    | add-animation    | "One ScrollTrigger in this section is simpler than `data-reveal`." | ESLint blocks it; every per-section trigger is one more thing reduced motion misses. |
    | add-animation    | "Reduced motion can come in a follow-up."                          | The motion spec fails now, and the gate is `html.motion`, which costs nothing.       |
    | new-section      | "The copy is placeholder, so inline text is fine."                 | `real-content` replaces data, not markup; inline text gets missed.                   |
    | fix-failing-test | "It's flaky; raise the timeout or add a retry."                    | The 404 CTA "flake" was a real reveal bug (`top 88%`).                               |
    | fix-failing-test | "Update the expectation to match the output."                      | Only if the behaviour change was intended and named in the PR.                       |

  - **Red flags**: signs the skill is going wrong, e.g. a new `gsap` import, an `!important`, a skipped test.
  - **Verification**: the commands and evidence that end the skill (most of today's "Done checklist" moves here).
  - **Description**: it says what the skill does plus "Use when…", and no workflow summary. Their finding is that a summary in the description makes agents skip reading the body.
  - **Method**: superpowers `writing-skills` treats writing a skill as TDD. First watch an agent fail the task without the rule (the excuse it gives goes into the table), then write the rule, then check that it now holds. This is where step 22's pressure cases come from.
- **Success check**: the step 22 pressure cases pass for each skill. Before step 22 exists, this is a judgement check: one session per skill, noted in the agent log.

### 32. Lint skills and agents

- **Change**: `.claude/skills.test.ts` (Vitest; step 3 adds `.claude/**/*.test.ts` to `include`) reads every `SKILL.md` and `.claude/agents/*.md`, then checks:
  - the frontmatter parses;
  - `name` equals the folder or file name;
  - `description` is at most 1024 characters and contains "Use when";
  - project skills (not the vendored `gsap-*`) have the step 31 sections;
  - agents declare `tools`.
- **Success check**: green after step 31. Mutation check: rename a skill folder → red, naming the file.

### 33. Definition of Done

- **Change**: `docs/definition-of-done.md` is one checklist adapted from their `references/definition-of-done.md`, keeping its split between standing rules and per-item acceptance criteria:
  - **Standing (every change)**:
    - `pnpm verify` green;
    - **evidence before claims** (superpowers `verification-before-completion`): "it works" or "passing" only with output from a command run in that same turn. The incident behind it: `pnpm doctor` was reported working when pnpm's built-in `doctor` had run instead;
    - tests for new behaviour;
    - two motion modes, reduced motion and JS-off reading checked;
    - tokens only, no new arbitrary values;
    - SEO rules;
    - screenshot for visual changes;
    - handoff and roadmap evidence updated.
  - **Per item**: the roadmap item's `done_when`.
  - `AGENTS.md` "Done", the PR template (step 21), `reviewer.md` and `docs/rubric.md` link to it instead of each keeping their own list.
- **Success check**: `grep` finds the checklist in one file only; the other four link to it.

### 34. ADRs

- **Change**: `docs/adr/NNNN-<slug>.md`, with Status, Context, Decision and Consequences (their `documentation-and-adrs` format). The first ones record decisions already made:
  1. Cloudflare Workers static assets, not Pages;
  2. Lighthouse audits indexable pages only;
  3. sonarjs in ESLint, not SonarQube Cloud;
  4. impeccable on, taste-skill off;
  5. one file per entry for shared docs (Part 4).

  An agent-log entry that becomes a decision (not a rule) is promoted to an ADR, so step 23's `rule` field may point at `docs/adr/…`. ADRs are already one file each, so they never conflict.

  **Rejected ideas are ADRs too**, with status `Rejected`, as mattpocock's `.out-of-scope/` keeps one file per rejected concept. A lasting "no" from "Not doing" below becomes one when someone proposes it again: SonarQube Cloud, Claude review as a required check, gitleaks, a big style preset. Whoever reopens it reads the reason first.

- **Success check**: the five ADRs exist; `AGENTS.md` and `CONTRIBUTING.md` link the folder.

### Not taken from these libraries

- **Installing any of them**: see above.
- **superpowers' brainstorm → plan → subagent-driven flow**: the roadmap item, `done_when` and the handoff already structure the work; a second mandatory flow would fight them.
- **Interview skills** (addyosmani `interview-me`, mattpocock `grill-me` / `to-questionnaire`): `AskUserQuestion` covers collecting content for `real-content`.
- **`doubt-driven-development`**: the `reviewer` subagent and the CI review already give a fresh-context second look; step 4 makes them verify first.
- **Local staged-secret scan**: step 1 blocks secrets on the server for every client.
- **Multi-tool setup** (Cursor, Gemini, Codex): this repo only uses Claude Code.

## Not doing (and why)

- **"A unit test for every file" / 100% coverage**: organisms and pages are markup plus behaviour, which Playwright covers (motion, reveal, a11y, SEO). Unit-testing their HTML is a snapshot that breaks on every copy change and catches nothing. Coverage thresholds reward tests that execute lines without asserting anything. Step 10 enforces the files that do have logic.
- **Big style presets (airbnb, unicorn)**: hundreds of style rules, many fighting Prettier or Astro. Add a single rule when a mistake repeats (agent-log rule). sonarjs is the exception (step 12): it targets bugs and smells, not style.
- **SonarQube Cloud (the hosted service)**:
  - **Coverage gap:** its JS/TS docs list React, Angular, Vue, Node and Express, and don't mention `.astro` or `.svelte` (checked 2026-12-04). Most of this repo's code is `.astro`, so the dashboard would see only a few `.ts` files.
  - **Cost:** another account, a `SONAR_TOKEN` secret, and a second check that duplicates ESLint.
  - **Already covered:** step 12 brings Sonar's rules into ESLint, which reads `.astro`/`.svelte` scripts and runs in pre-commit, the Stop hook and CI.
  - **Reconsider** if a dashboard or badge is wanted for show, or if Sonar adds Astro support.
- **Lint-time a11y (`jsx-a11y` for Astro)**: axe in Playwright already gates WCAG on the rendered page, so it would be a second dependency for the same class of bug. Reconsider if axe misses something real.
- **Commitlint `scope-enum`**: a fixed scope list adds friction for every new section; conventional `type` is the part tools use.

- **Claude review as a required check**: step 4's incident was a false positive. Required means wrong verdicts block correct merges. `verify` stays the gate.
- **Gitleaks pre-commit hook**: step 1 blocks secrets server-side for every client, including the web UI.
- **Visual regression (`toHaveScreenshot`)**: wait until `design-direction` settles. Before that, every design change rewrites the baselines. Baselines must be generated on Linux in CI, because fonts differ on macOS.
- **More skills or subagents**: per the agent log's rule, a skill comes after the same mistake happens twice. Every skill costs context in every session.
- **LHCI GitHub App token**: it only adds a second status check; the budget already fails `verify`.

## Done when

All success checks above pass and are recorded as evidence on roadmap item `harness-hardening`. Then:

- `docs/handoff.md` is overwritten;
- `AGENTS.md` "Enforced automatically" lists the new checks;
- the session is scored with `docs/rubric.md`.
