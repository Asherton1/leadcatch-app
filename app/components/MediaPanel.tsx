'use client'

import { useEffect, useRef, useState } from 'react'
import { useAudit } from './SelfAudit'
import './media-panel.css'

const PLATFORMS = ['Google Ads', 'Meta', 'TikTok', 'Microsoft Ads', 'X Ads']

const ROWS = [
  { label: 'Paid search',   spend: 6420,  before: 11, after: 24 },
  { label: 'Paid social',   spend: 3180,  before: 4,  after: 19 },
  { label: 'Display',       spend: 2940,  before: 0,  after: 2  },
  { label: 'Retargeting',   spend: 1150,  before: 3,  after: 9  },
]

export default function MediaPanel() {
  const ref = useRef<HTMLDivElement | null>(null)
  const [on, setOn] = useState(false)

  // This used to correct itself 2.2 seconds after it scrolled into view,
  // which meant the account fixed itself whether or not you had read a
  // word of why. The panel now moves only as far as the audit has got:
  // every step it takes has a finding behind it.
  // The headline figures come straight from the audit so the panel and the
  // status bar can never disagree. They did on the first pass: the bar read
  // 13 clients while the panel read 24, twenty pixels apart, because the
  // panel was interpolating its rows while the bar followed the ledger.
  const { found, total: totalFindings, conversions, costPer, valued } = useAudit()
  const fixed = totalFindings > 0 && found.length >= totalFindings

  useEffect(() => {
    const el = ref.current
    if (!el || on) return
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { setOn(true); io.disconnect() }
    }, { threshold: 0.3 })
    io.observe(el)
    return () => io.disconnect()
  }, [on])

  const total = ROWS.reduce((a, r) => a + r.spend, 0)
  const conv = conversions

  // Rows are scaled along the same line the headline is on, and the last one
  // absorbs the rounding, so the column always adds up to the number above it.
  const asReported = ROWS.reduce((a, r) => a + r.before, 0)
  const measured = ROWS.reduce((a, r) => a + r.after, 0)
  const frac = measured === asReported ? 0 : (conv - asReported) / (measured - asReported)
  const head = ROWS.slice(0, -1).map(r =>
    Math.max(0, Math.round(r.before + (r.after - r.before) * frac)))
  const rowValues = [...head, Math.max(0, conv - head.reduce((a, b) => a + b, 0))]

  return (
    <div className={'mp' + (on ? ' mp-on' : '') + (fixed ? ' mp-fixed' : '')} ref={ref}>
      <div className="mp-head">
        <span className="mp-pip" aria-hidden="true" />
        <span className="mp-title">Account overview</span>
        <span className={'mp-state' + (fixed ? ' is-good' : '')}>
          {fixed
            ? 'Measured correctly'
            : found.length > 0
              ? `Correcting, ${found.length} of ${totalFindings}`
              : 'Tracking incomplete'}
        </span>
      </div>

      <div className="mp-summary">
        <div className="mp-stat">
          <span className="mp-stat-num">${total.toLocaleString()}</span>
          <span className="mp-stat-label">Spend this month</span>
        </div>
        <span className="mp-divider" aria-hidden="true" />
        <div className="mp-stat">
          <span
            className={'mp-stat-num' + (fixed ? ' mp-good' : ' mp-bad')}
            key={conv}
          >{conv}</span>
          <span className="mp-stat-label">Conversions recorded</span>
        </div>
        <span className="mp-divider" aria-hidden="true" />
        <div className="mp-stat">
          <span className="mp-stat-num">${conv > 0 ? costPer.toLocaleString() : 'None'}</span>
          {/* Finding three attaches value to the conversions, which does not
              change the count, so without this the panel sat still for a
              whole step. It changes what the number is called instead, which
              is the distinction the copy beside it is already making. */}
          <span className="mp-stat-label">
            {valued ? 'Cost per client' : 'Cost per conversion'}
          </span>
        </div>
      </div>

      <div className="mp-rows">
        {ROWS.map((r, i) => {
          const v = rowValues[i]
          const pct = Math.min(100, (v / 24) * 100)
          return (
            <div className="mp-row" key={r.label} style={{ ['--i' as string]: i }}>
              <span className="mp-row-label">{r.label}</span>
              <span className="mp-row-spend">${r.spend.toLocaleString()}</span>
              <span className="mp-bar"><i style={{ width: pct + '%' }} /></span>
              <span className="mp-row-conv">{v}</span>
            </div>
          )
        })}
      </div>

      <div className="mp-platforms">
        {PLATFORMS.map((p, i) => (
          <span className="mp-platform" key={p} style={{ ['--i' as string]: i }}>{p}</span>
        ))}
      </div>
    </div>
  )
}
