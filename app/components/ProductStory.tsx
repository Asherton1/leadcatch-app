'use client'
import { useState, useEffect, useRef, type CSSProperties } from 'react'
import Link from 'next/link'
const range = (n: number) => Array.from({ length: n }, (_, k) => k)
const time = (n: number) => ({ '--n': n }) as CSSProperties
function useCycle(n: number, ms: number) {
  const ref = useRef<HTMLDivElement>(null)
  const [state, set] = useState({ i: 0, id: 0 })
  const [on, run] = useState(false)
  useEffect(() => {
    const m = matchMedia('(prefers-reduced-motion: reduce)')
    let visible = false
    const sync = () => run(visible && !m.matches && !document.hidden)
    const observer = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting
      sync()
    })
    observer.observe(ref.current!)
    document.addEventListener('visibilitychange', sync)
    m.addEventListener('change', sync)
    return () => {
      observer.disconnect()
      document.removeEventListener('visibilitychange', sync)
      m.removeEventListener('change', sync)
    }
  }, [])
  useEffect(() => {
    if (!on) return
    const id = setTimeout(
      () => set(({ i, id }) => ({ i: (i + 1) % n, id: id + 1 })),
      ms,
    )
    return () => clearTimeout(id)
  }, [on, state, n, ms])
  return {
    ref,
    ...state,
    choose: (i: number) => set((prev) => ({ i: (i + n) % n, id: prev.id + 1 })),
    motion: on ? ' playing' : '',
  }
}
function Mark() {
  return (
    <svg className="ps-plus" viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M12 4v16M4 12h16"
        stroke="currentColor"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
    </svg>
  )
}
function Beam({ flat = false }: { flat?: boolean }) {
  return (
    <svg
      aria-hidden="true"
      className="ps-beam"
      viewBox="0 0 800 400"
      preserveAspectRatio="none"
    >
      {range(31).map((k) => {
        const y = (k - 15) * 12
        return (
          <g key={k} fill="none" stroke="#ff803a">
            <path
              id={(flat ? 'line' : 'arc') + k}
              d={`M0 ${200 + y} C280 ${200 - y * 0.64} 198 ${flat ? 210 : 0} 400 200 S630 ${200 - y} 800 ${200 + y}`}
              pathLength="100"
              strokeOpacity={0.12 + (k % 6) * 0.035}
            />
            <use
              href={'#' + (flat ? 'line' : 'arc') + k}
              strokeWidth="2"
              strokeDasharray="2 98"
              style={time(k)}
            />
          </g>
        )
      })}
    </svg>
  )
}
function Head({ why }: { why: boolean }) {
  const { ref, i, choose, motion } = useCycle(why ? 2 : 4, why ? 4900 : 2600)
  return (
    <section className="ps-head">
      <div className="ps-wrap ps-twin">
        <div>
          <p className="ps-eyebrow">{why ? 'Why ReCapture' : 'How it works'}</p>
          <h1>
            {why ? 'They left your form.' : 'One unfinished form.'}{' '}
            <span>
              {why
                ? 'Their intent is still there.'
                : 'A second chance to book.'}
            </span>
          </h1>
          <p>
            {why
              ? 'You paid for the visit. When someone starts a form and leaves, ReCapture connects the inquiry to the ad behind it and gives your team a way to follow up.'
              : 'See how an unfinished inquiry becomes a contact your team can follow up with, and how the outcome gets back to your ads.'}
          </p>
          <a href={why ? '#difference' : '#journey'} className="ps-jump">
            <span aria-hidden="true">↓</span>
            {why ? 'See the difference' : 'Follow the inquiry'}
          </a>
        </div>
        <div ref={ref} className={'ps-machine' + motion}>
          {why ? (
            <div className="ps-orbit">
              <svg viewBox="-250 -250 500 500" aria-hidden="true">
                <defs>
                  <linearGradient id="ps-copper">
                    <stop stopColor="#7e310d" />
                    <stop offset=".28" stopColor="#ffac6e" />
                    <stop offset=".48" stopColor="#fff0cc" />
                    <stop offset=".76" stopColor="#ff6b28" />
                    <stop offset="1" stopColor="#923915" />
                  </linearGradient>
                </defs>
                <g className="ps-turn">
                  {range(84).map((n) => (
                    <rect
                      key={n}
                      x="-1"
                      y="-225"
                      width={n % 7 ? 1 : 3}
                      height={n % 7 ? 8 : 17}
                      fill="url(#ps-copper)"
                      opacity={n % 7 ? 0.52 : 1}
                      transform={'rotate(' + (n * 360) / 84 + ')'}
                    />
                  ))}
                  <circle
                    r="198"
                    stroke="url(#ps-copper)"
                    strokeDasharray="80 10 5 9 2 6"
                    fill="none"
                  />
                  <circle r="235" stroke="#ffffff20" fill="none" />
                  <circle cx="235" r="5" fill="#ffe7cd" />
                </g>
              </svg>
              <div className={'ps-pass ' + (i ? 'identified' : '')}>
                <div className="ps-ident">
                  <Mark />
                  <span>Dallas · 9:47 PM</span>
                </div>
                <div className="ps-passbody">
                  <small>{i ? 'INQUIRY CAPTURED' : 'FORM CLOSED'}</small>
                  <strong>{i ? 'Sarah Whitfield' : 'Anonymous visit'}</strong>
                  <span>
                    {i ? 's.whitfield@example.com' : 'No submission recorded'}
                  </span>
                </div>
                <div className="ps-ident">
                  <span>Google Ads</span>
                  <b>{i ? 'Lead saved' : '0 submissions'}</b>
                </div>
                <div className="ps-laser" />
              </div>
            </div>
          ) : (
            <div className="ps-device">
              <Beam />
              <div className="ps-glass">
                <div className="ps-ident">
                  <Mark /> <span>Book a consultation</span>
                </div>
                {[
                  'Sarah Whitfield',
                  's.whitfield@example.com',
                  '(214) 555-0182',
                ].map((s, k) => (
                  <div key={s} className="ps-input">
                    <span>{i >= k ? s : ['Name', 'Email', 'Phone'][k]}</span>
                    {i >= k ? '✓' : ''}
                  </div>
                ))}
                <div className="ps-submit">
                  {i === 3 ? 'Tab closed' : 'Request appointment'}
                </div>
              </div>
              <div className={'ps-toast ' + (i === 3 ? 'saved' : '')}>
                <div>
                  <Mark key={i} />
                </div>
                <div>
                  <small>ReCapture</small>
                  <div className="j-copy">
                    {[
                      'Form started',
                      'Email captured',
                      'Phone captured',
                      'Inquiry saved',
                    ].map((v, k) => (
                      <strong key={v} aria-hidden={k !== i}>
                        {v}
                      </strong>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}
          <div className="ps-switch">
            {(why
              ? ['Submit only', 'With ReCapture']
              : ['Name', 'Email', 'Phone', 'Exit']
            ).map((v, k) => (
              <button
                type="button"
                key={v}
                onClick={() => choose(k)}
                aria-pressed={i === k}
              >
                {v}
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
const steps = [
  [
    'Visit',
    'Sarah clicks a Google ad.',
    'She’s looking for a consultation in Dallas. ReCapture connects the campaign, landing page and visit to the same journey.',
    'Google Ads',
    'Paid search',
    '/consultation',
  ],
  [
    'Form',
    'She starts the form.',
    'Sarah fills out her contact details. ReCapture can save eligible contact fields as she completes them. Keystrokes and free-text notes stay out.',
    'Contact fields',
    'Sarah Whitfield',
    's.whitfield@example.com',
  ],
  [
    'Exit',
    'A call interrupts her.',
    'She closes the tab before she presses Submit. A submission-only report shows a visit and no new lead.',
    'Form closed',
    '0 submissions',
    '3 contact fields completed',
  ],
  [
    'Capture',
    'The inquiry survives.',
    'Exit, tab close and periodic checks help preserve the unfinished inquiry. The record appears in your dashboard with its original source.',
    'ReCapture inbox',
    '1 new inquiry',
    'Google Ads · Dallas',
  ],
  [
    'Score',
    'Your team sees who to call first.',
    'Completed fields, time spent on the form and repeat visits help prioritize the people most likely to be ready.',
    'Sample intent score',
    '86 / 100',
    'High intent · Repeat visit',
  ],
  [
    'Recover',
    'Follow up on your terms.',
    'Choose a branded email, an alert to staff or manual review. Configure timing and permissions for each channel. AI voice callback is in beta.',
    'Recovery email',
    'Sent to Sarah',
    'Continue your booking',
  ],
  [
    'Attribute',
    'The ad gets credit.',
    'ReCapture sends eligible intent signals to Google and Meta, with hashed contact data and checks for duplicate events. An unfinished form stays distinct from a sale.',
    'Server-side event',
    'Intent sent',
    'Google Ads · Meta',
  ],
  [
    'Book',
    'Sarah books her visit.',
    'In this example, she returns from her email and books. When you record the outcome, the campaign can learn which inquiries converted into customers.',
    'Appointment confirmed',
    'Thursday, 10 AM',
    'Original source · Google Ads',
  ],
]
function Scene({ i }: { i: number }) {
  const [, , , source, value, detail] = steps[i]
  const check = (
    <svg viewBox="0 0 40 40" className="j-check">
      <path
        pathLength="1"
        d="M7 21l9 9L34 10"
        stroke="white"
        fill="none"
        strokeWidth="5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
  switch (i) {
    case 0:
      return (
        <div className="j-search">
          <div className="j-query">
            <svg
              viewBox="0 0 24 24"
              width="1.3em"
              stroke="currentColor"
              strokeWidth="2"
              fill="none"
            >
              <circle cx="10" cy="10" r="7" />
              <path d="M15 15l7 7" />
            </svg>{' '}
            Consultation in Dallas
          </div>
          <div className="j-pane j-hit">
            <small>Sponsored · {source}</small>
            <b>Book a consultation</b>
            <span>{detail}</span>
          </div>
          <svg className="j-pointer" viewBox="0 0 50 56">
            <path
              d="M4 4L43 29 26 32 17 49Z"
              fill="#ff813e"
              stroke="#ffe2cd"
              strokeWidth="2"
              strokeLinejoin="round"
            />
          </svg>
        </div>
      )
    case 1:
      return (
        <div className="j-fields">
          {[value, detail, '(214) 555-0182'].map((s, k) => (
            <div className="j-pane" key={s} style={time(k)}>
              <small>{['Name', 'Email', 'Phone'][k]}</small>
              <span>{s}</span>
              {check}
            </div>
          ))}
        </div>
      )
    case 2:
      return (
        <>
          <div className="j-pane j-window">
            <small>●　●　●　　 /consultation</small>
            <div />
            <div />
            <div />
          </div>
          <div className="j-pane j-call">
            <svg viewBox="0 0 24 24" fill="currentColor">
              <path d="M5 2q-3 0-3 3c0 8 9 17 17 17q3 0 3-3v-3l-6-2-2 3q-5-2-7-7l3-2-2-6Z" />
            </svg>
            Incoming call
          </div>
          <div className="j-loss">
            <b>{value}</b>
            <span>{detail}</span>
          </div>
        </>
      )
    case 3:
      return (
        <div className="j-inbox">
          <div className="j-pane j-lead">
            <small>{source}</small>
            <b>Sarah Whitfield</b>
            <span>{detail}</span>
          </div>
          <div className="j-pocket">
            <Mark />
            {value}
          </div>
        </div>
      )
    case 4:
      return (
        <div className="j-score">
          <svg viewBox="0 0 300 260">
            {range(61).map((k) => (
              <path
                key={k}
                style={time(k)}
                className={k < 52 ? 'j-lit' : ''}
                d={'M150 11v' + (k % 5 ? 14 : 23)}
                transform={'rotate(' + (k * 4.5 - 135) + ' 150 148)'}
                stroke={k < 52 ? '#ff914d' : '#ffffff30'}
                strokeWidth="4"
                strokeLinecap="round"
              />
            ))}
            <circle cx="150" cy="148" r="104" fill="none" stroke="#ffffff19" />
          </svg>
          <div>
            <small>Intent score</small>
            <b>86</b>
            <span>out of 100</span>
          </div>
          <strong>{detail}</strong>
        </div>
      )
    case 5:
      return (
        <div className="j-letter">
          <div className="j-pane">
            <small>{source}</small>
            <b>{detail}</b>
            <span>{value}</span>
          </div>
          <svg viewBox="0 0 320 132">
            <defs>
              <linearGradient id="j-fold" x2=".3" y2="1">
                <stop stopColor="#ffbd89" />
                <stop offset="1" stopColor="#d64709" />
              </linearGradient>
            </defs>
            <path
              d="M1 0 160 80 319 0V110Q319 130 300 130H20Q1 130 1 110Z"
              fill="url(#j-fold)"
              stroke="#ffb27b"
            />
            <path
              d="M6 125 128 64 160 80 192 64 314 125Q310 130 298 130H20Q10 130 6 125"
              fill="url(#j-fold)"
            />
          </svg>
          <div className="j-seal">{check}</div>
        </div>
      )
    case 6:
      return (
        <div className="j-net">
          <svg viewBox="0 0 400 200">
            {[48, 152].map((y) => (
              <g key={y}>
                {[0, 1].map((k) => (
                  <path
                    key={k}
                    pathLength="100"
                    d={'M72 100C170 100 145 ' + y + ' 252 ' + y}
                    stroke={k ? '#ff9d5e' : '#f8874944'}
                    strokeWidth={k ? 3 : 1.5}
                    fill="none"
                    className={k ? 'j-send' : ''}
                  />
                ))}
              </g>
            ))}
          </svg>
          <div className="j-node">
            <Mark />
          </div>
          {['Google Ads', 'Meta'].map((n) => (
            <div key={n} className="j-pane">
              {n}
              {check}
            </div>
          ))}
          <span>
            {source} · {value}
          </span>
        </div>
      )
    default:
      return (
        <div className="j-pane j-date">
          <small>{source}</small>
          <div>
            {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, k) => (
              <span key={k}>
                {d}
                <i>{k === 3 ? check : null}</i>
              </span>
            ))}
          </div>
          <b>{value}</b>
          <span>{detail}</span>
        </div>
      )
  }
}
function Closing() {
  return (
    <section className="ps-close">
      <p className="ps-eyebrow">Sarah’s journey · Sample outcome</p>
      <h2 className="ps-h2">
        She closed the tab.
        <br />
        <span>She still booked.</span>
      </h2>
      <div className="j-thread" aria-hidden="true">
        <span>Form closed</span>
        <i />
        <Mark />
        <i />
        <span>Thu · 10 AM</span>
      </div>
      <p>
        One follow-up email gave Sarah a way back to the form she started. Now
        she’s on the calendar for Thursday at 10 AM.
      </p>
    </section>
  )
}

function Journey() {
  const { ref, i, choose, motion } = useCycle(8, 6500)
  const row = steps[i]
  return (
    <section id="journey" className="ps-section">
      <div className="ps-wrap">
        <p className="ps-eyebrow">Sample lead journey</p>
        <h2 className="ps-h2">Follow Sarah’s inquiry.</h2>
        <div ref={ref} className={'ps-track' + motion}>
          <div className="ps-chapters">
            {steps.map(([name], k) => (
              <button
                key={name}
                aria-pressed={i === k}
                onClick={() => choose(k)}
              >
                <small>0{k + 1}</small>
                {name}
              </button>
            ))}
          </div>
          <div className="ps-story">
            <div className="ps-event">
              <div className="j-art" aria-hidden="true">
                {steps.map(([name], k) => (
                  <div key={name} className="j-shot" hidden={i !== k}>
                    <Scene i={k} />
                  </div>
                ))}
              </div>
              <span className="j-sr">{row.slice(3).join(' · ')}</span>
            </div>
            <div className="ps-text">
              <div className="ps-frames">
                {steps.map(([n, title, p], k) => (
                  <div key={n} aria-hidden={i !== k}>
                    <p className="ps-eyebrow">
                      0{k + 1} / 08 · {n}
                    </p>
                    <h3>{title}</h3>
                    <p>{p}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
function Setup() {
  return (
    <section className="ps-section">
      <div className="ps-wrap ps-twin">
        <div>
          <p className="ps-eyebrow">Setup</p>
          <h2 className="ps-h2">
            One script. <span>Keep your forms.</span>
          </h2>
          <p>
            Add your account’s script to your site, then check that it’s
            reporting. Your team keeps the forms and workflow it already uses.
          </p>
        </div>
        <div className="ps-code">
          <div className="ps-ident">
            <Mark />
            your-website.html
          </div>
          <code>
            &lt;script src=&quot;https://www.userecapture.com/track.js?key=
            <b>YOUR_API_KEY</b>&quot;&gt;&lt;/script&gt;
          </code>
          <div className="ps-compatible">
            {[
              'WordPress',
              'Webflow',
              'Wix',
              'Squarespace',
              'Shopify',
              'Custom sites',
            ].map((v, k) => (
              <span key={v} style={time(k)}>
                {v}
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
const features = [
  [
    'Live visitor tracking',
    'See the source, device and current page of a visit as it unfolds.',
  ],
  [
    'Leak Map',
    'Find unanswered demand across call taps, text and email links, forms and booking pages. A tap alone doesn’t identify a person.',
  ],
  [
    'Finish Anywhere',
    'Let eligible visitors complete their inquiry by text without starting over.',
  ],
  [
    'Response Guard',
    'Escalate unanswered high-intent inquiries to your team before they go cold.',
  ],
  [
    'Exclusion signals',
    'Send negative signals for junk leads, bots and brief bounces to help refine ad targeting.',
  ],
  ['Breakpoint', 'See which form field people reach before leaving.'],
  [
    'Inquiry timing',
    'Compare business hours with after-hours demand across the full day.',
  ],
  [
    'AI voice callback · Beta',
    'Designed for callbacks within a minute. This beta is not running on live client traffic.',
  ],
  [
    'Instant SMS alerts',
    'Give staff the contact details they need to follow up while the inquiry is fresh.',
  ],
  [
    'Lead scoring',
    'Prioritize follow-up using completed fields, time spent and previous visits.',
  ],
  [
    'Recovery emails',
    'Invite eligible visitors to finish through an email in your business’s branding.',
  ],
  [
    'Campaign attribution',
    'See which channels and campaigns produced unfinished inquiries as well as submissions.',
  ],
  [
    'Ad platform feedback',
    'Pass deduplicated, intent-weighted signals to Google Ads and Meta.',
  ],
  [
    'Returning visitors',
    'Spot repeat form starts across visits and factor them into the lead score.',
  ],
  [
    'Free form audit',
    'Review your field count, form setup and measurement gaps before you sign up.',
  ],
]
const trail = [
  ['Campaign', 'Google Ads', 'Dallas · Paid search'],
  ['Page viewed', 'Consultation', '2m 14s on page'],
  ['Return visit', 'Third visit', 'Within two weeks'],
  ['Form started', '3 fields completed', 'Name, email and phone'],
  ['Ad feedback', 'Intent sent', 'Google Ads and Meta'],
]
// Sample the same number of points in each silhouette so a new selection
// can start from the exact positions currently on screen.
const silhouettes = [
  'M-62 -84 L79 4 Q84 9 77 11 L18 19 L52 72 L24 89 L-9 34 L-44 76 Q-49 81 -50 73 Z',
  'M-117 0 Q0 -144 117 0 Q0 144 -117 0 Z M-89 0 Q0 101 89 0 Q0 -101 -89 0 Z M34 0 A34 34 0 1 1 -34 0 A34 34 0 1 1 34 0 Z M18 -11 A9 9 0 1 1 0 -11 A9 9 0 1 1 18 -11 Z',
  'M-67 -43 A82 82 0 1 1 -76 30 L-48 20 A52 52 0 1 0 -42 -29 L-15 -16 L-89 2 L-87 -71 Z',
  'M39 -44 A39 39 0 1 1 -39 -44 A39 39 0 1 1 39 -44 Z M-79 71 C-72 -9 72 -9 79 71 Q79 81 68 81 H-68 Q-79 81 -79 71Z',
  'M-103 -5 L96 -83 Q102 -85 100 -77 L56 80 Q54 87 48 84 L-12 39 L-45 72 L-48 23 L64 -56 L-62 11 Z',
]
function VisitorLight({ step }: { step: number }) {
  const screen = useRef<HTMLCanvasElement>(null)
  const target = useRef(step)
  const refresh = useRef<() => void>(() => {})
  useEffect(() => {
    target.current = step
    refresh.current()
  }, [step])
  useEffect(() => {
    const el = screen.current!,
      ctx = el.getContext('2d')
    if (!ctx) return
    const reduce = matchMedia('(prefers-reduced-motion: reduce)')
    const count = el.clientWidth < 410 ? 2600 : 4400
    let seed = 71
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
    const points = silhouettes.map((d) => {
      const path = new Path2D(d),
        arr = new Float32Array(count * 3)
      ctx.lineWidth = 1.9
      for (let n = 0; n < count; n++) {
        let x = 0,
          y = 0
        for (let a = 0; a < 200; a++) {
          x = random() * 242 - 121
          y = random() * 186 - 93
          if (
            n < count * 0.28
              ? ctx.isPointInStroke(path, x, y)
              : ctx.isPointInPath(path, x, y, 'evenodd')
          )
            break
        }
        arr[n * 3] = x
        arr[n * 3 + 1] = y
        arr[n * 3 + 2] = random() * 24 - 12
      }
      return arr
    })
    const pos = points[target.current].slice(),
      from = pos.slice()
    const phase = Float32Array.from({ length: count }, () => random() * 6.28)
    const colors = [
      '#fa581b',
      '#ff7624',
      '#ff9c54',
      '#ffaf66',
      '#ffe0b6',
      '#fff4d7',
    ]
    let current = target.current,
      visible = false,
      raf = 0,
      last = 0,
      clock = 0,
      progress = 1
    function draw(now: number) {
      if (!ctx) return
      raf = 0
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      if (!reduce.matches) clock += dt
      if (current !== target.current) {
        from.set(pos)
        current = target.current
        progress = 0
      }
      progress = reduce.matches ? 1 : Math.min(1, progress + dt / 0.96)
      const dest = points[current],
        yaw = 0.29 * Math.sin(clock * 1.07 + 0.7),
        pitch = 0.12 * Math.cos(clock * 1.45),
        cs = Math.cos(yaw),
        sn = Math.sin(yaw)
      const s = el.width / 460
      ctx.setTransform(s, 0, 0, s, el.width / 2, el.height / 2)
      ctx.clearRect(-232, -151, 464, 302)
      ctx.globalCompositeOperation = 'lighter'
      for (let j = 0; j < 5; j++) {
        ctx.beginPath()
        ctx.ellipse(
          0,
          114,
          85 + j * 20 + Math.sin(clock * 1.5 + j) * 6,
          8 + j * 2,
          0,
          0,
          Math.PI * 2,
        )
        ctx.lineWidth = 0.7
        ctx.strokeStyle = 'rgba(255,117,52,' + (0.33 - j * 0.058) + ')'
        ctx.stroke()
      }
      for (let k = 0; k < 90; k++) {
        const a = phase[k] + clock * (0.12 + (k % 5) * 0.025),
          r = 100 + (k % 11) * 10
        ctx.fillStyle = '#ff9d65'
        ctx.globalAlpha = 0.16 + 0.14 * Math.sin(a * 3)
        ctx.fillRect(Math.cos(a) * r, Math.sin(a) * r * 0.62, 1.6, 1.6)
      }
      for (let k = 0; k < count; k++) {
        const p = k * 3,
          a = phase[k]
        if (progress < 1) {
          const u = Math.min(1, Math.max(0, (progress - a * 0.025) * 1.19)),
            t = u * u * (3 - 2 * u),
            swell = 4 * t * (1 - t)
          pos[p] = from[p] + (dest[p] - from[p]) * t + Math.cos(a) * swell * 43
          pos[p + 1] =
            from[p + 1] +
            (dest[p + 1] - from[p + 1]) * t +
            Math.sin(a) * swell * 34
          pos[p + 2] =
            from[p + 2] +
            (dest[p + 2] - from[p + 2]) * t +
            Math.sin(3 * a) * swell * 48
        } else if (pos[p] !== dest[p]) {
          pos[p] = dest[p]
          pos[p + 1] = dest[p + 1]
          pos[p + 2] = dest[p + 2]
        }
        const x = pos[p],
          y = pos[p + 1],
          z = pos[p + 2],
          depth = z * cs - x * sn
        const perspective = 500 / (500 - depth),
          glint = Math.sin(x * 0.034 + y * 0.018 - clock * 2.3)
        const edge = k < count * 0.28
        const size = (edge ? 1.15 : 1.82) * perspective
        ctx.fillStyle =
          colors[
            Math.max(
              0,
              Math.min(
                5,
                Math.floor((edge ? 2 : 1) + glint * 1.7 + z * 0.1 + a * 0.14),
              ),
            )
          ]
        ctx.globalAlpha = 0.55 + 0.21 * Math.sin(a + clock * 2) + glint * 0.13
        ctx.fillRect(
          (x * cs + z * sn) * perspective,
          (y - depth * pitch) * perspective - 8 + Math.sin(clock * 1.55) * 5,
          size,
          size,
        )
      }
      ctx.globalAlpha = 1
      ctx.globalCompositeOperation = 'source-over'
      if (visible && !document.hidden && !reduce.matches)
        raf = requestAnimationFrame(draw)
    }
    const sync = () => {
      cancelAnimationFrame(raf)
      last = performance.now()
      if (visible && !document.hidden) raf = requestAnimationFrame(draw)
    }
    const resize = new ResizeObserver(() => {
      el.width = Math.round(el.clientWidth * Math.min(devicePixelRatio, 2))
      el.height = Math.round(el.clientHeight * Math.min(devicePixelRatio, 2))
      sync()
    })
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      sync()
    })
    resize.observe(el)
    io.observe(el)
    refresh.current = sync
    reduce.addEventListener('change', sync)
    document.addEventListener('visibilitychange', sync)
    return () => {
      refresh.current = () => {}
      cancelAnimationFrame(raf)
      resize.disconnect()
      io.disconnect()
      reduce.removeEventListener('change', sync)
      document.removeEventListener('visibilitychange', sync)
    }
  }, [])
  return <canvas className="vl-art" aria-hidden="true" ref={screen} />
}

function Difference() {
  const { ref, i, motion, choose } = useCycle(trail.length, 3900)
  return (
    <section id="difference" className="ps-section">
      <div ref={ref} className={'ps-wrap ps-twin' + motion}>
        <div>
          <p className="ps-eyebrow">Beyond the submission</p>
          <h2 className="ps-h2">
            A pageview can’t tell you <span>who came back.</span>
          </h2>
          <p>
            Sarah clicked an ad, visited your site three times and started a
            form. She never hit Submit. ReCapture connects those visits to her
            inquiry when her contact details are eligible for capture.
          </p>
        </div>
        <div className="vl-view">
          <VisitorLight step={i} />
          <div className="vl-result cm-swap">
            {trail.map(([name, value, detail], k) => (
              <div key={name} aria-hidden={k !== i}>
                <small>Sample · Sarah W. · {name}</small>
                <strong>{value}</strong>
                <span>{detail}</span>
              </div>
            ))}
          </div>
          <div
            className="vl-rail ps-chapters-flat"
            role="group"
            aria-label="Sample visitor journey"
          >
            {trail.map(([name], k) => (
              <button
                key={name}
                type="button"
                aria-label={name}
                aria-pressed={k === i}
                onClick={() => choose(k)}
              >
                {['Campaign', 'Page', 'Return', 'Form', 'Feedback'][k]}
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
function CopperWave() {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = ref.current!
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const reduce = matchMedia('(prefers-reduced-motion: reduce)')
    let width = 0,
      height = 0,
      raf = 0,
      inView = false,
      previous = 0,
      t = 0
    const tau = Math.PI * 2
    function paint(c: CanvasRenderingContext2D) {
      if (!width || !height) return
      c.clearRect(0, 0, width, height)
      const mobile = width < 700
      const turns = mobile ? 1.06 : Math.min(3.25, 1.42 + width / 2150)
      const strands = mobile ? 24 : 38
      const samples = Math.max(80, Math.ceil(width / 5))
      const gold = c.createLinearGradient(0, 0, width, 0)
      for (let i = 0; i <= 64; i++) {
        const x = i / 64
        const shimmer = Math.pow(
          0.5 + 0.5 * Math.cos(tau * (x * turns * 1.35 - t * 0.112)),
          5,
        )
        gold.addColorStop(
          x,
          'rgba(255,' +
            Math.round(101 + 98 * shimmer) +
            ',' +
            Math.round(39 + 111 * shimmer) +
            ',' +
            (0.45 + 0.5 * shimmer) +
            ')',
        )
      }
      const spine = [],
        span = [],
        depth = []
      for (let j = 0; j <= samples; j++) {
        const u = j / samples,
          phase = tau * u * turns
        spine.push(
          height *
            (0.5 +
              0.205 * Math.sin(phase - t * 0.72) +
              0.048 * Math.sin(phase * 2.1 + t * 0.41)),
        )
        span.push(height * 0.18 * Math.cos(phase * 1.42 - t * 0.51 + 0.23))
        depth.push(height * 0.068 * Math.sin(phase * 1.7 - t * 0.82))
      }
      c.lineJoin = 'round'
      for (let i = 0; i < strands; i++) {
        const v = (2 * i) / (strands - 1) - 1
        c.beginPath()
        for (let j = 0; j <= samples; j++) {
          const y = spine[j] + v * span[j] + (1 - v * v) * depth[j]
          const x = ((width + 4) * j) / samples - 2
          if (!j) c.moveTo(x, y)
          else c.lineTo(x, y)
        }
        c.strokeStyle = gold
        c.lineWidth = i === 0 || i === strands - 1 ? 1.18 : 0.73
        c.globalAlpha = 0.6 + 0.38 * Math.abs(v)
        c.stroke()
        if (i % 6 === 1) {
          c.globalAlpha = 0.9
          c.setLineDash([width * 0.045, width * 1.6])
          c.lineDashOffset = (-(t * 0.22 + i * 0.234) % 1.645) * width
          c.strokeStyle = '#ffd6aa'
          c.lineWidth = 1.35
          c.stroke()
          c.setLineDash([])
        }
      }
      c.globalAlpha = 1
    }
    const frame = (now: number) => {
      if (previous) t += Math.min(60, now - previous) / 1000
      previous = now
      paint(ctx)
      raf = requestAnimationFrame(frame)
    }
    const sync = () => {
      cancelAnimationFrame(raf)
      previous = 0
      if (inView && !document.hidden && !reduce.matches)
        raf = requestAnimationFrame(frame)
      else paint(ctx)
    }
    const resize = () => {
      width = canvas.clientWidth
      height = canvas.clientHeight
      const scale = Math.min(2, window.devicePixelRatio || 1)
      canvas.width = Math.round(width * scale)
      canvas.height = Math.round(height * scale)
      ctx.setTransform(scale, 0, 0, scale, 0, 0)
      paint(ctx)
    }
    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting
      sync()
    })
    const size = new ResizeObserver(resize)
    resize()
    size.observe(canvas)
    observer.observe(canvas)
    reduce.addEventListener('change', sync)
    document.addEventListener('visibilitychange', sync)
    return () => {
      cancelAnimationFrame(raf)
      observer.disconnect()
      size.disconnect()
      reduce.removeEventListener('change', sync)
      document.removeEventListener('visibilitychange', sync)
    }
  }, [])
  return <canvas className="ps-wave" ref={ref} aria-hidden="true" />
}

function Library() {
  const [expanded, set] = useState(-1)
  return (
    <section className="ps-section">
      <div className="ps-wrap">
        <p className="ps-eyebrow">Inside ReCapture</p>
        <h2 className="ps-h2">What your team can do.</h2>
      </div>
      <CopperWave />
      <div className="ps-wrap">
        <div className="ps-library">
          {[
            ['Understand demand', 0, 1, 5, 6, 13],
            ['Recover inquiries', 2, 3, 8, 10, 7],
            ['Improve performance', 9, 11, 12, 4, 14],
          ].map(([title, ...keys]) => (
            <div key={title}>
              <h3>{title}</h3>
              {keys.map((v) => {
                const k = Number(v)
                return (
                  <div key={k} className="ps-feature">
                    <button
                      aria-controls={'feature-' + k}
                      aria-expanded={expanded === k}
                      onClick={() => set(expanded === k ? -1 : k)}
                    >
                      {features[k][0]}
                      <i />
                    </button>
                    <div
                      className="ps-open"
                      id={'feature-' + k}
                      aria-hidden={expanded !== k}
                    >
                      <div>
                        <p>{features[k][1]}</p>
                        {k === 14 && (
                          <Link href="/form-audit">
                            Get a free form audit →
                          </Link>
                        )}
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
type Group = {
  category: string
  rows: { label: string; values: (boolean | string)[] }[]
}
function Compare({ groups }: { groups: Group[] }) {
  const grid = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const table = grid.current
    if (!table) return
    const body = table.querySelector<HTMLElement>('[role=rowgroup]')
    if (!body) return
    const resize = new ResizeObserver(() => {
      table.style.height = body.offsetHeight + 'px'
    })
    resize.observe(body)
    return () => resize.disconnect()
  }, [])
  const [alt, change] = useState(1)
  const [cat, pick] = useState(0)
  const names = ['ReCapture', 'Podium', 'GoHighLevel', 'CartStack']
  const labels = [
    'Capture',
    'Recovery & alerts',
    'Intelligence',
    'Service teams',
    'Pricing & setup',
  ]
  const paths = [
    'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5M8 12h8m-4-4v8',
    'M4 11a8 8 0 1 1 2 6M4 5v6h6',
    'M4 19v-5m5 5V9m6 10V5m5 14v-8',
    'M3 21V5h11v16M14 10h7v11M7 10h3m-3 5h3M2 21h20',
    'M4 5h16v14H4zM4 10h16M8 15h3',
  ]
  const cell = (v: boolean | string) =>
    typeof v === 'string' ? (
      <span>{v}</span>
    ) : (
      <span
        className={v ? 'cm-yes' : 'cm-no'}
        aria-label={v ? 'Yes' : 'No'}
        role="img"
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d={v ? 'M5 12l4 4L19 6' : 'M6 12h12'} />
        </svg>
      </span>
    )
  return (
    <section className="ps-section cm-zone">
      <div className="ps-wrap">
        <div className="cm-header">
          <div>
            <p className="ps-eyebrow">Side by side</p>
            <h2 className="ps-h2">How we compare.</h2>
          </div>
          <div
            className="ps-switch"
            role="group"
            aria-label="Choose a competitor"
          >
            {names.slice(1).map((name, k) => (
              <button
                key={name}
                aria-pressed={alt === k + 1}
                onClick={() => change(k + 1)}
              >
                {name}
              </button>
            ))}
          </div>
        </div>
        <div className="cm-bench">
          <div
            className="cm-rack"
            role="group"
            aria-label="Comparison category"
          >
            {groups.map(({ category }, k) => (
              <button
                key={category}
                aria-pressed={cat === k}
                onClick={() => pick(k)}
              >
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d={paths[k]} />
                </svg>
                {labels[k]}
              </button>
            ))}
          </div>
          <div className="cm-stage">
            <svg
              className="cm-flow"
              viewBox="0 0 1000 160"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <defs>
                <linearGradient id="matchLight">
                  <stop stopColor="#ff8232" />
                  <stop offset=".43" stopColor="#ff9856" />
                  <stop offset=".5" stopColor="#fff3dd" />
                  <stop offset=".57" stopColor="#a1a2b5" />
                  <stop offset="1" stopColor="#828498" />
                </linearGradient>
              </defs>
              {range(18).map((n) => (
                <g
                  key={n}
                  style={time(n)}
                  stroke="url(#matchLight)"
                  fill="none"
                >
                  <path
                    id={'ps-lead-' + n}
                    d={`M-6 ${6 + n * 8} C50 ${20 + n * 6} 94 80 155 80 S390 ${20 + n * 7} 500 80 S730 ${15 + n * 8} 845 80 S950 80 1006 ${5 + n * 9}`}
                    pathLength="100"
                    opacity=".27"
                  />
                  <use
                    href={'#ps-lead-' + n}
                    style={time(n)}
                    strokeDasharray="2 98"
                    strokeWidth="1.4"
                  />
                </g>
              ))}
            </svg>
            <div className="cm-team">
              <div className="cm-token">
                <Mark />
              </div>
              <strong>
                Re<span>Capture</span>
              </strong>
            </div>
            <div className="cm-vs">VS</div>
            <div className="cm-team">
              <div className="cm-token cm-swap">
                {['P', 'GH', 'CS'].map((v, k) => (
                  <span key={v} aria-hidden={k + 1 !== alt}>
                    {v}
                  </span>
                ))}
              </div>
              <strong className="cm-swap">
                {names.slice(1).map((v, k) => (
                  <span key={v} aria-hidden={k + 1 !== alt}>
                    {v}
                  </span>
                ))}
              </strong>
            </div>
          </div>
          <div
            ref={grid}
            className="cm-grid"
            role="table"
            aria-label={groups[cat].category + ' comparison'}
          >
            <div className="cm-access" role="row">
              <span role="columnheader">ReCapture</span>
              <span role="columnheader">Feature</span>
              <span role="columnheader">{names[alt]}</span>
            </div>
            <div role="rowgroup">
              {groups[cat].rows.map(({ label, values }, k) => (
                <div role="row" className="cm-row" key={label} style={time(k)}>
                  <div role="cell">{cell(values[0])}</div>
                  <div role="rowheader">{label}</div>
                  <div role="cell" className="cm-swap">
                    {values.slice(1).map((v, index) => (
                      <div key={index} aria-hidden={index + 1 !== alt}>
                        {cell(v)}
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="cm-key">
            <span>✓ Included</span>
            <span>— Unavailable</span>
          </div>
        </div>
        <p className="cm-note">
          Based on the plans ReCapture reviewed. Features and pricing can
          change. Confirm current terms with each provider.
        </p>
      </div>
    </section>
  )
}
const segments = [
  ['Dental group', '8 offices', 'for-dental'],
  ['Med spa franchise', '15 locations', 'for-med-spas'],
  ['Property manager', '200 units', 'for-property-management'],
  ['Real estate team', '3 markets', 'for-luxury-real-estate'],
]
function Clients() {
  const { ref, i, motion, choose } = useCycle(4, 4900)
  return (
    <section className="ps-section">
      <div className={'ps-wrap ps-twin' + motion} ref={ref}>
        <div>
          <p className="ps-eyebrow">Who it’s for</p>
          <h2 className="ps-h2">
            One inquiry can be worth <span>thousands.</span>
          </h2>
          <p>
            For high-value service teams, a single inquiry can represent $1,500
            to $10,000 in potential business. See what each location misses and
            who needs to follow up.
          </p>
          <div className="ps-choices">
            {segments.map(([n], k) => (
              <button key={n} aria-pressed={i === k} onClick={() => choose(k)}>
                {n}
              </button>
            ))}
          </div>
        </div>
        <div className="ps-world">
          <svg viewBox="-220 -155 440 310" aria-hidden="true">
            {range(22).map((k) => (
              <ellipse
                key={k}
                rx="188"
                ry={17 + k * 5}
                transform={'rotate(' + (k * 1.5 - 21) + ')'}
                stroke="#ff843e"
                opacity=".28"
                fill="none"
              />
            ))}
            {range(36).map((k) => (
              <circle
                key={k}
                className={k < [8, 15, 36, 3][i] ? 'on' : ''}
                style={time(k)}
                r="3"
                cx={Math.sin(k * 13) * 150}
                cy={Math.cos(k * 51) * 70}
                fill="#ffb989"
              />
            ))}
          </svg>
          <Link href={'/' + segments[i][2]}>
            <div className="cm-swap">
              {segments.map(([label, amount], k) => (
                <div key={label} aria-hidden={i !== k}>
                  <small>Example · {label}</small>
                  <strong>{amount}</strong>
                </div>
              ))}
            </div>
            Explore this industry →
          </Link>
        </div>
      </div>
    </section>
  )
}
function Feedback() {
  return (
    <section className="ps-section ps-feedback">
      <div className="ps-wrap">
        <p className="ps-eyebrow">Ad feedback</p>
        <h2 className="ps-h2">
          Tell your ads what worked. <span>And what wasted your money.</span>
        </h2>
        <div className="ps-split">
          <span>Qualified inquiries</span>
          <div>
            <Beam flat />
            <Mark />
          </div>
          <span>Junk leads</span>
        </div>
        <p>
          Give Google and Meta more context than a submit button can. ReCapture
          sends intent signals for eligible inquiries and exclusion signals for
          bots, quick bounces and leads your team marks as junk.
        </p>
      </div>
    </section>
  )
}
export default function ProductStory({ groups }: { groups?: Group[] }) {
  const why = !!groups
  return (
    <main className="ps">
      <style>{`.ps{background:#080809;color:#f7f7f8;font-family:var(--font-geist-sans),sans-serif;--hot:#ff874b;--line:#ffffff1b;--panel:linear-gradient(145deg,#262628,#121214 75%);overflow:clip}
.ps *{box-sizing:border-box}
.ps-wrap{width:min(1160px,89%);margin-inline:auto}
.ps :is(p,h1,h2,h3){margin:0}
.ps :is(h1,h2,h3){text-wrap:balance}
.ps h1 span,.ps h2 span{color:#96969e}
.ps h3{font-weight:610;font-size:clamp(26px,2.55vw,39px);line-height:1.06;letter-spacing:-.05em}
.ps p{font-size:clamp(16px,1.37vw,19px);line-height:1.58;color:#bfc0c5;letter-spacing:-.015em}
.ps :is(h1,h2,h3)+p{margin-top:22px;max-width:50ch}
.ps p.ps-eyebrow{font-weight:620;font-size:11px;color:#ff9562;letter-spacing:.16em;text-transform:uppercase;margin-bottom:18px}
.ps a{color:white;text-decoration:none}
.ps button{font:inherit;color:#c1c1c6;background:none;border:0;cursor:pointer;padding:0;transition:color .3s,background .3s}
.ps button:hover,.ps a:hover{color:#ff935c}
.ps :is(a,button):focus-visible{outline:2px solid var(--hot);outline-offset:3px}
.ps-twin,.ps-story{display:grid;grid-template-columns:1fr 1fr;align-items:center;gap:5%}
.ps-twin>*,.ps-story>*{min-width:0}
.ps-head{padding:clamp(120px,10vw,165px) 0 clamp(62px,7vw,110px);background:radial-gradient(ellipse 41% 62% at 73% 46%,#53200888,transparent),linear-gradient(160deg,#101013,#080809 62%)}
.ps-section,.ps-end{padding:clamp(76px,8vw,126px) 0;border-top:1px solid var(--line);scroll-margin-top:76px}
.ps .ps-jump{display:inline-flex;align-items:center;gap:13px;margin-top:30px;font-weight:550;font-size:15px}
.ps-jump span{display:grid;place-items:center;width:38px;height:38px;border-radius:50%;border:1px solid #ff884b80;background:#ff73211a;color:#ffa778;transition:.32s}
.ps-jump:hover span{transform:translateY(4px)}
.ps-machine{position:relative;min-width:0;container-type:inline-size}
.ps-orbit,.ps-device{width:100%;aspect-ratio:1.14;position:relative;display:grid;place-items:center;perspective:950px}
.ps-orbit>svg{width:91%;position:absolute;top:-2%;overflow:visible;filter:drop-shadow(0 0 7px #ff611c66)}
.ps-turn{animation:ps-rotate 47s linear infinite}
@keyframes ps-rotate{to{transform:rotate(360deg)}}
.ps-pass,.ps-glass,.ps-code{border:1px solid #ffffff2b;border-radius:24px;background:var(--panel);box-shadow:inset 0 1px #ffffff20,0 20px 46px #0006}
.ps-pass,.ps-glass{position:relative;width:71%;border-radius:5cqw;padding:5cqw;background:radial-gradient(ellipse at 85% 10%,#49424266,transparent 54%),linear-gradient(140deg,#242326,#0e0e10 77%);border:1px solid #e5c4aa66;box-shadow:inset 0 1px 1px #ffffff52,0 2px #4e3830,0 4px #1d1514,0 5px #b36c46,0 20px 55px #000c;transform:rotateY(-13deg) rotate(5deg);transition:transform 1.25s cubic-bezier(.22,1,.36,1),border-color .8s;overflow:hidden}
.ps-pass.identified{transform:rotateY(12deg) rotate(-5deg);border-color:#ff995e}
.ps-laser{position:absolute;inset:0;pointer-events:none;background:linear-gradient(90deg,transparent 18%,#ff702724 48%,#ffad67 50%,transparent 51%);animation:ps-scan 4.9s ease-in-out infinite}
@keyframes ps-scan{0%{transform:translateX(-80%)}65%,100%{transform:translateX(80%)}}
.ps-ident{display:flex;justify-content:space-between;align-items:center;gap:10px;font-size:clamp(12px,2.75cqw,16px);font-weight:540;color:#cacacf}
.ps-ident b{font-weight:570}
.ps-identified b,.identified b,.ps-plus,.ps-code b{color:var(--hot)}
.ps-plus{width:clamp(24px,6.5cqw,36px);flex:none;filter:drop-shadow(0 0 7px #f6511b55)}
.ps-passbody{display:grid;gap:1.5cqw;margin:4cqw 0 3cqw;border-block:1px solid var(--line);padding:5.5cqw 0}
.ps-passbody small{font-size:clamp(9px,2.1cqw,12px);letter-spacing:.13em;color:#ff9e68}
.ps-passbody strong{font-size:6.6cqw;letter-spacing:-.055em;font-weight:610;line-height:1.15}
.ps-passbody span{color:#b8b8c1;font-size:clamp(12px,3cqw,17px)}
.ps-switch{display:flex;border-radius:30px;background:#101012;border:1px solid var(--line);gap:3px;max-width:100%;width:fit-content;padding:4px;margin:25px auto 0}
.ps-switch button,.ps-choices button{border-radius:24px;min-height:42px;padding:0 clamp(12px,1.45vw,23px);font-size:14px;font-weight:540;white-space:nowrap}
.ps .ps-switch button[aria-pressed=true],.ps-choices button[aria-pressed=true]{background:linear-gradient(#3b3533,#282526);color:#fff;box-shadow:0 2px 6px #0009,inset 0 1px #ffffff24}
.ps-beam{position:absolute;width:157%;height:96%;left:-28%;top:2%;mask-image:linear-gradient(90deg,transparent,#000 30% 70%,transparent);pointer-events:none}
.ps-beam use{animation:ps-light 3.8s calc(var(--n)*-.74s) linear infinite}
@keyframes ps-light{to{stroke-dashoffset:-100}}
.ps-glass{width:66%;transform:rotateY(15deg) rotateX(9deg) rotate(-7deg);animation:ps-float 5s ease-in-out alternate infinite}
@keyframes ps-float{to{translate:0 -10px;rotate:2deg}}
.ps-input,.ps-submit{margin-top:2.3cqw;padding:2.1cqw 3cqw;background:#08080ba8;border:1px solid #ffffff24;border-radius:2cqw;display:flex;align-items:center;justify-content:space-between;color:#ff9459;font-size:clamp(11px,2.83cqw,16px)}
.ps-input span{color:#e3e3e5}
.ps-submit{background:linear-gradient(120deg,#ff9d57,#ff6526);color:#180e0a;justify-content:center;font-weight:650}
.ps-toast{position:absolute;right:2%;bottom:4%;display:flex;gap:2.4cqw;align-items:center;border-radius:4cqw;border:1px solid #ff9b5c80;padding:3cqw 4cqw;background:linear-gradient(125deg,#34251ff5,#161518f5);backdrop-filter:blur(12px);box-shadow:0 14px 36px #000a,inset 0 1px #ffffff22;transition:.6s}
.ps-toast.saved{translate:0 -10px;box-shadow:0 8px 40px #ff611a44;border-color:#ff9355}
.ps-toast small,.ps-toast strong{display:block;font-size:clamp(10px,2.4cqw,14px);color:#ffaf7b}
.ps-toast strong{font-size:clamp(14px,3.5cqw,21px);color:white;font-weight:580}
.ps-track{margin-top:clamp(32px,4vw,65px)}
.ps-track{border:1px solid var(--line);border-radius:28px;background:linear-gradient(125deg,#19191b,#0d0d0f);overflow:hidden}
.ps-chapters{display:grid;grid-template-columns:repeat(8,1fr);background:#0f0f11}
.ps-chapters button{padding:21px 0;font-weight:550;font-size:15px;border-bottom:1px solid var(--line);position:relative}
.ps-chapters small{display:block;color:#a6a5aa;font-size:11px;margin-bottom:5px}
.ps-chapters button[aria-pressed=true]{color:white;background:linear-gradient(transparent,#f861191c)}
.ps-chapters button[aria-pressed=true]:after{content:'';position:absolute;inset:auto 0 0;height:2px;background:#ff894b;animation:ps-grow 6.5s linear both;transform-origin:left}
@keyframes ps-grow{from{transform:scaleX(0)}}
.ps-story{gap:1%}
.ps-event{position:relative;display:grid;place-items:center;min-height:470px;background:radial-gradient(ellipse closest-side,#fb56152e,transparent);overflow:hidden}
.j-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
.ps-toast{transition:translate .55s,box-shadow .55s,border-color .55s}
.ps-toast .j-copy{display:grid;overflow:hidden;padding-block:2px}
.j-copy strong{grid-area:1/1;transition:opacity .24s,transform .38s,filter .28s;white-space:nowrap}
.j-copy [aria-hidden=true]{opacity:0;transform:translateY(-85%);filter:blur(3px)}
.j-copy [aria-hidden=false]{animation:j-reveal .54s cubic-bezier(.2,.85,.26,1) both}
@keyframes j-reveal{from{opacity:0;transform:translateY(95%);filter:blur(3px)}70%{transform:translateY(-4%)}to{opacity:1;transform:none;filter:none}}
.ps-toast>div:first-child{display:grid;place-items:center}
.ps-toast>div:first-child:before{content:'';grid-area:1/1;width:100%;height:100%;border-radius:50%;box-shadow:0 0 22px #ff752d99;background:#ff661c40;animation:j-ring 2.5s ease-out infinite}
.ps-toast .ps-plus{grid-area:1/1}
@keyframes j-ring{from{scale:.65;opacity:.9}65%,to{scale:1.65;opacity:0}}
.ps-event{background:radial-gradient(ellipse closest-side,#fd651521,transparent),radial-gradient(#ffffff12 .7px,transparent 1px) center/17px 17px}
.j-art{position:relative;width:min(95%,490px);aspect-ratio:1.36;container-type:inline-size;display:grid;place-items:center}
.j-shot{position:absolute;inset:0;display:grid;place-items:center;font-size:4cqw;line-height:1.2;letter-spacing:-.025em;perspective:190cqw;animation:j-focus .64s cubic-bezier(.22,.77,.23,1) both;transition:opacity .33s ease,translate .42s ease,display .42s allow-discrete}
.j-shot[hidden]{display:none;opacity:0;translate:0 -4%}
@keyframes j-focus{from{opacity:0;transform:translateY(5%) scale(.94)}}
.j-shot small,.j-shot span,.j-shot b{display:block}
.j-shot small{color:#ffab79;font-size:3.55cqw;font-weight:550}
.j-shot span{color:#c5c4ca;font-size:3.8cqw}
.j-shot b{font-size:6.4cqw;font-weight:620;letter-spacing:-.055em;margin:2cqw 0}
.j-pane{border:1px solid #ffffff30;border-radius:5cqw;background:linear-gradient(145deg,#343337,#17171a 78%);box-shadow:inset 0 1px #ffffff29,0 3cqw 7cqw #0007,0 2px #060607}
.j-check{width:5cqw;display:block;filter:drop-shadow(0 1px 4px #ff6c20)}
.j-check path{stroke-dasharray:1;animation:j-tick .58s .62s ease-out both}
@keyframes j-tick{from{stroke-dashoffset:1}to{stroke-dashoffset:0}}
.j-search{width:79%;transform:rotateY(-9deg) rotateZ(-4deg)}
.j-query,.j-call{display:flex;align-items:center;gap:3cqw;border-radius:20cqw;background:#121214;border:1px solid #ffffff38;padding:3cqw 5cqw}
.j-query svg{color:#ff9353}
.j-hit{margin-top:3cqw;padding:5cqw;animation:j-hit 3.25s infinite}
@keyframes j-hit{40%,64%{border-color:#ff984b;box-shadow:0 1cqw 8cqw #ff622533}46%{scale:.97}}
.j-pointer{position:absolute;width:13cqw;bottom:0;right:5%;filter:drop-shadow(0 4px 8px #120801);animation:j-click 3.25s ease-in-out infinite}
@keyframes j-click{0%,100%{translate:50% 40%}40%,68%{translate:-25% -55%}46%{scale:.84}}
.j-fields{width:80%;display:grid;gap:2cqw;transform:rotateY(11deg) rotateZ(-3deg)}
.j-fields>div{padding:2.7cqw 5cqw;position:relative;border-radius:3cqw;animation:j-arrive .65s calc(var(--n)*.24s) backwards}
.j-fields span{color:white;font-size:4.4cqw;margin-top:.8cqw}
.j-fields .j-check{position:absolute;right:4cqw;top:5cqw}
.j-fields path{animation-delay:calc(.46s + var(--n)*.24s)}
@keyframes j-arrive{from{opacity:0;translate:0 25%}}
.j-window{position:absolute;width:61%;top:12%;padding:4cqw;opacity:.55;transform:rotate(-8deg) scale(.89);animation:j-close 1.35s both}
.j-window>div{height:5cqw;background:#101012;border-radius:1cqw;margin-top:2cqw}
@keyframes j-close{0%,28%{opacity:1;transform:translateY(18%) scale(1.16)}}
.j-call{position:absolute;top:30%;background:linear-gradient(135deg,#43271d,#171519);border-color:#ff995b99;font-weight:600;font-size:5cqw;box-shadow:0 3cqw 7cqw #000a;animation:j-arrive .6s .32s backwards}
.j-call svg{background:#ff7434;border-radius:50%;width:10cqw;padding:2cqw;animation:j-phone 1.9s infinite}
@keyframes j-phone{10%,30%{rotate:14deg}20%,40%{rotate:-12deg}}
.j-loss{position:absolute;bottom:10%;text-align:center;animation:j-arrive .7s .7s backwards}
.j-inbox,.j-letter{position:relative;width:69%;height:54%;margin-top:16%;background:linear-gradient(#61321c,#201611);border:1px solid #fb883a;border-radius:5cqw;box-shadow:0 4cqw 12cqw #0009;transform:rotateY(-12deg) rotateX(7deg) rotateZ(-4deg)}
.j-inbox .j-lead,.j-letter .j-pane{position:absolute;left:4%;top:-38%;width:92%;height:115%;padding:5cqw;animation:j-drop 3.2s ease-in-out infinite alternate}
@keyframes j-drop{from{translate:0 -5%}to{translate:0 6%}}
.j-pocket{position:absolute;bottom:-1px;left:-1%;width:102%;height:63%;background:linear-gradient(150deg,#803915f7,#351e16f0 62%);backdrop-filter:blur(10px);border:1px solid #ff9b53;box-shadow:inset 0 2px #ffb27270,0 1cqw 4cqw #ff641825;border-radius:4cqw;display:flex;justify-content:center;align-items:center;gap:3cqw;font-size:5cqw;font-weight:600}
.j-score{width:78%;text-align:center;position:relative}
.j-score svg{width:100%;display:block;filter:drop-shadow(0 0 5px #ff742046)}
.j-lit{animation:j-lit .45s calc(var(--n)*.021s) backwards}
@keyframes j-lit{from{opacity:.08}}
.j-score>div{position:absolute;inset:0;display:grid;align-content:center;top:12%}
.j-score b{font-size:20cqw;line-height:1;margin:1cqw 0}
.j-score strong{position:absolute;inset:auto 0 0%;font-weight:500;color:#ffb17d;font-size:3.8cqw}
.j-letter{transform:rotateY(11deg) rotateZ(6deg)}
.j-letter>svg{position:absolute;width:101%;bottom:-1%;left:-.5%}
.j-letter .j-pane{animation:j-mail 3s ease-in-out infinite alternate;top:-42%}
.j-letter b{font-size:5.2cqw}
@keyframes j-mail{from{translate:0 9%}to{translate:0 -3%}}
.j-seal{position:absolute;bottom:12%;right:43%;padding:2.4cqw;background:#ff6c21;border:1px solid #ffbc91;box-shadow:0 1cqw 3cqw #95360077;border-radius:50%}
.j-net{position:relative;width:94%;aspect-ratio:2}
.j-net>svg{width:100%}
.j-send{stroke-dasharray:12 88;animation:j-send 1.8s linear infinite;filter:drop-shadow(0 0 4px #ff783c)}
@keyframes j-send{to{stroke-dashoffset:-100}}
.j-node,.j-net .j-pane{position:absolute;display:flex;align-items:center;justify-content:center}
.j-node{inset:25% auto auto 4%;aspect-ratio:1;height:50%;background:linear-gradient(135deg,#ff9958,#d24606);box-shadow:inset 0 2px 2px #ffcf98,0 1cqw #872907,0 0 8cqw #ff61285c;border-radius:28%;transform:rotate(-9deg)}
.j-node .ps-plus{color:white;width:55%}
.j-net .j-pane{right:0;width:42%;height:36%;top:6%;gap:2cqw;font-weight:600}
.j-net .j-pane:nth-of-type(3){top:58%}
.j-net>span{text-align:center;margin-top:2cqw}
.j-date{width:75%;padding:0 0 5cqw;text-align:center;overflow:hidden;transform:rotateY(-10deg) rotateZ(-4deg)}
.j-date small{padding:3cqw;background:linear-gradient(125deg,#ffaf70,#ff6323);color:#211308;font-weight:650;font-size:4cqw}
.j-date>div{display:flex;justify-content:space-evenly;margin:5cqw 0}
.j-date i{display:grid;place-items:center;width:7.5cqw;aspect-ratio:1;border-radius:50%;background:#ffffff0d;margin-top:2cqw}
.j-date span:nth-child(4) i{background:#ff752b;box-shadow:0 0 5cqw #ff642755;animation:j-book .75s .33s backwards}
@keyframes j-book{from{scale:.3;opacity:0}70%{scale:1.2}}
.ps-close{text-align:center;padding:clamp(70px,9vw,150px) 5%;border-top:1px solid var(--line);background:radial-gradient(ellipse 55% 50% at 50% 57%,#ff6d151a,transparent)}
.ps .ps-close h2 span{background:linear-gradient(110deg,#ffd2aa,#ff7535 72%);color:transparent;background-clip:text}
.ps-close p:last-child{max-width:510px;margin:auto;text-wrap:balance}
.j-thread{width:min(100%,680px);margin:36px auto;display:flex;gap:2%;align-items:center;font-size:clamp(12px,2vw,16px);font-weight:550}
.j-thread span:first-child{color:#aaa9b0}
.j-thread i{flex:1;height:2px;background:linear-gradient(90deg,#ff863533 30%,#ffb06e,#ff853233 70%) 0 0/250% 100%;animation:j-run 2.4s linear infinite}
.j-thread i:last-of-type{animation-delay:-1.2s}
@keyframes j-run{to{background-position:-166.667% 0}}
.j-thread .ps-plus{filter:drop-shadow(0 0 10px #ff5815)}
@media(max-width:800px){.ps .ps-event{padding:10px 0 18px}.j-art{max-width:392px}}
.ps-text{padding:42px 11% 42px 0}
.ps-frames{display:grid}
.ps-frames>div{grid-area:1/1;transition:opacity .26s ease,translate .32s,visibility .32s}
.ps-frames [aria-hidden=true]{visibility:hidden;opacity:0;translate:0 -8px}
.ps-frames [aria-hidden=false]{transition:none;animation:ps-enter .55s .1s cubic-bezier(.22,.8,.2,1) backwards}
@keyframes ps-enter{from{opacity:0;transform:translateY(12px)}}
.ps-code{padding:clamp(20px,3vw,38px)}
.ps-code code{display:block;padding:22px 0;border-block:1px solid var(--line);font:14px/1.75 var(--font-geist-mono),monospace;overflow-wrap:anywhere;margin:24px auto;color:#dddde0}
.ps-compatible,.ps-choices{display:flex;flex-wrap:wrap;gap:8px}
.ps-compatible span{font-size:13px;line-height:1.5;color:#cbcbd3}
.ps-compatible span:before{content:"✓";color:#ff9252;margin-right:6px;animation:ps-blink 4s calc(var(--n)*.45s) infinite}
@keyframes ps-blink{50%{opacity:.25}}
#difference{background:radial-gradient(ellipse 34% 48% at 70% 40%,#ff65100b,transparent)}
.vl-sample{margin-top:26px;display:flex;align-items:center;gap:11px;color:#c5c2c2;font-size:14px}
.vl-sample:before{content:"";width:24px;height:1px;background:#ff8344}
.vl-view{text-align:center;min-width:0;container-type:inline-size}
.vl-art{display:block;width:100%;aspect-ratio:460/300;height:auto;background:radial-gradient(ellipse closest-side,#fa5f1921,transparent 98%);filter:drop-shadow(0 0 6px #ff601b55)}
.vl-result{margin-top:2px}
.vl-result small{font-size:12px;font-weight:520;color:var(--hot)}
.vl-result strong{display:block;font-size:clamp(28px,7.6cqw,42px);line-height:1.15;letter-spacing:-.055em;font-weight:610;margin:5px 0}
.vl-result span{font-size:clamp(14px,3.2cqw,17px);color:#bcbac1}
.vl-rail{display:grid;grid-template-columns:1.28fr .86fr 1fr .8fr 1.23fr;margin-top:26px;border-bottom:1px solid #ffffff25;position:relative}
.ps .vl-rail button{min-height:48px;font-size:clamp(11px,3.48cqw,15px);letter-spacing:-.025em;font-weight:540}
.ps .vl-rail button[aria-pressed=true]{color:#ffad7c}
html body .ps .vl-rail[data-rc-glide]::after{background:linear-gradient(transparent,#fe682513);border-radius:0!important;box-shadow:inset 0 -2px #ff8849}
@media(max-width:800px){#difference{background:radial-gradient(ellipse 65% 25% at 50% 59%,#ff65100b,transparent)}.vl-view{width:min(100%,460px);margin:auto}.vl-sample{display:none}}
.ps-library{display:grid;grid-template-columns:repeat(3,1fr);gap:4%}
.ps-library h3{font-size:clamp(22px,2.1vw,31px);margin-bottom:24px}
.ps-wave{pointer-events:none;display:block;width:100%;height:clamp(152px,13.8vw,246px);margin:clamp(22px,2.6vw,48px) 0 clamp(26px,3vw,54px);background:radial-gradient(ellipse at center,#ff6b230a,transparent 72%)}
.ps-feature button{display:flex;width:100%;align-items:center;justify-content:space-between;text-align:left;min-height:64px;gap:10px;border-top:1px solid var(--line);font-size:16px;font-weight:540;letter-spacing:-.02em}
.ps-feature i,.ps-feature i:after{display:block;width:14px;height:1.5px;background:#ff9456;flex:none}
.ps-feature i:after{content:'';transform:rotate(90deg);transition:.4s}
.ps-feature button[aria-expanded=true] i:after{transform:none}
.ps-open{display:grid;grid-template-rows:0fr;transition:grid-template-rows .45s cubic-bezier(.22,1,.36,1),opacity .38s;opacity:0}
.ps-open>div{overflow:hidden}
.ps-open[aria-hidden=false]{grid-template-rows:1fr;opacity:1}
.ps-open p{font-size:16px;padding-bottom:24px}
.ps-open a{display:inline-block;color:#ff965c;margin-bottom:20px}
.ps-open[aria-hidden=true] a{visibility:hidden}
.cm-zone{background:radial-gradient(ellipse 55% 52% at 20% 58%,#37180b60,transparent),#09090b}
.cm-header{display:flex;justify-content:space-between;align-items:end;gap:22px;margin-bottom:42px}
.ps .cm-header .ps-switch{margin:0}
.cm-bench{border-radius:30px;border:1px solid #ffffff26;background:linear-gradient(125deg,#161313 1%,#101012 54%,#151518);box-shadow:0 20px 60px #0006,inset 0 1px #ffffff10;overflow:hidden}
.cm-rack{display:flex;align-items:stretch;justify-content:center;background:#0d0d10;padding:10px;gap:4px;border-bottom:1px solid var(--line)}
.ps .cm-rack button{flex:1;display:flex;gap:9px;align-items:center;justify-content:center;min-height:52px;font-weight:550;font-size:clamp(14px,1.2vw,17px);letter-spacing:-.02em;border-radius:18px}
.cm-rack svg,.cm-row svg{width:20px;flex:none;fill:none;stroke:currentColor;stroke-width:1.65;stroke-linecap:round;stroke-linejoin:round}
.ps .cm-rack button[aria-pressed=true]{color:#ffae7e;background:#392117}
.cm-stage,.cm-row{display:grid;grid-template-columns:31% 38% 31%;align-items:center;text-align:center}
.cm-stage{position:relative;isolation:isolate;background:radial-gradient(ellipse 31% 94% at 15% 45%,#ff672724,transparent),radial-gradient(ellipse 30% 92% at 84% 42%,#bfc4ff13,transparent);padding:clamp(32px,4vw,55px) 0 26px}
.cm-flow{position:absolute;inset:0;width:100%;height:87%;z-index:-1}
.cm-flow g{transform-origin:50% 50%;animation:cm-current 6.8s ease-in-out calc(var(--n)*-.16s) infinite alternate}
@keyframes cm-current{0%{transform:translateY(-6px) scaleY(.7) skewY(-1deg)}50%{transform:translateY(5px) scaleY(1.06) skewY(1deg)}100%{transform:translateY(-2px) scaleY(.58) skewY(-1.2deg)}}
.cm-grid{overflow:hidden;transition:height .59s cubic-bezier(.25,.8,.22,1)}
.cm-swap{display:grid;place-items:center}
.cm-swap>[aria-hidden]{grid-area:1/1;transition:opacity .24s,transform .36s ease,visibility .36s}
.cm-swap>[aria-hidden=true]{visibility:hidden;opacity:0;transform:translateY(-22%) scale(.97)}
.cm-swap>[aria-hidden=false]{transition:none;animation:cm-in .51s cubic-bezier(.2,.8,.22,1) backwards}
@keyframes cm-in{from{opacity:0;transform:translateY(32%) scale(.95)}}
.cm-team strong.cm-swap span{color:inherit}
.cm-flow use{animation:ps-light 4.2s calc(var(--n)*-.75s) linear infinite}
.cm-team{display:grid;justify-items:center;gap:19px;perspective:660px;animation:ps-enter .55s ease both}
.cm-team strong{font-size:clamp(24px,2.3vw,34px);font-weight:610;line-height:1.2;letter-spacing:-.055em}
.cm-team strong span{color:var(--hot)}
.cm-token{display:grid;place-items:center;width:clamp(78px,8vw,100px);aspect-ratio:1;border-radius:29%;background:linear-gradient(135deg,#ffa366,#ff6328 47%,#a73008);border:1px solid #ffc397;box-shadow:inset 0 2px 6px #fff7,0 3px #752705,0 5px #f09550,0 10px #351606,0 16px 38px #ff651842;transform:rotateY(22deg) rotateX(15deg) rotate(-8deg);animation:cm-hover 4s ease-in-out infinite alternate}
.cm-token .ps-plus{width:65%;color:white;filter:drop-shadow(0 3px 3px #b13b04)}
.cm-team:last-child .cm-token{font-size:clamp(32px,3.5vw,45px);font-weight:640;letter-spacing:-.08em;padding-right:.08em;transform:rotateY(-22deg) rotateX(15deg) rotate(8deg);animation-delay:-2.3s;background:linear-gradient(140deg,#767680,#35353e 49%,#202127);border-color:#b1afb7;box-shadow:inset 0 2px 5px #fff4,0 3px #17171c,0 5px #73737b,0 10px #17171b,0 16px 40px #0008}
@keyframes cm-hover{from{rotate:y -4deg}to{translate:0 -7px;rotate:y 5deg}}
.cm-vs{justify-self:center;margin-bottom:33px;display:grid;place-items:center;width:46px;height:46px;background:#141316;border:1px solid #ffffff3b;box-shadow:0 0 30px #ff854521;border-radius:50%;font-weight:600;font-size:12px;letter-spacing:.05em;color:#ddd}
.cm-access{position:absolute;width:1px;height:1px;clip-path:inset(50%);overflow:hidden}
.cm-row{position:relative;min-height:74px;font-size:clamp(15px,1.38vw,19px);letter-spacing:-.015em;animation:ps-enter .5s cubic-bezier(.22,1,.36,1) calc(var(--n)*.034s) backwards}
.cm-row:before{position:absolute;content:'';inset:0 3% auto;height:1px;background:linear-gradient(90deg,transparent,#ffffff20 16% 84%,transparent)}
.cm-row>div{display:grid;place-items:center;padding:14px 6px;line-height:1.34;text-wrap:balance}
.cm-row>div:first-child{color:#ffb17b;font-weight:570}
.cm-row>div:last-child{color:#ceced3}
.cm-row:hover{background:#ffffff04}
.cm-row [role=img]{display:grid;place-items:center;width:32px;height:32px;border-radius:50%}
.cm-row .cm-yes{border:1px solid currentColor;background:#ffffff08}
.cm-row>div:first-child .cm-yes{border-color:#ff883962;background:#ff71261a;box-shadow:0 0 16px #ff732313;color:#ff9a5f}
.cm-row .cm-no{color:#92929a}
.cm-row svg{stroke-width:2.25}
.cm-key{display:flex;justify-content:center;align-items:center;gap:18px;padding:20px;background:#0002;color:#b5b5bf;font-size:13px;border-top:1px solid var(--line)}
.cm-key span:first-child{color:#ffab77}
.ps .cm-note{margin:20px auto 0;color:#aaa9b0;text-align:center;font-size:13px;max-width:80ch;text-wrap:balance}
@media(max-width:900px){.cm-header{align-items:center;flex-direction:column;text-align:center;margin-bottom:25px}.cm-rack{flex-wrap:wrap;gap:4px;padding:8px}.ps .cm-rack button{flex:1 1 28%;font-size:13px;min-height:45px;padding:0 5px}.cm-rack svg{display:none}}
@media(max-width:600px){
.cm-bench{border-radius:20px}
.ps .cm-rack button{font-size:clamp(11px,3vw,13px);min-height:44px;line-height:1.22;border-radius:12px}
.cm-stage{padding:26px 0 17px;grid-template-columns:36% 28% 36%}
.cm-row{grid-template-columns:29% 42% 29%;font-size:clamp(12px,3.45vw,15px);min-height:62px}
.cm-row>div{padding:12px 3px;overflow-wrap:anywhere}
.cm-row>div[role=cell]{font-size:clamp(11px,3.22vw,14px)}.cm-row>div[role=cell] span{max-width:100%}
.cm-row [role=img]{width:26px;height:26px}
.cm-row svg{width:16px}
.cm-team{gap:15px}
.cm-team strong{font-size:clamp(15px,4.2vw,20px)}
.cm-token{width:58px}
.cm-team:last-child .cm-token{font-size:25px}
.cm-vs{width:34px;height:34px;font-size:10px;margin-bottom:24px}
.cm-key{font-size:12px;padding:16px}
}
.ps-choices{margin-top:28px;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
.ps .ps-choices button{padding:0 5px;min-height:45px;font-size:clamp(12px,3.4vw,14px);white-space:normal;line-height:1.15;text-wrap:balance}
@media(min-width:1240px){.ps-choices{grid-template-columns:1fr 1.34fr 1.29fr 1.22fr;gap:6px}.ps .ps-choices button{font-size:13px;letter-spacing:-.015em}}
.ps-world strong{display:block}
.ps-world ellipse{transform-origin:center;animation:ps-tide 6s ease-in-out infinite alternate}
@keyframes ps-tide{from{rotate:-4deg;scale:1 .94}to{rotate:5deg;scale:1 1.08}}
.ps-world circle{transition:scale .6s cubic-bezier(.2,.8,.24,1);transform-box:fill-box;transform-origin:center}
.ps-world circle:not(.on){scale:0}
.ps-choices button{border:1px solid var(--line);padding:0 14px}
.ps-world,.ps-split{position:relative;display:grid;place-items:center}
.ps-world svg{width:100%;overflow:visible}
.ps-world circle{animation:ps-blink 2.6s calc(var(--n)*-.46s) infinite;filter:drop-shadow(0 0 5px #ff6323)}
.ps-world a{position:absolute;display:grid;text-align:center;padding:20px;background:#0d0d10ed;border:1px solid #ff9a5d55;box-shadow:0 8px 45px #000;border-radius:18px;color:#ffae74;font-size:13px}
.ps-world small{color:#c2bfbf;font-size:12px}
.ps-world strong{font-size:clamp(28px,3vw,44px);letter-spacing:-.055em;color:white;margin:4px 0 14px}
.ps-feedback,.ps-end{text-align:center}
.ps-feedback h2{max-width:20ch;margin:auto}
.ps-feedback .ps-split{grid-template-columns:1fr 2fr 1fr;gap:12px;color:#ffac77;margin:26px auto;max-width:900px}
.ps-split>div{position:relative;display:grid;place-items:center;width:100%;height:156px}
.ps-split .ps-plus{position:relative;width:74px;background:#101011;padding:14px;border-radius:20px;border:1px solid #ff853b66}
.ps-feedback .ps-wrap>p:last-child,.ps-end p{max-width:61ch;margin-inline:auto}
.ps-end{background:radial-gradient(ellipse at bottom,#6b270e88,transparent 68%);padding-bottom:clamp(94px,11vw,176px)}
.ps-end .ps-wrap>div{display:flex;align-items:center;justify-content:center;flex-wrap:wrap;gap:28px;margin-top:30px}
.ps-end a{font-weight:560;font-size:15px}
.ps-end a:first-child{background:#ff7436;color:#120c08;border-radius:13px;padding:16px 25px;box-shadow:0 8px 30px #ff58182e}
.ps-end a span{display:inline-block;transition:transform .3s;margin-left:9px}
.ps-end a:hover span{transform:translateX(4px)}
.ps :is(.ps-machine,.ps-track,.ps-twin):not(.playing)>:is(.ps-orbit,.ps-device,.ps-world,.ps-story) *{animation-play-state:paused}
@media(max-width:970px){.ps-switch button{padding-inline:10px;font-size:13px}.ps-library{gap:2%}.ps-event{min-height:400px}}
@media(max-width:800px){
.ps-head{padding:84px 0 56px;text-align:center}
.ps-twin,.ps-story,.ps-library{grid-template-columns:minmax(0,1fr);gap:32px}
.ps-head .ps-machine{grid-row:1;width:min(100%,412px);margin:auto}
.ps-head .ps-switch{margin-top:20px}
.ps-head .ps-eyebrow{display:none}
.ps-head p{margin-inline:auto!important}
.ps .ps-jump{margin-top:20px}
.ps-chapters{grid-template-columns:repeat(4,1fr)}
.ps-chapters button{padding:12px 0;font-size:13px}
.ps-chapters small{margin-bottom:3px;font-size:10px}
.ps-story{gap:0}
.ps-event{min-height:0;padding:30px 0}

.ps-text{padding:0 7% 28px}
.ps-text p:not(.ps-eyebrow){font-size:15px;margin-top:14px}
.ps-text .ps-eyebrow{margin-bottom:10px}
.ps-library{gap:44px}
.ps-wave{height:clamp(112px,29vw,156px);margin:18px 0 25px}
.ps-feature button{min-height:57px}
.ps-choices button{font-size:13px}
.ps-split span{font-size:13px}
.ps-split>div{height:110px}
.ps-split .ps-plus{width:52px;padding:9px}
.ps-end .ps-wrap>div{flex-direction:column}
}
@media(max-width:390px){.ps-switch button{font-size:12px;padding:0 8px}.ps-choices button{padding-inline:10px;font-size:12px}}
@media(prefers-reduced-motion:reduce){.ps *,.ps *:before,.ps *:after{transition:none!important;animation:none!important}.ps-laser{display:none}}
`}</style>
      <Head why={why} />
      {groups ? (
        <>
          <Difference />
          <Library />
          <Compare groups={groups} />
          <Clients />
          <Feedback />
        </>
      ) : (
        <>
          <Journey />
          <Setup />
          <Closing />
        </>
      )}
      <section className="ps-end">
        <div className="ps-wrap">
          <h2 className="ps-h2">
            {why ? 'See what your forms miss.' : 'Meet the leads you missed.'}
          </h2>
          <p>Start a 7-day trial on your own site.</p>
          <div>
            <Link href="/start-trial">
              Start your free trial <span>→</span>
            </Link>
            <Link href="/demo">Try the live demo</Link>
          </div>
        </div>
      </section>
    </main>
  )
}
