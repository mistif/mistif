// Tests for ask-first (/mistif:ask): the detectors for every class, first and later prompts, headless, and the env override.
import { describe, expect, mock, test } from 'claude-code/testing'
import type { On } from 'claude-code'
import type { Engine } from 'claude-code/testing'
import { endsOnQuestion, ASK_BUG_TEXT, ASK_LATER_TEXT, ASK_REJECT_TEXT, ASK_TEXT, ROUTE_TEXT, isVagueBug, isVagueBuild, isVagueRejection, routeFor } from '../hooks/ask'

const base = { sections: [{ id: 'intro', text: 'x', scope: 'shared' as const }] }

function engine(on: On, env: Record<string, string> = {}) {
  const store = new Map<string, unknown>()
  on('store.get', (_$, e) => ({ value: store.get(e.key) }) as never)
  on('store.set', (_$, e) => { store.set(e.key, e.value); return { value: undefined } as never })
  mock.clock(on)
  mock.env(on, { HOME: '/home/user', ...env })
  on('session.usage', () => ({ value: { cost: { usd: 1 }, context: { percent: 10 }, rateLimits: [] } }) as never)
  on('fs.read', () => ({ value: '' }) as never)
  on('fs.write', () => ({ value: undefined }) as never)
  on('session.start', (_$, e) => ({ cwd: e.cwd }) as never)
  on('prompt.compose', () => base)
  on('turn.complete', (_$, e) => ({ text: e.answer }))
  on('prompt.submit', (_$, e) => ({ text: e.text, context: e.context }))
  on('model.complete', () => ({ value: '{}' }) as never)
  on('ui.status', () => ({ value: undefined }))
  on('session.messages', () => ({ value: [] }) as never)
  on('session.model', () => ({ value: 'claude-haiku-5-5' }))
  on('command.list', () => ({ value: [{ name: 'model' }, { name: 'effort' }] as never }))
  return store
}
const start = ($: Engine, isInteractive = true) => $.session.start({ cwd: '.', surface: isInteractive ? 'terminal' : null, isInteractive } as never)
const ask = ($: Engine, args: string) => $.command.run({ command: 'ask', args })
const say = async ($: Engine, text: string) => ((await $.prompt.submit({ text, wait: false, origin: { kind: 'composer' } } as never)) as { context?: string[] }).context ?? []

describe('detector', () => {
  test('vague build requests fire', () => {
    for (const t of ['build me a habit tracker', 'I want a small site for my bakery', 'make a bot that tells me about deals', 'Can you create a recipe app for me?', 'Set up a blog.'])
      expect(isVagueBuild(t), t).toBe(true)
  })
  test('a full spec naming files, paths, code or identifiers does not', () => {
    for (const t of ['write a script `sync.py` that copies src/a to dist/a', 'create utils/date.ts exporting formatDate(d)', 'add a get_user_by_id function in db.py', 'build a CLI: ```python\nimport sys\n```'])
      expect(isVagueBuild(t), t).toBe(false)
  })
  test('a long request does not', () => {
    expect(isVagueBuild(`build me an app ${'with many words '.repeat(25)}`)).toBe(false)
  })
  test('questions, explanations, fixes and reviews do not', () => {
    for (const t of ['how does a hash map work?', 'explain what a closure is', 'fix the login bug', 'review my pull request', 'what is the best way to build a website?', 'refactor this to be shorter'])
      expect(isVagueBuild(t), t).toBe(false)
  })
  test('other build verbs, polite forms and other languages fire', () => {
    for (const t of [
      'add a dashboard to the app', 'integrate stripe', 'add push notifications', 'improve our deployment process',
      'would you be able to add some analytics?', 'Would you mind taking a look at my app and making it better?',
      'bygg en hemsida åt mig', 'Mach die App schneller.', 'אני רוצה לבנות אתר', 'ok now add a feature for team collaboration',
    ]) expect(isVagueBuild(t), t).toBe(true)
  })
  test('small code units, digits, quotes, dotfiles, flags and concrete edits do not', () => {
    for (const t of [
      'write a python function that returns the nth fibonacci number iteratively',
      'create a .gitignore for a python project with venv, __pycache__ and .env',
      'write a regex that matches US phone numbers like (555) 123-4567',
      'make the logo bigger lol', 'write a commit message for the staged changes',
      'add a README section explaining how to run the tests with docker compose run --rm test',
      'make the button say "Buy now"',
    ]) expect(isVagueBuild(t), t).toBe(false)
  })
  test('vague bug reports fire; a fix request or one with the error does not', () => {
    for (const t of ['it doesn\'t work', 'login is weird', 'the app keeps crashing', 'something is off with checkout', 'det funkar inte'])
      expect(isVagueBug(t), t).toBe(true)
    for (const t of ['fix the login bug', 'login fails with error 401', 'it doesn\'t work: TypeError x is undefined', 'it returns null instead of the user'])
      expect(isVagueBug(t), t).toBe(false)
  })
  test('vague rejections fire; one that says what to change does not', () => {
    for (const t of ['hmm no, try again', 'I don\'t like it', 'I don\'t like it, it\'s ugly', 'I don’t like it', 'nope', 'not quite'])
      expect(isVagueRejection(t), t).toBe(true)
    for (const t of ['no, use red instead', 'not quite, make it wider', 'I don\'t like the "Buy" label', 'looks good, ship it', 'try again with 3 columns'])
      expect(isVagueRejection(t), t).toBe(false)
  })
})

