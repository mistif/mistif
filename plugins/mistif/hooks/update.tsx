import { claudeDir, marketplaceOf } from './settings'

// /mistif:update: runs the normal plugin update commands when typed, and nothing else. No timer, no background check,
// nothing sent by this module; the only network traffic is what `claude plugin marketplace update` does itself.
// `check` refreshes the marketplace listing and compares versions without installing.
// Longer than the CLI's own 120 s clone timeout, so a slow clone fails with its own message, not ours.
const STEP_MS = 150000

const num = (v: string) => v.split(/[.+-]/).map(p => parseInt(p, 10) || 0)
function isNewer(a: string, b: string): boolean {
  const [x, y] = [num(a), num(b)]
  for (let i = 0; i < Math.max(x.length, y.length); i++) {
    if ((x[i] ?? 0) !== (y[i] ?? 0)) return (x[i] ?? 0) > (y[i] ?? 0)
  }
  return false
}

async function readJson($: any, path: string): Promise<any> {
  try {
    return JSON.parse(String(await $.fs.read(path)))
  } catch {
    return undefined
  }
}

// The installed entry: version plus commit, so a new commit under the same version still counts as an update.
async function installed($: any, dir: string, key: string): Promise<{ version?: string; sha?: string }> {
  const list = (await readJson($, `${dir}/plugins/installed_plugins.json`))?.plugins?.[key]
  const p = Array.isArray(list) ? list.find((p: any) => p?.scope === 'user') ?? list[0] : undefined
  const str = (v: any) => (typeof v === 'string' && v ? v : undefined)
  return { version: str(p?.version), sha: str(p?.gitCommitSha) }
}

async function marketRoot($: any, dir: string, market: string): Promise<string> {
  const where = (await readJson($, `${dir}/plugins/known_marketplaces.json`))?.[market]?.installLocation
  return String(where ?? `${dir}/plugins/marketplaces/${market}`).split(String.fromCharCode(92)).join('/')
}

// The version the marketplace cache now lists: marketplace.json names the plugin's folder, plugin.json holds the version.
async function listedVersion($: any, dir: string, market: string): Promise<string | undefined> {
  const root = await marketRoot($, dir, market)
  const entry = (await readJson($, `${root}/.claude-plugin/marketplace.json`))?.plugins?.find((p: any) => p?.name === 'mistif')
  if (typeof entry?.version === 'string' && entry.version) return entry.version
  const folder = typeof entry?.source === 'string' ? entry.source : './plugins/mistif'
  const v = (await readJson($, `${root}/${folder.replace(/^\.\//, '')}/.claude-plugin/plugin.json`))?.version
  return typeof v === 'string' && v ? v : undefined
}

// Runs `claude plugin ...`; undefined when it cannot be run, else the exit code.
// claude.cmd is the npm shim on Windows, which a spawn without a shell does not find as plain `claude`.
async function claude($: any, ...args: string[]): Promise<number | undefined> {
  for (const bin of ['claude', 'claude.cmd']) {
    const r = await $.process.run([bin, 'plugin', ...args], { timeoutMs: STEP_MS }).catch(() => undefined)
    if (r && typeof r.exitCode === 'number') return r.exitCode
  }
  return undefined
}

// The marketplace's newest release line ("mistif 1.0.45: what changed"), when it names this version; else ''.
async function whatsNew($: any, root: string, version: string): Promise<string> {
  const r = await $.process.run(['git', '-C', root, 'log', '-1', '--format=%s'], { timeoutMs: 10000 }).catch(() => undefined)
  const line = r?.exitCode === 0 ? String(r.stdout ?? '').trim() : ''
  const prefix = `mistif ${version}: `
  return line.startsWith(prefix) && line.length > prefix.length ? `\nNew in ${version}: ${line.slice(prefix.length)}` : ''
}

const manual = (market: string) => `Run these in a terminal instead:\n  claude plugin marketplace update ${market}\n  claude plugin update mistif@${market}`
const restart = 'Quit and reopen Claude Code to load it.'

/** /mistif:update [check]. No argument updates; check only looks. */
export async function updateCommand($: any, e: any, next: any) {
  if (!['update', 'mistif:update'].includes(e.command)) return next(e)
  const arg = e.args.trim().toLowerCase()
  if (arg !== '' && arg !== 'check') return { text: `Unknown argument "${arg}". Use /mistif:update or /mistif:update check.` }
  const market = marketplaceOf($)
  try {
    const key = `mistif@${market}`
    const dir = await claudeDir($)
    const old = await installed($, dir, key)
    const before = old.version
    if (!before) return { text: `This copy of mistif was not installed with /plugin, so it cannot update itself.` }
    const refreshed = await claude($, 'marketplace', 'update', market)
    if (refreshed === undefined) return { text: `Could not run the claude command from here. ${manual(market)}` }
    if (refreshed !== 0) return { text: `Could not reach the mistif marketplace. Check your internet connection, then run /mistif:update again.` }
    if (arg === 'check') {
      const listed = await listedVersion($, dir, market)
      if (!listed) return { text: `You have ${before}; could not read the newest version. Run /mistif:update to update anyway.` }
      return { text: isNewer(listed, before) ? `Installed ${before}, ${listed} is available. Run /mistif:update to install it.` : `mistif ${before} is the latest version.` }
    }
    const ran = await claude($, 'update', key)
    if (ran !== 0) return { text: `The update failed. In a terminal, run:\n  claude plugin update ${key}` }
    const now = await installed($, dir, key)
    const after = now.version
    if (!after) return { text: `Updated, but could not read the new version. ${restart}` }
    if (after === before && now.sha === old.sha) return { text: `mistif ${before} is already the latest version.` }
    const what = after === before ? `Updated mistif ${after} to its newest files.` : `Updated mistif from ${before} to ${after}.`
    return { text: `${what} ${restart}${await whatsNew($, await marketRoot($, dir, market), after)}` }
  } catch {
    return { text: `Could not update. ${manual(market)}` }
  }
}
