'use client'
import { useEffect, useRef } from 'react'
import { useSectionPlayback } from './useSectionPlayback'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import './recovery-sequence.css'

gsap.registerPlugin(ScrollTrigger)
ScrollTrigger.config({ ignoreMobileResize: true })

const steps = [
  [
    'Start',
    'Sarah starts',
    'a consultation request.',
    'She clicks your Google ad and fills in three contact fields. Your form is still waiting for her to submit.',
  ],
  [
    'Exit',
    'She leaves',
    'one field short.',
    'A call interrupts her. She closes the tab before choosing a service, so your form sends nothing to your team.',
  ],
  [
    'Capture',
    'You still know',
    'who to call.',
    'ReCapture saves her contact details with the original campaign. Her progress helps your team prioritize the inquiry.',
  ],
  [
    'Follow-up',
    'One inquiry.',
    'Two ways to act.',
    'At the time you choose, Sarah gets an email from your firm. A text alerts your intake team to follow up.',
  ],
  [
    'Ads',
    'Your ad platforms',
    'get the signal.',
    'Google Ads and Meta can learn which clicks lead to real inquiries. ReCapture sends a lead event and tracks paid sales separately.',
  ],
]
const LAST = steps.length - 1
const range = (n: number) => Array.from({ length: n }, (_, i) => i)
const check = 'M4 12l5 5L20 6'
const glyphs = [
  'M5 7h9M5 12h6M5 17h4M13 17l6-6 2 2-6 6-3 1Z',
  'M10 4H4v16h6M10 12h11m-5-5 5 5-5 5',
  'M4 8V4h4m8 0h4v4M4 16v4h4m8 0h4v-4M8 12l3 3 5-6',
  'M3 5h18v13H3zM3 6l9 7 9-7',
  'M4 18v-4m5 4V9m6 9V5m5 13V8',
]
function Icon({ d }: { d: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path pathLength="1" d={d} />
    </svg>
  )
}
function Mark() {
  return <Icon d="M12 3v18M3 12h18" />
}

