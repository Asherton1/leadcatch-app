/**
 * OPERATIONAL ALERTS
 *
 * Things going wrong inside the product, sent to the person who can fix
 * them. Not customer alerts: those are lib/email-alert.ts and lib/sms.ts.
 *
 * It exists because every failure in this codebase was written to
 * console.error, which goes to a Vercel log nobody reads. A lead that
 * failed to save was indistinguishable from a quiet hour.
 *
 * Never throws and never blocks the caller. An alert that can break the
 * request it is reporting on is worse than no alert.
 */

type Level = 'error' | 'warn'

// Serverless instances are short lived, so this suppresses a storm inside
// one instance rather than guaranteeing one message globally. That is the
// right trade here: better a few duplicates than a missed first alert.
const recent = new Map<string, number>()
const QUIET_MS = 10 * 60 * 1000

function throttled(key: string): boolean {
  const now = Date.now()
  const last = recent.get(key)
  if (last && now - last < QUIET_MS) return true
  recent.set(key, now)
  if (recent.size > 200) {
    for (const [k, t] of recent) if (now - t > QUIET_MS) recent.delete(k)
  }
  return false
}

export async function opsAlert(opts: {
  /** short, stable, used for throttling: 'track.lead_upsert_failed' */
  key: string
  level?: Level
  message: string
  /** anything that helps diagnose. Never put customer contact details here. */
  context?: Record<string, unknown>
}): Promise<void> {
  const { key, level = 'error', message, context } = opts

  // always leave the log line, whatever happens next
  console.error(`[ops:${level}] ${key}: ${message}`, context ? JSON.stringify(context) : '')

  if (throttled(key)) return

  const hook = process.env.SLACK_WEBHOOK_URL
  if (!hook) return

  const lines = [
    `${level === 'error' ? ':rotating_light:' : ':warning:'} *${key}*`,
    message,
  ]
  if (context) {
    for (const [k, v] of Object.entries(context)) {
      lines.push(`• ${k}: \`${typeof v === 'string' ? v : JSON.stringify(v)}\``)
    }
  }
  lines.push(`_${process.env.VERCEL_ENV ?? 'local'} · ${new Date().toISOString()}_`)

  try {
    await fetch(hook, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: lines.join('\n') }),
    })
  } catch {
    // an alert that throws is worse than no alert
  }
}
