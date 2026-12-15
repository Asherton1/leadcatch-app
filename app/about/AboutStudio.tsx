'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)
ScrollTrigger.config({ ignoreMobileResize: true })

const PRINCIPLES = [
  {
    n: '01',
    title: 'Every lead matters',
    desc: 'You paid for the click. You should know when someone starts your form, even if they never reach Submit.',
  },
  {
    n: '02',
    title: 'Simple beats complicated',
    desc: 'One script should work with the forms you already use. Your team should be able to keep its workflow.',
  },
  {
    n: '03',
    title: 'Built for real businesses',
    desc: 'I build for teams where one recovered inquiry can pay for a year of ReCapture.',
  },
]

const CHAPTERS = [
  {
    id: 'problem',
    label: 'The problem',
    num: '01',
    eyebrow: 'The problem',
    title: 'The thing that kept nagging me.',
    body: (
      <>
        <p>
          For over a decade I ran campaigns for med spas, dental practices,
          luxury real estate and high-end services. The kind of business where
          one lead is worth $1,500 to $10,000.
        </p>
        <p>
          Analytics showed the traffic. The CRM showed the submissions. Neither
          showed the people in between, the ones who clicked into the form,
          typed their name, got pulled away and vanished.
        </p>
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
        <p>
          I was reviewing a client&rsquo;s campaign and the numbers did not add
          up. Traffic was solid, the page converted, but the gap between views
          and submissions was far bigger than it had any right to be.
        </p>
        <p>
          Every analytics platform tracks what happens <em>before</em> the form
          and what happens <em>after</em>. Nobody tracks what happens{' '}
          <em>during</em>. The form itself was a blind spot.
        </p>
        <p>
          The tools that existed were built for e-commerce carts, or wanted me
          to replace my forms entirely. None were built for the businesses I
          work with.
        </p>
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
        <p>
          One script tag captures the contact details someone enters into your
          form, name, email, phone, even if they never press submit. No
          migration, no developer.
        </p>
        <p>
          Every lead lands in a dashboard with their details and what they are
          likely worth. Follow up yourself, or let recovery run on the schedule
          you set.
        </p>
        <p>
          Form abandonment is only the entry point. Catching intent before it is
          lost applies just as well to phone abandonment, booking drop-off and
          quote requests.
        </p>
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
        <p>
          Most abandonment tools were built between 2018 and 2023. Before TCPA
          tightened, before state privacy laws had real teeth, before HIPAA
          enforcement reached marketing vendors. Most bolted compliance on
          afterwards.
        </p>
        <p>
          I built the guardrails in from the start. Contact fields only, never
          keystrokes and never free text. EU, UK and Switzerland geo-blocking. A
          master do-not-contact list across SMS, email and voice. HIPAA-ready by
          design.
        </p>
        <p>
          I have sat across the table from enterprise legal teams. They ask the
          same five questions every time, and all of my answers are published on
          the{' '}
          <Link href="/trust" className="sc-link">
            trust page
          </Link>
          .
        </p>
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
        <p>
          I built ReCapture to recover leads, and for a while I thought that was
          the product.
        </p>
        <p>
          Then something occurred to me that I should have seen a decade
          earlier. Meta and Google only ever learn from people who press submit.
          Every campaign I had run was optimising against a fraction of the
          people who actually wanted something, and the channels producing
          careful, high-consideration buyers scored worst the whole time,
          because hesitation looks like failure on a report that only counts
          submissions.
        </p>
        <p>
          So ReCapture sends those people back, as server-side conversions
          weighted by intent. That part was never in the plan.
        </p>
      </>
    ),
  },
]

const LAST = CHAPTERS.length - 1