describe('route', () => {
  test('clear jobs route to one skill', () => {
    const cases: [string, string][] = [
      ['Should we go ahead with the plan in docs/PLAN.md? Give a verdict.', 'decide'],
      ['is this a good idea: moving billing to a new vendor', 'decide'],
      ['Restyle the checkout page in index.html so it works on phones', 'design'],
      ['our dashboard is unusable on mobile, make it accessible', 'design'],
    ]
    for (const [t, want] of cases) expect(routeFor(t), t).toBe(want)
  })
  test('other work does not route', () => {
    for (const t of [
      'Review the latest commit (`git show HEAD`); list the real problems.', 'can you do a security review of this PR',
      'if i commit right now will anything be wrong, can u check', 'look at my checkout file and tell me any bugs',
      'review this PR: should we keep the cache or drop it?',
      'Add `Inventory.available(sku)` to store/inventory.py', 'fix the failing test in tests/test_pricing.py', 'write tests for durations.py',
      'We want to release version 2.1.0 today. Do a go/no-go release check.', 'implement cron.py as described in docs/CRON.md',
      'fix the login form validation bug in auth.py', 'what does this function do?', 'explain the cache layer',
    ]) expect(routeFor(t), t).toBe(null)
  })
  test('the informal ways people ask', () => {
    const cases: [string, string][] = [
      ['the shop ui looks very cheap, clean it up', 'design'],
      ['fix the spacing in the header, there is a big gap on the right', 'design'],
      ['no offense it looks bad, make it more polished', 'design'],
      ['should we use postgres or sqlite for this?', 'decide'],
      ['is it even worth doing recurring orders', 'decide'],
    ]
    for (const [t, want] of cases) expect(routeFor(t), t).toBe(want)
  })
  test('casual questions, checks, picked tools and links do not route', () => {
    for (const t of [
      'should i restart claude code?', 'okay great so should we push to netlify', 'should we write it into the config file?',
      'make sure the site runs well after the deploy', 'check if it worked', 'looks good, ship it', 'it looks great',
      'can u do a /code-review of the diff', 'use /mistif:design on the landing page', 'install frontend-design for me',
      'https://example.com/page/design/ui/make-it-look-clean',
    ]) expect(routeFor(t), t).toBe(null)
  })
  test('a clear review first prompt gets no route line (no review skill), headless with MISTIF_ASK=on', async ($, on) => {
    engine(on, { MISTIF_ASK: 'on' })
    await start($, false)
    expect(await say($, 'Review the latest commit in this repository (`git show HEAD`) and list the real problems.')).toEqual([])
  })
  test('a vague build gets the ask rule, not a route', async ($, on) => {
    engine(on, { MISTIF_ASK: 'on' })
    await start($, false)
    expect(await say($, 'build me a landing page for my bakery')).toEqual([ASK_TEXT])
  })
  test('only the first prompt routes; later ones add nothing', async ($, on) => {
    engine(on)
    await start($)
    expect(await say($, 'what does this repo do?')).toEqual([])
    expect(await say($, 'the settings page looks cluttered, clean it up')).toEqual([])
    await start($)
    expect(await say($, 'fix the spacing in the header')).toEqual([ROUTE_TEXT.design])
  })
  test('routing is off with ask-first off', async ($, on) => {
    engine(on, { MISTIF_ASK: 'off' })
    await start($)
    expect(await say($, 'the settings page looks cluttered, clean it up')).toEqual([])
  })
})

