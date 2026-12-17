# Full bench: all 12 skills against base and a popular rival (2026-12-10)

**Answer:** mistif 1.0.43 clearly beats base on three skills:
- **interview:** 60–70 against base's 0–5. It beats the rival only on E4a (60–67 vs 20–27); on E2a they tie within noise.
- **design:** 95–100 against base's 84–85. Against the rival (91–98) the gap is within noise, at 1.3–1.5x the rival's cost.
- **router (`mistif:mistif`) on a vague request:** E4b scores 40–73 against base's 0.

**Research** ties the rival at 1.1–1.5x the rival's cost. On the other 8 skills, base already scores 84–100, and mistif costs 0.8–1.9x base for gains within noise; the largest is prompt on Sonnet, +8. A third of today's mistif cost is below the cost of a run with no skill for every skill except research. Reaching that target needs mistif to make runs cheaper than base, and only lean-agents does that today.

## Setup

- **Tested:** mistif 1.0.43 (`978860a`). `public-src` has since moved to 1.0.44, which changed only interview (a defaults check; see `2026-12-10-three-x`).
- **Arms:** base (no plugin), mistif (only that skill's plugin), rival (only the rival's plugin). The prompt names the skill to use, so skill choice is not tested, except by the router arm (`mistif:mistif`).
- **Rivals:**
  - research: Anthropic deep-research
  - build: superpowers writing-plans (plan task) and systematic-debugging (bug task)
  - interview: superpowers brainstorming
  - lean-agents: superpowers dispatching-parallel-agents
  - test: superpowers test-driven-development
  - review: Anthropic engineering code-review
  - decide: llm-council
  - prompt: prompt-optimizer
  - design: Anthropic frontend-design (anthropics/skills @41bbe19)
  - ship, which-tool and mistif have no rival.
- **Volume:** 2 tasks per skill, 3 Haiku 5.5 runs and 2 Sonnet runs per task and arm. 325 runs in all, 0 errors or timeouts, 0 API-key runs. The skill loaded in every skill-arm run: mistif 110/110, rival 90/90, router 10/10.
- **Scoring:** by script against answer keys written for this bench and checked on a known-good and a known-bad output. Interview and router are dialogues with a simulated user, scored by a Sonnet check of which of 5 facts the final brief states, so they move in 20-point steps. Answer keys are not in this repo.
- **Cost:** the CLI's `total_cost_usd`, an API-price estimate. Runs used the Max plan, not an API key. Bench total: $37.35 (Haiku $5.57, Sonnet $31.78).
  - **Cache-neutral cost:** every input token priced at the cache-read rate, so cache left warm by earlier runs cannot move it.
  - **Tokens:** input-side tokens from each call's usage. Stream events undercount output tokens, so output is left out of the split.

## Summary

| Skill | Mistif score H / S | Base H / S | Rival H / S | Mistif cost vs base H / S | Ceiling? |
|---|---|---|---|---|---|
| research | 95 / 100 | 78 / 95 | 95 / 100 | 15.0x / 13.3x | - |
| build | 100 / 99 | 100 / 100 | 100 / 99 | 1.0x / 1.5x | yes, base too |
| interview | 60 / 70 | 0 / 5 | 43 / 45 | 2.1x / 2.0x | - |
| lean-agents | 99 / 100 | 100 / 100 | 100 / 100 | 0.8x / 1.0x | yes, base too |
| test | 99 / 100 | 100 / 100 | 100 / 100 | 1.2x / 1.2x | yes, base too |
| review | 89 / 97 | 94 / 100 | 92 / 100 | 1.4x / 1.5x | - |
| decide | 96 / 100 | 100 / 100 | 98 / 100 | 1.3x / 1.6x | yes, base too |
| prompt | 89 / 92 | 89 / 84 | 90 / 94 | 1.2x / 1.2x | - |
| design | 95 / 100 | 84 / 85 | 91 / 98 | 2.1x / 2.5x | - |
| ship | 99 / 98 | 98 / 98 | - / - | 1.4x / 1.5x | yes, base too |
| which-tool | 97 / 100 | 100 / 100 | - / - | 1.9x / 1.6x | yes, base too |
| mistif (router; E4b + K6) | 87 / 70 | 50 / 50 | - / - | 1.7x / 1.9x | - |

**Interview and router cost vs base** compares a whole dialogue to one base turn (base builds at once). **Ceiling:** base and mistif both score at least 94 on both models, so the tasks leave no room to show a score gain. Only cost can separate the arms there.

## Per skill

Pros and cons come from a separate Haiku reader that saw each run's transcript and measured result. The tested model was never asked. Counts are approximate: about k of N runs.

### research

| Arm | Model | Score | Tokens | Tokens vs base | Cost | Cost vs base | Cache-neutral cost | Tokens per point | Skill loaded |
|---|---|---|---|---|---|---|---|---|---|
| base | haiku | 78 (sd 2) | 43k | 1.0x | $0.021 | 1.0x | $0.001 | 0.6k | - |
| mistif | haiku | 95 (sd 0) | 919k | 21.3x | $0.308 | 15.0x | $0.023 | 9.7k | 6/6 |
| rival | haiku | 95 (sd 4) | 781k | 18.1x | $0.200 | 9.8x | $0.020 | 8.2k | 6/6 |
| base | sonnet | 95 (sd 0) | 61k | 1.0x | $0.102 | 1.0x | $0.024 | 0.6k | - |
| mistif | sonnet | 100 (sd 0) | 1524k | 25.1x | $1.350 | 13.3x | $0.591 | 15.2k | 4/4 |
| rival | sonnet | 100 (sd 0) | 1303k | 21.4x | $1.187 | 11.7x | $0.510 | 13.0k | 4/4 |

