import { atom, read, update } from 'claude-code'

// Ask-first: a local check (no model call) on each prompt. If the first prompt asks to build something and names no
// file, path, code or identifier, in under 60 words, one short rule is attached to that prompt for the model: ask before building.
// A short bug report with no error or steps gets a rule to ask for them. Later prompts are checked for three narrow cases:
// a vague rejection ("hmm no, try again"), a vague bug report, and a vague new build that does not point back at the work.
// It exists because the benchmark showed skills changed the outcome only on vague requests, and Haiku asks only when the
// rule is put in front of it directly. Levels: off, auto (default; a person at the prompt), on (also headless). The
// environment variable MISTIF_ASK=on|off|auto overrides the saved level, so an eval can pick one.
export const ASK_LEVELS = ['off', 'auto', 'on'] as const
export type AskLevel = (typeof ASK_LEVELS)[number]
// asked: Claude's last reply ended on a question, so the next prompt is an answer, not a new request.
export type AskRun = { interactive: boolean; prompts: number; asked?: boolean }
const FRESH: AskRun = { interactive: true, prompts: 0, asked: false }

const askLevel = atom({ plugin: 'mistif', key: 'askLevel' } as const, 'auto' as AskLevel)
const askRun = atom({ plugin: 'mistif', key: 'askRun' } as const, FRESH as AskRun)

export const MAX_WORDS = 60
export const ASK_TEXT =
  'The first request does not say what to build, for whom, or what done means. Ask the person one question at a time (five at most), then give a one-paragraph brief and a "done means" list. Write no code before that. Use mistif:interview if you can.'
export const ASK_LATER_TEXT = ASK_TEXT.replace('The first request', 'This request')
export const ASK_BUG_TEXT =
  'The person reports a problem without the error, steps or expected result. Check the repo and logs first; if the cause is not clear, ask one question for the exact error and what they expected.'
export const ASK_REJECT_TEXT =
  'The person rejected the last result without saying what to change. Ask one short question about what is wrong, with your best guess, then change only that.'

