# mistif

A Claude Code plugin marketplace with one plugin, `mistif`: a small set of workflow skills, a few commands, and some mods that watch cost and effort. Everything is invoked as `/mistif:<name>`.

## Install

In Claude Code:

```text
/plugin marketplace add mistif/mistif
/plugin install mistif@mistif
```

Update later with `/mistif:update`, or by hand with `/plugin marketplace update mistif`, then `/plugin update mistif@mistif`. The skills and commands work in any Claude Code that supports plugins. The mods (below) use Claude Code's mod API; if your build does not load them, the skills and commands still work.

## What is in it

**Skills** (they load by their description; you can also call them by name):

| Skill | Use it to |
|---|---|
| `mistif:mistif` | pick the next step of a software task (clarify, plan, build, review, ship, design, decide) and the cheapest way to do it; recommends which installed skill, plugin or command fits |
| `mistif:interview` | ask a few questions one at a time when a request does not say what to build, for whom, or what done means, then save a short brief |
| `mistif:build` | plan, write, test, repair, review or tidy code (machine-flavoured comments too), or check a framework's current docs |
| `mistif:test` | write or repair tests, prove they can fail, run them |
| `mistif:ship` | go/no-go before release, CI/CD, logging and alerts, retiring something, git workflow (never pushes or deploys without a yes) |
| `mistif:design` | build or restyle UI and interface text, phone layouts, usability |
| `mistif:decide` | stress-test a real decision with several lenses; ends GO, TEST FIRST or NO-GO plus the cheapest test |
| `mistif:research` | answer a question from the web with sources it re-opened and checked; says "not found" rather than guess; deep mode for in-depth rundowns |
| `mistif:prompt` | write one ready-to-paste prompt for a named AI tool |
| `mistif:lean-agents` | decide whether to spawn subagents at all, how to brief them, and print a cost estimate first (default: inline or one agent) |

**Commands:** `/mistif:spec`, `/mistif:plan`, `/mistif:code-simplify`, `/mistif:credits`, `/mistif:hud`, `/mistif:lean`, `/mistif:ask`, `/mistif:update`.

**Mods** (hooks that run inside Claude Code):

- **hud**: one band above the prompt with the lean level, effort, cost, tokens, context and limits, a settings card (`/mistif:hud`), and a dot that shows the handoff check is alive. When a fresh start would serve better (checked past 30% of context, after every compaction, and now and then in long chats) the band says why, with **Hand off here** (writes a brief, clears this chat and carries on from it) and **Not now**. Narrow panes get a boxed list instead of columns.
- **effort**: chooses the reasoning effort per prompt, offers a handoff when a chat gets long (it asks before it clears the chat), shows the prompt-cache countdown. A cut-down adaptation of Effortless (see Credits).
- **explain**: when you type a `/command`, a short plain-words note about what it does appears above the prompt.
- **agents-pane**: `/agents-pane` lists running subagents.
- **lean mode**: `/mistif:lean off|lite|full|ultra` adds a short section to the system prompt that asks for the smallest complete change, reuse before writing, and a short reply that says what was skipped. Off by default.
- **ask**: `/mistif:ask off|auto|on` (default auto). A local check, with no model call, on the first prompt of a session: if it asks to build something (also in Swedish, Spanish, German, French, Hebrew or Japanese), names no file, path, code, number or quoted text, and is under 60 words, one short rule is attached to that prompt telling Claude to ask before building; a short bug report with no error or steps ("login is weird") gets a rule to ask for them. Later prompts are checked for three narrow cases only: a rejection that does not say what to change ("hmm no, try again"), a vague bug report, and a vague new build that does not point back at the current work ("now add team collaboration", not "add a spinner while it loads"); each gets its own one-line rule. Later prompts are skipped when Claude's last reply ended on a question, so an answer such as "no" is not read as a rejection. A clear decision or interface first prompt instead gets one line asking Claude to load `mistif:decide` or `mistif:design` (a code review gets none: plain Claude does it as well, for less); a prompt that already names a slash command or skill is left alone (measured: Haiku and Sonnet asked first in 8 of 8 vague dialogues, at about +30% to +55% cost, and clear briefs got no questions). It exists because the benchmark showed skills changed the outcome only on vague requests; it costs more tokens when it fires, and it is silent for everything else. auto is off in headless runs; `MISTIF_ASK=on|off|auto` in the environment overrides the saved choice.
- **update**: `/mistif:update` refreshes the marketplace and updates mistif to the latest version (then restart Claude Code); `/mistif:update check` only says whether a newer version exists. It runs `claude plugin marketplace update` and `claude plugin update` for you, and prints those two commands if `claude` cannot be run. After an update it shows the new release's one-line summary; offline, it says to check the connection and try again.

