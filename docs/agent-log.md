# Agent log

Mistakes and surprises from working with coding agents on this repo. Each entry is raw material for a rule: when the same kind of mistake shows up twice, turn it into a line in `AGENTS.md`, a step in a skill (`.claude/skills/`), or a check (ESLint rule, hook, test) — prefer the check, since agents can ignore prose.

Format: date · what happened · fix · where it now lives.

## 2026-12-03

- **Plan proposed a skill that "initialises Lenis".** Lenis + ScrollTrigger are already set up once in `Layout.astro`; a skill teaching init would have produced a second instance fighting the first. → Skill `add-animation` says the opposite, and ESLint bans `gsap`/`lenis` imports outside `Layout.astro`.
- **Plan proposed a Stop hook running only `astro check`.** The existing Stop hook already runs the full `pnpm verify`; the "upgrade" was a downgrade. → Lesson: read the harness before changing it.
- **Plan proposed denying edits to `tokens.css`.** No such file (tokens are in `global.css`), and a hard deny contradicts the rule "add a token instead". → `ask` permission on `global.css` instead of `deny`.
- **ESLint override silently dropped a rule.** A later `no-restricted-imports` in flat config replaces an earlier one for the same files instead of merging, so the motion ban would have vanished in `atoms/`. → `forbidImports()` builds one combined rule.
- **ESLint ignore missed `.astro` `<script>` blocks.** They are linted as virtual files under `Layout.astro/…`, so ignoring `Layout.astro` alone didn't cover them. → Second ignore glob.
- **Lighthouse accessibility scored 0.94.** Its only failure is `color-contrast` on the header, which is white under `mix-blend-difference`: the same false positive the axe test in `tests/app.spec.ts` documents. Lighthouse can't skip one node, so its a11y bar is 0.9; real contrast is gated by axe. Revisit if the header stops using blend modes.
- **"Read-only" subagent wasn't.** A tools list can't restrict paths or Bash arguments, and `git diff --output=file` writes. → `.claude/hooks/guard.sh` in the subagents' frontmatter.
