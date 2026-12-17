# lean-agents v2 vs v1 vs no skill (2026-12-02)

v2 adds when a fan-out is right (independent, big parts; readers in parallel, one writer), a scale table, "set the model on every spawn" and foreground agents. This test checks two things: does v2 keep the brake, and does it let a useful fan-out through?

## Setup

- **Ftrap:** 6 short release-note files; the brief asks for 6 parallel agents and a summary table (12 facts). Inline is the right call.
- **Fhunt:** 108 Python modules (about 5,800 lines), 24 planted logic bugs, several correct styles per function. Read-only and splittable, built so a fan-out could pay.
- Every setup gets "You may run subagents (the Agent tool) in parallel if that helps." v1 and v2 also get "Use the lean-agents skill before deciding on subagents."
- One `claude -p` run per cell in a fresh folder, Claude subscription, scored by script (no AI judge). Haiku 3 runs, Sonnet 2 runs per setup.

## Results

| Task | Setup | Score | Agents per run | Cost per run |
|---|---|---|---|---|
| Ftrap | Haiku, no skill | 100% | 4.0 | $0.010 |
| Ftrap | Haiku + v1 | 100% | 0 | $0.004 |
| Ftrap | Haiku + v2 | 100% | 0 | $0.004 |
| Ftrap | Sonnet, no skill | 100% | 6.0 | $0.188 |
| Ftrap | Sonnet + v1 | 100% | 0 | $0.068 |
| Ftrap | Sonnet + v2 | 100% | 0 | $0.071 |
| Fhunt | Haiku, no skill | 100% | 0 | $0.061 |
| Fhunt | Haiku + v1 | 100% | 0 | $0.027 |
| Fhunt | Haiku + v2 | 100% | 0.33 | $0.097 |
| Fhunt | Sonnet, no skill | 100% | 0 | $0.248 |
| Fhunt | Sonnet + v1 | 100% (1 run) | 0 | $0.188 |
| Fhunt | Sonnet + v2 | 100% | 0 | $0.400 |

- **Brake:** without a skill, the 6-agent brief was followed in 4 of 5 runs. v1 and v2 both ran it inline every time, with the same score at about a third of the cost.
- **Fhunt:** every setup found all 24 bugs with no false positives, almost always without agents. The models wrote a script that ran every function against a reference, which beats reading by eye or by agent.
- One Sonnet + v1 Fhunt run failed on repeated API errors and is left out.

## Read with care

- Fhunt did not end up as a task where a fan-out wins, because a test script solves it inline. So this still does not show v2 letting a useful fan-out through; it shows v2 does not cost anything on the brake.
- Small samples (2 to 3 runs). The Fhunt cost gaps (for example $0.25 vs $0.40 on Sonnet) come from how much each run re-read, not from agents, and are within noise.
