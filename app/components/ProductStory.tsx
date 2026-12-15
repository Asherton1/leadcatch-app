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
                  <Mark />
                </div>
                <div>
                  <small>ReCapture</small>
                  <strong>
                    {
                      [
                        'Form started',
                        'Email captured',
                        'Phone captured',
                        'Inquiry saved',
                      ][i]
                    }
                  </strong>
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
function Journey() {
  const { ref, i, id, choose, motion } = useCycle(8, 6500)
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
              <div className="ps-lines" aria-hidden="true">
                {range(29).map((k) => (
                  <i key={k} style={time(k)} />
                ))}
              </div>
              <div key={id} className="ps-ticket">
                <div className="ps-ident">
                  <Mark /> <span>{row[3]}</span>
                </div>
                <svg viewBox="0 0 280 86" aria-hidden="true">
                  {range(36).map((k) => {
                    const height =
                      8 +
                      Math.abs(
                        Math.sin(k * 0.26 + i) * Math.cos(k * 0.14 - i * 0.2),
                      ) *
                        61
                    return (
                      <rect
                        key={k}
                        x={k * 7.8}
                        y={(86 - height) / 2}
                        width="4"
                        height={height}
                        rx="2"
                        style={time(k)}
                        fill={k < 4.5 * (i + 1) ? '#ff914d' : '#545052'}
                      />
                    )
                  })}
                </svg>
                <strong>{row[4]}</strong>
                <span>{row[5]}</span>
              </div>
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
              <div className="ps-transport">
                <button
                  aria-label="Previous step"
                  onClick={() => choose(i - 1)}
                >
                  ←
                </button>
                <div>
                  {steps.map(([n], k) => (
                    <i key={n} className={k === i ? 'active' : ''} />
                  ))}
                </div>
                <button aria-label="Next step" onClick={() => choose(i + 1)}>
                  →
                </button>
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
            A visitor can research your services, return three times and start a
            form without ever entering your CRM. ReCapture connects those
            moments to an eligible inquiry.
          </p>
        </div>
        <div className="ps-trail">
          <div className="ps-ident">
            <Mark />
            Sample visitor · Sarah W.
          </div>
          {trail.map(([n, v, d], k) => (
            <button key={n} aria-pressed={k === i} onClick={() => choose(k)}>
              <i />
              <span>{n}</span>
              <strong>
                {v}
                <small>{d}</small>
              </strong>
            </button>
          ))}
        </div>
      </div>
    </section>
  )
}
function Library() {
  const [expanded, set] = useState(-1)
  return (
    <section className="ps-section">
      <div className="ps-wrap">
        <p className="ps-eyebrow">Inside ReCapture</p>
        <h2 className="ps-h2">What your team can do.</h2>
        <div className="ps-library">
          {[
            ['Understand demand', 0, 1, 5, 6, 13],
            ['Recover inquiries', 2, 3, 8, 10, 7],
            ['Improve performance', 9, 11, 12, 4, 14],
          ].map(([title, ...keys], col) => (
            <div key={title}>
              <div className="ps-scope" aria-hidden="true">
                <svg viewBox="0 0 320 110">
                  {range(32).map((n) => (
                    <path
                      key={n}
                      style={time(n)}
                      d={
                        col === 0
                          ? `M0 70Q75 ${n * 3 - 50} 150 60T320 ${n * 3}`
                          : col === 1
                            ? `M0 ${n * 3} C120 10 172 ${n * 3 - 5} 320 58`
                            : `M0 ${88 - n} C140 ${n * 3} 155 90 320 ${n * 1.4}`
                      }
                      fill="none"
                      stroke="#ff8646"
                      strokeWidth=".85"
                    />
                  ))}
                </svg>
              </div>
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
  const [alt, change] = useState(1)
  const [cat, pick] = useState(0)
  const names = ['ReCapture', 'Podium', 'GoHighLevel', 'CartStack']
  const show = (v: boolean | string) =>
    typeof v === 'string' ? v : v ? 'Yes' : 'No'
  return (
    <section className="ps-section">
      <div className="ps-wrap">
        <p className="ps-eyebrow">Side by side</p>
        <h2 className="ps-h2">Where does your tool start?</h2>
        <div className="ps-compare">
          <div>
            <div className="ps-switch">
              {names.slice(1).map((n, k) => (
                <button
                  key={n}
                  onClick={() => change(k + 1)}
                  aria-pressed={k + 1 === alt}
                >
                  {n}
                </button>
              ))}
            </div>
            <p key={alt}>
              {
                [
                  '',
                  'Podium centers on customer messaging and reviews. Compare what happens when someone leaves before sending a message.',
                  'GoHighLevel handles CRM and follow-up. Compare how each tool handles partial entries on your existing forms.',
                  'CartStack focuses on carts and bookings. Compare what you can recover from a consultation form.',
                ][alt]
              }
            </p>
            <div className="ps-cats">
              {groups.map(({ category }, k) => (
                <button
                  onClick={() => pick(k)}
                  key={category}
                  aria-pressed={cat === k}
                >
                  {category}
                  <span>↗</span>
                </button>
              ))}
            </div>
          </div>
          <div key={alt + '-' + cat} className="ps-table">
            <table>
              <thead>
                <tr>
                  <th>Feature</th>
                  <th>ReCapture</th>
                  <th>{names[alt]}</th>
                </tr>
              </thead>
              <tbody>
                {groups[cat].rows.map(({ label, values }) => (
                  <tr key={label}>
                    <th>{label}</th>
                    <td>{show(values[0])}</td>
                    <td>{show(values[alt])}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <small>
              Based on the published plans reviewed by ReCapture. Features and
              pricing can change. Confirm current terms with each provider.
            </small>
          </div>
        </div>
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
            {range([8, 15, 36, 3][i]).map((k) => (
              <circle
                key={i + '-' + k}
                style={time(k)}
                r="3"
                cx={Math.sin(k * 13) * 150}
                cy={Math.cos(k * 51) * 70}
                fill="#ffb989"
              />
            ))}
          </svg>
          <Link href={'/' + segments[i][2]}>
            <small>Example · {segments[i][0]}</small>
            <strong>{segments[i][1]}</strong>Explore this industry →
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
.ps-pass,.ps-glass,.ps-ticket,.ps-code,.ps-trail,.ps-table{border:1px solid #ffffff2b;border-radius:24px;background:var(--panel);box-shadow:inset 0 1px #ffffff20,0 20px 46px #0006}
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
.ps-track,.ps-compare,.ps-library{margin-top:clamp(32px,4vw,65px)}
.ps-track{border:1px solid var(--line);border-radius:28px;background:linear-gradient(125deg,#19191b,#0d0d0f);overflow:hidden}
.ps-chapters{display:grid;grid-template-columns:repeat(8,1fr);background:#0f0f11}
.ps-chapters button{padding:21px 0;font-weight:550;font-size:15px;border-bottom:1px solid var(--line);position:relative}
.ps-chapters small{display:block;color:#a6a5aa;font-size:11px;margin-bottom:5px}
.ps-chapters button[aria-pressed=true]{color:white;background:linear-gradient(transparent,#f861191c)}
.ps-chapters button[aria-pressed=true]:after{content:'';position:absolute;inset:auto 0 0;height:2px;background:#ff894b;animation:ps-grow 6.5s linear both;transform-origin:left}
@keyframes ps-grow{from{transform:scaleX(0)}}
.ps-story{gap:1%}
.ps-event{position:relative;display:grid;place-items:center;min-height:470px;background:radial-gradient(ellipse closest-side,#fb56152e,transparent);overflow:hidden}
.ps-lines{position:absolute;inset:0;display:grid;align-content:center;gap:11px;transform:rotate(-20deg);mask-image:radial-gradient(ellipse,#000 32%,transparent 70%)}
.ps-lines i{height:1px;background:linear-gradient(90deg,#fe69262e,#ff9f61,#ff71372b,#ff8e4b33);background-size:200% 100%;animation:ps-drift 3s linear calc(var(--n)*-.17s) infinite}
@keyframes ps-drift{to{background-position:200%}}
.ps-ticket{position:relative;width:min(76%,365px);padding:clamp(18px,3vw,36px);animation:ps-enter .6s ease-out;box-shadow:0 15px 40px #0009,0 1px 1px #ff8f49}
.ps-ticket strong,.ps-ticket>span{display:block;overflow-wrap:anywhere}
.ps-ticket strong{font-size:clamp(23px,2.3vw,32px);line-height:1.12;letter-spacing:-.05em}
.ps-ticket>span{font-size:14px;color:#bdbbc3;margin-top:6px}
.ps-ticket>svg{display:block;width:100%;margin:16px 0}
.ps-ticket rect{transform-origin:center;animation:ps-pulse 1.4s ease-in-out calc(var(--n)*-.18s) infinite alternate}
@keyframes ps-pulse{to{transform:scaleY(.47)}}
.ps-text{padding:42px 11% 42px 0}
.ps-frames{display:grid}
.ps-frames>div{grid-area:1/1}
.ps-frames [aria-hidden=true]{visibility:hidden}
.ps-frames [aria-hidden=false],.ps-table,.ps-compare p{animation:ps-enter .5s ease-out}
@keyframes ps-enter{from{opacity:0;transform:translateY(12px)}}
.ps-transport,.ps-transport div{display:flex;align-items:center;gap:7px}
.ps-transport{gap:18px;margin-top:24px}
.ps-transport button{border-radius:50%;background:linear-gradient(#29292e,#161619);font-size:20px;color:white;width:45px;height:45px;border:1px solid #ffffff26}
.ps-transport i{background:#55555b;border-radius:8px;width:6px;height:6px;transition:.36s}
.ps-transport i.active{width:22px;background:var(--hot);box-shadow:0 0 11px #ff672877}
.ps-code,.ps-trail,.ps-table{padding:clamp(20px,3vw,38px)}
.ps-code code{display:block;padding:22px 0;border-block:1px solid var(--line);font:14px/1.75 var(--font-geist-mono),monospace;overflow-wrap:anywhere;margin:24px auto;color:#dddde0}
.ps-compatible,.ps-choices{display:flex;flex-wrap:wrap;gap:8px}
.ps-compatible span{font-size:13px;line-height:1.5;color:#cbcbd3}
.ps-compatible span:before{content:"✓";color:#ff9252;margin-right:6px;animation:ps-blink 4s calc(var(--n)*.45s) infinite}
@keyframes ps-blink{50%{opacity:.25}}
.ps-trail button{display:grid;grid-template-columns:14px 1fr 1.4fr;align-items:center;gap:9px;text-align:left;width:100%;padding:16px 8px;border-bottom:1px solid var(--line);font-size:clamp(13px,1.16vw,16px)}
.ps-trail .ps-ident{margin-bottom:16px}
.ps-trail strong{text-align:right;font-weight:560;color:white}
.ps-trail small{display:block;font-size:12px;margin-top:4px;color:#aaaab1}
.ps-trail i{display:block;width:8px;height:8px;background:#595961;border-radius:50%}
.ps-trail button[aria-pressed=true] i{background:#ff8848;box-shadow:0 0 14px 3px #ff733880}
.ps-trail button[aria-pressed=true]{background:linear-gradient(90deg,#ff7a3219,transparent);color:#ff9858}
.ps-library{display:grid;grid-template-columns:repeat(3,1fr);gap:4%}
.ps-library h3{font-size:clamp(22px,2.1vw,31px);margin-bottom:24px}
.ps-scope{mask-image:linear-gradient(90deg,transparent,#000 22% 78%,transparent)}
.ps-scope svg{display:block;width:100%;margin-bottom:18px}
.ps-scope path{animation:ps-trace 5s calc(var(--n)*-.06s) linear infinite;stroke-dasharray:75 10 2 13;opacity:.58}
@keyframes ps-trace{to{stroke-dashoffset:-200}}
.ps-feature button,.ps-cats button{display:flex;width:100%;align-items:center;justify-content:space-between;text-align:left;min-height:64px;gap:10px;border-top:1px solid var(--line);font-size:16px;font-weight:540;letter-spacing:-.02em}
.ps-feature i,.ps-feature i:after{display:block;width:14px;height:1.5px;background:#ff9456;flex:none}
.ps-feature i:after{content:'';transform:rotate(90deg);transition:.4s}
.ps-feature button[aria-expanded=true] i:after{transform:none}
.ps-open{display:grid;grid-template-rows:0fr;transition:grid-template-rows .45s cubic-bezier(.22,1,.36,1),opacity .38s;opacity:0}
.ps-open>div{overflow:hidden}
.ps-open[aria-hidden=false]{grid-template-rows:1fr;opacity:1}
.ps-open p{font-size:16px;padding-bottom:24px}
.ps-open a{display:inline-block;color:#ff965c;margin-bottom:20px}
.ps-open[aria-hidden=true] a{visibility:hidden}
.ps-compare{display:grid;grid-template-columns:minmax(0, .85fr) minmax(0, 1.35fr);gap:6%;align-items:start}
.ps-compare .ps-switch{margin:0 0 24px}
.ps-compare p{font-size:16px;min-height:106px}
.ps-cats{margin-top:18px}
.ps-cats button{min-height:54px}
.ps-cats button[aria-pressed=true]{color:var(--hot)}
.ps-table table{border-collapse:collapse;width:100%;table-layout:fixed;font-size:clamp(14px,1.12vw,17px);text-align:center}
.ps-table th,.ps-table td{padding:18px 5px;border-bottom:1px solid var(--line);font-weight:450;overflow-wrap:anywhere}
.ps-table tr th:first-child{text-align:left;width:42%}
.ps-table tr>:nth-child(2){color:#ffa870;background:#ff6b2710}
.ps-table thead th{font-weight:630}
.ps-table small{display:block;color:#aeadb5;margin-top:24px;line-height:1.55}
.ps-choices{margin-top:28px}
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
@media(max-width:970px){.ps-switch button{padding-inline:10px;font-size:13px}.ps-table{padding:14px}.ps-compare{gap:4%}.ps-library{gap:2%}.ps-event{min-height:400px}}
@media(max-width:800px){
.ps-head{padding:84px 0 56px;text-align:center}
.ps-twin,.ps-story,.ps-library,.ps-compare{grid-template-columns:minmax(0,1fr);gap:32px}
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
.ps-ticket{width:84%;padding:18px}
.ps-ticket>svg{height:52px;margin:10px 0}
.ps-text{padding:0 7% 28px}
.ps-text p:not(.ps-eyebrow){font-size:15px;margin-top:14px}
.ps-text .ps-eyebrow{margin-bottom:10px}
.ps-transport{justify-content:center;margin-top:20px}
.ps-library{gap:44px}
.ps-scope svg{height:92px}
.ps-feature button{min-height:57px}
.ps-compare .ps-switch{margin-inline:auto}
.ps-compare p{min-height:0;font-size:15px}
.ps-cats{display:flex;gap:5px;flex-wrap:wrap}
.ps-cats button{min-height:40px;width:auto;padding:0 10px;border-radius:20px;border:1px solid var(--line);font-size:13px}
.ps-cats span{display:none}
.ps-table table{font-size:13px}
.ps-table th,.ps-table td{padding:15px 3px}
.ps-table tr th:first-child{width:36%}
.ps-table thead th{font-size:clamp(10px,2.93vw,14px)}
.ps-choices button{font-size:13px}
.ps-split span{font-size:13px}
.ps-split>div{height:110px}
.ps-split .ps-plus{width:52px;padding:9px}
.ps-end .ps-wrap>div{flex-direction:column}
}
@media(max-width:390px){.ps-switch button{font-size:12px;padding:0 8px}.ps-table{padding:9px}.ps-choices button{padding-inline:10px;font-size:12px}.ps-trail{padding:15px}.ps-trail button{padding-inline:0;font-size:12px}.ps-trail small{font-size:11px}}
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