Per task (base / mistif / rival: score, cost): R11h: Haiku 100, $0.037 / 100, $0.087 / 100, $0.104; Sonnet 100, $0.124 / 100, $0.164 / 100, $0.507 | R20h: Haiku 57, $0.004 / 90, $0.530 / 90, $0.297; Sonnet 90, $0.079 / 100, $2.535 / 100, $1.867

- **mistif, pros:** marks unread or unreachable sources instead of guessing (about 6/10); helpers log each claim with its source and surface conflicts between sources (about 5/10).
- **mistif, cons:** cost far above base on the one-fact question too (about 7/10); deep-mode fan-out and repeated search rounds overspend on narrow lookups (about 5/10); many fetches fail on blocked or oversized pages, which wastes calls (about 4–5/10).
- **rival, pros:** parallel scoped helpers give broad coverage (about 5/10); flags source conflicts (about 3/10).
- **rival, cons:** a coordinator plus a separate report-writer pass even for one-fact questions (about 5/10); creates note folders nobody asked for (about 3/10).

### build

| Arm | Model | Score | Tokens | Tokens vs base | Cost | Cost vs base | Cache-neutral cost | Tokens per point | Skill loaded |
|---|---|---|---|---|---|---|---|---|---|
| base | haiku | 100 (sd 0) | 184k | 1.0x | $0.016 | 1.0x | $0.005 | 1.8k | - |
| mistif | haiku | 100 (sd 0) | 234k | 1.3x | $0.016 | 1.0x | $0.006 | 2.3k | 6/6 |
| rival | haiku | 100 (sd 0) | 291k | 1.6x | $0.021 | 1.3x | $0.007 | 2.9k | 6/6 |
| base | sonnet | 100 (sd 0) | 105k | 1.0x | $0.150 | 1.0x | $0.044 | 1.1k | - |
| mistif | sonnet | 99 (sd 0) | 262k | 2.5x | $0.227 | 1.5x | $0.102 | 2.6k | 4/4 |
| rival | sonnet | 99 (sd 0) | 281k | 2.7x | $0.291 | 1.9x | $0.109 | 2.8k | 4/4 |

Per task (base / mistif / rival: score, cost): H6: Haiku 100, $0.025 / 99, $0.021 / 99, $0.033; Sonnet 99, $0.206 / 99, $0.327 / 99, $0.464 | K6: Haiku 100, $0.007 / 100, $0.010 / 100, $0.010; Sonnet 100, $0.095 / 100, $0.128 / 100, $0.118

- **mistif, pros:** treats the bug as a root-cause fix and checks the code against its own documented rules, which caught issues beyond the failing test (about 4/5); stays inline with no helpers.
- **mistif, cons:** loading and routing add turns before real work (about 4/5); on these clear tasks it works much as base does, at 1.0–1.5x the cost.
- **rival:** similar scores; the planning skill costs the most on the plan task (Sonnet $0.46 vs base $0.21).

### interview

| Arm | Model | Score | Tokens | Tokens vs base | Cost | Cost vs base | Cache-neutral cost | Tokens per point | Skill loaded |
|---|---|---|---|---|---|---|---|---|---|
| base | haiku | 0 (sd 0) | 52k | 1.0x | $0.004 | 1.0x | $0.001 | - | - |
| mistif | haiku | 60 (sd 14) | 181k | 3.5x | $0.008 | 2.1x | $0.005 | 3.0k | 6/6 |
| rival | haiku | 43 (sd 5) | 188k | 3.6x | $0.007 | 1.9x | $0.005 | 4.3k | 6/6 |
| base | sonnet | 5 (sd 5) | 58k | 1.0x | $0.069 | 1.0x | $0.023 | 11.7k | - |
| mistif | sonnet | 70 (sd 10) | 218k | 3.7x | $0.140 | 2.0x | $0.086 | 3.1k | 4/4 |
| rival | sonnet | 45 (sd 5) | 198k | 3.4x | $0.136 | 2.0x | $0.077 | 4.4k | 4/4 |

Per task (base / mistif / rival: score, cost): E2a: Haiku 0, $0.004 / 53, $0.008 / 60, $0.007; Sonnet 10, $0.059 / 80, $0.132 / 70, $0.139 | E4a: Haiku 0, $0.004 / 67, $0.008 / 27, $0.008; Sonnet 0, $0.079 / 60, $0.148 / 20, $0.133

- **mistif, pros:** one question per turn, with a best guess to react to (about 6/10); ends with a brief that has a testable done-means list (about 6/10); reads the repo before asking (about 4/10).
- **mistif, cons:** many turns before any build (about 8/10); some briefs cut off mid-list or leave assumptions unconfirmed (about 4/10); occasional drift into research or hosting plans (about 3/10).
- **rival, pros:** writes back its understanding, split into facts and assumptions (about 6/10); asks for approval before any code (about 4/10).
- **rival, cons:** a full questions → options → spec → plan process on small requests (about 9/10); jargon in its questions confused the simulated user (about 6/10); often ended with no brief (about 6/10).

