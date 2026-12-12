'use client'

import { useEffect, useRef } from 'react'
import Link from 'next/link'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import './story-chapters.css'

gsap.registerPlugin(ScrollTrigger)
ScrollTrigger.config({ ignoreMobileResize: true })

/**
 * The story, as a pinned scrub.
 *
 * It was accordions first, which hid it, then an open vertical read,
 * which was honest but ran the page to eleven screens on a phone and
 * needed a tab strip to navigate. This is the homepage's own grammar
 * instead: one chapter holds the viewport, scroll advances the playhead,
 * the copy crossfades with directional travel as it goes.
 *
 * Chapters are written to fit a single phone viewport. That constraint
 * is the point, it is what turns six screens of prose into three.
 *
 * Nothing in the scroll path touches React state. The handler writes to
 * cached DOM refs, so scrolling never triggers a re-render.
 */

type Chapter = {
  id: string
  num: string
  /* Short enough to sit in the index beside the prose. The eyebrows run
     to five words and could not. */
  label: string
  eyebrow: string
  title: string
  body: React.ReactNode
}

const CHAPTERS: Chapter[] = [
  {
    id: 'problem',
    label: 'The problem',
    num: '01',
    eyebrow: 'The problem',
    title: 'The thing that kept nagging me.',
    body: (
      <>
        <p>For over a decade I ran campaigns for med spas, dental practices, luxury real estate and high-end services. The kind of business where one lead is worth $1,500 to $10,000.</p>
        <p>Analytics showed the traffic. The CRM showed the submissions. Neither showed the people in between, the ones who clicked into the form, typed their name, got pulled away and vanished.</p>
        <p>Those people were invisible. And there were a lot of them.</p>
      </>
    ),
  },
  {
    id: 'turning',
    label: 'The turning point',
    num: '02',
    eyebrow: 'The turning point',
    title: 'The form was the blind spot.',
    body: (
      <>
        <p>I was reviewing a client&rsquo;s campaign and the numbers did not add up. Traffic was solid, the page converted, but the gap between views and submissions was far bigger than it had any right to be.</p>
        <p>Every analytics platform tracks what happens <em>before</em> the form and what happens <em>after</em>. Nobody tracks what happens <em>during</em>. The form itself was a blind spot.</p>
        <p>The tools that existed were built for e-commerce carts, or wanted me to replace my forms entirely. None were built for the businesses I work with.</p>
      </>
    ),
  },
  {
    id: 'why',
    label: 'The fix',
    num: '03',
    eyebrow: 'Why ReCapture',
    title: 'Capture the intent before it is lost.',
    body: (
      <>
        <p>One script tag captures the contact details someone enters into your form, name, email, phone, even if they never press submit. No migration, no developer.</p>
        <p>Every lead lands in a dashboard with their details and what they are likely worth. Follow up yourself, or let recovery run on the schedule you set.</p>
        <p>Form abandonment is only the entry point. Catching intent before it is lost applies just as well to phone abandonment, booking drop-off and quote requests.</p>
      </>
    ),
  },
  {
    id: 'compliance',
    label: 'The guardrails',
    num: '04',
    eyebrow: 'Why I built it differently',
    title: 'Compliance was the foundation.',
    body: (
      <>
        <p>Most abandonment tools were built between 2018 and 2023. Before TCPA tightened, before state privacy laws had real teeth, before HIPAA enforcement reached marketing vendors. Most bolted compliance on afterwards.</p>
        <p>I built the guardrails in from the start. Contact fields only, never keystrokes and never free text. EU, UK and Switzerland geo-blocking. A master do-not-contact list across SMS, email and voice. HIPAA-ready by design.</p>
        <p>I have sat across the table from enterprise legal teams. They ask the same five questions every time, and all of my answers are published on the <Link href="/trust" className="sc-link">trust page</Link>.</p>
      </>
    ),
  },
  {
    id: 'data',
    label: 'What it became',
    num: '05',
    eyebrow: 'The part I did not expect',
    title: 'It turned out to be a data problem.',
    body: (
      <>
        <p>I built ReCapture to recover leads, and for a while I thought that was the product.</p>
        <p>Then something occurred to me that I should have seen a decade earlier. Meta and Google only ever learn from people who press submit. Every campaign I had run was optimising against a fraction of the people who actually wanted something, and the channels producing careful, high-consideration buyers scored worst the whole time, because hesitation looks like failure on a report that only counts submissions.</p>
        <p>So ReCapture sends those people back, as server-side conversions weighted by intent. That part was never in the plan.</p>
      </>
    ),
  },
]

const LAST = CHAPTERS.length - 1

const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x)
const ease = (x: number) => x * x * (3 - 2 * x)
const smoothstep = (a: number, b: number, x: number) => ease(clamp01((x - a) / (b - a)))

