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
 * margin that fills as you read.
 *
 * It used to also carry six fixed dots, one per section, placed at each
 * section's position in the document. That was a second, contradictory
 * indicator: the line said how far you had come while the dots stayed
 * where they were, so once you were past a section its dot still sat
 * mid-strip and the whole thing read as misaligned. There is one marker
 * now, it rides the end of the line, and it names the section you are
 * actually in.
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

// A gentle wander, so it reads as drawn rather than as a progress bar.
// The viewBox is 40 wide and 1000 tall, stretched to the viewport.
const PATH = 'M20 0 C20 90 8 140 8 220 C8 300 32 350 32 430 C32 510 10 560 10 640 C10 720 30 770 30 850 C30 920 20 960 20 1000'

export default function StoryThread() {
  const [progress, setProgress] = useState(0)
  const [active, setActive] = useState(0)
  const [tip, setTip] = useState({ x: 20, y: 0 })
  const pathRef = useRef<SVGPathElement | null>(null)

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let raf = 0

    const read = () => {
      raf = 0
      const docH = Math.max(
        document.body.scrollHeight,
        document.documentElement.scrollHeight,
      )
      // How much of the page you have seen, not how far you have
      // scrolled, so the line finishes exactly when the page does.
      const p = docH > 0 ? Math.min(1, Math.max(0, (scrollY + innerHeight) / docH)) : 0
      setProgress(p)

      // Put the marker on the line itself rather than beside it. The
      // path wanders across the strip, so a fixed x would drift off it.
      const path = pathRef.current
      if (path) {
        const pt = path.getPointAtLength(path.getTotalLength() * p)
        setTip({ x: pt.x, y: pt.y })
      }

      // The section you are reading is the last one whose top has passed
      // the upper part of the viewport.
      const probe = scrollY + innerHeight * 0.4
      let a = 0
      for (let i = 0; i < SECTIONS.length; i++) {
        const el = document.querySelector<HTMLElement>('.' + SECTIONS[i].id)
        if (!el) continue
        if (el.getBoundingClientRect().top + scrollY <= probe) a = i
      }
      setActive(a)
    }

    if (reduced) {
      // No scroll handler at all: show it complete and leave it alone.
      setProgress(1)
      setActive(SECTIONS.length - 1)
      return
    }

    const onScroll = () => { if (!raf) raf = requestAnimationFrame(read) }
    read()
    addEventListener('scroll', onScroll, { passive: true })
    addEventListener('resize', onScroll)

    // The pinned story adds its spacer after first paint, which changes
    // the document height. This catches that, and any later reflow.
    const ro = new ResizeObserver(() => onScroll())
    ro.observe(document.body)

    // Measured on live: the very first read after mount can land while
    // the pinned section is still being set up and report a document
    // height more than twice the real one, which leaves the line short
    // until the next scroll. Re-read a few times while it settles.
    const settle = [120, 400, 900, 1800, 3000].map(ms => setTimeout(onScroll, ms))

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
          Taking the length from getTotalLength() meant user units while
          non-scaling-stroke dashes in screen space, and the two disagreed.
        */}
        <path
          className="thr-draw"
          d={PATH}
          ref={pathRef}
          pathLength={1}
          style={{ strokeDasharray: 1, strokeDashoffset: 1 - progress }}
        />
      </svg>

      <span
        className="thr-tip"
        style={{ top: `${(tip.y / 1000) * 100}%`, left: `${(tip.x / 40) * 100}%` }}
      >
        <span className="thr-tip-dot" />
        <span className="thr-tip-label">{SECTIONS[active].label}</span>
      </span>
    </div>
  )
}
