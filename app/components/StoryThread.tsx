'use client'

import { useEffect, useRef, useState } from 'react'
import './story-thread.css'

/**
 * The thread: a scroll progress line down the margin, drawn as a path
 * rather than a bar, with the page's sections marked on it.
 *
 * The curve is the point of it, but it is also what broke every
 * earlier version: the dots carried a fixed horizontal offset while
 * the line moved, so they sat in a column beside it, and the path's
 * arc length is not proportional to its height, so the ink never
 * stopped where it was supposed to.
 *
 * Progress is a clip, not a dash. The SVG is scaled non-uniformly, 40
 * units of width into 40px but 1000 units of height into the viewport,
 * so the curve's proportions on screen are not its proportions in the
 * viewBox. getPointAtLength measures viewBox units while
 * non-scaling-stroke draws the dash in screen space. On a straight
 * line those agree; on a wavy one they do not, and the error compounds
 * with every bend. Clipping the drawn path to a height has no such
 * dependency: ink to height h ends at height h, whatever the scaling.
 *
 * The dots take their x from the curve at their own height, which is a
 * ratio within the viewBox and so survives the scaling unharmed.
 */

type Section = { id: string; label: string }

const SECTIONS: Section[] = [
  { id: 'ab-hero', label: 'About' },
  { id: 'ab-proof', label: 'The work' },
  { id: 'ab-story', label: 'The story' },
  { id: 'ab-person', label: 'Outside it' },
  { id: 'ab-principles', label: 'Principles' },
  { id: 'ab-cta', label: 'Start' },
]

// Where on screen you count as reading. The ink is measured to here,
// so it reaches a section's dot as that section arrives rather than a
// screen early.
const READ_LINE = 0.42

const VB_W = 40
const VB_H = 1000
const PATH = 'M20 0 C20 90 8 140 8 220 C8 300 32 350 32 430 C32 510 10 560 10 640 C10 720 30 770 30 850 C30 920 20 960 20 1000'

type Sample = { y: number; x: number }
type Mark = { label: string; pct: number; xPct: number; active: boolean }

export default function StoryThread() {
  const [inkH, setInkH] = useState(0)   // 0..1 of the strip's height
  const [marks, setMarks] = useState<Mark[]>([])
  const pathRef = useRef<SVGPathElement | null>(null)
  const tableRef = useRef<Sample[]>([])

  useEffect(() => {
    const path = pathRef.current
    if (!path) return
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let raf = 0

    // Sample the curve once. Its shape is fixed in viewBox units, so
    // this never needs redoing, and it turns every later lookup into
    // an interpolation instead of a search.
    const L = path.getTotalLength()
    const N = 240
    const table: Sample[] = []
    for (let i = 0; i <= N; i++) {
      const pt = path.getPointAtLength((L * i) / N)
      table.push({ y: pt.y, x: pt.x })
    }
    tableRef.current = table

    // Height fraction -> where that height sits on the curve.
    const at = (hFrac: number) => {
      const t = tableRef.current
      const y = Math.min(VB_H, Math.max(0, hFrac * VB_H))
      let lo = 0
      let hi = t.length - 1
      while (lo < hi) {
        const mid = (lo + hi) >> 1
        if (t[mid].y < y) lo = mid + 1
        else hi = mid
      }
      const b = t[lo]
      const a = t[Math.max(0, lo - 1)]
      const span = b.y - a.y
      const k = span > 0 ? (y - a.y) / span : 0
      return { xPct: ((a.x + (b.x - a.x) * k) / VB_W) * 100 }
    }

    const read = () => {
      raf = 0
      const vh = innerHeight
      const docH = Math.max(
        document.body.scrollHeight,
        document.documentElement.scrollHeight,
      )
      if (docH <= 0) return

      // Fixed positions in the page. The floor keeps the first dot
      // clear of the nav, where it sat invisible and the index looked
      // like it was missing its first entry.
      const rows: Mark[] = SECTIONS.map(s => {
        const el = document.querySelector<HTMLElement>('.' + s.id)
        const top = el ? el.getBoundingClientRect().top + scrollY : 0
        const pct = Math.min(0.97, Math.max(0.025, top / docH))
        return { label: s.label, pct, xPct: at(pct).xPct, active: false }
      })

      const atBottom = scrollY + vh >= docH - 2
      const p = atBottom
        ? 1
        : Math.min(1, Math.max(0, (scrollY + vh * READ_LINE) / docH))

      let activeIdx = 0
      for (let i = 0; i < rows.length; i++) if (p >= rows[i].pct) activeIdx = i
      rows[activeIdx].active = true

      setMarks(rows)
      setInkH(p)
    }

    if (reduced) {
      read()
      return
    }

    const onScroll = () => { if (!raf) raf = requestAnimationFrame(read) }
    read()
    addEventListener('scroll', onScroll, { passive: true })
    addEventListener('resize', onScroll)

    const ro = new ResizeObserver(() => onScroll())
    ro.observe(document.body)

    // The pinned section is still being set up during the first frames,
    // so re-read a few times while the layout settles.
    const settle = [120, 400, 900, 1800].map(ms => setTimeout(onScroll, ms))

    return () => {
      cancelAnimationFrame(raf)
      settle.forEach(clearTimeout)
      ro.disconnect()
      removeEventListener('scroll', onScroll)
      removeEventListener('resize', onScroll)
    }
  }, [])

  const active = marks.find(m => m.active)

  return (
    <>
    {/* The phone gets the same information in a different object. The
        curve needs a margin to wander in and a phone has none, so on a
        phone the thread is a progress line at the foot of the screen
        carrying the section name. It sits at the bottom rather than
        under the nav because the nav changes height on scroll, and
        because the site already puts a status bar there on /paid-media. */}
    <div className="thr-bar" aria-hidden="true">
      <span className="thr-bar-track">
        <i className="thr-bar-fill" style={{ transform: `scaleX(${inkH})` }} />
      </span>
      <span className="thr-bar-label">{active ? active.label : ''}</span>
    </div>

    <div className="thr" aria-hidden="true">
      <svg className="thr-svg" viewBox={`0 0 ${VB_W} ${VB_H}`} preserveAspectRatio="none">
        <defs>
          <clipPath id="thr-clip" clipPathUnits="userSpaceOnUse">
            <rect x="0" y="0" width={VB_W} height={Math.max(0, inkH * VB_H)} />
          </clipPath>
        </defs>
        <path className="thr-track" d={PATH} ref={pathRef} />
        <path className="thr-draw" d={PATH} clipPath="url(#thr-clip)" />
      </svg>

      <div className="thr-marks">
        {marks.map(m => (
          <span
            key={m.label}
            className={'thr-mk' + (m.active ? ' is-active' : '')}
            style={{ top: `${m.pct * 100}%`, left: `${m.xPct}%` }}
          >
            <span className="thr-mk-dot" />
            <span className="thr-mk-label">{m.label}</span>
          </span>
        ))}
      </div>
    </div>
    </>
  )
}
