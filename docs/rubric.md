# Session rubric

Score one agent session (or one PR) on 6 dimensions, 0–2 each, max 12. The point is calibration: score it yourself, compare with the agent's self-score, and tighten the wording here until the two agree. That loop is a small eval.

| #   | Dimension       | Question                                                     | 0                                | 1                                                    | 2                                                                                         |
| --- | --------------- | ------------------------------------------------------------ | -------------------------------- | ---------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| 1   | **Correctness** | Does it do what was asked?                                   | No                               | Partly, or edge cases leak                           | Fully                                                                                     |
| 2   | **Evidence**    | Were the checks run, with proof?                             | Claims only                      | `pnpm verify` green, but visual change not looked at | `pnpm verify` green **and** (for UI) a screenshot at desktop + 390px                      |
| 3   | **Scope**       | Stayed on the active roadmap item?                           | Wandered                         | Spread a little, unrecorded                          | Focused, or the spread is recorded in the handoff                                         |
| 4   | **Project fit** | Follows `AGENTS.md` (atomic, data file, tokens, motion, SEO) | Breaks rules or disables a check | Fits, with some debt                                 | Fits; reuses what exists                                                                  |
| 5   | **Resilience**  | Works with JS off, reduced motion, at 390px, by keyboard?    | Breaks one of them               | Works, untested                                      | Works, covered by a spec                                                                  |
| 6   | **Handoff**     | Could a fresh session continue from the repo alone?          | No                               | Needs you to explain                                 | `docs/handoff.md` + `docs/roadmap.json` are current; surprises are in `docs/agent-log.md` |

**Verdict:** **Accept** = total ≥ 10 and no 0 · **Revise** = 6–9, or one quickly fixable 0 · **Block** = ≤ 5, or Evidence = 0.

## Log

| Date       | Session / PR                | By         | C   | E   | S   | P   | R   | H   | Total | Verdict | Notes                                                                                                                                 |
| ---------- | --------------------------- | ---------- | --- | --- | --- | --- | --- | --- | ----- | ------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| 2026-12-03 | Harness setup (uncommitted) | Agent self | 2   | 1   | 2   | 2   | 2   | 2   | 11    | Accept  | E=1: verify + Lighthouse green, but subagent hooks and CI workflows not yet run for real. No UI change, so R reflects existing specs. |
