'use client'

import { useEffect, useRef, useState } from 'react'
import type { Line, Run } from '@/lib/dashboard-summary'

const DWELL_MS = 5200

function renderRuns(runs: Run[]) {
  return runs.map((r, i) =>
    r.em
      ? <em key={i} className={r.tone ? 'tone-' + r.tone : undefined}>{r.t}</em>
      : <span key={i}>{r.t}</span>,
  )
}

/**
 * The account's read, one sentence at a time.
 *
 * Three sentences stacked is a paragraph people skim past. One at a time,
 * held long enough to actually finish, is something they read. The dots say
 * how many there are so nobody feels they missed one, and hovering stops the
 * rotation so a line can be sat with.
 *
 * Under reduced motion it does not rotate at all: every line is shown at
 * once, stacked, which is also what a screen reader gets in both cases.
 */
export default function DashboardRead({
  lines, foot, periodLabel, range, resetKey, settled,
}: {
  lines: Line[]
  foot: Run[] | null
  periodLabel: string
  range: string
  /** Changes only when the account or the window changes. */
  resetKey: string
  /** False until every input has arrived. Nothing rotates before then. */
  settled: boolean
}) {
  const [i, setI] = useState(0)
  const [paused, setPaused] = useState(false)

  /**
   * The set the panel is actually rotating over.
   *
   * Once it starts, the shape is held for the life of this account and
   * window. The silent poll refreshes the leads every few seconds, and a
   * single new lead can cross a threshold and add or drop a slide. Watching
   * the dots change count underneath you while you are reading is the bug
   * this exists to prevent.
   *
   * Fresh numbers for the same set of slides are adopted immediately, so the
   * figures stay live. Only a change of shape waits.
   */
  const [held, setHeld] = useState<Line[] | null>(null)
  const shapeOf = (ls: Line[]) => ls.map(l => l.id).join('|')

  useEffect(() => { setHeld(null) }, [resetKey])

  useEffect(() => {
    if (!settled) return
    setHeld(prev => {
      if (!prev) return lines
      return shapeOf(prev) === shapeOf(lines) ? lines : prev
    })
  }, [settled, lines])

  const view = held ?? lines
  const stage = useRef<HTMLDivElement | null>(null)
  const [floor, setFloor] = useState<number>(0)

  // Reset only when the account or the window changes.
  //
  // This used to key off the line ids, which looked equivalent and was not.
  // The capture health arrives from its own fetch a second or two after the
  // page does, and the silent poll refreshes the leads underneath. Either one
  // can change which sentences qualify, so the rotation kept snapping back to
  // the first slide just as it was about to show you the third.
  useEffect(() => { setI(0) }, [resetKey])

  // If the set shrinks, do not sit on an index that no longer exists.
  useEffect(() => {
    setI(n => (n < view.length ? n : 0))
  }, [view.length])

  // The lines are different lengths. Measure the tallest and hold the card at
  // that height so it cannot jump as they cycle.
  const shape = shapeOf(view)
  useEffect(() => {
    const el = stage.current
    if (!el) return
    const measure = () => {
      let tallest = 0
      el.querySelectorAll('.read-line').forEach(n => {
        tallest = Math.max(tallest, (n as HTMLElement).offsetHeight)
      })
      if (tallest > 0) setFloor(tallest)
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [shape])

  useEffect(() => {
    if (!settled || paused || view.length < 2) return
    if (typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const t = setTimeout(() => setI(n => (n + 1) % view.length), DWELL_MS)
    return () => clearTimeout(t)
  }, [i, paused, view.length, settled])

  if (view.length === 0) return null

  return (
    <section
      className="read-card"
      aria-label="Account summary"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
    >
      <div className="read-meta">
        <span className="read-rule" aria-hidden="true" />
        <span className="read-period">{periodLabel}</span>
        {range && <span className="read-range">{range}</span>}
      </div>

      <div className="read-stage" ref={stage} style={floor ? { minHeight: floor } : undefined}>
        {view.map((line, n) => (
          <p
            key={line.id}
            className={'read-line' + (n === i ? ' is-on' : '') + (line.kind ? ' read-aside read-' + line.kind : '')}
            aria-hidden={n === i ? undefined : true}
          >
            {line.label && <span className="read-label">{line.label}</span>}
            {renderRuns(line.runs)}
          </p>
        ))}
      </div>

      {settled && view.length > 1 && (
        <div className="read-dots" role="tablist" aria-label="Summary lines">
          {view.map((line, n) => (
            <button
              key={line.id}
              type="button"
              role="tab"
              aria-selected={n === i}
              aria-label={`Line ${n + 1} of ${view.length}`}
              className={'read-dot' + (n === i ? ' is-on' : '')}
              onClick={() => setI(n)}
            >
              <i style={{ animationDuration: `${DWELL_MS}ms`, animationPlayState: paused ? 'paused' : 'running' }} />
            </button>
          ))}
        </div>
      )}

      {foot && (
        <p className="read-foot">
          {foot.map((r, n) => (r.em ? <b key={n}>{r.t}</b> : <span key={n}>{r.t}</span>))}
        </p>
      )}
    </section>
  )
}