export default function StoryChapters() {
  const sectionRef = useRef<HTMLDivElement | null>(null)
  const pinRef = useRef<HTMLDivElement | null>(null)
  const blocksRef = useRef<HTMLDivElement | null>(null)
  const indexRef = useRef<HTMLOListElement | null>(null)

  useEffect(() => {
    const section = sectionRef.current
    const pin = pinRef.current
    const wrap = blocksRef.current
    if (!section || !pin || !wrap) return

    const blocks = Array.from(wrap.querySelectorAll<HTMLElement>('.sc-block'))
    const ghosts = Array.from(wrap.querySelectorAll<HTMLElement>('.sc-ghost'))
    const count = section.querySelector<HTMLElement>('.sc-count b')
    const rows = indexRef.current
      ? Array.from(indexRef.current.querySelectorAll<HTMLElement>('.sc-ix-row'))
      : []

    let lastCount = -1

    // s is the playhead, 0 .. LAST. Everything on screen is a function of it.
    const apply = (s: number) => {
      for (let i = 0; i < blocks.length; i++) {
        const d = s - i
        const k = Math.min(1, Math.abs(d))
        // Opacity reaches zero at |d| = 0.5 and neighbours are 1 apart,
        // so at most one chapter is ever legible. A linear crossfade
        // leaves two stacked at half opacity, which cannot be read.
        const op = 1 - smoothstep(0.44, 0.5, k)
        const b = blocks[i]
        b.style.opacity = op.toFixed(4)
        // Travel only, no scale. Scaling live text makes it swim during
        // the swap, and at 44px the slide read as a jump rather than a
        // hand-off. Easing the travel instead of moving it linearly is
        // what makes the chapter arrive rather than slide past.
        const travel = -Math.sign(d) * ease(Math.min(1, Math.abs(d))) * 26
        b.style.transform = `translate3d(0, ${travel.toFixed(2)}px, 0)`
        b.style.filter = op > 0.995 ? 'none' : `blur(${((1 - op) * 2.4).toFixed(2)}px)`
        b.style.visibility = op < 0.004 ? 'hidden' : 'visible'
        b.style.pointerEvents = op > 0.5 ? 'auto' : 'none'

        // The numeral is part of the chapter now rather than a watermark
        // behind it, so it carries the chapter's own opacity and travels
        // with the text instead of drifting at its own speed.
        if (ghosts[i]) {
          ghosts[i].style.opacity = op.toFixed(4)
          ghosts[i].style.transform = `translate3d(0, ${travel.toFixed(2)}px, 0)`
          ghosts[i].style.visibility = op < 0.004 ? 'hidden' : 'visible'
        }
      }

      const n = Math.min(LAST, Math.round(s))
      if (n !== lastCount) {
        if (count) count.textContent = String(n + 1).padStart(2, '0')
        // The index is the one thing a pinned scrub cannot give you by
        // itself: where this chapter sits in the whole story. Read
        // chapters stay brighter than unread ones, so the column shows
        // how far in you are without a progress bar.
        for (let i = 0; i < rows.length; i++) {
          rows[i].classList.toggle('is-on', i === n)
          rows[i].classList.toggle('is-read', i < n)
        }
        lastCount = n
      }
    }

    const clearInline = () => {
      ;[...blocks, ...ghosts].forEach(el => el.removeAttribute('style'))
    }

    const mm = gsap.matchMedia()

    mm.add('(prefers-reduced-motion: no-preference)', () => {
      apply(0)
      const st = ScrollTrigger.create({
        trigger: section,
        start: 'top top',
        // 65% per chapter, the same pacing as the recovery sequence on
        // the homepage. Five chapters cost about 3.3 screens of scroll
        // rather than the six the open vertical version took.
        end: () => `+=${LAST * 65}%`,
        pin,
        pinSpacing: true,
        scrub: 0.55,
        invalidateOnRefresh: true,
        onUpdate: self => apply(self.progress * LAST),
      })
      return () => { st.kill(); clearInline() }
    })

    // Reduced motion: no pin and no scrub. The chapters simply stack and
    // every one of them is readable, which the CSS below handles.
    mm.add('(prefers-reduced-motion: reduce)', () => {
      clearInline()
      return () => {}
    })

    return () => { mm.revert(); clearInline() }
  }, [])

  return (
    <div className="sc" ref={sectionRef}>
      <div className="sc-pin" ref={pinRef}>
        <div className="sc-inner">
          <div className="sc-head">
            <p className="sc-eyebrow">The story</p>
            <p className="sc-count">
              <b>01</b> <span>/ {String(CHAPTERS.length).padStart(2, '0')}</span>
            </p>
          </div>

          <div className="sc-stage">
            <div className="sc-blocks" ref={blocksRef}>
              {CHAPTERS.map(c => (
                <article className="sc-block" id={c.id} key={c.id}>
                  <span className="sc-ghost" aria-hidden="true">{c.num}</span>
                  <p className="sc-block-eyebrow">{c.eyebrow}</p>
                  <h3 className="sc-block-title">{c.title}</h3>
                  <div className="sc-block-body">{c.body}</div>
                </article>
              ))}
            </div>

            <ol className="sc-ix" ref={indexRef} aria-hidden="true">
              {CHAPTERS.map(c => (
                <li className="sc-ix-row" key={c.id}>
                  <span className="sc-ix-n">{c.num}</span>
                  <span className="sc-ix-t">{c.label}</span>
                  <span className="sc-ix-rule" />
                </li>
              ))}
            </ol>
          </div>

        </div>
      </div>
    </div>
  )
}
