'use client'

import { useEffect, useRef, useState } from 'react'
import './exclusion-flow.css'

/**
 * The same stream of visitors, run twice.
 *
 * Every tool in this category sends the platforms its wins. The lower lane
 * is the one nobody else draws: the bots, the four-second bounces and the
 * leads a team marked as junk, going back as a negative signal so the
 * platform stops looking for more of them.
 *
 * The mode flips on a loop rather than on a click, because the argument is
 * in the change, and a visitor who does not touch anything should still see
 * it. Nothing here claims a number.
 */

const GOOD = [
  { label: 'form started, 4 fields', short: '4 fields', delay: 0 },
  { label: 'returning, 3rd visit', short: '3rd visit', delay: 1.3 },
  { label: 'phone + email given', short: 'phone + email', delay: 2.6 },
  { label: 'form started, 5 fields', short: '5 fields', delay: 3.9 },
]

const JUNK = [
  { label: 'bot, filled hidden field', short: 'bot', delay: 0.65 },
  { label: 'bounced in 4s', short: 'bounced in 4s', delay: 1.95 },
  { label: 'marked junk by your team', short: 'marked junk', delay: 3.25 },
  { label: 'disposable address', short: 'disposable', delay: 4.55 },
]

export default function ExclusionFlow() {
  const ref = useRef<HTMLDivElement | null>(null)
  const [live, setLive] = useState(false)
  const [rc, setRc] = useState(false)

  // only run while it is on screen
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => setLive(e.isIntersecting), { threshold: 0.3 })
    io.observe(el)
    return () => io.disconnect()
  }, [])

  useEffect(() => {
    if (!live) return
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { setRc(true); return }
    const id = setInterval(() => setRc(v => !v), 5200)
    return () => clearInterval(id)
  }, [live])

  return (
    <div className={'xf' + (rc ? ' is-rc' : '')} ref={ref}>
      <div className="xf-modes" role="presentation">
        <span className={'xf-mode' + (rc ? '' : ' is-on')}>Every other tool</span>
        <span className={'xf-mode' + (rc ? ' is-on' : '')}>ReCapture</span>
      </div>

      <div className="xf-rig">
        <div className="xf-src">
          <p className="xf-cap">Your form</p>
          <div className="xf-form" aria-hidden="true"><i /><i /><i /></div>
        </div>

        <div className="xf-lanes">
          <span className="xf-lane-tag xf-tag-good">Worth having</span>
          <span className="xf-lane xf-lane-good" />

          <span className="xf-lane-tag xf-tag-junk">Never real</span>
          <span className="xf-lane xf-lane-junk" />
          <span className="xf-cliff" aria-hidden="true" />
          <span className="xf-drop">dropped, platform never hears about it</span>

          {live && GOOD.map((c, i) => (
            <span
              className={'xf-trav xf-trav-good' + (i % 2 ? ' xf-hide-sm' : '')}
              key={c.label}
              style={{ animationDelay: `${c.delay}s` }}
            >
              <span className="xf-chip xf-chip-good">
                <span className="xf-sign">+</span><span className="xf-long">{c.label}</span><span className="xf-short">{c.short}</span>
              </span>
            </span>
          ))}

          {live && JUNK.map((c, i) => (
            <span
              className={'xf-trav xf-trav-junk' + (i % 2 ? ' xf-hide-sm' : '')}
              key={c.label}
              style={{ animationDelay: `${c.delay}s` }}
            >
              <span className="xf-chip xf-chip-junk">
                <span className="xf-sign">{rc ? '−' : '×'}</span><span className="xf-long">{c.label}</span><span className="xf-short">{c.short}</span>
              </span>
            </span>
          ))}
        </div>

        <div className="xf-dest">
          <p className="xf-cap">Learns from</p>
          <div className="xf-plat">
            <span className="xf-plat-name">Meta</span>
            <span className="xf-plat-sub">{rc ? 'both signals' : 'wins only'}</span>
          </div>
          <div className="xf-plat">
            <span className="xf-plat-name">Google Ads</span>
            <span className="xf-plat-sub">{rc ? 'both signals' : 'wins only'}</span>
          </div>
        </div>
      </div>

      <p className="xf-foot">
        {rc
          ? <>The platform now knows what a bad lead looks like, so it stops going out to find more of them. <strong>No other tool in this category sends that signal.</strong></>
          : <>Only the wins ever reach the platform. It has no idea what failure looks like, <strong>so it keeps finding you more of it.</strong></>}
      </p>
    </div>
  )
}