describe('ask-first in a session', () => {
  test('auto fires on a vague first prompt for a person: one short block of context', async ($, on) => {
    engine(on)
    await start($)
    expect(await say($, 'build me a habit tracker')).toEqual([ASK_TEXT])
    expect(ASK_TEXT.split(/\s+/).length).toBeLessThan(60)
    expect((await ask($, '')).text).toContain('auto')
  })
  test('a clear first prompt adds nothing; a vague new build later gets the later text', async ($, on) => {
    engine(on)
    await start($)
    expect(await say($, 'what does this repo do?')).toEqual([])
    expect(await say($, 'build me a habit tracker')).toEqual([ASK_LATER_TEXT])
    await start($)
    expect(await say($, 'write `sync.py` that copies a to b')).toEqual([])
  })
  test('a vague bug report as the first prompt gets the bug text', async ($, on) => {
    engine(on)
    await start($)
    expect(await say($, 'login is weird')).toEqual([ASK_BUG_TEXT])
  })
  test('later prompts: a vague rejection gets the rejection text; a follow-up that points back adds nothing', async ($, on) => {
    engine(on)
    await start($)
    expect(await say($, 'build me a habit tracker')).toEqual([ASK_TEXT])
    expect(await say($, 'hmm no, try again')).toEqual([ASK_REJECT_TEXT])
    expect(await say($, 'can you add a loading spinner while it fetches')).toEqual([])
    expect(await say($, 'it doesn\'t work')).toEqual([ASK_BUG_TEXT])
    expect(await say($, 'ok now add a feature for team collaboration')).toEqual([ASK_LATER_TEXT])
  })
  test('an answer to a question from Claude is not read as a rejection or a new build', async ($, on) => {
    engine(on)
    await start($)
    const reply = async (answer: string) => $.turn.complete({ turnId: 't', answer, durationMs: 1, isAborted: false, reason: 'answer' } as never)
    expect(await say($, 'build me a habit tracker')).toEqual([ASK_TEXT])
    await reply('Who is it for?')
    expect(await say($, 'no')).toEqual([])
    await reply('Got it.\n\nDo you need a login?')
    expect(await say($, 'I need a cart and checkout')).toEqual([])
    await reply('Here is the tracker. It saves to local storage.')
    expect(await say($, 'hmm no, try again')).toEqual([ASK_REJECT_TEXT])
  })
  test('a reply ends on a question when its last paragraph asks one', () => {
    expect(endsOnQuestion('Plan below.\n\nShould I start?')).toBe(true)
    expect(endsOnQuestion('Did it work? Yes.\n\nDone, tests pass.')).toBe(false)
  })
  test('later prompts are quiet headless under auto, and when ask-first is off', async ($, on) => {
    engine(on)
    await start($, false)
    expect(await say($, 'what does this repo do?')).toEqual([])
    expect(await say($, 'hmm no, try again')).toEqual([])
    await ask($, 'off')
    await start($)
    expect(await say($, 'what does this repo do?')).toEqual([])
    expect(await say($, 'hmm no, try again')).toEqual([])
  })
  test('auto stays off headless; on does not; off takes it away; the level is kept', async ($, on) => {
    const store = engine(on)
    await start($, false)
    expect(await say($, 'build me a habit tracker')).toEqual([])
    await ask($, 'on')
    expect(store.get('askLevel')).toBe('on')
    await start($, false)
    expect(await say($, 'build me a habit tracker')).toEqual([ASK_TEXT])
    await ask($, 'off')
    await start($)
    expect(await say($, 'build me a habit tracker')).toEqual([])
    expect((await ask($, 'turbo')).text).toContain('Unknown level')
    expect((await ask($, '')).text).toContain('off')
  })
  test('MISTIF_ASK=on works headless', async ($, on) => {
    engine(on, { MISTIF_ASK: 'on' })
    await start($, false)
    expect(await say($, 'build me a habit tracker')).toEqual([ASK_TEXT])
  })
  test('MISTIF_ASK=off wins over a stored on', async ($, on) => {
    const store = engine(on, { MISTIF_ASK: 'off' })
    store.set('askLevel', 'on')
    await start($)
    expect(await say($, 'build me a habit tracker')).toEqual([])
  })
})