const BUILD = /\b(build|make|create|write|set up|setup|develop|design|code|generate|put together|whip up|spin up|come up with|add|integrate|implement|improve|redesign|architect|automate|deliver)\b/i
const WANT = /\b(i|we)\s*(?:want|need|would like|'d like|d like|am looking for|'m looking for)\b/i
// "Make it better / faster / production-ready": a build request with no target.
const IMPROVE = /\bmak(?:e|ing) (?:it|this|the \w+|my \w+) (?:better|faster|nicer|cleaner|prettier|production[- ]ready|more \w+)\b/i
// Build requests in other languages. No \b: it fails next to non-ASCII letters.
const BUILD_INTL = /(?:^|[\s,.!?])(bygg|gör|skapa|jag vill ha|haz|hazme|crea|créame|necesito|quiero|bau|baue|mach|erstelle|ich will|ich brauche|fais|crée|je veux|j'ai besoin)(?=[\s,.!?]|$)|תבנה|בנה לי|צור לי|אני רוצה|אני צריך|作って|作りたい|してほしい|欲しい/i
const NOT_BUILD = /\b(fix|debug|refactor|review|explain|summari[sz]e|translate|rename|delete|remove|upgrade|migrate|deploy|install|error|exception|traceback|stack trace)\b/i
const QUESTION = /^(?:what|why|how|where|when|who|which|is|are|does|do|did|should|could|would|can)\b(?!.*\b(?:you|u)\b.*\b(?:build|make|making|create|write|set up|setup|develop|generate|add|integrate|implement|improve)\b)/i
// A file, path, extension, backticks, a code fence, an identifier (camelCase, snake_case, dotted name), a digit, quoted text,
// a dotfile or a long command-line flag. Case-sensitive on purpose: the camelCase branch needs it.
const NAMED = /`|\/\/|[\w.-]+[\/][\w.-]+|\b\w+\.(?:[a-z]{1,5})\b(?<!\be\.g)(?<!\bi\.e)|\b[a-z]+[A-Z]\w*|\b[a-z0-9]+_[a-z0-9_]+\b|\b[A-Z][a-z]+[A-Z]\w*|\b[\w-]+\(\)|\d|"[^"]{2,}"|“[^”]{2,}”|‘[^’]{2,}’|(?<!\w)'[^']{2,}'(?!\w)|(?:^|\s)(?:\.[a-z][\w-]+|--[a-z][\w-]+)/
// A small self-contained code unit described in a full clause ("a function that returns ...") is specific enough.
const SMALL_UNIT = /\b(function|regex|query|script|class|method|test|endpoint|route|component|hook|flag|workflow|alias|one-liner|cron job)\b\s+(?:that|which|to|for|with)\b/i
// Concrete edits a build verb also covers: a size change to a named thing, or text written from the repo's own state.
const CONCRETE = /\bmak(?:e|ing) (?:the|this|that|my|our) [\w-]+(?: [\w-]+)? (?:bigger|smaller|larger|wider|narrower|taller|shorter|thicker|thinner|bolder)\b|\b(?:commit message|pr description|pull request description|changelog entry|release notes)\b|\b(?:staged|unstaged|uncommitted) changes\b/i
// A vague bug report: it says something is wrong but gives no error, steps or expected result.
const BUG = /\b(?:doesn['’]?t|does not|isn['’]?t|is not|not|won['’]?t|still not) (?:work|working|load|loading|run|running)\b|\bbroken\b|\b(?:is|are|seems?|looks?) (?:weird|wrong|off|slow|buggy|janky|laggy)\b|\bsomething(?:['’]s| is) (?:wrong|off|broken)\b|\b(?:keeps?|still) (?:failing|crashing|breaking)\b|funkar inte|fungerar inte|funktioniert nicht|no funciona|ne marche pas/i
const BUG_DETAIL = /\b(error|exception|traceback|expected|got|returns?|status|line \d|stack)\b|:\s*\S/i
// A rejection of the last result that does not say what to change.
const REJECT = /^(?:no\b|nope\b|nah\b|hmm+\b|meh\b|ugh\b|wrong\b|not (?:quite|right|it|what)|this (?:is ?n['’]?t|is not)|that['’]?s not|i don['’]?t like|try again|redo\b|still (?:off|wrong|not right))/i
const INSTRUCTION = /\b(use|change|instead|should|rename|move|make (?:it|the|them)|set|add|remove|revert|undo|keep|swap|put|to \d)\b/i
// A later prompt that points back at the work in hand is a follow-up, not a new vague task.
const POINTS_BACK = /\b(it|this|that|these|those|them|the same|there|here)\b/i

// Framework names that look like a file name.
const FRAMEWORK = /\b(?:next|node|vue|nuxt|three|express|d3|p5|alpine|ember|backbone|socket|chart|react|angular)\.(?:js|io)\b/gi
const words = (s: string) => s.trim().split(/\s+/).filter(Boolean).length
const names = (t: string) => NAMED.test(t.replace(FRAMEWORK, ''))

/** Whether a prompt is a short build request that names nothing concrete. A plain function; tests call it directly. */
export function isVagueBuild(text: string): boolean {
  const t = text.trim()
  if (t === '' || words(t) >= MAX_WORDS || names(t) || NOT_BUILD.test(t)) return false
  if (QUESTION.test(t) || CONCRETE.test(t) || (SMALL_UNIT.test(t) && words(t) >= 10)) return false
  return BUILD.test(t) || WANT.test(t) || IMPROVE.test(t) || BUILD_INTL.test(t)
}

/** Whether a prompt is a short bug report with no error, steps or expected result ("it doesn't work", "login is weird"). */
export function isVagueBug(text: string): boolean {
  const t = text.trim()
  return t !== '' && words(t) <= 14 && !names(t) && !BUG_DETAIL.test(t) && BUG.test(t)
}

/** Whether a prompt rejects the last result without saying what to change ("hmm no, try again", "I don't like it"). */
export function isVagueRejection(text: string): boolean {
  const t = text.trim()
  return t !== '' && words(t) <= 12 && !names(t) && !INSTRUCTION.test(t) && REJECT.test(t)
}

// Routing: the benchmark showed the design and decide skills raise scores when loaded but are almost never loaded
// unprompted. A code review loads nothing: plain Claude matched the old review skill at lower cost (evals/runs/2026-12-14-2x-bar);
// it is still matched first, so a review that mentions a choice is not sent to decide. When the first prompt is clearly one of those jobs, one line asks the model to load that skill. Build, test
// and ship are left alone: loading them showed no gain worth the cost. Later prompts are not routed: once the model has
// read the repository, loading the skill showed no gain (evals/runs/2026-11-11-midsession).
export type Route = 'design' | 'decide'
const REVIEW = /\b(?:review|audit|look over|go over|check)\b[^.?!]{0,60}\b(?:commit|diff|pr|pull request|change|changes|branch|patch|code)\b|\b(?:code|security) review\b|\b(?:wrong|break|broken)\b[^.?!]{0,40}\bcheck\b|\b(?:check|look at|look over|go over|read through)\b[^.?!]{0,80}\b(?:issues|bugs|problems|wrong|bloat|vulnerabilit(?:y|ies))\b/i
const NOT_REVIEW = /\b(?:check|see) (?:if|whether|that) (?:it|this|that|they|everything) (?:worked|works|ran|runs|deployed|is (?:live|up|running))\b|\blive trading\b/i
const RELEASE = /\b(?:release|ship|deploy|publish|tag|push)\b/i
const DECIDE = /\b(?:go ahead with|worth (?:it|doing|the)|is (?:it|this|that) (?:even |really )?worth|weigh (?:up|it)|stress[- ]test|sanity[- ]check|pros and cons|trade-?offs?|is (?:this|it) a good idea|better or worse|go\/no-go|go or no-go)\b|\bshould (?:we|i)\b[^.?!]{1,60}\bor\b(?! not\b)/i
// Interface work: a UI thing plus a build or restyle verb, or a complaint or goal about how something looks.
const UI_THING = /\b(?:page|pages|website|site|landing|ui|uis|ux|gui|guis|hud|interface|layout|screen|dashboard|form|frontend|front[- ]end|css|html|styles?|styling|component|navbar|nav bar|top bar|header|footer|spacing|padding|font|fonts|colou?rs?|theme)\b/i
const UI_VERB = /\b(?:build|make(?! sure)|create|design|redesign|restyle|style|polish|clean(?:er)? (?:it |this |them )?up|make over|lay out|rework|redo|tidy|usable|accessible|unusable|hard to use|readable)\b/i
const LOOKS = /\b(?:looks?|looking)\s+(?:(?:very|so|kinda|really|super|too|more|less|much|a bit|pretty|straight)\s+)*(?:bad|cheap|ugly|off|weird|wrong|generic|cluttered|messy|plain|boring|bland|dated|outdated|amateur|poorly|unprofessional|ai slop|slop|clean|cleaner|polished|sleek|modern|professional|fancy|pretty|nicer)\b|\bmake (?:it|this|them|the \w+) (?:look|more clean|cleaner|prettier|sleeker|nicer|more modern|more polished)\b/i
// Small visual parts that a plain edit verb is enough for ("fix the spacing", "remove the top bar").
const STYLE_THING = /\b(?:spacing|padding|margins?|font|fonts|colou?rs?|theme|css|styling|layout|navbar|nav bar|top bar|header|footer|gui|guis|ui|uis)\b/i
const EDIT_VERB = /\b(?:fix|change|update|adjust|move|remove|resize|shrink|enlarge|bigger|smaller|tweak|improve|work on)\b/i
const URL = /https?:\/\/\S+/g
export const ROUTE_TEXT: Record<Route, string> = {
  design: 'This first request is interface work. Load the mistif:design skill before you start and follow it.',
  decide: 'This first request asks for a judgement on a plan or choice. Load the mistif:decide skill before you start and follow it.',
}

// A prompt that already names a slash command or skill has picked its own tool.
const PICKED = /(?:^|\s)\/[a-z][\w-]*(?::[\w-]+)?\b|\bmistif:[a-z-]+|\b(?:design|review|decide)[- ]skill\b|\bfrontend-design\b/i

/** Which skill a first prompt should load, or null. A review loads none and wins over decide; a release check is not a decision. */
export function routeFor(text: string): Route | null {
  const t = text.trim()
  if (t === '' || words(t) >= 400 || PICKED.test(t)) return null
  const u = t.replace(URL, ' ')
  if (REVIEW.test(u) && !NOT_REVIEW.test(u)) return null
  if (DECIDE.test(u) && !RELEASE.test(u)) return 'decide'
  if ((UI_THING.test(u) && UI_VERB.test(u)) || (STYLE_THING.test(u) && EDIT_VERB.test(u)) || LOOKS.test(u)) return 'design'
  return null
}

const asLevel = (v: unknown): AskLevel | undefined => (ASK_LEVELS.includes(v as AskLevel) ? (v as AskLevel) : undefined)

export async function askSessionStart($: any, e: any, next: any) {
  const stored = await $.store.get('askLevel').catch(() => null)
  const forced = await $.env.get('MISTIF_ASK').catch(() => null)
  const level = asLevel(String(forced ?? '').trim().toLowerCase()) ?? asLevel(stored) ?? 'auto'
  await Promise.all([update($, askLevel, () => level), update($, askRun, () => ({ ...FRESH, interactive: e.isInteractive !== false }))])
  return next(e)
}

/** The rule for a prompt, or null. First prompt: a vague build, then a vague bug, then a route. Later prompts: a vague
 * rejection, a vague bug, or a vague build that does not point back at the work; they are not routed. */
export function askTextFor(text: string, first: boolean): string | null {
  if (first) {
    if (isVagueBuild(text)) return ASK_TEXT
    if (isVagueBug(text)) return ASK_BUG_TEXT
    const route = routeFor(text)
    return route ? ROUTE_TEXT[route] : null
  }
  if (isVagueRejection(text)) return ASK_REJECT_TEXT
  if (isVagueBug(text)) return ASK_BUG_TEXT
  return isVagueBuild(text) && !POINTS_BACK.test(text) ? ASK_LATER_TEXT : null
}

// Who typed a later prompt: a person (or an SDK caller), not a task notice or other machine-sent turn.
const BY_PERSON = ['composer', 'bridge', 'sdk']

/** Checks each prompt (a slash command is not one). When it fires, the rule goes down with the prompt as one context
 * block: the model sees it, the person does not, and it works headless, where the system prompt is built before the prompt exists. */
export async function askPromptSubmit($: any, e: any, next: any) {
  if (e.command) return next(e)
  const [level, run] = await Promise.all([read($, askLevel), read($, askRun)])
  const first = run.prompts === 0
  const byPerson = !e.origin || BY_PERSON.includes(e.origin.kind)
  const applies = (level === 'on' || (level === 'auto' && run.interactive)) && (first || (byPerson && !run.asked))
  const add = applies ? askTextFor(String(e.text ?? ''), first) : null
  if (first) await update($, askRun, (r: AskRun) => ({ ...r, prompts: 1 }))
  return next(add ? { ...e, context: [...(e.context ?? []), add] } : e)
}

/** Whether a reply ends on a question: its last paragraph has a question mark. */
export function endsOnQuestion(answer: string): boolean {
  return (answer.trim().split(/\n\s*\n/).pop() ?? '').includes('?')
}

/** Notes whether Claude's last main reply asked something: a "no" or "I need a cart" after it is an answer, not a rejection or a new build. */
export async function askTurnComplete($: any, e: any, next: any) {
  if (!e.agentId && e.reason === 'answer') {
    const asked = endsOnQuestion(String(e.answer ?? ''))
    await update($, askRun, (r: AskRun) => ({ ...r, asked }))
  }
  return next(e)
}

/** /mistif:ask [off|auto|on]. No argument says where it stands. */
export async function askCommand($: any, e: any, next: any) {
  if (!['ask', 'mistif:ask'].includes(e.command)) return next(e)
  const arg = e.args.trim().toLowerCase()
  if (arg === '') return { text: `Ask-first is ${await read($, askLevel)}. Use /mistif:ask off|auto|on. auto: only with a person at the prompt; on: always. It also routes a clear decision or interface first prompt to its skill, and on later prompts asks on a vague rejection, bug report or new build.` }
  const level = asLevel(arg)
  if (!level) return { text: `Unknown level "${arg}". Use off, auto or on.` }
  await Promise.all([update($, askLevel, () => level), $.store.set('askLevel', level)])
  const forced = asLevel(String((await $.env.get('MISTIF_ASK').catch(() => null)) ?? '').trim().toLowerCase())
  return { text: `Ask-first ${level}: applies to vague first prompts and skill routing, and to vague rejections, bug reports and new builds later on.${forced ? ` MISTIF_ASK=${forced} is set and wins.` : ''}` }
}
