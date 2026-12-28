import { atom, read } from 'claude-code'

import { effortCommand, handOffHere, handoffCheckOn, snoozeHandoff } from './effort'
import { LEAN_LEVELS, currentLean, setLean } from './lean'
import { pluginKey, settingsFile, writeSettings } from './settings'

// Look adapted from Effortless (MIT, HeyCubit): a dark rounded panel, ember colours near a limit. No art over the band: on
// desktop an absolutely placed image there took the pointer, so the buttons under it (Review, Audit, ⚙) did nothing.
const VIOLET = '#a79cf7'
const VIOLET_ART = '#7c6cf0'
const EMBER = '#f08a3c'
const BG = '#141416'
const EDGE = '#2a2a2f'
const EMBER_BG = '#1a110c'
const EMBER_EDGE = '#6a3418'

// Effortless's own state (read-only), for the footer row we draw ourselves.
const efIsAuto = atom({ plugin: 'mistif', key: 'isAuto' } as const, null)
const efPick = atom({ plugin: 'mistif', key: 'pick' } as const, null)
const efAppEffort = atom({ plugin: 'mistif', key: 'appEffort' } as const, null)
const efCacheLeft = atom({ plugin: 'mistif', key: 'cacheLeft' } as const, null)
const efModel = atom({ plugin: 'mistif', key: 'model' } as const, null)
const efPaused = atom({ plugin: 'mistif', key: 'paused' } as const, null)
const efJudging = atom({ plugin: 'mistif', key: 'isJudging' } as const, null)
const efSwitched = atom({ plugin: 'mistif', key: 'switched' } as const, null)
const efAdvice = atom({ plugin: 'mistif', key: 'handoffAdvice' } as const, null)
const efSaving = atom({ plugin: 'mistif', key: 'saveUntil' } as const, null)
const efCompacting = atom({ plugin: 'mistif', key: 'isCompacting' } as const, null)
const efCheck = atom({ plugin: 'mistif', key: 'handoffCheck' } as const, null)
const efCompactions = atom({ plugin: 'mistif', key: 'compactions' } as const, null)
const efStage = atom({ plugin: 'mistif', key: 'handoffStage' } as const, null)
const ICE = '#7cc4ff'
const YELLOW = '#e0a33a'
const RED = '#e5534b'
const LABELS: Record<string, string> = { low: 'Low', medium: 'Medium', high: 'High', xhigh: 'XHigh', max: 'Max' }

// The band's own numbers, counted from each finished turn: nothing is read from another plugin.
let ownTurns = 0
let ownBusy = 0
let ownCost = 0
let ownCosts: number[] = []
let ownTokens = { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 }
// Messages the person has sent in this chat, read from the transcript: the same basis as the session cost, so a reload
// (which starts this module's own counters over) does not show a whole chat's cost against "1 turn".
let chatTurns: number | undefined
async function countTurns($: any) {
  const messages = await $.session.messages().catch(() => undefined)
  if (!Array.isArray(messages)) return
  chatTurns = messages.filter((m: any) => m?.role === 'user' && typeof m.text === 'string' && m.text.trim()).length
  $.ui.invalidate('ui.render')
}

/** The dot that shows the handoff check is alive: what it says and its colour. */
export function liveDot(check: unknown, checkOn: boolean, now: number): { text: string; color: string } {
  if (!checkOn) return { text: 'handoff check off', color: '#6b6b74' }
  const c = check as { at?: number; ok?: boolean } | null
  if (!c || typeof c.at !== 'number') return { text: 'watching', color: '#5dcaa5' }
  const mins = Math.max(0, Math.floor((now - c.at) / 60000))
  const ago = mins === 0 ? 'just now' : mins < 60 ? `${mins}m ago` : `${Math.floor(mins / 60)}h ago`
  return c.ok === false ? { text: `check failed ${ago}`, color: RED } : { text: `checked ${ago}`, color: '#5dcaa5' }
}

const clock = (iso?: string) => (iso ? new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false }) : '')
const span = (ms: number) => (ms >= 3_600_000 ? `${Math.floor(ms / 3_600_000)}h ${Math.floor((ms % 3_600_000) / 60_000)}m` : `${Math.floor(ms / 60_000)}m ${Math.floor((ms % 60_000) / 1000)}s`)
const big = (n: number) => (n >= 1e6 ? `${(n / 1e6).toFixed(1)}M` : n >= 1e3 ? `${(n / 1e3).toFixed(1)}k` : String(Math.round(n)))
const usd = (n: number) => `$${n.toFixed(2)}`

