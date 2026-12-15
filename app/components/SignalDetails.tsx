'use client'
import { useState } from 'react'

export function Benchmark() {
  const [mobile, choose] = useState(false)
  const lost = mobile ? 52 : 48
  return (
    <div className="bench-graphic">
      <div className="bench-line">
        <strong>{lost}%</strong>
        <div role="group" aria-label="Form benchmark">
          <button
            type="button"
            onClick={() => choose(false)}
            aria-pressed={!mobile}
          >
            All devices
          </button>
          <button
            type="button"
            onClick={() => choose(true)}
            aria-pressed={mobile}
          >
            Mobile
          </button>
        </div>
      </div>
      <p>of form starters leave before submitting.</p>
      <div className="hundred" aria-hidden="true">
        {Array.from({ length: 100 }, (_, i) => (
          <i
            key={i}
            className={i < lost ? 'miss' : ''}
            style={{ transitionDelay: (i % 20) * 22 + 'ms' }}
          />
        ))}
      </div>
      <div className="bench-key">
        <span>{lost} left</span>
        <span>{100 - lost} submitted</span>
      </div>
    </div>
  )
}

export function BreakEven() {
  const [value, change] = useState(1000)
  const wins = Math.ceil(397 / value)
  return (
    <div className="wins">
      <label htmlFor="perwin">
        Profit per new customer <b>{'$' + value.toLocaleString('en-US')}</b>
      </label>
      <input
        id="perwin"
        type="range"
        min="50"
        max="5000"
        step="50"
        value={value}
        onChange={(e) => change(+e.target.value)}
        style={{
          background:
            'linear-gradient(90deg,#ff7236 ' +
            (value - 50) / 49.5 +
            '%,#38383a 0)',
        }}
      />
      <div className="wins-scale">
        <span>$50</span>
        <span>$5,000</span>
      </div>
      <p aria-live="polite">
        <strong key={wins}>{wins}</strong>
        <span>
          {wins === 1 ? 'extra customer covers' : 'extra customers cover'} the
          monthly fee.
        </span>
      </p>
      <small>
        Illustration based on your profit per sale before the subscription fee.
      </small>
    </div>
  )
}
export function Threads() {
  return (
    <svg
      className="threads"
      viewBox="0 0 1200 480"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      {Array.from({ length: 45 }, (_, i) => {
        const d =
          'M-5 ' +
          (475 - i * 6) +
          ' C290 ' +
          (90 + i * 12) +
          ' 325 ' +
          (600 - i * 4) +
          ' 593 ' +
          (429 - i * 1.3) +
          ' S1050 ' +
          (350 - i * 10) +
          ' 1205 ' +
          (30 + i * 10)
        return (
          <g key={i}>
            <path d={d} stroke="#ff7840" opacity={0.12 + i * 0.006} />
            {i % 5 === 0 && (
              <path
                d={d}
                stroke="#ffb282"
                className="spark"
                pathLength="100"
                style={{
                  animationDelay: -i * 0.23 + 's',
                  animationDuration: 4 + i * 0.09 + 's',
                }}
              />
            )}
          </g>
        )
      })}
    </svg>
  )
}
