'use client'

import { useEffect, useState } from 'react'
import './story-thread.css'

/**
 * The thread: a scroll progress line down the margin with the page's
 * sections marked on it.
 *
 * The line is straight on purpose. It used to wander sideways, which
 * looked better in isolation and caused both of the bugs that took
 * this through four rewrites: the dots sat at a fixed x while the line
 * moved, so they were never on it, and the path's arc length stopped
 * being proportional to its height, so every position had to be solved
 * for instead of simply computed. Straight means a dot at y sits on
 * the line at y, by construction, and the ink at fraction p ends at
 * height p. Nothing to get wrong.
 *
 * The ink is measured to the reading line rather than to the bottom of
 * the viewport, so it reaches a section's dot exactly as that section
 * arrives, not a screen early.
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
// and a section becomes current when its top crosses it.
const READ_LINE = 0.42

type Mark = { label: string; pct: number; active: boolean }

export default function StoryThread() {
  const [ink, setInk] = useState(0)
  const [marks, setMarks] = useState<Mark[]>([])

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let raf = 0

    const read = () => {
      raf = 0
      const vh = innerHeight
      const docH = Math.max(
        document.body.scrollHeight,
        document.documentElement.scrollHeight,
      )
      if (docH <= 0) return

      // Fixed positions in the page. The floor keeps the first dot clear
      // of the nav, where it sat invisible and the index looked like it
      // was missing its first entry.
      const rows = SECTIONS.map(s => {
        const el = document.querySelector<HTMLElement>('.' + s.id)
        const top = el ? el.getBoundingClientRect().top + scrollY : 0
        return {
          label: s.label,
          pct: Math.min(0.97, Math.max(0.025, top / docH)),
          active: false,
        }
      })

      const atBottom = scrollY + vh >= docH - 2
      const p = atBottom
        ? 1
        : Math.min(1, Math.max(0, (scrollY + vh * READ_LINE) / docH))

      let activeIdx = 0
      for (let i = 0; i < rows.length; i++) if (p >= rows[i].pct) activeIdx = i
      rows[activeIdx].active = true

      setMarks(rows)
      setInk(p)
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
      {/* The line. A plain element, not an SVG path: it is straight, so
          height is the only thing that needs to be right. */}
      <span className="thr-track" />
      <span className="thr-ink" style={{ height: `${ink * 100}%` }} />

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
