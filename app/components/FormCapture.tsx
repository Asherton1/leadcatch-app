'use client'

import { useEffect, useRef } from 'react'

/**
 * The page's argument, performed.
 *
 * A real form fills in, character by character. The visitor leaves before
 * pressing the button. The form dies, and the three values they typed are
 * still there underneath it, held in a ReCapture panel.
 *
 * It runs on its own clock rather than on scroll, so the whole story has
 * told itself by the time someone has finished reading the headline, and
 * it does not need the page to be two viewports tall to work.
 *
 * Earlier versions of this hero were abstract: a slab of tiles that broke
 * apart, then shards falling through a blade of light. Both needed a
 * caption to decode, on a page called How It Works. This needs none.
 */

const FIELDS = [
  { label: 'Full name', value: 'Sarah Mitchell' },
  { label: 'Email', value: 's.mitchell@northoak.com' },
  { label: 'Phone', value: '(214) 555-0182' },
]

// Milliseconds. One full pass, then it starts again.
const T = {
  in: [400, 1100],
  type: [1200, 6100],
  die: [6900, 7900],
  cap: [7500, 8900],
  out: [11400, 12200],
}
const TOTAL = 12200
const PER_FIELD = (T.type[1] - T.type[0]) / FIELDS.length

export default function FormCapture() {
  const hostRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    const host = hostRef.current
    if (!host) return

    const card = host.querySelector<HTMLElement>('[data-card]')
    const cap = host.querySelector<HTMLElement>('[data-cap]')
    const gone = host.querySelector<HTMLElement>('[data-gone]')
    const submit = host.querySelector<HTMLElement>('[data-submit]')
    if (!card || !cap || !gone || !submit) return

    const texts = FIELDS.map((_, i) => host.querySelector<HTMLElement>(`[data-text="${i}"]`))
    const carets = FIELDS.map((_, i) => host.querySelector<HTMLElement>(`[data-caret="${i}"]`))
    const inputs = FIELDS.map((_, i) => host.querySelector<HTMLElement>(`[data-input="${i}"]`))
    const rows = FIELDS.map((_, i) => host.querySelector<HTMLElement>(`[data-row="${i}"]`))

    const clamp = (a: number, b: number, x: number) => Math.min(b, Math.max(a, x))
    const sm = (x: number) => { const c = clamp(0, 1, x); return c * c * (3 - 2 * c) }

    const render = (ms: number) => {
      const entered = sm((ms - T.in[0]) / (T.in[1] - T.in[0]))
      const dead = sm((ms - T.die[0]) / (T.die[1] - T.die[0]))
      const out = sm((ms - T.out[0]) / (T.out[1] - T.out[0]))

      // Dimmed and desaturated, not erased. You still have to be able to
      // read what the visitor typed, because that is the whole point.
      card.style.opacity = String(entered * (1 - dead * 0.45) * (1 - out))
      card.style.transform = `translateY(${(1 - entered) * 14 + dead * 16}px) scale(${0.985 + entered * 0.015 - dead * 0.03})`
      card.style.filter = `saturate(${1 - dead * 0.8}) blur(${dead * 0.5}px)`

      for (let i = 0; i < FIELDS.length; i++) {
        const start = T.type[0] + PER_FIELD * i
        const end = start + PER_FIELD * 0.84
        const progress = clamp(0, 1, (ms - start) / (end - start))
        const n = Math.floor(progress * FIELDS[i].value.length)
        if (texts[i]) texts[i]!.textContent = FIELDS[i].value.slice(0, n)

        const typing = ms >= start && ms < end + 160 && dead < 0.2
        if (carets[i]) carets[i]!.style.opacity = typing ? String(Math.floor(ms / 420) % 2 ? 0.25 : 1) : '0'
        inputs[i]?.classList.toggle('fc-on', typing)
      }

      // The stamp sits on the button that never got pressed.
      gone.style.opacity = String(sm((ms - T.die[0] - 250) / 700) * (1 - out))
      submit.style.background = dead > 0.1 ? `rgba(255, 107, 53, ${0.9 - dead * 0.78})` : '#ff6b35'

      const caught = sm((ms - T.cap[0]) / (T.cap[1] - T.cap[0]))
      cap.style.opacity = String(caught * (1 - out))
      cap.style.transform = `translateY(${(1 - caught) * 10}px)`
      for (let i = 0; i < FIELDS.length; i++) {
        const rc = sm((ms - T.cap[0] - i * 190) / 520)
        if (!rows[i]) continue
        rows[i]!.style.opacity = String(rc)
        rows[i]!.style.transform = `translateX(${(1 - rc) * -10}px)`
      }
    }

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      // No loop: hold the frame that carries the whole argument, the dead
      // form with its values recaptured underneath.
      render(T.cap[1] + 200)
      return
    }

    let visible = true
    const io = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting }, { threshold: 0 })
    io.observe(host)

    let raf = 0
    const t0 = performance.now()
    const loop = () => {
      raf = requestAnimationFrame(loop)
      if (!visible) return
      render((performance.now() - t0) % TOTAL)
    }
    loop()

    return () => { cancelAnimationFrame(raf); io.disconnect() }
  }, [])

  return (
    <div className="fc" ref={hostRef} aria-hidden="true">
      <div className="fc-inner">
        <div className="fc-card" data-card>
          <p className="fc-cardtitle">Request a consultation</p>
          {FIELDS.map((f, i) => (
            <div className="fc-field" key={f.label}>
              <span className="fc-label">{f.label}</span>
              <div className="fc-input" data-input={i}>
                <span data-text={i} />
                <span className="fc-caret" data-caret={i} style={{ opacity: 0 }} />
              </div>
            </div>
          ))}
          <div className="fc-submit" data-submit>Request consultation</div>
          <div className="fc-gone" data-gone style={{ opacity: 0 }}>Left without submitting</div>
        </div>

        <div className="fc-cap" data-cap style={{ opacity: 0 }}>
          <div className="fc-caphead">
            <span className="fc-plus" />
            <span className="fc-captitle">Recaptured before submit</span>
          </div>
          {FIELDS.map((f, i) => (
            <div className="fc-row" data-row={i} key={f.label} style={{ opacity: 0 }}>
              <span className="fc-rowk">{f.label}</span>
              <span className="fc-rowv">{f.value}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
