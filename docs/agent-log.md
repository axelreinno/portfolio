# Agent log

Mistakes and surprises from working with coding agents on this repo. Each entry is raw material for a rule: when the same kind of mistake shows up twice, turn it into a line in `AGENTS.md`, a step in a skill (`.claude/skills/`), or a check (ESLint rule, hook, test) — prefer the check, since agents can ignore prose.

Format: date · what happened · fix · where it now lives.

## 2026-12-04 (Cloudflare deploy)

- **Told the owner to create a Cloudflare _Pages_ project; the dashboard made a _Worker_.** Its deploy step (`npx wrangler deploy`) found no wrangler config, tried to auto-add `@astrojs/cloudflare`, and pnpm's supply-chain policy blocked the new build scripts (`ERR_PNPM_IGNORED_BUILDS`). → `wrangler.jsonc` with static assets only, checked with `wrangler deploy --dry-run`.
- **Branch builds run a different command** (`npx wrangler preview`), which needs a `previews` block. A dry run of `deploy` doesn't cover it. Only the Cloudflare log showed this, and GitHub's check had no log. → `"previews": {}`; ask the owner for the build log instead of guessing.
- **A new test found a real motion bug.** `data-reveal` started at `top 88%`, so anything on the first screen but below that line (the hero CTA, the 404 button) stayed hidden until a scroll. → `at()` in `Layout.astro` reveals on-screen elements at load; the hero CTA is asserted in `tests/app.spec.ts`.
- **`noindex` on 404 failed the Lighthouse SEO budget**, because `staticDistDir` audits every HTML file. → `collect.url` limited to `index.html`; add indexable pages there as they appear.
- **The Claude review flagged the right hostname as a typo** (`axellreinno` vs GitHub `axelreinno`). → Checked with DNS/curl before changing anything. Review findings are claims too.

## 2026-12-03 (GitHub + CI, late evening)

- **Plan assumed branch protection works on a private repo.** GitHub Free only protects public repos (API 403). → Repo made public; checked by calling the API, not by assuming.
- **Work email in commits.** Global `~/.gitconfig` held the work address; the public history would have exposed it, including as _committer_ of the Astro bot's root commit. → Repo-local `user.email`, history rewritten once before anyone cloned. Check `git log --format='%ae %ce'` before making a repo public.
- **Fine-grained PAT had no access to the new repo** and, via `gh auth setup-git`, also broke plain `git` with a 403. → Token edited to include the repo.
- **`/install-github-app` didn't finish**: no secret, app not granted to the repo. The workflow failed with "Claude Code is not installed on this repository". → Verify with `gh secret list` and the action log; don't trust the installer's success.
- **Secret leaked through the IDE selection.** The token, left selected in an untitled editor tab, was sent into the chat context. → Paste secrets only into hidden prompts (`gh secret set`); never leave them selected in the editor.
- **Pre-commit passed a real bug** (second `<h1>`): the fast local gate has no Playwright. CI caught it. That's the design, not a gap.
- **Secret "set" but not changed.** After rotation the review still failed (2 s, $0 usage = rejected token): `gh secret list` showed the old timestamp, so the new token had gone elsewhere. → After `gh secret set`, check the timestamp changed; pass `-R owner/repo` explicitly.

## 2026-12-03 (harness setup)

- **Plan proposed a skill that "initialises Lenis".** Lenis + ScrollTrigger are already set up once in `Layout.astro`; a skill teaching init would have produced a second instance fighting the first. → Skill `add-animation` says the opposite, and ESLint bans `gsap`/`lenis` imports outside `Layout.astro`.
- **Plan proposed a Stop hook running only `astro check`.** The existing Stop hook already runs the full `pnpm verify`; the "upgrade" was a downgrade. → Lesson: read the harness before changing it.
- **Plan proposed denying edits to `tokens.css`.** No such file (tokens are in `global.css`), and a hard deny contradicts the rule "add a token instead". → `ask` permission on `global.css` instead of `deny`.
- **ESLint override silently dropped a rule.** A later `no-restricted-imports` in flat config replaces an earlier one for the same files instead of merging, so the motion ban would have vanished in `atoms/`. → `forbidImports()` builds one combined rule.
- **ESLint ignore missed `.astro` `<script>` blocks.** They are linted as virtual files under `Layout.astro/…`, so ignoring `Layout.astro` alone didn't cover them. → Second ignore glob.
- **Lighthouse accessibility scored 0.94.** Its only failure is `color-contrast` on the header, which is white under `mix-blend-difference`: the same false positive the axe test in `tests/app.spec.ts` documents. Lighthouse can't skip one node, so its a11y bar is 0.9; real contrast is gated by axe. Revisit if the header stops using blend modes.
- **"Read-only" subagent wasn't.** A tools list can't restrict paths or Bash arguments, and `git diff --output=file` writes. → `.claude/hooks/guard.sh` in the subagents' frontmatter.
