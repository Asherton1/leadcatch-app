import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join, extname } from 'node:path'

export const ROOT = new URL('..', import.meta.url).pathname

const SKIP = new Set(['node_modules', '.next', '.git', '.vercel', 'tests', 'public'])

/** Every source file under app/ and lib/, as { path, text }. */
export function sources(exts = ['.ts', '.tsx']) {
  const out = []
  const walk = dir => {
    for (const name of readdirSync(dir)) {
      if (SKIP.has(name)) continue
      const full = join(dir, name)
      if (statSync(full).isDirectory()) walk(full)
      else if (exts.includes(extname(name))) {
        out.push({ path: full.slice(ROOT.length), text: readFileSync(full, 'utf8') })
      }
    }
  }
  for (const d of ['app', 'lib']) {
    try { walk(join(ROOT, d)) } catch {}
  }
  return out
}

export function read(rel) {
  return readFileSync(join(ROOT, rel), 'utf8')
}

/** Lines of a file with their 1-based numbers, for readable failures. */
export function linesOf(text) {
  return text.split('\n').map((t, i) => ({ n: i + 1, t }))
}
