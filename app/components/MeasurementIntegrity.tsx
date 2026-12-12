'use client'

import { useCallback, useEffect, useState } from 'react'
import './measurement-integrity.css'

/**
 * Is this actually working on my site right now?
 *
 * No customer can answer that today. The snippet looks installed, the
 * visitor count moves, and a capture that never happens looks exactly like
 * a quiet week. This panel answers it, in words somebody who has never
 * seen a script tag can act on.
 */

type Severity = 'broken' | 'at_risk' | 'healthy' | 'unknown'

interface Finding { code: string; severity: Severity; says: string }

interface Health {
  severity: Severity
  headline: string
  findings: Finding[]
  site: string | null
  checked_pages: string[]
  visitors_30d: number
  leads_30d: number
  real_leads_30d: number
  last_capture_at: string | null
  checked_at: string
  window_days: number
}

const VERDICT: Record<Severity, string> = {
  broken: 'Not capturing',
  at_risk: 'Working, with something to fix',
  healthy: 'Working',
  unknown: 'Could not check',
}

const CHIP: Record<Severity, string> = {
  broken: 'Problem',
  at_risk: 'Worth fixing',
  healthy: 'All good',
  unknown: 'Unknown',
}

function when(iso: string | null): string {
  if (!iso) return 'never'
  const ms = Date.now() - new Date(iso).getTime()
  const mins = Math.round(ms / 60000)
  if (mins < 1) return 'just now'
  if (mins < 60) return `${mins} minute${mins === 1 ? '' : 's'} ago`
  const hrs = Math.round(mins / 60)
  if (hrs < 24) return `${hrs} hour${hrs === 1 ? '' : 's'} ago`
  const days = Math.round(hrs / 24)
  return `${days} day${days === 1 ? '' : 's'} ago`
}

export interface CaptureHealth {
  capturing: boolean
  daysSinceLastCapture: number | null
  realLeads30d: number
}

export default function MeasurementIntegrity(
  { apiKey, onHealth }: { apiKey: string | null; onHealth?: (h: CaptureHealth) => void },
) {
  const [data, setData] = useState<Health | null>(null)
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)

  const load = useCallback(async (refresh: boolean) => {
    if (!apiKey) return
    setLoading(true)
    setFailed(false)
    try {
      const res = await fetch('/api/install-health' + (refresh ? '?refresh=1' : ''), {
        headers: { 'x-recapture-key': apiKey },
      })
      if (!res.ok) throw new Error(String(res.status))
      const json: Health = await res.json()
      setData(json)
      onHealth?.({
        capturing: json.severity === 'healthy' || json.severity === 'at_risk',
        daysSinceLastCapture: json.last_capture_at
          ? Math.max(0, Math.round((Date.now() - new Date(json.last_capture_at).getTime()) / 86400000))
          : null,
        realLeads30d: json.real_leads_30d,
      })
    } catch {
      setFailed(true)
    } finally {
      setLoading(false)
    }
  }, [apiKey, onHealth])

  useEffect(() => { load(false) }, [load])

  if (!apiKey) return null

  if (loading && !data) {
    return (
      <div className="mi mi-unknown">
        <p className="mi-eyebrow">Measurement integrity</p>
        <p className="mi-verdict"><span className="mi-dot" />Checking your site</p>
        <p className="mi-headline">
          We are loading your site the way a visitor would and checking that ReCapture
          is really running on it. This takes a few seconds.
        </p>
      </div>
    )
  }

  if (failed || !data) {
    return (
      <div className="mi mi-unknown">
        <p className="mi-eyebrow">Measurement integrity</p>
        <p className="mi-verdict"><span className="mi-dot" />Could not run the check</p>
        <p className="mi-headline">Something went wrong on our side. Try again in a moment.</p>
        <button className="mi-refresh" onClick={() => load(true)}>Try again</button>
      </div>
    )
  }

  return (
    <div className={'mi mi-' + data.severity}>
      <div className="mi-top">
        <div>
          <p className="mi-eyebrow">Measurement integrity</p>
          <p className="mi-verdict"><span className="mi-dot" />{VERDICT[data.severity]}</p>
        </div>
        <button className="mi-refresh" onClick={() => load(true)} disabled={loading}>
          {loading ? 'Checking' : 'Check again'}
        </button>
      </div>

      <p className="mi-headline">{data.headline}</p>

      {/* the headline already IS findings[0], so the list starts after it */}
      {data.findings.length > 1 && (
        <ul className="mi-findings">
          {data.findings.slice(1).map(f => (
            <li className="mi-finding" key={f.code}>
              <span className={'mi-chip mi-chip-' + f.severity}>{CHIP[f.severity]}</span>
              <span>{f.says}</span>
            </li>
          ))}
        </ul>
      )}

      <div className="mi-figs">
        <div>
          <span className="mi-fig-n">{data.visitors_30d.toLocaleString('en-US')}</span>
          <span className="mi-fig-l">People who visited your site in the last {data.window_days} days</span>
        </div>
        <div>
          <span className="mi-fig-n">{data.real_leads_30d.toLocaleString('en-US')}</span>
          <span className="mi-fig-l">Real leads captured in the same period, bots excluded</span>
        </div>
        <div>
          <span className="mi-fig-n">{when(data.last_capture_at)}</span>
          <span className="mi-fig-l">The last time we captured anything at all</span>
        </div>
      </div>

      <p className="mi-foot">
        Checked {when(data.checked_at)}
        {data.checked_pages.length > 0 && (
          <> · <span className="mi-pages">{data.checked_pages.join('  ·  ')}</span></>
        )}
      </p>
    </div>
  )
}
