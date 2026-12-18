'use client'

import { useEffect, useId, useRef, useState } from 'react'
import { useAutoplay } from './useSectionPlayback'
import './integration-marquee.css'

const routes = [
  {
    label: 'Team alerts', detail: 'Channel message',
    tools: ['Slack', 'Teams'],
    icon: 'M4 4h16v12H10l-5 4v-4H4z M8 8h8 M8 12h5',
  },
  {
    label: 'CRM leads', detail: 'Via webhook',
    tools: ['HubSpot', 'Salesforce'],
    icon: 'M3 4h18v16H3z M6 16c0-4 7-4 7 0 M12 9a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0 M16 9h2 M16 13h2',
  },
  {
    label: 'Bookings', detail: 'Link in email',
    tools: ['Calendly', 'Cal.com'],
    icon: 'M4 5h16v16H4z M4 10h16 M8 3v4 M16 3v4 M9 15l2 2 4-4',
  },
  {
    label: 'Ad signals', detail: 'Lead event',
    tools: ['Google Ads', 'Meta Ads'],
    icon: 'M3 20h18 M5 16v-4 M10 16V8 M15 16V5 M20 16V2',
  },
]

// Desktop miniatures share the same clock as the platform letters.
function Instrument({ row, turn }: { row: number; turn: number }) {
  const id = useId()
  const paint = (name: string) => 'url(#' + id + name + ')'
  const copper = paint('copper')
  const ink = paint('ink')
  const rim = paint('rim')
  return (
    <span aria-hidden="true" className="pfInstrument" data-strike={turn > 0}>
      <svg viewBox="0 0 100 88" fill="none" strokeLinejoin="round" strokeLinecap="round">
        <defs>
          <linearGradient id={id + 'copper'} x2=".38" y2="1">
            <stop stopColor="#fff0bf" />
            <stop offset=".26" stopColor="#ffa25b" />
            <stop offset=".68" stopColor="#ff7134" />
            <stop offset="1" stopColor="#c84113" />
          </linearGradient>
          <linearGradient id={id + 'ink'} x2=".48" y2="1">
            <stop stopColor="#71645c" />
            <stop offset=".32" stopColor="#423934" />
            <stop offset="1" stopColor="#161516" />
          </linearGradient>
          <linearGradient id={id + 'rim'} x2=".9" y2=".6">
            <stop stopColor="#fff2db" />
            <stop offset=".35" stopColor="#fda76e" />
            <stop offset=".66" stopColor="#7b4329" />
            <stop offset="1" stopColor="#ffae68" />
          </linearGradient>
        </defs>
        {row === 0 && (
          <g transform="rotate(-7 50 44)">
            <path d="M37 18h36q13 0 13 13v15q0 9-8 12l1 11-15-10H37q-11 0-11-12V30q0-12 11-12Z" fill={ink} stroke={rim} strokeWidth="1.6" />
            <path d="M47 26h26" stroke="#fbd6b6" strokeWidth="3" />
            <g className="pfReply">
              <path d="M26 33h32q12 0 12 12v13q0 12-12 12H37L21 80l2-11q-10-2-10-12V45q0-12 13-12Z" fill="#90310f" />
              <path d="M26 29h32q12 0 12 12v13q0 12-12 12H37L21 76l2-11q-10-2-10-12V41q0-12 13-12Z" fill={copper} stroke="#ffc18a" strokeWidth="1.35" />
              {[29, 41, 53].map((x, i) => <circle key={x} className="pfDot" cx={x} cy="48" r="3.6" fill="#451c0d" style={{ animationDelay: 190 + i * 90 + 'ms' }} />)}
            </g>
          </g>
        )}
        {row === 1 && (
          <g transform="rotate(-6 50 44)">
            <path d="M13 64V24q0-5 5-5h20l8 8h32q6 0 6 6v31z" fill="#873914" stroke={rim} strokeWidth="1.6" />
            <g className="pfContact">
              <rect x="26" y="12" width="53" height="50" rx="7" fill={ink} stroke={rim} strokeWidth="1.6" />
              <circle cx="41" cy="25" r="5" fill="#ffe2be" />
              <path d="M32 39c0-11 18-11 18 0Z" fill="#ffe2be" />
              <path d="M56 26h14m-14 7h10" stroke="#ffab72" strokeWidth="3" />
            </g>
            <path d="M12 41h25l6 6h44l-5 23q-1 5-7 5H23q-6 0-7-6Z" fill="#993912" />
            <path d="M10 38h26l7 6h45l-7 23q-1 5-7 5H22q-5 0-6-5Z" fill={copper} stroke="#ffbe86" strokeWidth="1.5" />
            <path d="M39 57h20" stroke="#78300c" strokeWidth="3" />
          </g>
        )}
        {row === 2 && (
          <g transform="rotate(-6 50 44)">
            <rect x="19" y="21" width="63" height="56" rx="9" fill="#492311" stroke="#ad5c30" />
            <rect x="19" y="15" width="63" height="56" rx="9" fill={ink} stroke={rim} strokeWidth="1.6" />
            <path d="M19 33v-9q0-9 9-9h45q9 0 9 9v9Z" fill={copper} stroke="#ffc48e" />
            {[33, 67].map(x => <path key={x} d={'M' + x + ' 10v12'} stroke="#ffe2bd" strokeWidth="5" />)}
            <g className="pfPage">
              {[32, 44, 56, 68].map(x => <path key={x} d={'M' + x + ' 44v1m0 11v1'} stroke="#e5cdb6" strokeWidth="5" />)}
            </g>
            <circle cx="72" cy="61" r="17" fill={copper} stroke="#ffce97" strokeWidth="1.6" />
            <path className="pfTick" d="m64 61 6 6 11-13" pathLength="1" stroke="#421709" strokeWidth="4" />
          </g>
        )}
        {row === 3 && (
          <g>
            {[17, 31, 48, 64].map((h, i) => (
              <g key={h} transform={'translate(' + (10 + 20 * i) + ' 74)'}>
                <g className="pfBar" style={{ animationDelay: i * 75 + 'ms' }}>
                  <rect y={-h} width="12" height={h} fill={i === 3 ? copper : ink} stroke={rim} />
                  <path d={'M12 0l6-4v-' + h + 'l-6 4Z'} fill={i === 3 ? '#a33711' : '#793716'} />
                  <path d={'M0 -' + h + 'l6-4h12l-6 4Z'} fill={i === 3 ? '#fff2c9' : '#ff9e59'} />
                </g>
              </g>
            ))}
          </g>
        )}
      </svg>
    </span>
  )
}

