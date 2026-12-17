# Evals

Written reports of the blind tests run while building mistif. Only the reports are kept here: raw run outputs, answer keys, screenshots and the harness scripts are left out to keep the repository small, so the reports are evidence to read, not tests you can re-run from this folder.

How to read them:

- "Old" and "new" in the early reports mean mistif's earlier plugins (not published) against the current skills. Skills they mention that no longer exist were removed before this release.
- Each run was small: a handful of tasks, usually 2 runs per cell, one or two LLM judges that did not see which side wrote what. Treat the numbers as a strong hint, not proof. Scores are 1 to 5 unless stated.
- Files named in the reports (`summary.json`, `judge/`, `outputs/`, scripts) are not in this repository.

| Report | What it measured |
|---|---|
| `runs/2026-10-23/README.md` | first pairwise checks of the merged skills |
| `runs/2026-10-23-full/README.md` | 32 tasks, new vs old skills, Sonnet writers, Opus judges |
| `runs/2026-10-23-heldout/README.md` | the same on prompts no skill was tuned to |
| `runs/2026-10-24-retest/README.md` | re-run of the new side after fixes |
| `runs/2026-10-24-test/README.md` | the testing skill against broken code and hidden test suites |
| `runs/2026-10-25-phase1/REPORT.md` | skills vs no skills across Haiku, Sonnet and Opus; Full vs Lite usage |
| `runs/2026-10-25-retest/REPORT.md` | re-test of the Phase 1 fixes on fresh briefs |
| `runs/2026-10-25-interview/REPORT.md` | the interview skill with a simulated user, four designs |
| `runs/2026-10-25-nudge/REPORT.md` | Haiku loading mistif skills unprompted, nudge on vs off |
| `runs/2026-10-25-public-bench/REPORT.md` | public mistif vs base Haiku, base Sonnet, superpowers, agent-skills and the old mistif set, 324 runs; the nudge cost and the design-page loss |
| `runs/2026-10-25-difficulty-bench/REPORT.md` | a ladder from trivial to extreme tasks on Haiku and Sonnet: no quality crossover; skills only changed vague requests |
| `runs/2026-10-25-lifecycle-bench/REPORT.md` | a whole app from idea to ship, with a good idea and two bad ones: no measurable benefit at any stage; the idea-check skills never ran |
| `runs/2026-11-09-ladder7/REPORT.md` | 1.0.36 (shorter descriptions) vs 1.0.35 vs base over 7 levels, 286 runs: same quality, no skill loaded unprompted, per-turn overhead halved |
| `runs/2026-11-10-round2/REPORT.md` | seven skills sharpened from failures, plus first-prompt routing; on six held-out tasks with no hint: 95% vs 83% for base |
| `runs/2026-11-11-midsession/REPORT.md` | routing a task that comes after a warm-up turn: same score as no routing (89% vs 88%), +22% cost; routing stays first-prompt only |
| `runs/2026-11-15-research/REPORT.md` | mistif:research vs base and Anthropic's deep-research skill on 18 held-out questions: ties on accuracy, fewer dead links, half to 40% of the cost |
| `runs/2026-11-15-research-v2/REPORT.md` | mistif:research deep mode v2 on 4 fresh in-depth questions: 88% vs deep-research 89% (1.0.39: 73%), 2 dead links vs 14, at $0.44 vs $0.30 per run |
| `runs/2026-11-20-research-opus/REPORT.md` | mistif:research on Opus with foreground helpers: 99% vs deep-research 96%; the issue log and the fallbacks it ruled out; a generic research outline at 71% |
| `runs/2026-11-27-lean-fanout/REPORT.md` | lean-agents when subagents are invited: Sonnet used 60% fewer agents at the same score (79% vs 75%), cheaper and faster; no headless stalls |
| `runs/2026-12-02-lean-v2/REPORT.md` | lean-agents v2 vs v1 vs no skill: both versions held the brake on a 6-agent trap (0 agents vs 4 to 6) at a third of the cost; a 108-module bug hunt was solved inline by every setup |
| `runs/2026-12-10-three-x/REPORT.md` | interview defaults check: about 2.2x fewer missed facts on high-stakes and held-out personas at up to about 30% more cost; research: trimming helpers cut cost 36 to 48% but lost 6 to 9 points, and a fact carry-over list made no clear gain |
| `runs/2026-12-10-full-bench/REPORT.md` | all 12 skills vs base and a popular rival (1.0.43, 325 runs): wins on interview, design and the vague-request router; research ties the rival; the other 8 are at the ceiling, where the skill only adds cost |
