'use client'

import { useEffect, useState } from 'react'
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

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setProgress(1)
      setPassed(MARKS.map(() => true))
      return
    }

    let raf = 0

    // One ruler for both the marks and the line: the height of the
    // document. Measuring the marks against the scrollable range instead
    // (document height minus one viewport) inflated every position, and
    // the error grew the further down the page you went.
    const docH = () => Math.max(
      document.body.scrollHeight,
      document.documentElement.scrollHeight,
    )

    const measure = () => {
      const h = docH()
      if (h <= 0) return
      setOffsets(MARKS.map(m => {
        const el = document.querySelector<HTMLElement>('.' + m.id)
        if (!el) return 0
        const top = el.getBoundingClientRect().top + scrollY
        return Math.min(1, Math.max(0, top / h))
      }))
    }

    const read = () => {
      raf = 0
      const h = docH()
      // How much of the page you have seen, not how far you have
      // scrolled. The tip then sits at the bottom of your viewport, and
      // the line finishes exactly when the page does.
      const p = h > 0 ? Math.min(1, Math.max(0, (scrollY + innerHeight) / h)) : 0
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

    // The pinned story adds its spacer after first paint, which changes
    // the document height. A timeout would be a guess at when; this
    // catches it whenever it happens, including on a later reflow.
    const ro = new ResizeObserver(() => onResize())
    ro.observe(document.body)

    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      removeEventListener('scroll', onScroll)
      removeEventListener('resize', onResize)
    }
  }, [])

  return (
    <div className="thr" aria-hidden="true">
      <svg className="thr-svg" viewBox="0 0 40 1000" preserveAspectRatio="none">
        <path className="thr-track" d={PATH} />
        {/*
          pathLength normalises the path to 1, so the dash maths stops
          depending on the geometry. getTotalLength() returns user units
          (~1005 here) while vector-effect: non-scaling-stroke computes
          dashes in screen space (~905), so the pattern wrapped and drew
          the tail of the previous dash at the bottom of the line while
          the head drew at the top.
        */}
        <path
          className="thr-draw"
          d={PATH}
          pathLength={1}
          style={{ strokeDasharray: 1, strokeDashoffset: 1 - progress }}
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
