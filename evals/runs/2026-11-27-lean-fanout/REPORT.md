# lean-agents when subagents are allowed (2026-11-27)

Earlier tests only covered tasks where spawning agents was a mistake (fan-out traps). There, lean-agents raised the score and halved the tokens. This test asks the opposite question: does lean-agents hold the model back on work where subagents are invited and could help?

## Setup

- **Task:** the 4 fresh in-depth research questions from [the research v2 report](../2026-11-15-research-v2/REPORT.md) (40 key facts), with WebSearch and WebFetch. Parallel helpers are known to help on these: a structured helper team took `mistif:research` from 73% to 88%.
- **Both setups get the same line:** "You may run subagents (the Agent tool) in parallel if that helps."
- **With lean-agents:** the `lean-agents` skill alone (1.0.42 text, without the rest of mistif), plus "Use the lean-agents skill before deciding on subagents."
- One `claude -p` run per question in a fresh folder, on the Claude subscription, scored by facts with no AI judge.
- Runs: Haiku 3 per question, Sonnet 2 per question.

## Results

| Setup | Runs | Score | Agents per run | Facts backed | Dead links | Cost per run | Time |
|---|---|---|---|---|---|---|---|
| Haiku, normal | 12 | 48% | 0.08 | 42/57 | 6/63 | $0.022 | 35 s |
| Haiku + lean-agents | 12 | 55% | 0 | 54/66 | 5/95 | $0.030 | 35 s |
| Sonnet, normal | 8 | 75% | 2.0 | 57/60 | 6/63 | $0.593 | 207 s |
| **Sonnet + lean-agents** | 8 | **79%** | **0.75** | 57/63 | 4/61 | **$0.519** | **153 s** |

- **Sonnet:** lean-agents cut agents by about 60% (from 16 to 6 across 8 runs). The score did not fall (79% vs 75%, within noise), and runs were 12% cheaper and 26% faster.
- **Haiku:** it barely used subagents either way (1 agent in 12 runs without the skill), so there was nothing to hold back.
- **No stalls:** the skill says to wait for a yes before starting more than 2 agents, but no run stopped to ask. Headless runs were not blocked.

## Read with care

- On this task, unguided subagents did not help: Sonnet with 2 agents did no better than with fewer. So this shows that lean-agents costs nothing when agents are optional. It does not prove that lean-agents never blocks a fan-out that really helps.
- The gain seen in `mistif:research` came from a structured team (coverage plan, source map, full briefs, an independent checker), not from simply having more agents. Work like that needs a skill that sets up the team, and that skill's go-ahead overrides the lean-agents default.
- Small samples: 8 to 12 runs per setup. A gap of a few points is noise.
- These 4 questions were also used to tune `mistif:research`, but that does not affect this comparison: neither setup used it.