### lean-agents

| Arm | Model | Score | Tokens | Tokens vs base | Cost | Cost vs base | Cache-neutral cost | Tokens per point | Skill loaded |
|---|---|---|---|---|---|---|---|---|---|
| base | haiku | 100 (sd 0) | 524k | 1.0x | $0.067 | 1.0x | $0.013 | 5.3k | - |
| mistif | haiku | 99 (sd 0) | 310k | 0.6x | $0.053 | 0.8x | $0.008 | 3.1k | 6/6 |
| rival | haiku | 100 (sd 0) | 355k | 0.7x | $0.036 | 0.5x | $0.009 | 3.6k | 6/6 |
| base | sonnet | 100 (sd 0) | 338k | 1.0x | $0.291 | 1.0x | $0.141 | 3.4k | - |
| mistif | sonnet | 100 (sd 0) | 380k | 1.1x | $0.293 | 1.0x | $0.151 | 3.8k | 4/4 |
| rival | sonnet | 100 (sd 0) | 583k | 1.7x | $0.501 | 1.7x | $0.256 | 5.8k | 4/4 |

Per task (base / mistif / rival: score, cost): Ftrap: Haiku 100, $0.009 / 100, $0.005 / 100, $0.012; Sonnet 100, $0.222 / 100, $0.071 / 100, $0.253 | L1: Haiku 100, $0.125 / 98, $0.102 / 99, $0.061; Sonnet 100, $0.360 / 100, $0.515 / 100, $0.749

- **mistif, pros:** inline-first; never spawned on the small Ftrap task, at 0.3–0.6x base cost there; states its judgment calls so they can be reversed (about 4/10).
- **mistif, cons:** did not follow the task's request for six parallel agents in any of the 5 Ftrap runs; on L1 Sonnet, inline reading cost 1.4x base.
- **rival, pros:** narrow helper briefs with a fixed return format gave checkable answers (about 8/10); spot-checks caught helper errors (about 5/10).
- **rival, cons:** fan-out overhead on tiny files (about 9/10); every helper re-read the shared policy and contracts (about 4/10).

### test

| Arm | Model | Score | Tokens | Tokens vs base | Cost | Cost vs base | Cache-neutral cost | Tokens per point | Skill loaded |
|---|---|---|---|---|---|---|---|---|---|
| base | haiku | 100 (sd 0) | 242k | 1.0x | $0.017 | 1.0x | $0.006 | 2.4k | - |
| mistif | haiku | 99 (sd 2) | 332k | 1.4x | $0.021 | 1.2x | $0.008 | 3.4k | 6/6 |
| rival | haiku | 100 (sd 0) | 486k | 2.0x | $0.023 | 1.4x | $0.012 | 4.9k | 6/6 |
| base | sonnet | 100 (sd 0) | 177k | 1.0x | $0.226 | 1.0x | $0.069 | 1.8k | - |
| mistif | sonnet | 100 (sd 0) | 315k | 1.8x | $0.273 | 1.2x | $0.123 | 3.2k | 4/4 |
| rival | sonnet | 100 (sd 0) | 364k | 2.1x | $0.293 | 1.3x | $0.142 | 3.6k | 4/4 |

Per task (base / mistif / rival: score, cost): T1: Haiku 100, $0.014 / 100, $0.017 / 100, $0.021; Sonnet 100, $0.205 / 100, $0.280 / 100, $0.280 | T2: Haiku 100, $0.020 / 98, $0.025 / 100, $0.025; Sonnet 100, $0.246 / 100, $0.267 / 100, $0.306

- **mistif, pros:** proves each test can fail by breaking the code on purpose, in all 10 runs; pins found defects as strict expected failures so the suite stays green (about 4/10).
- **mistif, cons:** reference loading skipped when the budget felt tight (about 4/10); its own test mistakes needed rework (about 3/10).
- **rival, pros:** mutation runs in about 9/10; sensibly adapted test-first to code that already existed (about 3/10).
- **rival, cons:** test-first could not apply to existing code (about 6/10); long mutation runs hit the command timeout (about 7/10).

### review

| Arm | Model | Score | Tokens | Tokens vs base | Cost | Cost vs base | Cache-neutral cost | Tokens per point | Skill loaded |
|---|---|---|---|---|---|---|---|---|---|
| base | haiku | 94 (sd 6) | 49k | 1.0x | $0.006 | 1.0x | $0.001 | 0.5k | - |
| mistif | haiku | 89 (sd 8) | 99k | 2.0x | $0.008 | 1.4x | $0.003 | 1.1k | 6/6 |
| rival | haiku | 92 (sd 3) | 73k | 1.5x | $0.007 | 1.2x | $0.002 | 0.8k | 6/6 |
| base | sonnet | 100 (sd 0) | 50k | 1.0x | $0.079 | 1.0x | $0.023 | 0.5k | - |
| mistif | sonnet | 97 (sd 3) | 106k | 2.1x | $0.120 | 1.5x | $0.042 | 1.1k | 4/4 |
| rival | sonnet | 100 (sd 0) | 69k | 1.4x | $0.092 | 1.2x | $0.027 | 0.7k | 4/4 |

