'use client'

import { useEffect, useRef, useState } from 'react'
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
            <div className="pfLabel">{label}<small>{detail}</small></div>
            <Flaps key={count} current={current} previous={previous} />
            <span className="pfNames">{tools.join(' · ')}</span>
          </div>
        )
      })}
    </div>
  )
}
