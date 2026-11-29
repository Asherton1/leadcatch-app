'use client'

import { useEffect, useRef, useState } from 'react'
import './story-thread.css'

/**
 * The thread.
 *
 * A scroll progress line down the margin, with the sections marked on
 * it. Two earlier attempts got the relationship between those wrong.
 *
 * First the ink was measured to the bottom of the viewport, so it
 * reached a section's mark a whole screen before you got there. Then
 * the marks were moved to ride their sections, which fixed the
 * alignment but meant the ink ended at a target that travels upward as
 * you read, so the progress line ran backwards.
 *
 * The reading line is what reconciles them. Marks sit at fixed
 * positions in the page, the ink grows with scroll and never retreats,
 * and because the ink is measured to the point on screen where you
 * actually read, it arrives at a mark exactly as that section does.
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

// Where on screen you are considered to be reading. The ink is measured
// to here, and a section becomes current when its top crosses it.
const READ_LINE = 0.42

const PATH = 'M20 0 C20 90 8 140 8 220 C8 300 32 350 32 430 C32 510 10 560 10 640 C10 720 30 770 30 850 C30 920 20 960 20 1000'

type Mark = { label: string; pct: number; active: boolean }

export default function StoryThread() {
  const [ink, setInk] = useState(0)
  const [marks, setMarks] = useState<Mark[]>([])
  const pathRef = useRef<SVGPathElement | null>(null)

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let raf = 0

    // Where along the path a given fraction of the strip's height sits.
    // The path wanders sideways, so its arc length is not proportional
    // to its height and a straight ratio leaves the ink short.
    const fracAtHeight = (path: SVGPathElement, hFrac: number) => {
      const L = path.getTotalLength()
      const targetY = hFrac * 1000
      let lo = 0
      let hi = L
      for (let i = 0; i < 18; i++) {
        const mid = (lo + hi) / 2
        if (path.getPointAtLength(mid).y < targetY) lo = mid
        else hi = mid
      }
      return L > 0 ? lo / L : 0
    }

    const read = () => {
      raf = 0
      const vh = innerHeight
      const docH = Math.max(
        document.body.scrollHeight,
        document.documentElement.scrollHeight,
      )
      if (docH <= 0) return

      // Fixed positions in the page. 0.02 keeps the first one clear of
      // the very top edge, where it would sit under the nav and read as
      // missing.
      const rows = SECTIONS.map(s => {
        const el = document.querySelector<HTMLElement>('.' + s.id)
        const top = el ? el.getBoundingClientRect().top + scrollY : 0
        return { label: s.label, pct: Math.min(0.97, Math.max(0.02, top / docH)), active: false }
      })

      // Progress measured to the reading line, so it lands on a mark as
      // that section reaches the point you read at.
      const atBottom = scrollY + vh >= docH - 2
      const p = atBottom
        ? 1
        : Math.min(1, Math.max(0, (scrollY + vh * READ_LINE) / docH))

      // Current section is the last mark the ink has reached.
      let activeIdx = 0
      for (let i = 0; i < rows.length; i++) if (p >= rows[i].pct) activeIdx = i
      rows[activeIdx].active = true

      setMarks(rows)
      const path = pathRef.current
      if (path) setInk(fracAtHeight(path, p))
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

  return (
    <div className="thr" aria-hidden="true">
      <svg className="thr-svg" viewBox="0 0 40 1000" preserveAspectRatio="none">
        <path className="thr-track" d={PATH} />
        {/* pathLength normalises the path, so the dash maths does not
            depend on the geometry, the viewBox scale or the stroke mode. */}
        <path
          className="thr-draw"
          d={PATH}
          ref={pathRef}
          pathLength={1}
          style={{ strokeDasharray: 1, strokeDashoffset: 1 - ink }}
        />
      </svg>

      <div className="thr-marks">
        {marks.map(m => (
          <span
            key={m.label}
            className={'thr-mk' + (m.active ? ' is-active' : '')}
            style={{ top: `${m.pct * 100}%` }}
          >
            <span className="thr-mk-dot" />
            <span className="thr-mk-label">{m.label}</span>
          </span>
        ))}
      </div>
    </div>
  )
}
