'use client'

import { useEffect, useRef, useState } from 'react'
import './cost-correction.css'

/**
 * The opening argument, as the number correcting itself.
 *
 * The account panel further down the page already makes this point,
 * but it makes it three screens in. This is the same month and the
 * same spend read two ways, at the size the argument deserves, in the
 * first screen.
 *
 * The figures are the panel's own: $13,690 of spend, 18 conversions
 * recorded against 54 that actually happened, so $761 per client
 * against $254. They are an illustration of what fixing measurement
 * does, not a claim about a named account, and the caption says so.
 */

type Pair = {
  from: number
  to: number
  prefix?: string
  label: string
  note: string
}

const PAIRS: Pair[] = [
  {
    from: 761,
    to: 254,
    prefix: '$',
    label: 'Cost per client',
    note: 'What you thought you were paying, against what you were paying.',
  },
  {
    from: 18,
    to: 54,
    label: 'Clients the platforms could see',
    note: 'The other 36 happened. Nothing in the account knew about them.',
  },
]

const EASE = (t: number) => 1 - Math.pow(1 - t, 3)

function Figure({ pair, go }: { pair: Pair; go: boolean }) {
  const [n, setN] = useState(pair.from)
  const [done, setDone] = useState(false)

  useEffect(() => {
    if (!go) return
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setN(pair.to)
      setDone(true)
      return
    }

    let raf = 0
    let start = 0
    const DUR = 1100
    // Hold on the wrong number first. The correction only reads as a
    // correction if you saw what it is correcting.
    const hold = setTimeout(() => {
      setDone(true)
      const step = (t: number) => {
        if (!start) start = t
        const k = Math.min(1, (t - start) / DUR)
        setN(Math.round(pair.from + (pair.to - pair.from) * EASE(k)))
        if (k < 1) raf = requestAnimationFrame(step)
      }
      raf = requestAnimationFrame(step)
    }, 900)

    return () => { clearTimeout(hold); cancelAnimationFrame(raf) }
  }, [go, pair.from, pair.to])

  return (
    <div className={'cc-fig' + (done ? ' is-fixed' : '')}>
      <div className="cc-track" aria-hidden="true"><i /></div>
      <p className="cc-num">
        {pair.prefix}
        <span className="cc-digits">{n.toLocaleString()}</span>
      </p>
      <p className="cc-label">{pair.label}</p>
      <p className="cc-note">{pair.note}</p>
    </div>
  )
}

export default function CostCorrection() {
  const ref = useRef<HTMLDivElement | null>(null)
  const [go, setGo] = useState(false)

  useEffect(() => {
    const el = ref.current
    if (!el || go) return
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { setGo(true); io.disconnect() }
    }, { threshold: 0.4 })
    io.observe(el)
    return () => io.disconnect()
  }, [go])

  return (
    <div className={'cc' + (go ? ' is-on' : '')} ref={ref}>
      <div className="cc-head">
        <span className="cc-eyebrow">One month, measured twice</span>
        <span className="cc-spend">$13,690 spent either way</span>
      </div>

      <div className="cc-figs">
        {PAIRS.map(p => <Figure key={p.label} pair={p} go={go} />)}
      </div>

      <p className="cc-foot">
        Nothing about the campaigns changed. The tracking was wrong, so every
        decision made from it was made on the first number. This is an illustration
        of what fixing measurement does, not a result from a named account.
      </p>
    </div>
  )
}