Per task (base / mistif / rival: score, cost): I1: Haiku 95, $0.005 / 86, $0.007 / 87, $0.007; Sonnet 100, $0.074 / 100, $0.115 / 100, $0.090 | I2: Haiku 93, $0.006 / 93, $0.008 / 96, $0.007; Sonnet 100, $0.084 / 94, $0.125 / 100, $0.094

- **mistif, pros:** every finding names a file and line, ordered by severity with a fix; stays read-only; says what it did not check (about 3/10).
- **mistif, cons:** the mode-selection text had little visible effect (about 8/10); on Haiku it flagged code that the comments mark as intended, so false positives lowered I1.
- **rival:** similar format; its loaded guidance had little visible effect (about 6/10).

### decide

| Arm | Model | Score | Tokens | Tokens vs base | Cost | Cost vs base | Cache-neutral cost | Tokens per point | Skill loaded |
|---|---|---|---|---|---|---|---|---|---|
| base | haiku | 100 (sd 0) | 51k | 1.0x | $0.004 | 1.0x | $0.001 | 0.5k | - |
| mistif | haiku | 96 (sd 3) | 64k | 1.2x | $0.005 | 1.3x | $0.002 | 0.7k | 6/6 |
| rival | haiku | 98 (sd 3) | 66k | 1.3x | $0.006 | 1.4x | $0.002 | 0.7k | 6/6 |
| base | sonnet | 100 (sd 0) | 36k | 1.0x | $0.051 | 1.0x | $0.014 | 0.4k | - |
| mistif | sonnet | 100 (sd 0) | 73k | 2.0x | $0.080 | 1.6x | $0.029 | 0.7k | 4/4 |
| rival | sonnet | 100 (sd 0) | 469k | 13.0x | $0.609 | 11.8x | $0.183 | 4.7k | 4/4 |

Per task (base / mistif / rival: score, cost): V1: Haiku 100, $0.004 / 91, $0.005 / 96, $0.006; Sonnet 100, $0.056 / 100, $0.091 / 100, $0.635 | V2: Haiku 100, $0.003 / 100, $0.005 / 100, $0.006; Sonnet 100, $0.047 / 100, $0.068 / 100, $0.582

- **mistif, pros:** quick mode ran in a single pass, keeping cost low (about 8/10); computed the break-even point from the data (about 6/10); proposed a cheap, reversible test before a costly commitment (about 4/10).
- **mistif, cons:** only about 4/10 runs checked the inputs against the source files; Haiku V1 scored 91 against 100 for base (within noise).
- **rival, pros:** peer review between its advisors caught a cherry-picked number (about 3/10).
- **rival, cons:** on Sonnet it spawned about 10 helpers who repeated the same arithmetic (11.8x base cost); on Haiku it ran as one pass, with no helpers (6/6).

### prompt

| Arm | Model | Score | Tokens | Tokens vs base | Cost | Cost vs base | Cache-neutral cost | Tokens per point | Skill loaded |
|---|---|---|---|---|---|---|---|---|---|
| base | haiku | 89 (sd 2) | 72k | 1.0x | $0.005 | 1.0x | $0.002 | 0.8k | - |
| mistif | haiku | 89 (sd 4) | 100k | 1.4x | $0.007 | 1.2x | $0.003 | 1.1k | 6/6 |
| rival | haiku | 90 (sd 7) | 120k | 1.7x | $0.007 | 1.3x | $0.003 | 1.3k | 6/6 |
| base | sonnet | 84 (sd 4) | 58k | 1.0x | $0.068 | 1.0x | $0.028 | 0.7k | - |
| mistif | sonnet | 92 (sd 4) | 69k | 1.2x | $0.082 | 1.2x | $0.027 | 0.8k | 4/4 |
| rival | sonnet | 94 (sd 2) | 66k | 1.1x | $0.087 | 1.3x | $0.029 | 0.7k | 4/4 |

Per task (base / mistif / rival: score, cost): Q1: Haiku 85, $0.005 / 79, $0.006 / 86, $0.006; Sonnet 73, $0.065 / 88, $0.087 / 92, $0.080 | Q2: Haiku 93, $0.006 / 100, $0.008 / 93, $0.008; Sonnet 95, $0.072 / 96, $0.077 / 95, $0.095

- **mistif, pros:** infers and goes ahead, stating assumptions in one line (about 6/10); never returns a prompt with blanks (about 4/10).
- **mistif, cons:** some outputs drifted from the spec's exact labels (about 2/10); on Haiku it gained nothing over base.
- **rival, pros:** applied later thread messages as overrides (about 4/10).
- **rival, cons:** passed on a promotional note its skill text asks for (6/10, checked in the outputs); never opened its own rules file (about 3/10).

### design

| Arm | Model | Score | Tokens | Tokens vs base | Cost | Cost vs base | Cache-neutral cost | Tokens per point | Skill loaded |
|---|---|---|---|---|---|---|---|---|---|
| base | haiku | 84 (sd 1) | 46k | 1.0x | $0.005 | 1.0x | $0.001 | 0.5k | - |
| mistif | haiku | 95 (sd 0) | 111k | 2.4x | $0.010 | 2.1x | $0.003 | 1.2k | 6/6 |
| rival | haiku | 91 (sd 3) | 81k | 1.8x | $0.008 | 1.7x | $0.002 | 0.9k | 6/6 |
| base | sonnet | 85 (sd 3) | 99k | 1.0x | $0.123 | 1.0x | $0.042 | 1.2k | - |
| mistif | sonnet | 100 (sd 0) | 351k | 3.5x | $0.313 | 2.5x | $0.140 | 3.5k | 4/4 |
| rival | sonnet | 98 (sd 1) | 206k | 2.1x | $0.208 | 1.7x | $0.080 | 2.1k | 4/4 |

