'use client'

import { useEffect, useRef } from 'react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import './recovery-sequence.css'

gsap.registerPlugin(ScrollTrigger)

// iOS Safari resizes the viewport when its toolbar collapses mid-scroll,
// which otherwise tears a pinned section apart. This makes ScrollTrigger
// ignore that resize, and is what makes pinning viable on a phone.
ScrollTrigger.config({ ignoreMobileResize: true })

/**
 * The recovery sequence.
 *
 * Everything here is scrubbed, not stepped. The previous version toggled an
 * `in` class per card, so the cards popped on and off and the scroll felt
 * like a slideshow. Now a single scroll position drives a continuous
 * playhead and every element is written from it each frame: copy crossfades
 * with directional travel, the rail fills, the cards rise and then recede
 * into depth behind the next one, and the numbers count.
 *
 * Nothing in the scroll path touches React state. The handler writes to
 * cached DOM refs, so scrolling never triggers a re-render.
 */

type Step = { kicker: string; title: string; body: string }

const STEPS: Step[] = [
  {
    kicker: 'They arrive',
    title: 'Someone starts filling in your form.',
    body: 'Sarah clicked your ad and entered her name, email and phone number. Your CRM is still waiting for her to hit submit.',
  },
  {
    kicker: 'They vanish',
    title: 'Then something pulls them away.',
    body: 'A call interrupts her. She closes the tab. You paid for the click, but the form never sent a lead to your team.',
  },
  {
    kicker: 'We catch it',
    title: 'Your team still has her details.',
    body: 'ReCapture saves the contact fields and scores the inquiry based on how far Sarah got. Your team sees who to call and what the inquiry could be worth.',
  },
  {
    kicker: 'Recovery fires',
    title: 'Sarah hears from your firm.',
    body: 'You set the delay. Sarah gets an email from your address, and your intake team gets a text with the details they need to follow up.',
  },
  {
    kicker: 'The platforms learn',
    title: 'The signal goes back to your ads.',
    body: 'ReCapture sends the recovered inquiry to Meta and Google as a server-side conversion. It hashes the contact details and checks for duplicate pixel events.',
  },
]

const LAST = STEPS.length - 1

// When each card arrives on the playhead, and how fast it gives way to the
// one after it. The form card lingers, because it is the thing the whole
// story is about.
/* Which step each card belongs to. The form covers steps one and two,
   because the second step is that same form going cold. */
const CARDS = [{ entry: 0 }, { entry: 2 }, { entry: 3 }, { entry: 4 }]

/* How long one card takes to hand over to the next, in step units. */
const CROSS = 0.38

const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x)
const ease = (x: number) => x * x * (3 - 2 * x)
const easeOut = (x: number) => 1 - Math.pow(1 - x, 3)
const smoothstep = (a: number, b: number, x: number) => ease(clamp01((x - a) / (b - a)))

