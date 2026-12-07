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
    body: 'They came from an ad you paid for. They typed their name, then their email, then their phone number. Nothing has been submitted, so as far as every tool you own is concerned, this person does not exist.',
  },
  {
    kicker: 'They vanish',
    title: 'Then something pulls them away.',
    body: 'A call, a kid, a meeting. The tab closes. Your CRM stays empty, your pixel never fires, and the money you spent getting them here is gone with them.',
  },
  {
    kicker: 'We catch it',
    title: 'ReCapture already has them.',
    body: 'Contact fields only, captured the moment they were typed, scored by how far they actually got. A half-finished inquiry from a serious buyer outranks a complete one from a tyre-kicker.',
  },
  {
    kicker: 'Recovery fires',
    title: 'They hear from you, as you.',
    body: 'A branded email from your own sender name on whatever delay you set, and a text to your intake team the second it happens. Your clock starts before your competitor even knows the person existed.',
  },
  {
    kicker: 'The platforms learn',
    title: 'Meta and Google find out they were real.',
    body: 'The recovered inquiry goes back as a server-side conversion, hashed and deduplicated against your existing pixel. Your campaigns stop optimising from a fraction of your demand.',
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
    const meter = section.querySelector<HTMLElement>('[data-meter]')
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
      const dead = ease(clamp01(s - 0.45))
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
      if (meter) meter.style.transform = `scaleX(${(leadT * 0.84).toFixed(4)})`
    }

    const clearInline = () => {
      ;[...blocks, ...cards, ...dots].forEach(el => el.removeAttribute('style'))
      cardRows.flat().forEach(el => el.removeAttribute('style'))
      if (meter) meter.removeAttribute('style')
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
      return () => { st.kill(); clearInline() }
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
            <div className="rseq-rail" ref={railRef} aria-hidden="true">
              {STEPS.map((s, i) => (
                <span className="rseq-dot" key={s.kicker}>
                  {String(i + 1).padStart(2, '0')}
                  <span className="rseq-dot-label">{s.kicker}</span>
                </span>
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
            {/* 01 - 02: the form itself, going cold. */}
            <div className="rseq-card rseq-form">
              <div className="rseq-form-head">
                <span className="rseq-chip-stack">
                  <span className="rseq-chip" data-chip="live"><i />Visitor active</span>
                  <span className="rseq-chip gone" data-chip="gone"><i />Visitor left</span>
                </span>
                <span className="rseq-time">9:47 PM</span>
              </div>
              <div className="rseq-field" data-row><span className="rseq-field-label">Name</span><span className="rseq-field-value">Sarah Mitchell</span></div>
              <div className="rseq-field" data-row><span className="rseq-field-label">Email</span><span className="rseq-field-value">sarah.m@gmail.com</span></div>
              <div className="rseq-field" data-row><span className="rseq-field-label">Phone</span><span className="rseq-field-value">(214) 555-0188</span></div>
              <div className="rseq-field is-empty" data-row><span className="rseq-field-label">Service needed</span><span className="rseq-field-value empty">&nbsp;</span></div>

              {/* The button nobody pressed. It is the whole point of the
                  first two steps and the card never showed it. */}
              <div className="rseq-submit" data-row aria-hidden="true">Request a consultation</div>
            </div>

            {/* 03: captured. The same three values, now ours. The card is
                deliberately the form's own record rather than a summary
                table: the point of this step is that nothing was retyped
                and nothing was lost. */}
            <div className="rseq-card rseq-lead">
              <div className="rseq-form-head">
                <span className="rseq-chip hot"><i />Captured</span>
                <span className="rseq-time">9:47 PM</span>
              </div>

              <div className="rseq-kept" data-row>
                <div className="rseq-kept-row"><span>Name</span><b>Sarah Mitchell</b></div>
                <div className="rseq-kept-row"><span>Email</span><b>sarah.m@gmail.com</b></div>
                <div className="rseq-kept-row"><span>Phone</span><b>(214) 555-0188</b></div>
              </div>

              <div className="rseq-scoreline" data-row>
                <span className="rseq-score-label">Intent score</span>
                <span className="rseq-score" data-score>0</span>
              </div>
              <div className="rseq-meter" data-row><i data-meter /></div>
              <p className="rseq-scorenote" data-row>
                3 of 4 fields reached &middot; worth about $4,200 to this firm
              </p>
            </div>

            {/* 04: recovery fires. A log, so it is set as one: what
                happened, when, and that it did. */}
            <div className="rseq-card rseq-recovery">
              <div className="rseq-form-head">
                <span className="rseq-chip hot"><i />Recovery fired</span>
                <span className="rseq-time">9:49 PM</span>
              </div>
              <div className="rseq-log" data-row>
                <span className="rseq-log-text">Email from <strong>your sender name</strong></span>
                <span className="rseq-pill">Sent</span>
              </div>
              <div className="rseq-log" data-row>
                <span className="rseq-log-text">Text to <strong>your intake team</strong></span>
                <span className="rseq-pill">Sent</span>
              </div>
            </div>

            {/* 05: the platforms learn. */}
            <div className="rseq-card rseq-signal">
              <div className="rseq-form-head">
                <span className="rseq-chip hot"><i />Conversion signal sent</span>
                <span className="rseq-time">9:49 PM</span>
              </div>
              <div className="rseq-log" data-row>
                <span className="rseq-log-text">Meta Conversions API</span>
                <span className="rseq-pill">Received</span>
              </div>
              <div className="rseq-log" data-row>
                <span className="rseq-log-text">Google Ads conversion</span>
                <span className="rseq-pill">Received</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