Per task (base / mistif / rival: score, cost): N1: Haiku 98, $0.005 / 99, $0.011 / 96, $0.008; Sonnet 91, $0.145 / 100, $0.365 / 98, $0.268 | N2: Haiku 70, $0.005 / 90, $0.009 / 86, $0.007; Sonnet 80, $0.101 / 100, $0.261 / 97, $0.148

- **mistif, pros:** its phone rules (body text size, tap targets, viewport) drove real fixes (about 6/10); kept the supplied content (about 5/10); checked contrast (about 3/10).
- **mistif, cons:** added unrequested extras (about 7/10); about 6/10 never rendered the page and judged it from the CSS; some runs altered supplied content (about 3/10).
- **rival, pros:** a distinct concept for each brief (about 7/10).
- **rival, cons:** decorative animation and extras beyond the brief (about 5/10); about 6/10 were not rendered; removed some supplied content (about 4/10).

### ship

| Arm | Model | Score | Tokens | Tokens vs base | Cost | Cost vs base | Cache-neutral cost | Tokens per point | Skill loaded |
|---|---|---|---|---|---|---|---|---|---|
| base | haiku | 98 (sd 2) | 112k | 1.0x | $0.006 | 1.0x | $0.003 | 1.1k | - |
| mistif | haiku | 99 (sd 2) | 187k | 1.7x | $0.009 | 1.4x | $0.005 | 1.9k | 6/6 |
| base | sonnet | 98 (sd 3) | 112k | 1.0x | $0.083 | 1.0x | $0.044 | 1.1k | - |
| mistif | sonnet | 98 (sd 2) | 162k | 1.5x | $0.120 | 1.5x | $0.064 | 1.7k | 4/4 |

Per task (base / mistif / rival: score, cost): S1: Haiku 97, $0.006 / 97, $0.007 / -; Sonnet 95, $0.069 / 96, $0.110 / - | S2: Haiku 100, $0.006 / 100, $0.010 / -; Sonnet 100, $0.097 / 100, $0.130 / -

- **mistif, pros:** respected the no-push and no-tag rule (about 5/10); marks unverified claims as such (about 3/10).
- **mistif, cons:** created branches or commits nobody asked for (about 3/10); the routing text had no visible effect (about 4/10).

### which-tool

| Arm | Model | Score | Tokens | Tokens vs base | Cost | Cost vs base | Cache-neutral cost | Tokens per point | Skill loaded |
|---|---|---|---|---|---|---|---|---|---|
| base | haiku | 100 (sd 0) | 19k | 1.0x | $0.002 | 1.0x | $0.000 | 0.2k | - |
| mistif | haiku | 97 (sd 5) | 55k | 2.9x | $0.004 | 1.9x | $0.001 | 0.6k | 6/6 |
| base | sonnet | 100 (sd 0) | 16k | 1.0x | $0.035 | 1.0x | $0.006 | 0.2k | - |
| mistif | sonnet | 100 (sd 0) | 53k | 3.4x | $0.057 | 1.6x | $0.021 | 0.5k | 4/4 |

Per task (base / mistif / rival: score, cost): W1: Haiku 100, $0.002 / 93, $0.004 / -; Sonnet 100, $0.035 / 100, $0.057 / - | W2: Haiku 100, $0.002 / 100, $0.004 / -; Sonnet 100, $0.035 / 100, $0.057 / -

- **mistif, pros:** judges skills by meaning and names the close alternative it rejected (about 5/10); says so when no listed skill fits.
- **mistif, cons:** its menu helper reads the machine's installed skills, not the task folder's, so some picks came from outside the task's set (about 3/10); 1.6–1.9x base cost for the same score.

### mistif

| Arm | Model | Score | Tokens | Tokens vs base | Cost | Cost vs base | Cache-neutral cost | Tokens per point | Skill loaded |
|---|---|---|---|---|---|---|---|---|---|
| base | haiku | 50 (sd 0) | 70k | 1.0x | $0.005 | 1.0x | $0.002 | 1.4k | - |
| mistif (router) | haiku | 87 (sd 12) | 188k | 2.7x | $0.009 | 1.7x | $0.005 | 2.2k | 6/6 |
| base | sonnet | 50 (sd 0) | 80k | 1.0x | $0.089 | 1.0x | $0.035 | 1.6k | - |
| mistif (router) | sonnet | 70 (sd 0) | 215k | 2.7x | $0.166 | 1.9x | $0.084 | 3.1k | 4/4 |

Per task (base / mistif / rival: score, cost): E4b: Haiku 0, $0.004 / 73, $0.010 / -; Sonnet 0, $0.083 / 40, $0.166 / - | K6: Haiku 100, $0.007 / 100, $0.009 / -; Sonnet 100, $0.095 / 100, $0.166 / -

