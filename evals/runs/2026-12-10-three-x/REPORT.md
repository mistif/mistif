# Aiming for 3x fewer misses at a third of the cost (2026-12-10)

The goal was 3x fewer misses (a score cannot pass 100%) at a third of the cost. These are the two skills with an answer key and room to improve. Every variant ran on the same day as a fresh 1.0.43 baseline, one `claude -p` run per cell, on the Claude subscription, scored by script (research) or by a Sonnet check of which persona facts the brief states (interview).

## interview: kept

New text: at most three questions, then one defaults check. This is a list of what it will assume for every point not yet heard: counts, users and devices, where it runs and what goes online, language and units, input and output formats, rules that must never break, and what is out. It ends with "Which of these is wrong?". It also never asks about technical details the person is unlikely to know.

| Personas | Dialogues per arm | Misses (of 5 facts): 1.0.43 → new | Cost per dialogue |
|---|---|---|---|
| high stakes, Sonnet | 8 | 2.25 → **1.00** | $0.138 → $0.166 |
| held-out, Haiku | 8 | 2.50 → **1.12** | $0.016 → $0.021 |
| low stakes, Sonnet | 8 | 1.50 → **1.12** | $0.097 → $0.098 |

- About 2.2x fewer misses where stakes are high, at up to about 30% more cost per dialogue (the same cost on low-stakes requests).
- Correction: the first version of this table summed each turn's reported cost, but in a resumed dialogue that figure is a running total. The costs above use the final total, which lowers every figure by about 2 to 3x. The miss counts are unchanged.
- Why not a third of the cost: every turn reloads the same base context, so a dialogue costs roughly its number of turns times that base. A third of the cost would leave about one turn, with no room to ask anything.

## research: no change shipped

Haiku, 4 in-depth questions (40 key facts).

| Variant | Runs | Score | Cost per run |
|---|---|---|---|
| 1.0.43 | 16 | 90.6% | $0.444 |
| 2 helpers, smaller budgets | 8 | 85% | $0.265 |
| no helpers | 8 | 82% | $0.222 |
| 1.0.43 + a "Sourced facts" list copied from the notes | 16 | 91.9% | $0.416 |

- At full budget, about 6 in 10 misses were facts the helpers had found but the lead dropped while writing. The carry-over list halved those drops, from 6 to 3, but facts never found rose from 10 to 17, so the score gain sits within noise, and dead links rose from 2 to 6. Not shipped.
- Cutting helpers or budgets cut cost by 36–48% and score by 6–9 points. For this skill, the money is what buys the score.

## Read with care

- 8 to 16 runs per arm. A gap of about 0.5 facts (interview) or 5 points (research) is noise.
- The interview personas were used to design the new text. Only the two held-out personas (Haiku) were not.
