'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import './story-chapters.css'

/**
 * The story, open.
 *
 * It used to live behind five accordions, so a visitor saw five headlines
 * and almost none of the writing. On an About page the story is the thing
 * being sold, so nothing here is collapsed. The index on the left tracks
 * which chapter you are in; the chapters themselves are always readable.
 */

type Chapter = {
  id: string
  num: string
  eyebrow: string
  title: string
  body: React.ReactNode
}

const CHAPTERS: Chapter[] = [
  {
    id: 'problem',
    num: '01',
    eyebrow: 'The problem',
    title: 'The thing that kept nagging me.',
    body: (
      <>
        <p>For over a decade I ran campaigns for med spas, dental practices, luxury real estate and high-end services. The kind of business where one lead is worth $1,500 to $10,000.</p>
        <p>The playbook never changed. Build the funnel, run the ads, optimise the page, watch the leads arrive. And they did arrive. But something always nagged.</p>
        <p>Analytics showed the traffic. The CRM showed the submissions. Neither showed the people in between, the ones who clicked into the form, typed their name, got pulled away and vanished. Those people were invisible, and there were a lot of them.</p>
      </>
    ),
  },
  {
    id: 'turning',
    num: '02',
    eyebrow: 'The turning point',
    title: 'The form was the blind spot.',
    body: (
      <>
        <p>I was reviewing a client&rsquo;s campaign and the numbers did not add up. Traffic was solid. The landing page converted. But the gap between page views and submissions was far bigger than it had any right to be.</p>
        <p>That is when it landed. Every analytics platform on the market tracks what happens <em>before</em> the form and what happens <em>after</em>. Nobody tracks what happens <em>during</em>. The form itself was a blind spot.</p>
        <p>I went looking for a tool that captured partial form data. They were built for e-commerce carts, or required replacing your forms, or had dashboards that looked like 2014. None were built for the businesses I work with.</p>
        <p className="sc-beat">So I built one.</p>
      </>
    ),
  },
  {
    id: 'why',
    num: '03',
    eyebrow: 'Why ReCapture',
    title: 'Capture the intent before it is lost.',
    body: (
      <>
        <p>ReCapture is the recovery layer for high-ticket service businesses. One script tag captures the contact details someone enters into your form, name, email, phone, even if they never press submit. No form migration. No complex setup.</p>
        <p>Every lead appears in a clean dashboard with their details and what they are likely worth. Follow up yourself, or let recovery run automatically on the schedule you set.</p>
        <p>Form abandonment is only the entry point. The real capability, catching intent before it is lost and acting on it within sixty seconds, applies across the whole service stack. Phone abandonment. Booking drop-off. Quote requests.</p>
        <p className="sc-beat">It is the platform I wanted for ten years.</p>
      </>
    ),
  },
  {
    id: 'compliance',
    num: '04',
    eyebrow: 'Why I built it differently',
    title: 'Compliance was the foundation, not the afterthought.',
    body: (
      <>
        <p>Most abandonment tools were built between 2018 and 2023. Before TCPA tightened in April 2025, before state privacy laws had real teeth, before HIPAA enforcement reached marketing vendors. Most bolted compliance on afterwards, if at all.</p>
        <p>I built the guardrails in from the start. Contact fields only, never keystrokes and never free text. EU, UK and Switzerland geo-blocking. A master do-not-contact list enforced across SMS, email and voice. An AI voice agent that identifies itself as automated within the first fifteen seconds of every call. HIPAA-ready by design, with a BAA available for Enterprise healthcare.</p>
        <p>I built it that way because I have sat across the table from enterprise legal teams. They ask the same five questions every time, and the vendors who cannot answer them credibly do not close the deal.</p>
        <p>All of it is published openly on the <Link href="/trust" className="sc-link">trust page</Link>. What we capture, what we do not, our subprocessors, our retention policy. No NDA, no sales call.</p>
      </>
    ),
  },
  {
    id: 'data',
    num: '05',
    eyebrow: 'The part I did not expect',
    title: 'It turned out to be a data problem.',
    body: (
      <>
        <p>I built ReCapture to recover leads. Catch the people who start a form and leave, reach them before the intent goes cold. It worked, and for a while I thought that was the product.</p>
        <p>Then something occurred to me that I should have seen a decade earlier. Meta and Google only ever learn from people who press submit. Every campaign I had ever run was optimising against a fraction of the people who actually wanted something, and the channels producing careful, high-consideration buyers had been scoring worst the whole time, because hesitation looks like failure on a report that only counts submissions.</p>
        <p>So ReCapture sends those people back. Every recovered inquiry goes to Meta&rsquo;s Conversions API and Google Ads as a server-side conversion, hashed and deduplicated, weighted by how much intent the person showed.</p>
        <p>That part was not in the plan. It came out of ten years of buying media and finally being in a position to fix something I had lived with the whole time. I still run campaigns for a small number of clients, and that work is where most of this comes from. If it is relevant to you, the <Link href="/paid-media" className="sc-link">paid media side</Link> explains how I approach it.</p>
      </>
    ),
  },
]

export default function StoryChapters() {
  const [active, setActive] = useState(0)
  const rootRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    const root = rootRef.current
    if (!root) return
    const els = Array.from(root.querySelectorAll<HTMLElement>('.sc-chapter'))
    if (!els.length) return

    // Whichever chapter currently owns the middle of the viewport is the
    // one the index highlights. Cheaper and steadier than per-element
    // observers, which fight each other when chapters are tall.
    let raf = 0
    const read = () => {
      raf = 0
      const mid = innerHeight * 0.42
      let best = 0
      let bestD = Infinity
      for (let i = 0; i < els.length; i++) {
        const r = els[i].getBoundingClientRect()
        const d = Math.abs(r.top - mid)
        if (r.top <= mid + 10 && d < bestD) { bestD = d; best = i }
      }
      setActive(best)
    }
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(read) }

    read()
    addEventListener('scroll', onScroll, { passive: true })
    addEventListener('resize', onScroll)
    return () => {
      cancelAnimationFrame(raf)
      removeEventListener('scroll', onScroll)
      removeEventListener('resize', onScroll)
    }
  }, [])

  return (
    <div className="sc" ref={rootRef}>
      <nav className="sc-index" aria-label="Story chapters">
        <p className="sc-index-title">The story</p>
        <ol className="sc-index-list">
          {CHAPTERS.map((c, i) => (
            <li key={c.id} className={'sc-index-item' + (i === active ? ' is-active' : '')}>
              <a href={`#${c.id}`}>
                <span className="sc-index-num">{c.num}</span>
                <span className="sc-index-label">{c.eyebrow}</span>
              </a>
            </li>
          ))}
        </ol>
      </nav>

      <div className="sc-chapters">
        {CHAPTERS.map(c => (
          <article className="sc-chapter" id={c.id} key={c.id}>
            <header className="sc-chapter-head">
              <span className="sc-chapter-num" aria-hidden="true">{c.num}</span>
              <p className="sc-chapter-eyebrow">{c.eyebrow}</p>
              <h3 className="sc-chapter-title">{c.title}</h3>
            </header>
            <div className="sc-chapter-body">{c.body}</div>
          </article>
        ))}
      </div>
    </div>
  )
}