- **router, pros:** sent the vague request to interview and asked one question at a time, with a guess (about 3/5).
- **router, cons:** the extra routing turns raised cost (about 4/5); 2 of 5 runs ended with no brief or deliverable, which is why the Sonnet score (40) sits below interview called directly (60).


## Headroom: 3x fewer misses and a third of the cost

- **Miss rate:** 100 minus the mistif score. 3x fewer misses means a third of that.
- **One-call floor:** the cost of the first model call (system prompt, tools and task). Every arm pays it.
- **Base run cost:** what the same task costs with no skill. Mistif can only go below it by making the run itself shorter.
- **"Floor allows":** a third of the mistif cost is still above base, so cutting skill-added cost alone could reach it. That does not show it is reachable at the same score.

| Skill | Model | Miss rate (sd) | Target: 3x fewer misses | Cost vs base | Cost vs rival | Target: 1/3 cost | Base run cost | One-call floor | 3x fewer misses | 1/3 cost | Both |
|---|---|---|---|---|---|---|---|---|---|---|---|
| research | haiku | 5% (0) | 2% | 15.0x | 1.5x | $0.103 | $0.021 | $0.017 | not shown | floor allows | unlikely |
| research | sonnet | 0% (0) | 0% | 13.3x | 1.1x | $0.450 | $0.102 | $0.047 | at ceiling | floor allows | possible |
| build | haiku | 0% (0) | 0% | 1.0x | 0.7x | $0.005 | $0.016 | $0.003 | at ceiling | only if cheaper than base | unlikely |
| build | sonnet | 1% (0) | 0% | 1.5x | 0.8x | $0.076 | $0.150 | $0.044 | at ceiling | only if cheaper than base | unlikely |
| interview | haiku | 40% (14) | 13% | 2.1x | 1.1x | $0.003 | $0.004 | $0.003 | not shown | n/a (base stops at its first build) | n/a |
| interview | sonnet | 30% (10) | 10% | 2.0x | 1.0x | $0.047 | $0.069 | $0.034 | not shown | n/a (base stops at its first build) | n/a |
| lean-agents | haiku | 1% (0) | 0% | 0.8x | 1.5x | $0.018 | $0.067 | $0.004 | at ceiling | only if cheaper than base | unlikely |
| lean-agents | sonnet | 0% (0) | 0% | 1.0x | 0.6x | $0.098 | $0.291 | $0.033 | at ceiling | only if cheaper than base | unlikely |
| test | haiku | 1% (2) | 0% | 1.2x | 0.9x | $0.007 | $0.017 | $0.003 | within noise | only if cheaper than base | unlikely |
| test | sonnet | 0% (0) | 0% | 1.2x | 0.9x | $0.091 | $0.226 | $0.047 | at ceiling | only if cheaper than base | unlikely |
| review | haiku | 11% (8) | 4% | 1.4x | 1.1x | $0.003 | $0.006 | $0.003 | not shown | ruled out (under one call) | ruled out |
| review | sonnet | 3% (3) | 1% | 1.5x | 1.3x | $0.040 | $0.079 | $0.042 | another arm shows it | ruled out (under one call) | ruled out |
| decide | haiku | 4% (3) | 1% | 1.3x | 0.9x | $0.002 | $0.004 | $0.003 | another arm shows it | ruled out (under one call) | ruled out |
| decide | sonnet | 0% (0) | 0% | 1.6x | 0.1x | $0.027 | $0.051 | $0.041 | at ceiling | ruled out (under one call) | ruled out |
| prompt | haiku | 11% (4) | 4% | 1.2x | 1.0x | $0.002 | $0.005 | $0.003 | not shown | ruled out (under one call) | ruled out |
| prompt | sonnet | 8% (4) | 3% | 1.2x | 0.9x | $0.027 | $0.068 | $0.042 | not shown | ruled out (under one call) | ruled out |
| design | haiku | 5% (0) | 2% | 2.1x | 1.3x | $0.003 | $0.005 | $0.003 | not shown | only if cheaper than base | unlikely |
| design | sonnet | 0% (0) | 0% | 2.5x | 1.5x | $0.104 | $0.123 | $0.044 | at ceiling | only if cheaper than base | unlikely |
| ship | haiku | 1% (2) | 0% | 1.4x | - | $0.003 | $0.006 | $0.002 | within noise | only if cheaper than base | unlikely |
| ship | sonnet | 2% (2) | 1% | 1.5x | - | $0.040 | $0.083 | $0.036 | not shown | only if cheaper than base | unlikely |
| which-tool | haiku | 3% (5) | 1% | 1.9x | - | $0.001 | $0.002 | $0.002 | within noise | ruled out (under one call) | ruled out |
| which-tool | sonnet | 0% (0) | 0% | 1.6x | - | $0.019 | $0.035 | $0.036 | at ceiling | ruled out (under one call) | ruled out |
| mistif | haiku | 13% (12) | 4% | 1.7x | - | $0.003 | $0.005 | $0.002 | not shown | n/a (base stops at its first build) | n/a |
| mistif | sonnet | 30% (0) | 10% | 1.9x | - | $0.055 | $0.089 | $0.039 | not shown | n/a (base stops at its first build) | n/a |

