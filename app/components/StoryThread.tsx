'use client'

import { useEffect, useRef, useState } from 'react'
import './story-thread.css'

/**
 * The thread: a margin index, not a progress bar.
 *
 * The earlier version placed each label by how far through the document
 * its section began, which is a progress model. That put the label for
 * the section you were reading somewhere else entirely, because the
 * pinned story takes 44% of the page's scroll while occupying one
 * screen of it.
 *
 * Here every label sits at its own section's position on screen and
 * moves with it, the way a margin note does. The ink is drawn down to
 * the label of the section you are actually in, so the line and the
 * labels cannot disagree: the end of the ink is the active label.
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

// A gentle wander, so it reads as drawn rather than as a bar. The
// viewBox is 40 wide and 1000 tall, stretched to the viewport.
const PATH = 'M20 0 C20 90 8 140 8 220 C8 300 32 350 32 430 C32 510 10 560 10 640 C10 720 30 770 30 850 C30 920 20 960 20 1000'

type Placed = { label: string; y: number; on: boolean; active: boolean }

export default function StoryThread() {
  const [ink, setInk] = useState(0)
  const [placed, setPlaced] = useState<Placed[]>([])
  const pathRef = useRef<SVGPathElement | null>(null)

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let raf = 0

    // Where along the path a given screen height sits. The path wanders
    // sideways, so its arc length is not proportional to its height and
    // a straight ratio would leave the ink short of the label.
    const fracAtY = (path: SVGPathElement, targetY: number, boxH: number) => {
      if (boxH <= 0) return 0
      const L = path.getTotalLength()
      let lo = 0
      let hi = L
      for (let i = 0; i < 18; i++) {
        const mid = (lo + hi) / 2
        const y = (path.getPointAtLength(mid).y / 1000) * boxH
        if (y < targetY) lo = mid
        else hi = mid
      }
      return L > 0 ? lo / L : 0
    }

    const read = () => {
      raf = 0
      const vh = innerHeight
      const path = pathRef.current
      const boxH = path ? (path.ownerSVGElement?.getBoundingClientRect().height ?? vh) : vh

      // Each label sits where its own section currently is.
      const rows = SECTIONS.map(s => {
        const el = document.querySelector<HTMLElement>('.' + s.id)
        if (!el) return { label: s.label, y: 0, on: false, active: false, rawTop: Infinity, bottom: -Infinity }
        const r = el.getBoundingClientRect()
        return {
          label: s.label,
          y: Math.min(vh - 14, Math.max(14, r.top)),
          on: r.bottom > 24 && r.top < vh - 24,
          active: false,
          rawTop: r.top,
          bottom: r.bottom,
        }
      })

      // The section you are reading is the last one that has reached the
      // upper part of the screen and has not yet left it.
      let activeIdx = 0
      for (let i = 0; i < rows.length; i++) {
        if (rows[i].rawTop <= vh * 0.42 && rows[i].bottom > vh * 0.12) activeIdx = i
        else if (rows[i].rawTop <= vh * 0.42) activeIdx = i
      }
      rows[activeIdx].active = true

      setPlaced(rows.map(({ label, y, on, active }) => ({ label, y, on, active })))

      // The ink ends at the active label, so the line and the labels
      // cannot drift apart.
      if (path) setInk(fracAtY(path, rows[activeIdx].y, boxH))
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
        {/*
          pathLength normalises the path to 1, so the dash maths does not
          depend on the geometry, the viewBox scale or the stroke mode.
        */}
        <path
          className="thr-draw"
          d={PATH}
          ref={pathRef}
          pathLength={1}
          style={{ strokeDasharray: 1, strokeDashoffset: 1 - ink }}
        />
      </svg>

      {placed.map(p => (
        <span
          key={p.label}
          className={
            'thr-mk' + (p.active ? ' is-active' : '') + (p.on ? '' : ' is-off')
          }
          style={{ top: `${p.y}px` }}
        >
          <span className="thr-mk-dot" />
          <span className="thr-mk-label">{p.label}</span>
        </span>
      ))}
    </div>
  )
}
