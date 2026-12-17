# The 2x bar: every skill against plain Claude (2026-12-14)

Status (2026-12-16): all 12 skills have a verdict. Every fix round is counted (rule below). Three tunings are on this branch (design, interview, which-tool). No cuts or merges were made: they wait for the user's yes.

## The bar

1. **Half the misses.** Miss rate `m = (100 − score) / 100`, the mean over an arm's runs on a task. A skill passes when `m_skill ≤ 0.5 × m_base`, counted only on tasks where base misses at least 15% (`m_base ≥ 0.15`). Where base is at ceiling, a harder held-out task is built first.
2. **No higher cost per correct result, counting every fix round.** (Changed 2026-12-15 with the user's yes: "count all rounds". A skill that costs more up front can still be cheaper overall if it saves back-and-forth.) Both arms pay for their own misses:

   ```
   cost_to_correct(run) = C_run + F_run
   F_run = cost of all fix rounds until the run is correct, at most 5 rounds (0 if it was right first time)
   CPC_arm = mean of cost_to_correct over the arm's runs
   pass when CPC_skill ≤ CPC_base
   ```

   - `C_run`: the run's CLI `total_cost_usd` (an API-price estimate; runs use the Max plan). In a dialogue, the last turn's running total, never the sum of turns.
   - **Correct** = the task's own success check (`success` / score 100).
   - **Fix round:** resume the run in its own session with one user turn: "These are wrong or missing: … Fix them, and reply with the complete corrected answer." (The last part keeps list answers such as review findings scorable.) Score after each round. A round's cost = the running total after it minus the total before it. Stop at a correct score or after 5 rounds.
   - **Still wrong after 5 rounds:** counted at the full 5-round cost, and reported as a miss.
   - **Both arms are measured,** every missed run, not base only.
   - **Interview and router:** a round includes rebuilding what was built wrong. The dialogue runs without the stop at the first code write, so the wrong build is paid for, then fix rounds give the missing facts until the brief and build are right. (Harness change needed: the bench kills these runs at the first write and keeps no session id, so they cannot be resumed today.)
   - **Superseded (2026-12-14):** `CPC = C + m × R`, with `R` = one measured redo turn. The one-round measurements below stay as data only.
3. **One tuning round.** A skill that fails gets one change, then a rerun. Still failing: cut, or its one useful rule merged into another skill. Cuts and merges are prepared on this branch, not published.

**Verdict needs:** n ≥ 6 runs per cell on Haiku, on a task where base misses ≥ 15%. Sonnet confirms only skills that pass on Haiku. A skill with no such task, or n < 6, is reported as **not reached**, with the n it has.

## Data

- **Old runs (1.0.43, `978860a`):** `2026-12-10-full-bench`, 2–3 runs per cell. Between 1.0.43 and 1.0.46 only `interview` and `prompt` changed (one line each), so for the other 10 skills those runs count as 1.0.46 runs.
- **New runs:** arm frozen from `04fe7fe` (1.0.46) by `git archive`; harness `C:/t/3x`.

## One-round redo cost (base Haiku, 2026-12-14; superseded rule, kept as data)

| Task | Redos | R / C_base | Score after redo |
|---|---|---|---|
| N2 design | 3 | 1.46 | 0.70 → 0.9–1.0 |
| Q1 prompt | 3 | 0.84 | 0.85 → 0.92–1.0 |
| R20h research | 3 | 1.06 | 0.5–0.6 → 0.8–1.0 |
| I1, I2 review | 3 | 1.0–2.3 | not scorable: the redo reply lists only the fixed item |
| S1 ship | 1 | 0.93 | same as review |

One round cost 0.8–2.3× a base run. Several runs were not correct after one round (N2 0.9, Q1 0.92, R20h 0.8–0.9), so the all-rounds cost is higher than these figures.

## Final verdicts (Haiku, n=6 per arm, every fix round counted)

CPC = mean over the arm's runs of (first-run cost + every fix round until correct, cap 5). Miss = 100 − mean first-run score. "Tuned" = the one tuning round (arm `FT`, or `FZ` for the router on the tuned plugin).

| Skill | Bar task | Miss base → skill (ratio) | CPC base / skill | Verdict |
|---|---|---|---|---|
| prompt | P3 | 18.4% → 4.2% (0.23) | $0.0822 / $0.0223 | **PASS** |
| design | N2 | 31.2% → 0% tuned (0.00) | $0.0140 / $0.0090 tuned | **TUNED→PASS on N2 only** (see held-out) |
| mistif (router) | E4b | 96.7% → 43.3% (0.45) | $0.0443 / $0.0401 tuned | **TUNED→PASS** (9% margin; the gain comes from the interview tuning) |
| interview | E4a | 93.3% → 26.7% (0.29) | $0.0491 / $0.0296 tuned | PASS on E4a |
| interview | E2a | 100% → 26.7% (0.27) | $0.0130 / $0.0147 tuned | FAIL (cost +13%) on E2a: **split after tuning** |
| which-tool | W3 (new) | 30.5% → 13.3% tuned (0.44) | $0.0119 / $0.0133 tuned | **FAIL after tuning** (cost +12%): cut/merge candidate |
| review | I3 (new) | 25.0% → 14.6% tuned (0.58) | $0.0096 / $0.0136 tuned | **FAIL after tuning**: cut/merge candidate |
| research | R20h | 22% → 5% (1.0.43 runs) | ≤ ~$0.03 / ~$0.53 per run | **FAIL (cost, by bound)**: cut/merge candidate |
| ship | S3 (new) | 14.3% → 14.3% | $0.0082 / $0.0191 | Not reached: plain Claude already gets it right (base miss < 15%), and the skill costs 2.3× to reach correct |
| decide | V4 (new) | base 0.90 (n=3) | – | Not reached: plain Claude already gets it right |
| lean-agents | L2 (new) | base 0.99 (n=3) | – | Not reached: plain Claude already gets it right |
| test | T3 (new) | base 0.96 (n=3) | – | Not reached: plain Claude already gets it right |
| build | H7 (new) | base 1.00 (n=3) | – | Not reached: plain Claude already gets it right |

Untuned 1.0.46 numbers, for comparison: design N2 $0.0158 (16.7% miss); interview E4a $0.0423, E2a $0.0179; router $0.0469; which-tool $0.0182 (25.5% miss, ratio 0.84); review $0.0119 (12.5% miss).

### The tunings on this branch (one change each)

- **design:** "Template leftovers are not content" (replace "Your tagline here", lorem, emoji icons and identical icon-card rows; search for them once before reporting), plus "Fewest calls".
- **interview:** for a small page or tool (no data about people, no money), the answer to the defaults check is the yes. No separate brief-approval turn. The brief copies every number the person gave word for word.
- **which-tool:** before settling, check in one command what can override a skill's one-line description: the shortlisted skills' own text and references, and the project's CHANGELOG, docs and package.json scripts. A project script or written rule beats a skill.
- The review tuning (other modes moved out, connected files read in one command) made review worse and is **not** on this branch.

### Held-out check for design

- N1 (a page built from scratch) and N3 (a new restyle with tells the rule does not name: gradient text, glass, stock CTAs) are both too easy for plain Haiku: it misses 3.3% and about 6%.
- On N1 the tuned skill reaches correct at $0.0162, against plain Claude's $0.0078 (2.1×), with misses 0.6% against 3.3%.
- **Reading:** design pays off only when the page starts from a generic template full of leftovers (N2). On clean or from-scratch pages plain Haiku is already good, and the skill doubles the cost. The N2 pass is real but narrow.

### Notes on method

- **V4 key:** the first key scored base 0.80. It was widened before the final reading, because pricing on the latest month instead of the 3-month average is also valid; that gave 0.90. Either way decide shows no gain worth a run.
- **Fix-message bug** (ship's `fp_hits` not read): fixed, and the 3 affected records were rerun.
- **Sonnet, prompt P3:** plain Sonnet misses only 11%, and the skill reaches correct at $0.502 against $0.304. Prompt's pass holds on Haiku only.

## Cut and merge choices for the user (no edit made)

| Skill | Evidence | Options |
|---|---|---|
| review | Halves misses (ratio 0.50) but costs 24–42% more per correct result. Plain Claude fixes each miss in one ~$0.0008 round. Tuning made it worse | Cut, or merge "read the files the diff touches before judging" into build's fix mode |
| research | One skill run (~$0.53) costs more than plain Claude with all 5 fix rounds (≤ ~$0.03) | Cut, or keep deep mode only for in-depth reports the user asks for by name |
| which-tool | Tuned: misses 30.5% → 13.3%, but +12% cost per correct result | Merge its tuned rule (check repo docs and scripts before picking) into the router, or keep, since it is near break-even |
| interview | Tuned: passes E4a (−40% cost), fails E2a (+13%) | Keep: the bar fails only on the smallest request, and the router's pass depends on it |