**Usage: Lite.** A plugin option (`usage`, default `full`). With `lite`, one short line is added to the system prompt so the skills take their short path: inline or one agent, no peer review, short outputs.

### What the mods read, write and call

- **Effort** sends text to a small model (Haiku) in two ways. On every prompt you type (unless Auto is off: the ⏻ button in the hud, or `/mistif:hud auto`) it sends that prompt and a few recent messages so the judge can pick an effort. Separately, once the chat passes about 30% of its context it also checks whether a fresh chat would serve better, sending your first message, up to seven earlier messages (160 characters each), the tail of the last reply and your next message. Set the plugin option `contextCheck` to `off` (or use the Handoff card in the settings) and that check is never made.
- **Handoff**: a quick handoff on a chat whose cache has gone cold sends the whole chat (tool output shortened) to Haiku to write the summary. Choose a Full handoff with your own skill (the `handoffSkill` option) to avoid that; there is no other switch.
- **Explain** sends the name and description of a `/command` you type to Haiku to get a plain-words line.
- The settings card edits your Claude Code `settings.json` (plugin options only) and writes a backup next to it first.
- The router's which-tool step can show how often you used each skill. That reads your session files under `~/.claude/projects` and caches counts in `~/.claude/mistif-usage.json`. It is **off** unless you set the environment variable `MISTIF_USAGE=1`.
- Apart from those model calls, which go through your own Claude Code login, nothing is sent anywhere, and there is no telemetry.
- `/mistif:update` runs the normal plugin update commands when you type it; nothing runs on its own.

## What we measured

**Short version: on clear coding tasks mistif does not beat plain Claude. Since 1.0.37 it does beat it on design, decisions and vague requests, on tasks it was not tuned on, when the skill loads.** Read this before you decide to use it.

All tests were small blind runs (2 to 4 runs per cell; a gap under about 0.4 on a 1 to 5 score, or 25 points of pass rate, is noise). The reports are in [evals/](evals/README.md); raw runs are not included.

What the tests showed:

- **1.0.39, research (18 held-out questions, Haiku):** `mistif:research` against Anthropic's deep-research skill: short questions 100% vs 100% (base 99%), with 95% of facts backed by a cited page (base 88%) and the fewest dead links, at half the cost; in-depth rundowns 90% vs 90% (base 72%) at about 40% of the cost. Small samples, Haiku only. See [the research report](evals/runs/2026-11-15-research/REPORT.md).
- **1.0.40, research deep mode v2 (4 fresh in-depth questions, Haiku):** helpers that can search, a source map of every official record, a specifics pass and an independent check. 88% vs deep-research 89% (1.0.39: 73%, base 52%), with 2 dead links against 14, at $0.44 vs $0.30 per run. Short questions unchanged (100%). Small samples, Haiku only. See [the v2 report](evals/runs/2026-11-15-research-v2/REPORT.md).
- **1.0.41, research on Opus and an issue log (4 fresh in-depth questions):** helpers now run in the foreground, so headless runs cannot end before they report. On Opus: 99% vs deep-research 96% (1.0.40: 85%), no dead links, at $4.27 vs $3.62 per run. Deep mode writes `notes/issues.md` listing what could not be checked; that log showed two fallbacks Claude Code cannot use (web.archive.org, saved PDFs), now dropped. Haiku: 92% vs 89%. Small samples. See [the report](evals/runs/2026-11-20-research-opus/REPORT.md).
- **lean-agents when subagents are allowed (4 in-depth research questions):** both sides were told they may run subagents in parallel. With Sonnet, lean-agents cut agents from 2.0 to 0.75 per run with no loss in score (79% vs 75%), 12% cheaper and 26% faster; Haiku barely spawned either way. No run stalled waiting for a yes. Unguided subagents did not help on this task either, so it does not prove lean-agents never blocks a useful fan-out. See [the report](evals/runs/2026-11-27-lean-fanout/REPORT.md).
- **lean-agents v2 (a 6-agent fan-out trap and a 108-module bug hunt):** with no skill, the trap's 6-agent brief was followed in 4 of 5 runs; with v1 or v2, 0 agents every time, the same 100% score at about a third of the cost. On the bug hunt every setup found all 24 bugs, almost always inline, because a test script beat reading. See [the report](evals/runs/2026-12-02-lean-v2/REPORT.md).
- **interview v2 (6 personas, 8 dialogues per arm):** at most three questions, then one "here is what I will assume, which is wrong?" list. Missed facts fell from 2.25 to 1.00 of 5 on high-stakes requests (Sonnet) and from 2.50 to 1.12 on held-out personas (Haiku), at up to about 30% more cost per dialogue. Cheaper research variants were also tried and lost 6 to 9 points, so research is unchanged. See [the report](evals/runs/2026-12-10-three-x/REPORT.md).
- **Full bench, all 12 skills (1.0.43, 325 runs, Haiku and Sonnet):** clear wins on 3: interview 60 to 70 vs base 0 to 5, design 95 to 100 vs 84 to 85, and the vague-request router 40 to 73 vs 0. Research ties a popular rival at 1.1 to 1.5x its cost. On the other 8 skills the base model already scored 84 to 100, so the skill only added cost (0.8 to 1.9x). See [the report](evals/runs/2026-12-10-full-bench/REPORT.md).
- **1.0.37, held-out tasks (6 tasks, 5 runs each, no hint, Haiku):** base 83%, sharpened skills 90%, sharpened skills with first-prompt routing 95% of checks passed (fully solved 6, 13 and 21 of 30), at about the same cost per run. By skill, routing vs no routing: design 93 vs 85% (browser-measured), decisions 98 vs 92%, review 94 vs 92% (not shown). On easy coding tasks routing loaded nothing and changed nothing. Vague requests: base asked first 0 of 12 times; mistif 12 of 12, capturing about 3 to 4 of 5 key facts vs 0.2. Routing fired on 2 of 50 real first prompts and only checks the first prompt: routing later prompts was tried and dropped, because after a warm-up turn it scored the same as no routing (89% vs 88%) at +22% cost ([report](evals/runs/2026-11-11-midsession/REPORT.md)). Not tested on Sonnet. See [the round-2 report](evals/runs/2026-11-10-round2/REPORT.md).