// The settings card: edits the options Effortless stores in settings.json (pluginConfigs), then reloads plugins.
const EFFORTS = ['low', 'medium', 'high', 'xhigh', 'max']
const FIELDS = [
  { key: 'effortFloor', label: 'Effort floor', values: EFFORTS },
  { key: 'effortCeiling', label: 'Effort ceiling', values: EFFORTS },
  { key: 'effortBias', label: 'Lean (cheaper to smarter)', values: ['-2', '-1', '0', '1', '2'] },
  { key: 'handoffAfter', label: 'After handoff', values: ['continue', 'confirm', 'copy'] },
  { key: 'usage', label: 'Usage', values: ['full', 'lite'] },
  { key: 'contextCheck', label: 'Context check', values: ['on', 'off'] },
  { key: 'modelSwitch', label: 'Model switch', values: ['off', 'on'] },
]
const HINTS: Record<string, string> = {
  effortFloor: 'lowest effort mistif will pick',
  effortCeiling: 'highest effort mistif will pick',
  effortBias: 'nudge every choice: -2 cheapest, 2 smartest',
  handoffAfter: 'what happens once a handoff is written',
  usage: 'lite adds one short line to the system prompt: cheap defaults',
  contextCheck: 'off: no recent messages go to Haiku, and no handoff is suggested',
  modelSwitch: 'on: with Auto on, prompts the judge calls easy run on Haiku while the cache is cold',
}
const AFTER: Record<string, string> = {
  continue: 'asks, then clears',
  confirm: 'asks first, always',
  copy: 'copies, keeps chat',
}
const USAGE: Record<string, string> = {
  full: 'nothing added, every skill at full depth',
  lite: 'inline or one agent, no peer review, short outputs',
}
const DEFAULTS: Record<string, string> = { effortFloor: 'medium', effortCeiling: 'max', effortBias: '0', handoffAfter: 'continue', usage: 'full', contextCheck: 'on', modelSwitch: 'off' }
let settingsOpen = false
let settingsCard: 'effort' | 'handoff' | 'usage' | null = null
let draft: Record<string, string> = { ...DEFAULTS }
let saved: Record<string, string> = { ...DEFAULTS }

// Set when settings.json cannot be read or parsed: the card says so and Save stays off, so the panel never shows
// defaults as if they were what is on disk.
let cfgError = ''

async function loadCfg($: any) {
  cfgError = ''
  try {
    const s = JSON.parse(String(await $.fs.read(await settingsFile($))))
    saved = { ...DEFAULTS, ...(s.pluginConfigs?.[pluginKey($)]?.options ?? {}) }
  } catch (e: any) {
    saved = { ...DEFAULTS }
    cfgError = `can't read settings.json (${String(e?.message ?? e).slice(0, 60)})`
  }
  draft = { ...saved }
}

async function saveCfg($: any) {
  try {
    await writeSettings($, s => {
      const opts = (((s.pluginConfigs ??= {})[pluginKey($)] ??= {}).options ??= {})
      for (const [k, v] of Object.entries(draft)) if (v !== saved[k]) opts[k] = v
      return true
    })
  } catch (e: any) {
    cfgError = `not saved: ${String(e?.message ?? e).slice(0, 80)}`
    $.ui.toast(`mistif settings ${cfgError}`)
    $.ui.invalidate('ui.render')
    return
  }
  cfgError = ''
  settingsOpen = false
  $.ui.toast('mistif settings saved, reloading plugins')
  await $.command.run({ command: 'reload-plugins', args: '--force' } as never).catch(() => undefined)
  $.ui.invalidate('ui.render')
}

export const REVIEW_PROMPT = 'Review my current changes (the git diff) for bugs. Read the files the diff touches before judging. List real problems only, most serious first, with file:line.'
export const AUDIT_PROMPT = 'Audit this whole project: what is unused, duplicated or more than the job needs. List findings with file:line, biggest win first. Change nothing yet.'

