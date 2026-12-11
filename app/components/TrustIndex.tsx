'use client'

import { useEffect, useRef, useState } from 'react'

/**
 * A section index for /trust.
 *
 * The page is a reference document: six and a half thousand pixels of
 * compliance answers with no way to get to the one you came for. People
 * arrive at it with a single question (do you store card data, is it
 * HIPAA ready, where does the data sit) and were made to scroll for it.
 *
 * Desktop only, by design. A rail beside the text is worth the width
 * there and worth nothing on a phone, where it would push the thing you
 * came to read below the fold.
 */

export const TRUST_SECTIONS = [
  { id: 'capture', n: '01', label: 'What we capture' },
  { id: 'responsibilities', n: '02', label: 'Customer responsibilities' },
  { id: 'security', n: '03', label: 'Security posture' },
  { id: 'tcpa', n: '04', label: 'TCPA & voice callback' },
  { id: 'retention', n: '05', label: 'Data retention' },
  { id: 'subprocessors', n: '06', label: 'Subprocessors' },
  { id: 'healthcare', n: '07', label: 'Healthcare & HIPAA' },
  { id: 'contact', n: '08', label: 'Contact' },
]

export default function TrustIndex() {
  const [active, setActive] = useState(TRUST_SECTIONS[0].id)
  const ratios = useRef<Record<string, number>>({})

  useEffect(() => {
    const nodes = TRUST_SECTIONS
      .map(s => document.getElementById(s.id))
      .filter((n): n is HTMLElement => !!n)
    if (!nodes.length) return

    // Whichever section is showing the most wins, rather than whichever
    // crossed a line last. Near the end of the page the final sections
    // are short and a line test leaves the rail stuck on the one before.
    const io = new IntersectionObserver(
      entries => {
        for (const e of entries) ratios.current[e.target.id] = e.isIntersecting ? e.intersectionRatio : 0
        let best = ''
        let bestRatio = 0
        for (const [id, r] of Object.entries(ratios.current)) {
          if (r > bestRatio) { bestRatio = r; best = id }
        }
        if (best) setActive(best)
      },
      { threshold: [0, 0.15, 0.35, 0.6, 0.9], rootMargin: '-80px 0px -45% 0px' },
    )
    nodes.forEach(n => io.observe(n))
    return () => io.disconnect()
  }, [])

  return (
    <nav className="trust-index" aria-label="Sections">
      <p className="trust-index-label">On this page</p>
      <ul className="trust-index-list">
        {TRUST_SECTIONS.map(s => (
          <li key={s.id}>
            <a
              href={`#${s.id}`}
              className={`trust-index-link${active === s.id ? ' is-on' : ''}`}
              aria-current={active === s.id ? 'true' : undefined}
            >
              <span className="trust-index-n">{s.n}</span>
              <span>{s.label}</span>
            </a>
          </li>
        ))}
      </ul>
    </nav>
  )
}
