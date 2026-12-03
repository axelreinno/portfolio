---
name: add-animation
description: How motion works in this portfolio (Lenis + GSAP ScrollTrigger, data-reveal / data-stagger, the html.motion gate, reduced motion) and how to add an effect. Use whenever adding or changing a reveal, scroll effect, hover effect, parallax, text split, page intro or any animation here, including "add a reveal to section X". Takes precedence over the generic gsap-* skills where they differ.
---

# Adding motion to this portfolio

Lenis and GSAP ScrollTrigger are already initialised **once** in `src/layouts/Layout.astro`. Never call `new Lenis()`, `gsap.registerPlugin()` or set up a ticker anywhere else; ESLint blocks `gsap`/`lenis` imports outside that file.

## How it works

1. An inline `<head>` script adds `html.motion` only when `prefers-reduced-motion` is not `reduce`.
2. `src/styles/global.css` hides `.motion [data-reveal]` and `.motion [data-stagger] > *` until GSAP shows them.
3. The Layout `<script>` (bundled, runs after parse) animates them in with `gsap.fromTo(..., { y: 48, autoAlpha: 0 } → { y: 0, autoAlpha: 1 })` on a ScrollTrigger at `top 88%`.

So: **no JS or reduced motion → no `.motion` class → everything visible, nothing moves.** Every new effect must keep that true.

## Pick the first rung that works

1. **Reveal on scroll** → add an attribute, write no JS:
   - `data-reveal` on one element (it rises in).
   - `data-stagger` on a parent (its children rise in one after another, 0.08s apart).
   - `Section` already reveals its eyebrow. Example: `<ul data-stagger>` in `organisms/Work.astro`.
2. **Hover / focus effect** → CSS only, in the component's `<style>`, with a `@media (prefers-reduced-motion: reduce)` override. Pattern: `atoms/RollText.astro` (split at build time, `transition` + `--i` delay, no JS shipped).
3. **New scroll-driven effect** (parallax, scrub, pin, split text, counter) → a new `data-*` attribute handled in the Layout `<script>`, **inside** the `if (document.documentElement.classList.contains('motion'))` block, next to the reveal code. Hide its start state in `global.css` under `.motion [data-your-attr]` only if it must not flash. Reuse `from`/`to`/`at()` where they fit; animate transforms and `autoAlpha`, not layout properties.
4. **Heavy library** (three, etc.) → dynamic `import()` triggered by a ScrollTrigger/IntersectionObserver near its section, inside the `motion` block, with a static fallback in the markup.

Svelte components never animate; they hold state only.

## Done checklist

- [ ] Content is fully visible with JS off and with reduced motion.
- [ ] Only `transform` / `opacity` / `autoAlpha` animate; no `markers: true` left in.
- [ ] `tests/app.spec.ts` asserts the new behaviour in **both** modes: default (starts hidden, visible after scrolling, see the `#work li` test) and `test.describe('reduced motion')` (visible at once). Delegate to the `test-writer` subagent if useful.
- [ ] `pnpm verify` is green, then look at it in the browser (Playwright MCP screenshot or `astro dev --background`): tests prove behaviour, not feel.
- [ ] Anything surprising goes in `docs/agent-log.md`.
