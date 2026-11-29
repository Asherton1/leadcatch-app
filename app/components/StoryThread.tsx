'use client'

import { useEffect, useRef, useState } from 'react'
import './story-thread.css'

/**
 * The thread.
 *
 * The About page deliberately does not run the particle field. That is
 * the product page's signature, and repeating it here made both pages
 * say the same thing with one of them having less reason to.
 *
 * This is the opposite kind of device: a single drawn line in the
 * margin, a map of the page rather than an object on it. It draws
 * itself as you scroll and marks each section as you reach it. One SVG
 * stroke, no canvas, no WebGL.
 */

type Mark = { id: string; label: string }

const MARKS: Mark[] = [
  { id: 'ab-hero', label: 'About' },
  { id: 'ab-proof', label: 'The work' },
  { id: 'ab-story', label: 'The story' },
  { id: 'ab-person', label: 'Outside it' },
  { id: 'ab-principles', label: 'Principles' },
  { id: 'ab-cta', label: 'Start' },
]

// A gentle wander, so it reads as drawn rather than as a progress bar.
// Viewbox is 40 wide and 1000 tall; the path is scaled to the viewport.
const PATH = 'M20 0 C20 90 8 140 8 220 C8 300 32 350 32 430 C32 510 10 560 10 640 C10 720 30 770 30 850 C30 920 20 960 20 1000'

export default function StoryThread() {
  const [progress, setProgress] = useState(0)
  const [passed, setPassed] = useState<boolean[]>(() => MARKS.map(() => false))
  const [offsets, setOffsets] = useState<number[]>(() => MARKS.map((_, i) => i / (MARKS.length - 1)))
  const pathRef = useRef<SVGPathElement | null>(null)
  const [len, setLen] = useState(1000)

  useEffect(() => {
    const path = pathRef.current
    if (path) setLen(path.getTotalLength())

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setProgress(1)
      setPassed(MARKS.map(() => true))
      return
    }

    let raf = 0

    // Where each section sits as a fraction of the page, so the marks on
    // the thread line up with the sections they stand for rather than
    // being spaced evenly.
    const measure = () => {
      const total = document.body.scrollHeight - innerHeight
      if (total <= 0) return
      setOffsets(MARKS.map(m => {
        const el = document.querySelector<HTMLElement>('.' + m.id)
        if (!el) return 0
        const top = el.getBoundingClientRect().top + scrollY
        return Math.min(1, Math.max(0, top / total))
      }))
    }

    const read = () => {
      raf = 0
      const total = document.body.scrollHeight - innerHeight
      const p = total > 0 ? Math.min(1, Math.max(0, scrollY / total)) : 0
      setProgress(p)
      setPassed(prev => {
        let changed = false
        const next = MARKS.map((m, i) => {
          const el = document.querySelector<HTMLElement>('.' + m.id)
          const hit = el ? el.getBoundingClientRect().top <= innerHeight * 0.55 : prev[i]
          if (hit !== prev[i]) changed = true
          return hit
        })
        return changed ? next : prev
      })
    }

    const onScroll = () => { if (!raf) raf = requestAnimationFrame(read) }
    const onResize = () => { measure(); onScroll() }

    measure()
    read()
    addEventListener('scroll', onScroll, { passive: true })
    addEventListener('resize', onResize)
    // Section heights settle after fonts and the pinned stage are set up.
    const t = setTimeout(onResize, 1200)

    return () => {
      cancelAnimationFrame(raf)
      clearTimeout(t)
      removeEventListener('scroll', onScroll)
      removeEventListener('resize', onResize)
    }
  }, [])

  return (
    <div className="thr" aria-hidden="true">
      <svg className="thr-svg" viewBox="0 0 40 1000" preserveAspectRatio="none">
        <path className="thr-track" d={PATH} ref={pathRef} />
        <path
          className="thr-draw"
          d={PATH}
          style={{ strokeDasharray: len, strokeDashoffset: len * (1 - progress) }}
        />
      </svg>

      <ol className="thr-marks">
        {MARKS.map((m, i) => (
          <li
            key={m.id}
            className={'thr-mark' + (passed[i] ? ' is-passed' : '')}
            style={{ top: `${offsets[i] * 100}%` }}
          >
            <span className="thr-dot" />
            <span className="thr-label">{m.label}</span>
          </li>
        ))}
      </ol>
    </div>
  )
}