// The top half falls forward, then the new lower half settles into place.
function Flaps({ current, previous }: { current: string; previous: string }) {
  return (
    <span className="pfLetters" aria-hidden="true">
      {Array.from(current.toUpperCase().padEnd(10), (letter, i) => {
        const before = previous.toUpperCase()[i] || ' '
        const delay = i * 32
        return (
          <span className="pfCell" key={i}>
            <span>{letter}</span>
            {before !== letter && (
              <>
                <span className="pfOldBottom" style={{ animationDelay: delay + 'ms' }}>{before}</span>
                <span className="pfFold" style={{ animationDelay: delay + 'ms' }}>{before}</span>
                <span className="pfOpen" style={{ animationDelay: delay + 175 + 'ms' }}>{letter}</span>
              </>
            )}
          </span>
        )
      })}
    </span>
  )
}

export default function IntegrationMarquee() {
  const board = useRef<HTMLDivElement>(null)
  const playing = useAutoplay(board)
  const [turn, setTurn] = useState(0)
  useEffect(() => {
    if (!playing) return
    const timer = window.setInterval(() => setTurn(n => n + 1), 2700)
    return () => window.clearInterval(timer)
  }, [playing])

  return (
    <div ref={board} id="platforms" className="pfBoard" data-rc-independent="" data-moving={playing}>
      {routes.map(({ label, detail, tools, icon }, i) => {
        const count = Math.floor((turn + routes.length - 1 - i) / routes.length)
        const current = tools[count % 2]
        const previous = count ? tools[(count - 1) % 2] : current
        return (
          <div className="pfRow" key={label}>
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round">
              <path d={icon} />
            </svg>
            <Instrument key={label + count} row={i} turn={count} />
            <div className="pfLabel">{label}<small>{detail}</small></div>
            <Flaps key={count} current={current} previous={previous} />
            <span className="pfNames">{tools.join(' · ')}</span>
          </div>
        )
      })}
    </div>
  )
}
