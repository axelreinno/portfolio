---
name: new-section
description: Step-by-step recipe for adding a section to the portfolio page (e.g. Services, Testimonials, Awards, a new block on the home page) — data, organism, page wiring, nav, reveal and tests. Use whenever a new section or page block is requested.
---

# Adding a section

Follow the steps in order; each matches a rule in `AGENTS.md`.

1. **Content** → export it from `src/data/portfolio.ts` (typed by inference, like `projects`/`approach`). No copy hard-coded in components. If the section is linked from the header, add `{ label, href: '#<id>' }` to `nav`.
2. **Pieces** → reuse atoms/molecules first (`Heading`, `Eyebrow`, `Link`, `Button`, `ProjectCard`, `StepItem`…). A new repeated item becomes a molecule in `src/components/molecules/`; a new primitive becomes an atom with a Vitest test in `atoms/atoms.test.ts`.
3. **Organism** → `src/components/organisms/<Name>.astro`, wrapped in the `Section` molecule:
   ```astro
   <Section id="services" eyebrow="05 / Services">
   	<ul data-stagger class="grid ...">
   		{items.map((s) => (
   			<li>...</li>
   		))}
   	</ul>
   </Section>
   ```
   - `id` = the nav anchor; eyebrow numbering follows page order.
   - Headings are `h2` (the page has exactly one `h1`, in Hero).
   - Motion: `data-reveal` / `data-stagger` only. Anything more → skill `add-animation`.
   - Styling: Tailwind with tokens from `global.css` (`text-muted`, `border-line`, `px-pad`…); no raw hex, no new token without asking.
   - Needs state (tabs, slider, form)? Put just that part in a Svelte island with `client:visible`.
4. **Page** → import the organism in `src/pages/index.astro` and place it inside `<main>`. Pages import organisms only.
5. **Tests** (or delegate to the `test-writer` subagent):
   - `tests/app.spec.ts`: the section starts hidden below the fold and reveals on scroll; is visible at once under `reducedMotion: 'reduce'`. The axe test covers it automatically.
   - New nav link → assert it scrolls to the section.
6. **Check** → `pnpm verify` green, then a screenshot at desktop and 390px wide (Playwright MCP). Ask the `reviewer` subagent for a pass before committing.
7. **Commit** → `feat(<section>): add <section> section`.