export default function RecoverySequence() {
  const sectionRef = useRef<HTMLDivElement | null>(null)
  const pinRef = useRef<HTMLDivElement | null>(null)
  const copyRef = useRef<HTMLDivElement | null>(null)
  const stageRef = useRef<HTMLDivElement | null>(null)
  const railRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    const section = sectionRef.current
    const pin = pinRef.current
    const copyWrap = copyRef.current
    const stage = stageRef.current
    const rail = railRef.current
    if (!section || !pin || !copyWrap || !stage || !rail) return

    const blocks = Array.from(copyWrap.querySelectorAll<HTMLElement>('.rseq-block'))
    const cards = Array.from(stage.querySelectorAll<HTMLElement>('.rseq-card'))
    const cardRows = cards.map(c => Array.from(c.querySelectorAll<HTMLElement>('[data-row]')))
    const dots = Array.from(rail.querySelectorAll<HTMLElement>('.rseq-dot'))
    const score = section.querySelector<HTMLElement>('[data-score]')

    const chipLive = section.querySelector<HTMLElement>('[data-chip="live"]')
    const chipGone = section.querySelector<HTMLElement>('[data-chip="gone"]')
    const formCard = cards[0]

    let lastScore = -1

    // s is the playhead, 0 .. LAST. Everything on screen is a function of it.
    const apply = (s: number) => {
      // Each statement holds, then clears completely before the next one
      // arrives. A linear crossfade left two headlines stacked at half
      // opacity through every transition, which was unreadable. Because
      // opacity reaches zero at |d| = 0.5, and neighbours are 1 apart, at
      // most one block is ever visible.
      for (let i = 0; i < blocks.length; i++) {
        const d = s - i
        const k = Math.min(1, Math.abs(d))
        const op = 1 - smoothstep(0.42, 0.5, k)
        const b = blocks[i]
        b.style.opacity = op.toFixed(4)
        b.style.transform = `translate3d(0, ${(-d * 40).toFixed(2)}px, 0) scale(${(1 - k * 0.015).toFixed(4)})`
        b.style.filter = op > 0.995 ? 'none' : `blur(${((1 - op) * 6).toFixed(2)}px)`
        b.style.visibility = op < 0.004 ? 'hidden' : 'visible'
        b.style.pointerEvents = op > 0.5 ? 'auto' : 'none'
      }

      /* The numerals are the indicator. --i is the scrub position in step
         units, so the rule under the active numeral glides between them
         rather than snapping. --near lifts a numeral as you reach it and
         --tone turns it from grey to orange once you have. */
      rail.style.setProperty('--i', s.toFixed(4))
      for (let i = 0; i < dots.length; i++) {
        dots[i].style.setProperty('--near', clamp01(1 - Math.abs(s - i)).toFixed(3))
        dots[i].style.setProperty('--tone', clamp01((s - i + 1) * 2).toFixed(3))
      }


      /* A true cross-dissolve, one boundary at a time.

         The old version faded a card by how far behind it was, capped,
         so `1 - 2.4 * 0.36` left every card that had ever appeared
         sitting at 13 to 38 per cent forever. At step four all four
         were on screen at once, at four different heights, and you
         read the edges of all of them. That is what made it look
         broken: not the surface, the fact that nothing ever left.

         Now the arrival of one card and the departure of the one
         before it share a single parameter over the same window, so
         their opacities always sum to one. Outside that window exactly
         one card is on screen and the rest are at zero. */
      for (let i = 0; i < cards.length; i++) {
        const nextEntry = i + 1 < CARDS.length ? CARDS[i + 1].entry : Infinity
        const a = i === 0 ? 1 : ease(clamp01((s - (CARDS[i].entry - CROSS)) / CROSS))
        const b = nextEntry === Infinity ? 0 : ease(clamp01((s - (nextEntry - CROSS)) / CROSS))

        const op = a * (1 - b)
        const ty = (1 - a) * 46 - b * 30
        const sc = 0.95 + a * 0.05 - b * 0.055
        const bl = b * 6

        const c = cards[i]
        c.style.opacity = op.toFixed(4)
        c.style.transform = `translate3d(-50%, ${ty.toFixed(2)}px, 0) scale(${sc.toFixed(4)})`
        c.style.filter = bl > 0.05 ? `blur(${bl.toFixed(2)}px)` : 'none'
        c.style.zIndex = String(10 + i)
        c.style.visibility = op < 0.004 ? 'hidden' : 'visible'

        // Rows arrive one after another inside their own card.
        const rows = cardRows[i]
        for (let j = 0; j < rows.length; j++) {
          const ro = clamp01((a - j * 0.1) / 0.45)
          rows[j].style.opacity = easeOut(ro).toFixed(3)
          rows[j].style.transform = `translate3d(0, ${((1 - easeOut(ro)) * 9).toFixed(2)}px, 0)`
        }
      }

      // The form going cold as they leave.
      const dead = smoothstep(0.42, 0.94, s)
      if (formCard) formCard.style.setProperty('--dead', dead.toFixed(3))
      /* The two chips share one grid cell, so a straight cross-fade put
         both at readable opacity at the same moment and rendered as
         VISITOR LEFTVE. One leaves before the other arrives: a blank
         frame between them beats two words on top of each other. */
      if (chipLive) chipLive.style.opacity = clamp01(1 - dead * 2.2).toFixed(3)
      if (chipGone) chipGone.style.opacity = clamp01(dead * 2.2 - 1.2).toFixed(3)

      // The score counting as ReCapture picks them up.
      const leadT = ease(clamp01((s - 2 + 0.9) / 0.9))
      const sv = Math.round(84 * leadT)
      if (sv !== lastScore && score) { score.textContent = String(sv); lastScore = sv }
      stage.style.setProperty('--score',String(sv))
    }

    const clearInline = () => {
      ;[...blocks, ...cards, ...dots].forEach(el => el.removeAttribute('style'))
      cardRows.flat().forEach(el => el.removeAttribute('style'))
      lastScore = -1
      stage.style.removeProperty('--score')
      if (chipLive) chipLive.removeAttribute('style')
      if (chipGone) chipGone.removeAttribute('style')
      if (formCard) formCard.style.removeProperty('--dead')
    }

    const mm = gsap.matchMedia()

    // Pinned and scrubbed everywhere, phones included: the composition is
    // the section, and without the pin there is nothing for the scrub to
    // hold. What changes on a phone is the length of the hold, below.
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      apply(0)
      const st = ScrollTrigger.create({
        trigger: section,
        start: 'top top',
        // 115% per step made this section 4,773px, a third of the whole
        // page. 65% keeps every bit of the scrub and gives back ~1,700px.
        // On a phone the same 65% reads as a scroll-jack: 260% of a short
        // viewport is 3.6 screens of the page refusing to move. 34% keeps
        // all five beats and all of the scrub at ~2 screens instead.
        end: () => `+=${LAST * (window.innerWidth <= 860 ? 34 : 65)}%`,
        pin,
        pinSpacing: true,
        // A shorter pin on a phone means less scroll per step, so the
        // smoothing has to tighten with it or a fast flick outruns the
        // stage and the cards catch up after the pin has already let go.
        scrub: window.innerWidth <= 860 ? 0.35 : 0.55,
        invalidateOnRefresh: true,
        onUpdate: self => apply(self.progress * LAST),
      })
      const jump = (event: Event) => {
        const index = dots.indexOf(event.currentTarget as HTMLElement)
        window.scrollTo({top:st.start+(st.end-st.start)*index/LAST,behavior:'smooth'})
      }
      dots.forEach(dot=>dot.addEventListener('click',jump))
      return () => {
        dots.forEach(dot=>dot.removeEventListener('click',jump))
        st.kill()
        clearInline()
      }
    })

    mm.add('(prefers-reduced-motion: reduce)', () => {
      clearInline()
      if (score) score.textContent = '84'
      return () => {}
    })

    return () => { mm.revert(); clearInline() }
  }, [])

  return (
    <section className="rseq" ref={sectionRef} aria-label="How ReCapture recovers a lead">
      <div className="rseq-pin" ref={pinRef}>
        <div className="rseq-inner">
          <div className="rseq-copy">
            {/* One indicator, not two. The counter and the rail were saying
                the same thing in two places, and the rail was saying it at
                the foot of the column with nothing beside it to name it, so
                it read as decoration. Together on one line they read as what
                they are: where you are in five steps. */}
            <div className="rseq-head">
              <p className="rseq-eyebrow">The recovery sequence</p>
            <div className="rseq-rail" ref={railRef} aria-label="Recovery steps" role="group">
              {STEPS.map((s, i) => (
                <button type="button" className="rseq-dot" key={s.kicker} aria-label={s.kicker}>
                  {String(i + 1).padStart(2, '0')}
                  <span className="rseq-dot-label">{s.kicker}</span>
                </button>
              ))}
              <span className="rseq-mark">
                <i />
              </span>
            </div>
            </div>

            <div className="rseq-blocks" ref={copyRef}>
              {STEPS.map(s => (
                <div className="rseq-block" key={s.kicker}>
                  <h2 className="rseq-title">{s.title}</h2>
                  <p className="rseq-body">{s.body}</p>
                </div>
              ))}
            </div>

          </div>

          <div className="rseq-stage" ref={stageRef} data-recapture="ignore">
            <div className="rseq-card rseq-form scene">
              <div className="sc-top">
                <span className="sc-state"><b data-chip="live">Visitor active</b><b data-chip="gone">Visitor left</b></span>
                <time>9:47 PM</time>
              </div>
              <h3 data-row>Request a consultation</h3>
              <div className="sc-fields">
                {['Sarah Mitchell', 'sarah.m@gmail.com', '(214) 555-0188', ''].map((value,i)=>
                  <div key={i} data-row><small>{['Name','Email','Phone','Service needed'][i]}</small>
                    <span>{value || <i/>}</span>
                  </div>)}
              </div>
              <div className="sc-submit" data-row>Request a consultation <span>↗</span></div>
              <div className="sc-abandon">Never submitted</div>
            </div>
            <div className="rseq-card rseq-lead scene">
              <div className="sc-top"><b>Lead captured</b><time>9:47 PM</time></div>
              <div className="sc-person" data-row><span>SM</span><div><h3>Sarah Mitchell</h3><p>sarah.m@gmail.com</p><p>(214) 555-0188</p></div></div>
              <div className="sc-metrics" data-row>
                <div><small>Estimated value</small><strong>$4,200</strong><p>3 of 4 fields reached</p></div>
                <div className="sc-dial">
                  <svg viewBox="0 0 120 120" aria-hidden="true">
                    <circle cx="60" cy="60" r="54" pathLength="100" stroke="#ffffff21"/>
                    <circle cx="60" cy="60" r="54" pathLength="100" stroke="url(#sc-heat)" strokeDasharray="var(--score,84) 100" transform="rotate(-90 60 60)"/>
                    <defs><linearGradient id="sc-heat"><stop stopColor="#ff5d1a"/><stop offset="1" stopColor="#ffc28b"/></linearGradient></defs>
                  </svg>
                  <strong data-score>84</strong><small>Intent score</small>
                </div>
              </div>
            </div>
            <div className="rseq-card rseq-recovery scene">
              <div className="sc-top"><b>Follow-up sent</b><time>9:49 PM</time></div>
              <h3 data-row>Two minutes later.</h3>
              <div className="sc-note" data-row>
                <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="5" width="20" height="14" rx="3"/><path d="m3 7 9 6 9-6"/></svg>
                <div><small>Email from your firm</small><p>Hi Sarah, still looking for a consultation? Reply here and we’ll find a time.</p></div>
              </div>
              <div className="sc-note" data-row>
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 3h14q3 0 3 3v9q0 3-3 3h-9l-6 4v-4q-2 0-2-3V6q0-3 3-3Z"/><path d="M7 9h10M7 13h6"/></svg>
                <div><small>Text to your intake team</small><p>Sarah Mitchell started a consultation request. Call (214) 555-0188.</p></div>
              </div>
            </div>
            <div className="rseq-card rseq-signal scene">
              <div className="sc-top"><b>Conversion signal sent</b><time>9:49 PM</time></div>
              <h3 data-row>One lead. Two platforms.</h3>
              <svg data-row className="sc-fork" viewBox="0 0 400 104" aria-hidden="true">
                {[0,1].map(i=><g key={i} transform={i?'translate(400 0) scale(-1 1)':''}>
                  <path d="M200 22 C200 77 96 32 96 98" stroke="#5d392c"/>
                  <path d="M200 22 C200 77 96 32 96 98" pathLength="100" stroke="#ff844b" className="spark"/>
                  <circle cx="96" cy="98" r="4" fill="#ff9955"/>
                </g>)}
                <circle cx="200" cy="22" r="20" fill="#ff6b35"/><path d="M190 22h20M200 12v20" stroke="white" strokeWidth="4"/>
              </svg>
              <div className="sc-targets" data-row>
                <div>Meta Conversions API<small>✓ Received</small></div>
                <div>Google Ads conversion<small>✓ Received</small></div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
