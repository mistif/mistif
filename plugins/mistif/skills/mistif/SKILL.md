---
name: mistif
description: "Entry point at the start of software work: picks the next step (clarify, plan, build, review, ship, design, decide). Not for one-liners."
---

# mistif

**Vague request** (it does not say what to build, for whom, or what done means)? Load `mistif:interview` first and build nothing until its brief is approved.

A signpost. Read the request, name the situation, hand over to one skill, and keep the spend visible. Do not narrate this; one or two lines, then go.

## 1. What is the situation?

| If the request is... | Go to |
|---|---|
| vague or a loose idea | `mistif:interview` |
| a spec or written quality bar wanted | `mistif:interview` (spec, quality bar) |
| clear but large, or spans several files | `mistif:build` (plan mode) |
| clear and small, or a plan exists | `mistif:build` (build mode) |
| tests to write or repair, a bug to reproduce as a test, flaky or slow tests | `mistif:test` |
| a bug or an unexpected result | `mistif:build` (fix mode), or `superpowers:systematic-debugging` if it is already running |
| "is this good / safe / fast" about existing code, or a change to review | `mistif:build` (fix mode, review: change nothing until asked) |
| a second opinion on a choice | `mistif:decide` |
| a UI to check in a browser | `mistif:design` |
| about to release, merge or deploy; CI, logging, retiring something, git, decision records | `mistif:ship` |
| how something looks, reads or feels, or building UI components | `mistif:design` |
| a choice with real stakes between options | `mistif:decide`, only if asked |
| a question to answer from the web, with sources | `mistif:research` |
| writing a prompt for another AI tool | `mistif:prompt` |
| "which tool should I use" | answer it here (section 5) |

If none fits, say so and carry on without a skill. If two fit, pick the one that comes first in the workflow and mention the other once.

## 2. How big is it?

Size the work before spending on it.

- **Trivial** (one file, one obvious change): just do it. No skill, no plan.
- **A bug is not trivial by size.** Even a one-line fix loads `mistif:build` (fix mode): a reported symptom often has several causes, and that mode checks the rest of the path against its written rules.
- **Small** (a few files, clear outcome): build, test, commit.
- **Large or unclear**: clarify first, then plan, then build in small steps. Do not start building until you can state the outcome in a sentence.

## 3. Spend line

**Lite.** If the system prompt says "Lite usage", that is the budget for every skill: inline or at most one agent, no peer-review round, short outputs, no fan-out unless asked. Say it in the spend line, read a skill's main file only (a reference only when stuck), and skip stages a skill marks optional.

Before work that spawns agents, runs a long search or loads several large skills, say one line: what you will use and roughly what it costs. For agents, follow `mistif:lean-agents`: inline first, one agent next, more only with a reason and a yes.

Load only the skill you are about to use. Several skills in one turn is a sign you are still unsure what the task is.

## 4. Order of preference

1. What the person said in this conversation.
2. The project's own instructions and tooling (CLAUDE.md, its test and lint commands).
3. A mistif skill.
4. Your own habits.

Hand over and do the work. After build, review or ship work, report what changed and what you did not check; a first-turn question needs no such footer.

## 5. Which tool

When asked which skill, plugin or command fits, or how to approach something:

1. State the goal in one line, from the conversation: what they are trying to do and what they have tried.
2. Run `python "<this skill's base directory>/../../hooks/explain.py" --menu "<that line>"` (`python3` if `python` is not found). It prints a curated list, each entry with a "use it when" line (and how often they used it, only with `MISTIF_USAGE=1`), then other installed skills matching the words. `[OFF here: enable "plugin@marketplace"]` marks a plugin switched off in this project.
3. Pick one, at most two, by meaning, not word overlap. Use past usage only to break a tie. If nothing fits, say so; never invent a skill. Before you settle, check in one command what can override a skill's one-line description: the shortlisted skills' own SKILL.md and references (a "does not apply" or deprecation note), and the project's CHANGELOG, docs and package.json scripts (a renamed or merged skill, a tie-break rule, a script that already does the job). A project script or written rule beats a skill.
4. Answer in three or four sentences: the pick, why it fits now, and the close alternative passed over and why. If the pick is off here, give the one fix (`"<plugin>@<marketplace>": true` under `enabledPlugins` in `.claude/settings.json`, then restart) and offer to do it. Then get on with the work.