const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x)
const ease = (x: number) => x * x * (3 - 2 * x)
const smoothstep = (a: number, b: number, x: number) =>
  ease(clamp01((x - a) / (b - a)))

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
        const op = k === 0.5 ? (d < 0 ? 1 : 0) : 1 - smoothstep(0.42, 0.5, k)
        const b = blocks[i]
        b.style.opacity = op.toFixed(4)
        // Travel only, no scale. Scaling live text makes it swim during
        // the swap, and at 44px the slide read as a jump rather than a
        // hand-off. Easing the travel instead of moving it linearly is
        // what makes the chapter arrive rather than slide past.
        const travel = -Math.sign(d) * ease(Math.min(1, Math.abs(d))) * 26
        b.style.transform = `translate3d(0, ${travel.toFixed(2)}px, 0)`
        b.style.filter =
          op > 0.995 ? 'none' : `blur(${((1 - op) * 2.4).toFixed(2)}px)`
        b.style.visibility = op < 0.004 ? 'hidden' : 'visible'
        b.style.pointerEvents = op > 0.5 ? 'auto' : 'none'
      }

      section.style.setProperty('--phase', String(s))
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
        // One orchestrated moment per chapter: the figure draws itself as
        // the chapter arrives and resets when it leaves, so the motion is
        // tied to a reader reaching it rather than running on a loop.
        for (let i = 0; i < blocks.length; i++) {
          blocks[i].classList.toggle('is-live', i === n)
        }
        lastCount = n
      }
    }

    const clearInline = () => {
      blocks.forEach((el) => el.removeAttribute('style'))
    }

    const mm = gsap.matchMedia()

    mm.add('(prefers-reduced-motion: no-preference)', () => {
      section.classList.add('pinned')
      if (pin.scrollHeight > pin.clientHeight + 3) {
        section.classList.remove('pinned')
        return
      }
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
        onUpdate: (self) => apply(self.progress * LAST),
      })
      return () => {
        st.kill()
        section.classList.remove('pinned')
        clearInline()
      }
    })

    // Reduced motion: no pin and no scrub. The chapters simply stack and
    // every one of them is readable, which the CSS below handles.
    mm.add('(prefers-reduced-motion: reduce)', () => {
      clearInline()
      return () => {}
    })

    return () => {
      mm.revert()
      clearInline()
    }
  }, [])

  return (
    <div className="rcstory" ref={sectionRef}>
      <style>{`.ash .ab-story{background:#080809}
.rcstory,.rs-values{color:#faf9f7;font-family:var(--font-geist-sans),sans-serif;background:#09090a}
.rs-box{width:min(1180px,89%);margin:auto}
.rs-pin{padding:88px 0 32px;background:radial-gradient(ellipse at 24% 50%,#24130d,transparent 52%)}
.pinned .rs-pin{height:100svh;box-sizing:border-box;display:flex}
.rs-meta,.rs-meta ol,.rs-list button{display:flex;align-items:center}
.rs-meta{gap:24px;margin-bottom:25px}
.rs-meta h2,.rs-topic,.sc-count,.rs-object strong{font-size:12px;letter-spacing:.14em;font-weight:600;text-transform:uppercase;line-height:1.35;margin:0}
.rs-meta ol{flex:1;gap:6px;margin:0;list-style:none;padding:0}
.rs-meta li{height:2px;flex:1;background:#ffffff20;transition:background .4s}
.rs-meta li.is-read{background:#90492c}
.rs-meta li.is-on{background:#ff8548;box-shadow:0 0 12px #ff6828aa}
.sc-count{color:#979799;font-variant-numeric:tabular-nums}
.sc-count b,.rs-topic,.rs-written a{color:#ff914f}
.pinned .rs-scenes{display:grid}
.rcstory .sc-block{display:grid;grid-template-columns:47% 48%;gap:5%;align-items:center;margin:60px auto}
.pinned .sc-block{grid-area:1/1;margin:0}
.rs-sculpture{position:relative;display:grid;place-items:center;background:radial-gradient(closest-side,#f9531226,transparent)}
.rs-sculpture svg{width:100%;max-height:65svh}
.rs-spin{rotate:calc(var(--phase,0)*49deg);animation:rs-roll 42s linear infinite;animation-play-state:paused}
.is-live .rs-spin{animation-play-state:running}
@keyframes rs-roll{to{transform:rotate(360deg)}}
.rs-written h3,.rs-values h2{font-size:clamp(36px,4.1vw,62px);line-height:1.01;letter-spacing:-.058em;font-weight:615;margin:16px 0 24px;text-wrap:balance}
.rs-written p,.rs-list p{color:#c2c0c0;font-size:clamp(16px,1.25vw,19px);line-height:1.5;letter-spacing:-.015em;margin:12px 0 0}
.rs-written p:last-child{color:white}
.rs-values{padding:clamp(76px,9vw,144px) 0;border-block:1px solid #ffffff18}
.rs-values h2{font-size:clamp(44px,6.2vw,88px);margin-bottom:48px}
.rs-layout{display:grid;grid-template-columns:54% 40%;gap:6%;align-items:center}
.rs-list>div{border-top:1px solid #ffffff21}
.rs-list>div:last-child{border-bottom:1px solid #ffffff21}
.rs-list button{background:none;width:100%;padding:28px 0;gap:4%;border:none;color:#a3a2a4;font:inherit;font-size:clamp(21px,2.42vw,36px);letter-spacing:-.05em;font-weight:555;cursor:pointer;text-align:left;transition:color .4s}
.rs-list button span{font:500 12px monospace;color:#ff834d;width:6%}
.rs-list i{display:block;width:16px;height:2px;background:currentColor;margin-left:auto;position:relative;flex-shrink:0}
.rs-list i:after{content:'';position:absolute;inset:0;transform:rotate(90deg);transition:transform .45s;background:inherit}
.rs-list .chosen i:after{transform:none}
.rs-list .chosen button,.rs-list button:hover{color:white}
.rs-detail{display:grid;grid-template-rows:0fr;opacity:0;transition:grid-template-rows .48s,opacity .4s}
.rs-detail>div{overflow:hidden}
.rs-list p{margin:0 6% 30px 10%}
.chosen .rs-detail{grid-template-rows:1fr;opacity:1}
.rs-exhibit{background:radial-gradient(ellipse closest-side,#ff5b1824,transparent);position:relative}
.rs-object{text-align:center;animation:rs-enter .65s cubic-bezier(.17,.84,.26,1)}
.rs-object svg{display:block;width:100%;filter:drop-shadow(0 8px 21px #ff5b1844);animation:rs-hover 4s ease-in-out infinite alternate}
.rs-object strong{color:#ffab75;font-size:11px}
@keyframes rs-enter{from{opacity:0;transform:perspective(600px) rotateY(-55deg) translateY(20px)}}
@keyframes rs-hover{to{transform:translateY(-12px) rotate(4deg)}}
@media(max-width:760px){
.rs-pin{padding:72px 0 20px}
.rs-meta{margin-bottom:8px;gap:14px}
.rs-meta h2,.rs-topic,.sc-count,.rs-object strong{font-size:10px}
.rcstory .sc-block{grid-template-columns:1fr;gap:14px;align-content:center}
.rs-sculpture svg{height:clamp(120px,24svh,246px)}
.rs-written h3{font-size:clamp(29px,8vw,39px);margin:10px 0 15px}
.rs-written p{font-size:clamp(15px,3.88vw,17px);line-height:1.42;margin:9px 0 0}
.rs-layout{grid-template-columns:100%;gap:24px}
.rs-list button{padding:22px 0;font-size:clamp(18px,5.3vw,26px);gap:3%}
.rs-values h2{margin-bottom:18px}
.rs-exhibit{grid-row:1}
.rs-object svg{height:187px}
}
@media(prefers-reduced-motion:reduce){.rs-spin,.rs-object,.rs-object svg{animation:none}.rs-detail,.rs-list i:after{transition:none}.rs-meta ol,.sc-count{display:none}}
.rs-box,.rs-written,.rcstory .sc-block,.rs-sculpture{min-width:0}
.rs-pin{width:100%;max-width:100vw}
.rcstory .sc-block{width:100%}
.rs-sculpture svg{max-width:100%}
.rcstory:not(.pinned) :is(.rs-meta ol,.sc-count){display:none}
@media(max-width:760px){.rcstory .sc-block{grid-template-columns:minmax(0,1fr)}.pinned .rs-scenes{grid-template-columns:minmax(0,1fr)}}
`}</style>
      <div ref={pinRef} className="rs-pin">
        <div className="rs-box">
          <div className="rs-meta">
            <h2>The story</h2>
            <ol ref={indexRef} aria-hidden="true">
              {CHAPTERS.map((c) => (
                <li key={c.id} className="sc-ix-row" />
              ))}
            </ol>
            <div className="sc-count">
              <b>01</b> / 05
            </div>
          </div>
          <div className="rs-scenes" ref={blocksRef}>
            {CHAPTERS.map((c, i) => (
              <article key={c.id} id={c.id} className="sc-block">
                <div className="rs-sculpture" aria-hidden="true">
                  <svg viewBox="-260 -260 520 520">
                    <defs>
                      <linearGradient
                        id={'rsMetal' + i}
                        x1="0"
                        y1="0"
                        x2="1"
                        y2=".8"
                      >
                        <stop stopColor="#ff6120" />
                        <stop offset=".22" stopColor="#ffe8c5" />
                        <stop offset=".41" stopColor="#ff8044" />
                        <stop offset=".6" stopColor="#7e3118" />
                        <stop offset=".78" stopColor="#ff6f30" />
                        <stop offset="1" stopColor="#fff0db" />
                      </linearGradient>
                      <radialGradient
                        id={'rsOrb' + i}
                        cx=".33"
                        cy=".18"
                        r=".84"
                      >
                        <stop stopColor="#ffbd84" />
                        <stop offset=".08" stopColor="#bc5129" />
                        <stop offset=".38" stopColor="#351912" />
                        <stop offset=".84" stopColor="#0b0909" />
                        <stop offset="1" stopColor="#df6129" />
                      </radialGradient>
                    </defs>
                    <g
                      className="rs-spin"
                      fill="none"
                      stroke={'url(#rsMetal' + i + ')'}
                    >
                      {Array.from({ length: 84 }, (_, n) => {
                        const a = (n * Math.PI) / 42
                        const r =
                          [133, 145, 142, 132, 138][i] +
                          [28, 12, 23, 10, 30][i] * Math.cos((i + 2) * a)
                        return (
                          <ellipse
                            key={n}
                            cx={r}
                            cy="0"
                            rx={47 + 18 * Math.sin(a * 3 + i)}
                            ry={82 + 32 * Math.cos(a * 2 + i)}
                            transform={
                              'rotate(' +
                              (n * 360) / 84 +
                              ') rotate(' +
                              Math.sin(a * (i + 1)) * 45 +
                              ' ' +
                              r +
                              ' 0)'
                            }
                            opacity={0.64 + 0.28 * Math.sin(a * 4)}
                            strokeWidth={1.2}
                          />
                        )
                      })}
                    </g>
                    <circle
                      r="63"
                      fill={'url(#rsOrb' + i + ')'}
                      stroke={'url(#rsMetal' + i + ')'}
                    />
                    <path
                      d={
                        [
                          'M-13 -9a13 13 0 1 0 26 0a13 13 0 1 0 -26 0 M-23 22Q0 -5 23 22',
                          'M-27 0Q0 -37 27 0Q0 37 -27 0M-7 0a7 7 0 1 0 14 0a7 7 0 1 0 -14 0',
                          'M-22 0H22M0 -22V22',
                          'M0 -25L20 -17V0Q19 16 0 25Q-19 16 -20 0V-17ZM-9 0L-2 7L10 -6',
                          'M-21 19V5M-7 19V-6M7 19V-14M21 19V-23',
                        ][i]
                      }
                      fill="none"
                      stroke="#fff3e6"
                      strokeWidth="5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </div>
                <div className="rs-written">
                  <div className="rs-topic">{c.eyebrow}</div>
                  <h3>{c.title}</h3>
                  <div>{c.body}</div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

export function Principles() {
  const [active, setActive] = useState(0)
  const [selected, select] = useState<number | null>(null)
  return (
    <section className="rs-values">
      <div className="rs-box">
        <div className="rs-topic">The principles</div>
        <h2>What I believe.</h2>
        <div className="rs-layout">
          <div className="rs-list">
            {PRINCIPLES.map((p, i) => (
              <div key={p.n} className={selected === i ? 'chosen' : ''}>
                <button
                  type="button"
                  onClick={() => {
                    setActive(i)
                    select((prev) => (prev === i ? null : i))
                  }}
                  aria-expanded={selected === i}

                  aria-controls={'belief' + i}
                >
                  <span>{p.n}</span>
                  {p.title}
                  <i aria-hidden="true" />
                </button>
                <div
                  id={'belief' + i}
                  className="rs-detail"
                  aria-hidden={selected !== i}
                >
                  <div>
                    <p>{p.desc}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
          <div className="rs-exhibit" aria-hidden="true">
            <div className="rs-object" key={active}>
              <svg viewBox="0 0 400 264">
                <defs>
                  <linearGradient id="rs-glass" x2=".4" y2="1">
                    <stop stopColor="#fff4e1" />
                    <stop offset=".16" stopColor="#ff9b5a" />
                    <stop offset=".46" stopColor="#ff5415" />
                    <stop offset=".78" stopColor="#923012" />
                    <stop offset="1" stopColor="#ffb16d" />
                  </linearGradient>
                  <path
                    id="rs-face"
                    d={
                      [
                        'M-31 -49A31 31 0 1 0 31 -49A31 31 0 1 0 -31 -49ZM-67 58C-67 -24 67 -24 67 58Q67 68 56 68H-56Q-67 68 -67 58Z',
                        'M-34 -46L-80 0L-34 46M34 -46L80 0L34 46M14 -68L-14 68',
                        'M-76 42L-12 -22L15 5L78 -58M24 -58H78V-4',
                      ][active]
                    }
                  />
                </defs>
                <g
                  transform="translate(208 127) skewY(-12) scale(.95 1)"
                  strokeLinejoin="round"
                  strokeLinecap="round"
                  fill={active === 0 ? 'url(#rs-glass)' : 'none'}
                  strokeWidth={active === 0 ? 2 : 18}
                >
                  {Array.from({ length: 19 }, (_, i) => (
                    <use
                      key={i}
                      href="#rs-face"
                      transform={
                        'translate(' +
                        (i - 18) * 1.35 +
                        ' ' +
                        (18 - i) * 0.52 +
                        ')'
                      }
                      stroke={
                        i === 18
                          ? 'url(#rs-glass)'
                          : i === 0 || i === 16
                            ? '#ffae6a'
                            : i % 3 === 1
                              ? '#a8380b'
                              : '#692411'
                      }
                    />
                  ))}
                </g>
              </svg>
              <strong>
                {selected === null
                  ? 'Choose a principle'
                  : ['A form started', 'One script', 'One recovered inquiry'][
                      active
                    ]}
              </strong>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