function Contact() {
  return (
    <div className="rxContact">
      <div className="rxBack">
        <Mark />
        Google Ads <span>9:47 PM</span>
      </div>
      <div className="rxPlate rxSheet">
        <strong>Consultation request</strong>
        {[
          'Sarah Mitchell',
          'sarah@example.com',
          '(214) 555-0188',
          'Service needed',
        ].map((v, i) => (
          <div key={v}>
            <Icon
              d={
                [
                  'M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M5 21a7 7 0 0 1 14 0',
                  glyphs[3],
                  'M4 4h4l2 5-3 2q2 4 6 6l2-3 5 2v4C10 22 2 12 4 4Z',
                  'M12 5v14',
                ][i]
              }
            />
            <span>{v}</span>
            {i < 3 && <Icon d={check} />}
          </div>
        ))}
      </div>
    </div>
  )
}
function Exit() {
  return (
    <div className="rxTear">
      <div className="rxPlate rxTicket">
        <div className="rxLabel">
          Session ended <span>9:48 PM</span>
        </div>
        <svg viewBox="0 0 300 82" fill="none">
          {range(51).map((i) => {
            const h =
              i < 34
                ? 7 + Math.abs(Math.sin(i * 0.54) * Math.cos(i * 0.17)) * 65
                : 3
            return (
              <path
                key={i}
                d={`M${i * 5.85 + 3} ${41 - h / 2}v${h}`}
                stroke={i < 34 ? '#ff8c52' : '#78777a'}
                strokeWidth="3"
                strokeLinecap="round"
              />
            )
          })}
          <path d="M202 0V82" stroke="#ffb58a" strokeDasharray="3 3" />
        </svg>
        <div>3 fields completed</div>
      </div>
      <div className="rxStub">
        <b>0</b> submissions{' '}
        <span>
          {range(23).map((i) => (
            <i key={i} style={{ width: (i % 3) + 1 + 'px' }} />
          ))}
        </span>
      </div>
    </div>
  )
}
function Capture() {
  return (
    <div className="rxPlate rxScore">
      <div className="rxLabel">
        <Mark /> ReCapture <span>New inquiry</span>
      </div>
      <strong>Sarah Mitchell</strong>
      <div>Google Ads · Consultation</div>
      <svg className="rxTopo" viewBox="0 0 320 160" fill="none">
        {range(30).map((i) => (
          <path
            key={i}
            pathLength="1"
            d={`M-10 ${100 + i * 3} C90 ${159 + i * 2} 119 ${52 + i * 4} 166 ${74 + i * 3} S240 ${-50 + i * 6} 340 ${26 + i * 4}`}
            stroke={i % 7 === 0 ? '#ffc49a' : '#ff7837'}
            opacity={1 - i * 0.026}
          />
        ))}
      </svg>
      <div className="rxRating">
        <b data-score>84</b>
        <span>
          Intent score
          <br />
          out of 100
        </span>
      </div>
    </div>
  )
}
function Dispatch() {
  return (
    <div className="rxDispatch">
      <div className="rxPlate">
        <div className="rxLabel">
          <Icon d={glyphs[3]} />
          Email to Sarah<span>9:49 PM</span>
        </div>
        <strong>Still interested?</strong>Reply with a good time to talk.
      </div>
      <div className="rxPlate">
        <div className="rxLabel">
          <Icon d="M3 4h18v13H9l-5 4V4" />
          Text to intake<span>9:49 PM</span>
        </div>
        <strong>Call Sarah Mitchell</strong>Consultation · (214) 555-0188
      </div>
    </div>
  )
}
function Platforms() {
  return (
    <div className="rxDelivery">
      <div className="rxEndpoints">
        {['Google Ads', 'Meta'].map((name, i) => (
          <div className="rxPlate" key={name}>
            <svg
              viewBox="0 0 48 40"
              fill="none"
              stroke="currentColor"
              strokeLinecap="round"
            >
              {i ? (
                <path
                  strokeWidth="4.5"
                  d="M24 16C15 2 5 5 4 26C4 34 11 37 17 28L26 13C34 2 43 12 44 26C45 36 36 36 31 27L24 16Z"
                />
              ) : (
                <>
                  <path d="M10 33 21 14" strokeWidth="12" opacity=".46" />
                  <path d="M24 8 38 32" strokeWidth="12" />
                  <circle
                    cx="10"
                    cy="32"
                    r="6"
                    fill="currentColor"
                    stroke="none"
                  />
                </>
              )}
            </svg>
            <strong>{name}</strong>
            <div>
              <Icon d={check} />
              Received
            </div>
          </div>
        ))}
      </div>
      <svg
        className="rxFibers"
        viewBox="0 0 360 120"
        fill="none"
        preserveAspectRatio="none"
      >
        {[0, 1].map((side) => (
          <g
            key={side}
            transform={side ? 'translate(360 0) scale(-1 1)' : undefined}
          >
            {range(17).map((i) => (
              <g key={i} stroke="#ff782d" strokeOpacity=".5">
                <path
                  id={`rxFiber${side}-${i}`}
                  d={`M${158 + i * 2.7} 120 C${158 + i * 2.7} ${34 + i * 4} ${43 + i * 5} ${105 - i * 5} ${43 + i * 5} 0`}
                  pathLength="100"
                />
                {i % 4 === 0 && (
                  <use
                    href={`#rxFiber${side}-${i}`}
                    stroke="#ffdfb8"
                    strokeOpacity="1"
                    strokeWidth="2"
                    strokeDasharray="8 92"
                    style={{ animationDelay: i * 0.078 + side * 0.09 + 's' }}
                  />
                )}
              </g>
            ))}
          </g>
        ))}
      </svg>
      <div className="rxChip">
        <Mark />
      </div>
      <div className="rxEvent">
        Sample lead <span>·</span> ID 0482
      </div>
      <div className="rxMeta">Hashed contact details · Duplicate check</div>
    </div>
  )
}
const art = [Contact, Exit, Capture, Dispatch, Platforms]
export default function RecoverySequence() {
  const root = useRef<HTMLElement>(null)
  const frame = useRef<HTMLDivElement>(null)
  const playing = useSectionPlayback(frame)
  useEffect(() => {
    const section = root.current!
    const pin = section.querySelector<HTMLElement>('.rxPin')!
    const cards = Array.from(section.querySelectorAll<HTMLElement>('.rxMoment'))
    const tabs = Array.from(
      section.querySelectorAll<HTMLButtonElement>('.rxNav button'),
    )
    const score = section.querySelector<HTMLElement>('[data-score]')!
    const reel = section.querySelector<HTMLElement>('.rxReel')!
    function draw(s: number) {
      const active = Math.round(s)
      section.style.setProperty('--progress', String(s))
      reel.style.transform =
        'translateY(' + (-100 * active) / steps.length + '%)'
      score.textContent = String(
        Math.round(84 * Math.min(1, Math.max(0, (s - 1.24) / 0.55))),
      )
      cards.forEach((el, i) => {
        const d = s - i,
          visible = active === i
        el.setAttribute('aria-hidden', String(!visible))
        tabs[i].setAttribute('aria-pressed', String(visible))
        el.style.setProperty('--shift', String(Math.max(-1, Math.min(1, d))))
        el.style.setProperty(
          '--fade',
          String(1 - Math.max(0, Math.min(0.42, (Math.abs(d) - 0.3) * 2.1))),
        )
      })
    }
    const mm = gsap.matchMedia()
    mm.add(
      {
        motion: '(prefers-reduced-motion: no-preference)',
        reduce: '(prefers-reduced-motion: reduce)',
      },
      (ctx) => {
        draw(0)
        const st = ctx.conditions?.motion
          ? ScrollTrigger.create({
              trigger: section,
              start: 'top top',
              end: () => `+=${LAST * (window.innerWidth <= 860 ? 34 : 65)}%`,
              pin,
              pinSpacing: true,
              scrub: window.innerWidth <= 860 ? 0.35 : 0.55,
              invalidateOnRefresh: true,
              onUpdate: (self) => draw(self.progress * LAST),
            })
          : null
        const jump = (event: Event) => {
          const index = tabs.indexOf(event.currentTarget as HTMLButtonElement)
          if (st)
            window.scrollTo({
              top: st.start + ((st.end - st.start) * index) / LAST,
              behavior: 'smooth',
            })
          else draw(index)
        }
        tabs.forEach((tab) => tab.addEventListener('click', jump))
        return () => {
          tabs.forEach((tab) => tab.removeEventListener('click', jump))
          st?.kill()
        }
      },
    )
    return () => mm.revert()
  }, [])
  return (
    <section
      ref={root}
      className="rxSequence"
      aria-label="The recovery sequence"
    >
      <div className="rxPin">
        <div className="rxFrame" ref={frame} data-running={playing}>
          <div className="rxHeading">
            <div>The recovery sequence</div>
            <div className="rxIndex" aria-hidden="true">
              <div>
                <div className="rxReel">
                  {steps.map(([name], i) => (
                    <span key={name}>0{i + 1}</span>
                  ))}
                </div>
              </div>{' '}
              / 05
            </div>
          </div>
          <div className="rxNav" role="group" aria-label="Recovery steps">
            {steps.map(([name], i) => (
              <button type="button" key={name} aria-pressed={i === 0}>
                <Icon d={glyphs[i]} />
                {name}
              </button>
            ))}
            <i />
          </div>
          <div className="rxScenes">
            {steps.map(([name, a, b, body], i) => {
              const Art = art[i]
              return (
                <div key={name} className="rxMoment" aria-hidden={i !== 0}>
                  <div className="rxArt" aria-hidden="true">
                    <Art />
                  </div>
                  <div className="rxWords">
                    <h2 className="rxTitle">
                      {a}
                      <br />
                      <em>{b}</em>
                    </h2>
                    <p>{body}</p>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </section>
  )
}
