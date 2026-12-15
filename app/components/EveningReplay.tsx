'use client'
import { useState, useEffect, useRef } from 'react'

const leads = [
  ['David Lin', '8:04 PM', 980],
  ['Kelsey Thomas', '9:21 PM', 2400],
  ['James Nguyen', '10:08 PM', 1850],
  ['Marcus Alvarez', '11:42 PM', 4200],
] as const
const totals = leads.map((_, i) =>
  leads.slice(0, i + 1).reduce((sum, row) => sum + row[2], 0),
)
const positions = [8, 40, 60, 94]
const levels = totals.map((v) => 120 - v / 92)
const line =
  positions.reduce((path, x, i) => {
    const y = i ? levels[i - 1] : 120
    return (
      path +
      ' H' +
      (x * 10 - 56) +
      ' C' +
      (x * 10 - 24) +
      ' ' +
      y +
      ' ' +
      (x * 10 - 32) +
      ' ' +
      levels[i] +
      ' ' +
      x * 10 +
      ' ' +
      levels[i]
    )
  }, 'M0 120') + ' H1000'
export default function EveningReplay() {
  const [step, setStep] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [seen, setSeen] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const observer = new IntersectionObserver(
      ([e]) => setSeen(e.isIntersecting),
      { threshold: 0.35 },
    )
    observer.observe(root.current!)
    setPlaying(!matchMedia('(prefers-reduced-motion: reduce)').matches)
    return () => observer.disconnect()
  }, [])
  useEffect(() => {
    if (!playing || !seen) return
    const id = setTimeout(() => {
      if (step < 3) setStep(step + 1)
      else setPlaying(false)
    }, 2300)
    return () => clearTimeout(id)
  }, [playing, seen, step])
  function pick(i: number) {
    setStep(i)
    setPlaying(false)
  }
  return (
    <div className="evening" ref={root}>
      <div className="ev-head">
        <div>
          <p>Sample evening · Four abandoned forms</p>
          <h3>
            <span key={step}>{'$' + totals[step].toLocaleString('en-US')}</span>{' '}
            in potential revenue
          </h3>
        </div>
        <button
          type="button"
          onClick={() => {
            if (!playing && step === 3) setStep(0)
            setPlaying(!playing)
          }}
        >
          {playing ? 'Pause' : step === 3 ? 'Replay' : 'Play'}
        </button>
      </div>
      <div className="ev-plot">
        <svg
          viewBox="0 0 1000 140"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="ev-fill" x2="0" y2="1">
              <stop stopColor="#ff692b" stopOpacity=".44" />
              <stop offset="1" stopColor="#ff5315" stopOpacity=".01" />
            </linearGradient>
          </defs>
          <path
            d={line}
            fill="none"
            stroke="#ffffff36"
            strokeDasharray="5 5"
            vectorEffect="non-scaling-stroke"
          />
          <g
            style={{
              clipPath: 'inset(0 ' + (100 - positions[step]) + '% 0 0)',
            }}
          >
            <path d={line + ' V140 H0 Z'} fill="url(#ev-fill)" />
            <path
              d={line}
              fill="none"
              stroke="#ff753b"
              strokeWidth="2.5"
              vectorEffect="non-scaling-stroke"
            />
          </g>
        </svg>
        {positions.map((x, i) => (
          <i
            key={x}
            style={{ left: x + '%', top: levels[i] / 1.4 + '%' }}
            className={step === i ? 'now' : step > i ? 'past' : ''}
          />
        ))}
        <input
          aria-label="Scrub through missed submissions"
          aria-valuetext={leads[step][1] + ' ' + leads[step][0]}
          type="range"
          min="0"
          max="100"
          value={positions[step]}
          onChange={(e) => {
            const v = Number(e.target.value)
            pick(
              positions.reduce(
                (best, x, i) =>
                  Math.abs(x - v) < Math.abs(positions[best] - v) ? i : best,
                0,
              ),
            )
          }}
          onKeyDown={(e) => {
            if (e.key.startsWith('Arrow')) {
              e.preventDefault()
              pick(
                Math.min(
                  3,
                  Math.max(
                    0,
                    step +
                      (['ArrowLeft', 'ArrowDown'].includes(e.key) ? -1 : 1),
                  ),
                ),
              )
            }
          }}
        />
      </div>
      <div className="ev-leads">
        {leads.map(([name, time, value], i) => (
          <button
            key={name}
            type="button"
            aria-pressed={step === i}
            onClick={() => pick(i)}
          >
            <small>{time}</small>
            <b>{name}</b>
            <span>
              <em>{'$' + value.toLocaleString('en-US')} estimated</em>
            </span>
          </button>
        ))}
      </div>
    </div>
  )
}