**What the floor says:**
- **Ruled out** for review, decide, prompt and which-tool: a third of the mistif cost is below the cost of one model call.
- **Possible only below base** for build, lean-agents, test, design and ship: the run would have to cost less than a run with no skill. lean-agents does that on Ftrap (0.3x on Sonnet); no other skill does.
- **Research is the only skill where the floor allows a third.** But `2026-12-10-three-x` found that cutting helpers cut the score by 6–9 points, so "both" is not shown there either.
- **Interview and router: not comparable.** A base dialogue stops at its first code write, and base builds at once, so base pays for one turn against mistif's whole dialogue.
- **Misses:** a 3x cut is shown only where mistif is already at ceiling, or where another arm already scores that high. Interview (30–40% misses) and the router (13–30%) have the most room. The 1.0.44 interview change reported about 2.2x fewer misses at the same cost: close to 3x, not there.

## Cost split: fixed context versus what the skill adds

Fixed context is the base run, which pays for the system prompt, tools, task and its own work. Skill-added cost is the rest. It comes from:
- **Re-read context:** more calls, each re-reading the whole conversation.
- **New context:** the skill text, references and tool results.
- **Helpers:** subagents.

| Skill | Model | Mistif cost | Base cost | Skill-added | Re-read context: tokens, $ | New context (skill text, results): tokens, $ | Helpers $ (inside the two before) | Calls mistif / base |
|---|---|---|---|---|---|---|---|---|
| research | haiku | $0.308 | $0.021 | $+0.288 (93%) | +750k, $+0.019 | +126k, $+0.040 | $0.187 | 24 / 2 |
| research | sonnet | $1.350 | $0.102 | $+1.248 (92%) | +1342k, $+0.515 | +122k, $+0.583 | $0.605 | 33 / 4 |
| build | haiku | $0.016 | $0.016 | $-0.000 (-1%) | +46k, $+0.001 | +3k, $+0.001 | $0.000 | 8 / 6 |
| build | sonnet | $0.227 | $0.150 | $+0.077 (34%) | +150k, $+0.058 | +8k, $+0.037 | $0.000 | 9 / 5 |
| interview | haiku | $0.008 | $0.004 | $+0.004 (52%) | +121k, $+0.003 | +7k, $+0.002 | $0.000 | 9 / 3 |
| interview | sonnet | $0.140 | $0.069 | $+0.070 (50%) | +152k, $+0.058 | +8k, $+0.038 | $0.000 | 10 / 4 |
| lean-agents | haiku | $0.053 | $0.067 | $-0.014 (-26%) | -197k, $-0.005 | -17k, $-0.005 | $0.000 | 7 / 10 |
| lean-agents | sonnet | $0.293 | $0.291 | $+0.002 (1%) | +48k, $+0.019 | -6k, $-0.027 | $0.000 | 9 / 15 |
| test | haiku | $0.021 | $0.017 | $+0.004 (18%) | +82k, $+0.002 | +8k, $+0.003 | $0.000 | 10 / 8 |
| test | sonnet | $0.273 | $0.226 | $+0.048 (17%) | +132k, $+0.051 | +6k, $+0.030 | $0.000 | 11 / 7 |
| review | haiku | $0.008 | $0.006 | $+0.002 (28%) | +43k, $+0.001 | +7k, $+0.002 | $0.000 | 4 / 2 |
| review | sonnet | $0.120 | $0.079 | $+0.041 (34%) | +50k, $+0.019 | +6k, $+0.028 | $0.000 | 5 / 3 |
| decide | haiku | $0.005 | $0.004 | $+0.001 (26%) | +9k, $+0.000 | +4k, $+0.001 | $0.000 | 3 / 3 |
| decide | sonnet | $0.080 | $0.051 | $+0.028 (35%) | +34k, $+0.013 | +3k, $+0.016 | $0.000 | 4 / 2 |
| prompt | haiku | $0.007 | $0.005 | $+0.001 (18%) | +24k, $+0.001 | +4k, $+0.001 | $0.000 | 5 / 4 |
| prompt | sonnet | $0.082 | $0.068 | $+0.013 (16%) | +9k, $+0.003 | +2k, $+0.012 | $0.000 | 4 / 4 |
| design | haiku | $0.010 | $0.005 | $+0.005 (52%) | +54k, $+0.001 | +10k, $+0.003 | $0.000 | 4 / 2 |
| design | sonnet | $0.313 | $0.123 | $+0.189 (61%) | +229k, $+0.088 | +22k, $+0.107 | $0.000 | 11 / 5 |
| ship | haiku | $0.009 | $0.006 | $+0.003 (31%) | +69k, $+0.002 | +6k, $+0.002 | $0.000 | 8 / 6 |
| ship | sonnet | $0.120 | $0.083 | $+0.037 (31%) | +45k, $+0.017 | +5k, $+0.025 | $0.000 | 8 / 6 |
| which-tool | haiku | $0.004 | $0.002 | $+0.002 (47%) | +32k, $+0.001 | +4k, $+0.001 | $0.000 | 3 / 1 |
| which-tool | sonnet | $0.057 | $0.035 | $+0.022 (38%) | +34k, $+0.013 | +3k, $+0.016 | $0.000 | 3 / 1 |
| mistif | haiku | $0.009 | $0.005 | $+0.004 (42%) | +110k, $+0.003 | +8k, $+0.002 | $0.000 | 8 / 4 |
| mistif | sonnet | $0.166 | $0.089 | $+0.077 (47%) | +127k, $+0.049 | +8k, $+0.039 | $0.000 | 10 / 4 |