- **Build, bug fix, review, tests (Haiku and Sonnet):** the public benchmark (324 runs) scored mistif 4.47 and plain Haiku 4.51, a tie. A difficulty ladder of 19 tasks, up to a 24-clause feature, 32 hidden mutants and a 14-defect review, found no level where mistif beat the base model: base Haiku and Sonnet already passed nearly everything. Loading a skill added about 12% (Haiku) to 32% (Sonnet) to the cost of a run.
- **Whole app, idea to ship (a good idea and two bad ones):** no measurable benefit at any stage. The idea-check skills (`decide`, `interview`) loaded in none of 18 mistif sessions, because the idea was presented as already decided. The obvious bad idea was flagged by every condition, plain Haiku included; the subtle one (a town marketplace with a 10% fee) was missed by all of them.
- **Where it did change the result:** a vague first request such as "build me an app". Plain Sonnet asked before building in 2 of 8 dialogues and mistif-Sonnet in 8 of 8, with a better brief; `/mistif:ask` extends this to Haiku (0 of 8 off, 8 of 8 on). It costs about 30% to 56% more when it fires. Decisions also scored higher (4.62 vs 4.12; one task, 4 runs). The design skill's phone pages had slightly larger text (15 px or more) in the whole-app test.
- **Where it was worse:** unprompted UI pages in the public benchmark (3.94 vs about 4.6 for the others; partly fixed in 1.0.31, not fully matched), and the design pages' small tap targets.
- **Earlier, easier tests (before 1.0.19):** skills vs no skills scored +0.33 (95% interval +0.16 to +0.50), mostly from fan-out, prompts and decisions, and mostly on Opus and Sonnet; Haiku's gain was not distinguishable from zero. Models do not load the skills on their own unless pointed at them.

What that means: on clear coding work, treat the skills as optional. The parts with evidence are the vague-request question and routing (`/mistif:ask`), design, and decisions; the mods (`/mistif:update`, the HUD, the effort mod) are tools, not quality boosters.

Not measured: very large or unverifiable work, long real projects, `lean-agents` on work where an unguided fan-out clearly wins, any model other than Haiku, Sonnet and Opus, or the mods' effect on cost over real use.

## Credits and licence

mistif is MIT-licensed, see [LICENSE](LICENSE). The hud and effort mods adapt **Effortless** by HeyCubit (MIT), and lean mode follows the structure and ideas of **ponytail** by Dietrich Gebert (MIT), reworded, and the decide skill by **Court of Claude** by Alex Chen (MIT). Who made what, under which licence, and what we changed is in [CREDITS.md](CREDITS.md) and [NOTICE.md](NOTICE.md), or run `/mistif:credits`. If you reuse parts of this repository, keep those files and the licence texts with it.

## Develop

Bump the plugin's `version` in `plugins/mistif/.claude-plugin/plugin.json` in every commit that changes the plugin; installed copies stay on their version until the string changes. Before a commit:

```bash
claude plugin validate . --strict
claude plugin validate plugins/mistif --strict
CLAUDE_CODE_ENABLE_FUNCTION_HOOKS=1 claude plugin test plugins/mistif
```