// Cost per turn as small bars; the newest bar is the brightest.
function bars(values: number[]): string {
  const v = values.slice(-20)
  const max = Math.max(...v, 0.0001)
  const w = 3
  const gap = 2
  const rects = v
    .map((x, i) => {
      const h = Math.max(2, Math.round((22 * x) / max))
      const last = i === v.length - 1
      return `<rect x="${i * (w + gap)}" y="${22 - h}" width="${w}" height="${h}" rx="1" fill="${last ? '#c9bdff' : VIOLET_ART}" opacity="${last ? 1 : 0.7}"/>`
    })
    .join('')
  const width = Math.max(1, v.length * (w + gap))
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="22" viewBox="0 0 ${width} 22">${rects}</svg>`
}

// What the footer row says, as plain data: the other plugin's numbers in, a list of words and buttons out.
export type FooterState = { auto: unknown; pick: any; app: unknown; cache: unknown; model: unknown; paused: unknown; judging: unknown; switched: any; advice: unknown; saving: unknown; compacting: unknown; modes: string[] }
export type FooterItem = { text: string; color?: string; bold?: boolean; dim?: boolean } | { button: 'auto' | 'settings' | 'handoff'; label: string }
export function footerItems(s: FooterState): FooterItem[] {
  // Auto counts as on until the other plugin says otherwise: unknown must never read as Off.
  const on = s.auto !== false
  const level = String(s.pick?.effort ?? s.app ?? '')
  const shown = s.model === 'haiku' ? '' : LABELS[level] ?? ''
  const label = s.compacting ? 'Compacting…' : s.judging ? 'Deciding…' : s.switched ? `${LABELS[s.switched.from]} → ${LABELS[s.switched.to]}` : shown || 'Auto'
  const left = typeof s.cache === 'number' && Number.isFinite(s.cache) ? s.cache : null
  const cacheColor = left === null ? undefined : left <= 0 ? ICE : left - 1 <= 5 ? RED : left - 1 <= 20 ? YELLOW : undefined
  const cacheText = left === null ? '' : left <= 0 ? '❄ Cold' : left === 1 ? '<1m' : `${left - 1}m`
  const items: FooterItem[] = []
  if (s.modes.length > 0) items.push({ text: s.modes.join(' & '), dim: true })
  items.push(on && s.paused ? { text: ' Paused ', dim: true } : on ? { text: ` ${label} `, color: s.saving ? EMBER : VIOLET, bold: true } : { text: ' Off ', dim: true })
  items.push({ button: 'auto', label: ' ⏻ ' }, { button: 'settings', label: ' ⚙︎ ' }, { button: 'handoff', label: ' ⇥ ' })
  if (typeof s.advice === 'string' && s.advice) items.push({ text: `handoff? ${s.advice.slice(0, 40)}`, color: EMBER })
  if (cacheText) items.push(cacheColor ? { text: cacheText, color: cacheColor } : { text: cacheText, dim: true })
  return items
}

export async function hudTurnComplete($: any, e: any, next: any) {
  const u = e.usage
  if (u) {
    // A subagent's tokens count; its cost is already in the session cost the main turn reads.
    ownTokens = {
      input: ownTokens.input + (u.input_tokens ?? 0),
      output: ownTokens.output + (u.output_tokens ?? 0),
      cacheRead: ownTokens.cacheRead + (u.cache_read_input_tokens ?? 0),
      cacheWrite: ownTokens.cacheWrite + (u.cache_creation_input_tokens ?? 0),
    }
  }
  if (e.agentId === undefined) {
    const usage = await $.session.usage().catch(() => undefined)
    const cost = usage?.cost?.usd
    if (typeof cost === 'number') {
      // A total below the last one means the ledger started over: that total is the turn.
      ownCosts = [...ownCosts, cost >= ownCost ? cost - ownCost : cost].slice(-20)
      ownCost = cost
    }
    ownBusy += e.durationMs ?? 0
    ownTurns += 1
    void countTurns($)
    $.ui.invalidate('ui.render')
  }
  return next(e)
}

// The footer row under the prompt, drawn by us in Effortless's place (its own footer is switched off in the
// installed copy): modes, effort, power, settings, handoff, cache timer. The numbers still come from Effortless.
export async function hudSessionMode($: any, e: any, next: any) {
  if (e.surface !== 'desktop') return next(e)
  const [auto, pick, app, cache, model, paused, judging, switched, advice, saving, compacting] = await Promise.all([
    read($, efIsAuto as any).catch(() => null),
    read($, efPick as any).catch(() => null),
    read($, efAppEffort as any).catch(() => null),
    read($, efCacheLeft as any).catch(() => null),
    read($, efModel as any).catch(() => null),
    read($, efPaused as any).catch(() => null),
    read($, efJudging as any).catch(() => null),
    read($, efSwitched as any).catch(() => null),
    read($, efAdvice as any).catch(() => null),
    read($, efSaving as any).catch(() => null),
    read($, efCompacting as any).catch(() => null),
  ]) as any[]
  const { Box, Text, Button } = $.ui.resolve(e) as any
  const modes: string[] = Array.isArray((e.props as any)?.modes) ? (e.props as any).modes : []
  // /mistif:hud is the mod's own command, so it is called here, not run: a `$.command.run` the mod starts skips the mod's
  // own command.run hook and lands on commands/hud.md's "not loaded" text. Its answer shows as a toast.
  const hud = (args: string) => async () => {
    const r = await effortCommand($, { command: 'mistif:hud', args }, () => ({})).catch(() => undefined)
    if (r?.text) $.ui.toast(r.text)
    $.ui.invalidate('ui.render')
  }
  const press: Record<string, () => unknown> = {
    auto: hud('auto'),
    settings: async () => { await loadCfg($); settingsCard = null; settingsOpen = true; $.ui.invalidate('ui.render') },
    handoff: hud('handoff'),
  }
  const items = footerItems({ auto, pick, app, cache, model, paused, judging, switched, advice, saving, compacting, modes })
  return (
    <Box flexDirection="row" gap={1} alignItems="center">
      {items.map((it, i) =>
        'button' in it ? (
          <Button key={it.button} plain dimColor label={it.label} onPress={press[it.button]} />
        ) : (
          <Text key={`t${i}`} color={it.color} bold={it.bold} dimColor={it.dim}>{it.text}</Text>
        ),
      )}
    </Box>
  )
}

export async function hudAbovePrompt($: any, e: any, next: any) {
  // other mods share this slot: draw ours beside theirs, never instead of them
  const below = await next(e).catch(() => undefined)
  if (e.props.hasSurvey) return below

  const level = await currentLean($)
  const usage = await $.session.usage().catch(() => undefined)
  const week = usage?.rateLimits?.find((r: any) => r.kind === 'seven_day')
  const five = usage?.rateLimits?.find((r: any) => r.kind === 'five_hour')
  const warm = (p?: number) => (p ?? 0) >= 80
  const hot = warm(week?.percentUsed) || warm(five?.percentUsed)

  if (chatTurns === undefined) {
    chatTurns = ownTurns
    void countTurns($)
  }
  const [auto, pick, app, advice, check, compacted, stage, cache] = (await Promise.all([
    read($, efIsAuto as any), read($, efPick as any), read($, efAppEffort as any), read($, efAdvice as any),
    read($, efCheck as any), read($, efCompactions as any), read($, efStage as any), read($, efCacheLeft as any),
  ].map(p => p.catch(() => null)))) as any[]
  const effortWord = LABELS[String(pick?.effort ?? app ?? '')] ?? ''
  const autoOn = auto !== false
  const checkOn = handoffCheckOn()
  const dot = liveDot(check, checkOn, await $.clock.now().catch(() => Date.now()))
  const nCompacted = typeof compacted === 'number' ? compacted : 0
  const cacheLeftText = typeof cache === 'number' && Number.isFinite(cache) ? (cache <= 0 ? 'cache cold' : `cache ${Math.max(0, cache - 1)}m left`) : ''
  const adviceText = typeof advice === 'string' && advice ? advice : ''
  const costs = ownCosts
  const turns = Math.max(chatTurns ?? 0, ownTurns)
  const total = usage?.cost?.usd ?? ownCost
  const t = ownTokens
  const tokens = t.input + t.output + t.cacheRead + t.cacheWrite
  const busy = ownBusy
  const ctx = Math.round(usage?.context?.percent ?? 0)
  const turnWord = `${turns} ${turns === 1 ? 'turn' : 'turns'}`

  const { Box, Text, Button, Svg } = $.ui.resolve(e) as any
  // $.command.run of a skill only records it and starts no turn, so the buttons looked dead.
  // A submitted prompt starts a real turn (or joins the running one), and needs no particular skill installed.
  const ask = (text: string) => async () => {
    await $.prompt.submit({ text }).catch((err: unknown) => $.ui.toast(`Could not send: ${err instanceof Error ? err.message : String(err)}`))
    $.ui.invalidate('ui.render')
  }
  const room = typeof e.props.maxRows === 'number' ? e.props.maxRows : 12
  // How wide the band can be: narrow panes get two columns a row, very narrow ones the plain lines.
  const columns = typeof e.props.bodyColumns === 'number' ? e.props.bodyColumns : 120
  // Under 48 columns even two facts a row get cut off, so only then the boxed list.
  const narrow = columns < 48
  const compact = !narrow && columns < 90

  // No Svg on this surface (a terminal) or little room: a plain line, so nothing breaks there.
  if (!Svg || room < 7) {
    // No Svg (a plain terminal) or little room: one line, plus the handoff when there is one.
    return (
      <Box flexDirection="column">
        <Box paddingX={1}>
          <Text color={warm(week?.percentUsed) || warm(five?.percentUsed) ? EMBER : VIOLET}>
            {[effortWord ? `effort ${effortWord}` : '', usd(total), turnWord, week ? `week ${Math.round(week.percentUsed)}%` : '', `context ${ctx}%`].filter(Boolean).join(' · ')}
          </Text>
        </Box>
        <Box paddingX={1}><Text color={dot.color}>{`● ${dot.text}`}</Text></Box>
        {adviceText ? (
          <Box flexDirection="row" gap={2} paddingX={1} flexWrap="wrap">
            <Text color={EMBER} bold>handoff recommended</Text>
            <Text dimColor>{adviceText}</Text>
            <Button key="handoff-here" label="Hand off here" variant="primary" onPress={() => handOffHere($)} />
            <Button key="handoff-not-now" label="Not now" plain dimColor hover={{ scope: 'hud-not-now', color: EMBER }} onPress={() => snoozeHandoff($)} />
          </Box>
        ) : null}
        {below}
      </Box>
    )
  }
  if (narrow) {
    // Narrow or short: a boxed list, one fact a line, so nothing is cut off at the edge.
    const line = (label: string, value: string, color?: string) => (
      <Box key={label} flexDirection="row" gap={1}><Text dimColor>{label}</Text><Text color={color} bold>{value}</Text></Box>
    )
    return (
      <Box flexDirection="column">
        <Box key="hud" flexDirection="column" paddingX={1} borderStyle="round" borderColor={hot || adviceText ? EMBER_EDGE : EDGE} backgroundColor={hot ? EMBER_BG : undefined}>
          <Box flexDirection="row" gap={1} flexWrap="wrap">
            {LEAN_LEVELS.map(l => (
              <Button key={`level-${l}`} label={l} {...(l === level ? { variant: 'primary' as const } : { plain: true as const, dimColor: true })} onPress={() => setLean($, l)} />
            ))}
          </Box>
          {line('effort', `${effortWord || 'auto'}${autoOn ? '' : ' (auto off)'}`, VIOLET)}
          {line('cost', `${usd(total)} · ${turnWord}`)}
          {line('context', `${ctx}%${nCompacted ? ` · compacted ${nCompacted}x` : ''}`)}
          {line('limits', [week ? `week ${Math.round(week.percentUsed)}%` : '', five ? `5h ${Math.round(five.percentUsed)}%` : ''].filter(Boolean).join(' · ') || 'no data', hot ? EMBER : VIOLET)}
          <Text color={dot.color}>{`● ${dot.text}`}</Text>
          {adviceText ? (
            <Box flexDirection="column" marginTop={1}>
              <Text color={EMBER} bold>Handoff recommended</Text>
              <Text dimColor>{adviceText}</Text>
              <Box flexDirection="row" gap={1} flexWrap="wrap">
                <Button key="handoff-here" label="Hand off here" variant="primary" onPress={() => handOffHere($)} />
                <Button key="handoff-not-now" label="Not now" plain dimColor hover={{ scope: 'hud-not-now', color: EMBER }} onPress={() => snoozeHandoff($)} />
              </Box>
            </Box>
          ) : null}
        </Box>
        {below}
      </Box>
    )
  }

  if (compact && !settingsOpen) {
    // A middling pane (a sidebar or side panel is open): the same band as the wide one, two facts a row.
    const fact = (key: string, label: string, value: string, note: string, color?: string) => (
      <Box key={key} flexDirection="column" width="50%" flexShrink={0}>
        <Text dimColor>{label}</Text>
        <Text size="heading" weight="bold" color={color}>{value}</Text>
        {note ? <Text dimColor>{note}</Text> : null}
      </Box>
    )
    return (
      <Box flexDirection="column">
        <Box key="hud" flexDirection="column" paddingX={2} paddingY={1} overflow="hidden" borderStyle="round" borderColor={hot || adviceText ? EMBER_EDGE : EDGE} backgroundColor={hot ? EMBER_BG : undefined}>
          <Box flexDirection="row" alignItems="center" gap={1} flexWrap="wrap">
            {LEAN_LEVELS.map(l => (
              <Button key={`level-${l}`} label={l} {...(l === level ? { variant: 'primary' as const } : { plain: true as const, dimColor: true })} hover={{ scope: `hud-level-${l}`, color: VIOLET }} onPress={() => setLean($, l)} />
            ))}
            <Box flexGrow={1} />
            <Text color={VIOLET} bold>{`effort ${effortWord || 'auto'}${autoOn ? '' : ' (auto off)'}`}</Text>
            <Button key="settings" hover={{ scope: 'hud-settings', color: VIOLET }} label="⚙︎" plain dimColor onPress={async () => { await loadCfg($); settingsCard = null; settingsOpen = true; $.ui.invalidate('ui.render') }} />
          </Box>
          <Box flexDirection="row" paddingTop={1}>
            {fact('cost', 'cost', usd(total), turnWord)}
            {fact('context', 'context', `${ctx}%`, nCompacted ? `compacted ${nCompacted}x` : cacheLeftText)}
          </Box>
          <Box flexDirection="row" paddingTop={1}>
            {fact('tokens', 'tokens', tokens ? big(tokens) : '–', `agent ${span(busy)}`)}
            {fact('limits', 'limits', week ? `week ${Math.round(week.percentUsed)}%` : 'no limit data', five ? `5h ${Math.round(five.percentUsed)}%` : '', warm(week?.percentUsed) ? EMBER : VIOLET)}
          </Box>
          <Box flexDirection="row" gap={1} paddingTop={1}>
            <Text color={dot.color}>●</Text>
            <Text dimColor>{dot.text}</Text>
            {hot ? <Text color={EMBER} bold>✦ running hot</Text> : null}
          </Box>
          {adviceText ? (
            <Box flexDirection="column" marginTop={1}>
              <Text color={EMBER} bold>Handoff recommended</Text>
              <Text dimColor>{adviceText}</Text>
              <Box flexDirection="row" gap={1} flexWrap="wrap">
                <Button key="handoff-here" label="Hand off here" variant="primary" onPress={() => handOffHere($)} />
                <Button key="handoff-not-now" label="Not now" plain dimColor hover={{ scope: 'hud-not-now', color: EMBER }} onPress={() => snoozeHandoff($)} />
              </Box>
            </Box>
          ) : null}
        </Box>
        {below}
      </Box>
    )
  }

  const stack = (node: any) => (below ? <Box flexDirection="column">{node}{below}</Box> : node)

  if (settingsOpen) {
    const roomy = room >= 10
    const airy = room >= 6
    const dirty = FIELDS.some(f => draft[f.key] !== saved[f.key])
    const bad = EFFORTS.indexOf(draft.effortFloor) > EFFORTS.indexOf(draft.effortCeiling)
    const lean = Number(draft.effortBias)
    const leanWord = lean === 0 ? 'balanced' : `${lean < 0 ? 'cheaper' : 'smarter'} by ${Math.abs(lean)}`
    const canSave = dirty && !bad && !cfgError.startsWith("can't read")
    const open = (to: typeof settingsCard) => () => { settingsCard = to; $.ui.invalidate('ui.render') }
    const PARTS = [
      { id: 'effort' as const, title: 'Effort', about: 'How hard Claude thinks. Auto stays between the floor and the ceiling.', keys: ['effortFloor', 'effortCeiling', 'effortBias', 'modelSwitch'], summary: `${draft.effortFloor} to ${draft.effortCeiling} · ${leanWord}${draft.modelSwitch === 'on' ? ' · Haiku switch' : ''}` },
      { id: 'handoff' as const, title: 'Handoff', about: 'What happens once a handoff is written, and whether a few recent messages go to Haiku to suggest a fresh chat: past 30% of context, after a compaction, or now and then in a long chat.', keys: ['handoffAfter', 'contextCheck'], summary: `${AFTER[draft.handoffAfter]} · check ${draft.contextCheck}` },
      { id: 'usage' as const, title: 'Usage', about: 'Full runs every skill in depth. Lite adds one short line so Claude works inline, skips peer review and keeps answers short.', keys: ['usage'], summary: `${draft.usage} · ${USAGE[draft.usage] ?? USAGE.full}` },
    ]
    const part = PARTS.find(x => x.id === settingsCard)
    return stack(
      <Box key="hud-settings" flexDirection="column" gap={airy ? 1 : 0} paddingX={2} paddingY={airy ? 1 : 0} borderStyle="round" borderColor={VIOLET}>
        <Box flexDirection="row" alignItems="center" gap={2}>
          {part ? <Button key="back" label="← Back" variant="secondary" onPress={open(null)} /> : <Text color={VIOLET} bold>Settings</Text>}
          <Text color={part ? VIOLET : undefined} bold={Boolean(part)} dimColor={!part}>{part ? part.title : 'mistif'}</Text>
          <Box flexGrow={1} />
          <Text color={bad || cfgError ? RED : dirty ? YELLOW : undefined} dimColor={!bad && !dirty && !cfgError}>
            {cfgError ? `● ${cfgError}` : bad ? '● floor is above ceiling, fix it to save' : dirty ? '● unsaved changes' : '✓ saved'}
          </Text>
          <Button key="reset" label="Reset" plain dimColor onPress={() => { draft = { ...DEFAULTS }; $.ui.invalidate('ui.render') }} />
          <Button key="save" label="Save" {...(canSave ? { variant: 'primary' as const } : { plain: true as const, dimColor: true })} onPress={async () => { if (canSave) await saveCfg($) }} />
          <Button key="close" label="✕" plain onPress={() => { settingsOpen = false; settingsCard = null; $.ui.invalidate('ui.render') }} />
        </Box>
        {part ? (
          <Box flexDirection="column" gap={airy ? 1 : 0}>
            {roomy ? <Text dimColor>{part.about}</Text> : null}
            {FIELDS.filter(f => part.keys.includes(f.key)).map(f => (
              <Box key={f.key} flexDirection="row" alignItems="center" gap={1}>
                <Box width={15} flexShrink={0}><Text dimColor>{f.label.split(' (')[0]}</Text></Box>
                {f.values.map(v => {
                  const picked = draft[f.key] === v
                  return picked
                    ? <Button key={`${f.key}-${v}`} label={v} variant="secondary" onPress={() => { draft[f.key] = v; $.ui.invalidate('ui.render') }} />
                    : <Button key={`${f.key}-${v}`} label={v} plain dimColor onPress={() => { draft[f.key] = v; $.ui.invalidate('ui.render') }} />
                })}
                {roomy ? <Text dimColor>  {HINTS[f.key]}</Text> : null}
              </Box>
            ))}
          </Box>
        ) : (
          <Box flexDirection="column" gap={airy ? 1 : 0}>
            {PARTS.map(x => (
              <Box key={x.id} flexDirection="row" alignItems="center" gap={2}>
                <Button key={`part-${x.id}`} variant="secondary" onPress={open(x.id)}><Text color={VIOLET} bold>{x.title}</Text></Button>
                <Text dimColor>{x.summary}</Text>
                <Box flexGrow={1} />
                <Text color={VIOLET}>›</Text>
              </Box>
            ))}
          </Box>
        )}
      </Box>,
    )
  }

  const writing = stage === 'writing' || stage === 'clearing'
  const handoffRow = adviceText || writing ? (
    <Box key="handoff" flexDirection="row" alignItems="center" gap={2} marginTop={1} paddingX={1} borderStyle="round" borderColor={EMBER_EDGE} backgroundColor={EMBER_BG}>
      <Box flexDirection="column" flexGrow={1}>
        <Text color={EMBER} bold>{writing ? 'Handing off…' : 'Handoff recommended'}</Text>
        <Text dimColor>{writing ? 'Writing a brief, then this chat clears and carries on from it.' : adviceText}</Text>
      </Box>
      {writing ? null : <Button key="handoff-here" label="Hand off here" variant="primary" onPress={() => handOffHere($)} />}
      {writing ? null : <Button key="handoff-not-now" label="Not now" plain dimColor hover={{ scope: 'hud-not-now', color: EMBER }} onPress={() => snoozeHandoff($)} />}
    </Box>
  ) : null
  const share = '25%'
  const col = (key: string, label: string, value: string, lines: string[], color?: string, width: string | undefined = share, extra: unknown = null) => (
    <Box key={key} flexDirection="column" flexShrink={0} width={width} minWidth={14}>
      <Text dimColor>{label}</Text>
      <Text size="heading" weight="bold" color={color}>{value}</Text>
      {lines.filter(Boolean).map((l, i) => <Text key={`${key}-${i}`} dimColor>{l}</Text>)}
      {extra as never}
    </Box>
  )
  const mine = (
    <Box key="hud" position="relative" flexDirection="column" paddingX={2} paddingY={1} overflow="hidden" backgroundColor={hot ? EMBER_BG : undefined} borderStyle="round" borderColor={hot || adviceText ? EMBER_EDGE : EDGE}>
      <Box flexDirection="row" alignItems="center" gap={1} flexWrap="wrap">
        {LEAN_LEVELS.map(l => (
          <Button
            key={`level-${l}`}
            label={l}
            {...(l === level ? { variant: 'primary' as const } : { plain: true as const, dimColor: true })}
            hover={{ scope: `hud-level-${l}`, color: VIOLET }}
            onPress={() => setLean($, l)}
          />
        ))}
        <Text color={VIOLET} bold>{effortWord ? `   effort ${effortWord}` : '   effort'}</Text>
        <Button key="auto" hover={{ scope: 'hud-auto', color: VIOLET }} label={autoOn ? 'auto' : 'auto off'} plain dimColor onPress={async () => {
          const r = await effortCommand($, { command: 'mistif:hud', args: 'auto' }, () => ({})).catch(() => undefined)
          if (r?.text) $.ui.toast(r.text)
          $.ui.invalidate('ui.render')
        }} />
        {hot ? <Text color={EMBER} bold>  ✦ running hot</Text> : null}
        <Box flexGrow={1} />
        <Text color={dot.color}>●</Text>
        <Text dimColor>{dot.text}</Text>
        <Button key="review" hover={{ scope: 'hud-review', color: VIOLET }} label="Review" plain onPress={ask(REVIEW_PROMPT)} />
        <Button key="audit" hover={{ scope: 'hud-audit', color: VIOLET }} label="Audit" plain onPress={ask(AUDIT_PROMPT)} />
        <Button key="settings" hover={{ scope: 'hud-settings', color: VIOLET }} label="⚙︎" plain dimColor onPress={async () => { await loadCfg($); settingsCard = null; settingsOpen = true; $.ui.invalidate('ui.render') }} />
      </Box>
      <Box flexDirection="row" gap={2} paddingTop={1}>
        {col('cost', 'cost', usd(total), [costs.length ? `last ${usd(costs[costs.length - 1])} · ⌀ ${usd(total / Math.max(1, turns))}` : `⌀ ${usd(total / Math.max(1, turns))}`, turnWord], undefined, share,
          costs.length > 1 ? <Svg key="cost-bars" source={bars(costs)} alt="cost per turn" width={Math.min(costs.length, 20) * 5} height={22} /> : null)}
        {col('tokens', 'tokens', tokens ? big(tokens) : '–', [tokens ? `${big(t.output)} out` : '', `agent ${span(busy)}`])}
        {col('context', 'context', `${ctx}%`, [nCompacted ? `compacted ${nCompacted}x` : 'not compacted', cacheLeftText])}
        {col('limits', 'limits', week ? `week ${Math.round(week.percentUsed)}%` : 'no limit data',
          [five ? `5h ${Math.round(five.percentUsed)}%` : '', week?.resetsAt ? `resets ${clock(week.resetsAt)}` : ''], warm(week?.percentUsed) ? EMBER : VIOLET)}
      </Box>
      {handoffRow}
    </Box>
  )
  return below ? (
    <Box flexDirection="column">
      {mine}
      {below}
    </Box>
  ) : (
    mine
  )
}