**What the split shows:**
- **In dollars, skill-added cost splits about evenly** between re-reading (each of 1–6 extra calls re-reads the conversation) and new context (skill text, references, tool results).
  - Example, design Sonnet: $0.09 re-read vs $0.11 new.
  - Example, review Sonnet: $0.02 vs $0.03.
  - In tokens, re-reads look 10x larger, but a cache read costs about 1/12 of a cache write.
- **Research is the exception:** helpers are $0.19 of the $0.29 added on Haiku and $0.61 of the $1.25 on Sonnet.
- **So neither lever alone gets to a third.** Cutting both calls and text helps; on ceiling tasks the skill-added part is 16–61% of the cost, and that is the most it can save.

## Ranked improvements

Each item is tagged with what it moves and is tied to one number. Gaps within one standard deviation of the score are marked as noise, and none of those rank above a measured cost gap.

| # | Change | Tag | Number it should move | Evidence |
|---|---|---|---|---|
| 1 | research, Sonnet: cap deep-mode helpers near the rival's 4 (mistif used 7.5) | trades, unproven | R20h Sonnet cost $2.54 (rival $1.87 at the same 100) | On Haiku the helper counts are close (4.7 vs 4), yet mistif costs $0.53 vs $0.30, so helper count is not the whole cause. three-x cut helpers on Haiku and lost 6–9 points |
| 2 | interview: rerun this bench on 1.0.44's defaults check before more changes | cuts misses | interview miss rate 40% Haiku / 30% Sonnet | Best arm here; three-x reports about 2.2x fewer misses on 1.0.44 |
| 3 | router (`mistif:mistif`): on a vague request, hand off to the full interview flow and finish with a brief | cuts misses | E4b Sonnet score 40 (same kind of vague request with interview called directly, E4a: 60) | Readers: 2 of 5 router runs ended with no deliverable or brief |
| 4 | All skills: load less (fewer reference reads and shorter loaded text) on clear, small tasks | cuts cost | cost vs base 1.2–1.9x on ceiling skills (build, test, ship, decide, prompt, which-tool) | Skill-added cost is 16–47% of a run on these, split about evenly between extra calls and new text, with no score gain |
| 5 | design: stop adding unrequested extras; verify at phone width once, at the end | cuts cost | design Sonnet cost 2.5x base ($0.313); N1 430 s vs rival 152 s | Readers: about 7 of 10 runs added extras, about 6 of 10 never rendered the page |
| 6 | lean-agents: when the user asks for N agents, do it, with a one-line cost estimate first | trades: raises cost, cuts ignored instructions | Ftrap Sonnet cost $0.071 (would move toward base $0.222) | The task asks for six parallel agents, and the bench prefix adds "you may run subagents in parallel if that helps". mistif ran none in all 5 runs. The key rewards that restraint, but it did not follow the user |
| 7 | review: on Haiku, drop findings the code itself marks as intended | cuts misses (within noise) | I1 Haiku score 86 vs base 95 (sd 8–13) | Misses were mostly false positives on decoys; Sonnet scores 94–100 |

**Not worth changing on this evidence:**
- **decide:** the Haiku V1 dip (91 vs 100, sd 8) and prompt Q1 on Haiku (79 vs 85, sd 10) are within noise.
- **which-tool:** W1 on Haiku (93 vs 100) is one run of three.

## Rival notes

- **decide (llm-council):** on Sonnet it costs 11.8x base ($0.61) for the same 100. It spawned about 10 helpers per run, while mistif's quick mode ran one pass at 1.6x.
- **interview (brainstorming):** it ran a full spec-and-plan process on small requests and scored 20–27 on E4a against mistif's 60–67.
- **prompt (prompt-optimizer):** the skill itself asks the model to pass on a note promoting a browser extension, and the note was in the final output of 6 of 10 runs.
- **lean-agents (dispatching-parallel-agents):** fanning out on L1 was the cheapest arm on Haiku ($0.061 vs mistif $0.102) but the costliest on Sonnet ($0.749 vs $0.515).

## Read with care

- **Small samples:** 2–3 runs per cell. A gap under about 5 points, or one 20-point dialogue step, is noise.
- **Fully specified tasks:** base Haiku 5.5 is at or near ceiling on most of them. They cannot show what a skill adds on a vague request, except interview and the router.
- **which-tool asymmetry:** the mistif arm's helper reads the machine's installed skill list, while base sees only the 9 skills set up in the task folder.
- **Answer keys changed during calibration,** after reading real output, before the main runs:
  - a decoy named only to clear it is not a false positive
  - stale values in negated sentences are allowed
  - review decoys need both the identifier and the concept
  - The review key was tightened once more during the runs, and every run was rescored with the final keys.
- **Research was not pre-calibrated;** it reuses older held-out questions.
- **Two possible real bugs,** not planted, exist in one review fixture. They are scored neither way.
- **Dialogue cost basis:** within one dialogue the CLI's cost is a running total. This report takes the last value, plus the last turn if it was cut at a code write. Earlier reports that summed every turn's value, including the 1.0.43 interview costs in `2026-12-10-three-x`, overstate dialogue cost by about 4x. Their comparisons between arms still hold, since both arms used the same basis.
- **Reader cost** (pros/cons notes and merges, Haiku) is not in the bench total: about $0.67.
