'use client'
import { useState, useEffect, useRef, type CSSProperties } from 'react'
import Link from 'next/link'

const delay = (i: number) => ({ '--i': i }) as CSSProperties
function useSequence(length: number, ms: number, initial = 0) {
  const ref = useRef<HTMLDivElement>(null)
  const [index, setIndex] = useState(initial)
  const [selection, restart] = useState(0)
  const [running, setRunning] = useState(true)
  const [visible, setVisible] = useState(false)
  useEffect(() => {
    const el = ref.current!
    const media = matchMedia('(prefers-reduced-motion: reduce)')
    let inside = false
    const sync = () => setVisible(inside && !document.hidden)
    const reduce = () => {
      setRunning(!media.matches)
    }
    reduce()
    const io = new IntersectionObserver(
      ([e]) => {
        inside = e.isIntersecting
        sync()
      },
      { threshold: 0.24 },
    )
    io.observe(el)
    document.addEventListener('visibilitychange', sync)
    media.addEventListener('change', reduce)
    return () => {
      io.disconnect()
      document.removeEventListener('visibilitychange', sync)
      media.removeEventListener('change', reduce)
    }
  }, [])
  useEffect(() => {
    if (!visible || !running) return
    const timer = setTimeout(() => setIndex((v) => (v + 1) % length), ms)
    return () => clearTimeout(timer)
  }, [visible, running, index, length, ms, selection])
  const choose = (v: number) => {
    setIndex(v)
    restart((n) => n + 1)
  }
  return {
    ref,
    index,
    choose,
    state: visible && running ? 'rolling' : 'rest',
  }
}
function Count({ value }: { value: number }) {
  const [v, set] = useState(value)
  const prev = useRef(value)
  useEffect(() => {
    const start = performance.now(),
      from = prev.current
    if (from === value) return
    let id = 0
    const run = (now: number) => {
      const p = matchMedia('(prefers-reduced-motion: reduce)').matches
        ? 1
        : Math.min(1, (now - start) / 750)
      prev.current = Math.round(value + (from - value) * (1 - p) ** 3)
      set(prev.current)
      if (p < 1) id = requestAnimationFrame(run)
    }
    id = requestAnimationFrame(run)
    return () => cancelAnimationFrame(id)
  }, [value])
  return <>{v.toLocaleString('en-US')}</>
}
const channels = [
  [
    'All channels',
    13690,
    18,
    54,
    'Nine false or duplicate events came out. Missed actions, calls and unfinished forms went back in.',
  ],
  [
    'Paid search',
    6420,
    11,
    24,
    'Search drove more than twice the conversions the original report showed.',
  ],
  [
    'Paid social',
    3180,
    4,
    19,
    'The report missed 15 conversions. Social cost far less per inquiry than it appeared.',
  ],
  [
    'Display',
    2940,
    0,
    2,
    'Two conversions turned up. At $1,470 each, this channel still needs a closer look.',
  ],
  [
    'Retargeting',
    1150,
    3,
    9,
    'Nine conversions came from people who had already visited. The report showed three.',
  ],
] as const
export function Problem() {
  const seq = useSequence(5, 6100)
  const [name, spend, before, after, insight] = channels[seq.index]
  const pct = before / after
  return (
    <section className="rcm rcm-problem">
      <Surface />
      <div className="pm2-wrap">
        <div className="rcm-intro">
          <div>
            <p className="rcm-k">The problem</p>
            <h2>
              Same spend.
              <br />
              <span>36 more conversions.</span>
            </h2>
          </div>
          <p>
            In this sample account, $13,690 bought the same month of ads either
            way. Fixing the tracking changed which channels looked worth
            funding. Select a channel to see what the report missed.
          </p>
        </div>
        <div className={'rcm-lab ' + seq.state} ref={seq.ref}>
          <div className="rcm-rail">
            <div>
              {channels.map(([s], i) => (
                <button
                  key={s}
                  type="button"
                  aria-pressed={i === seq.index}
                  onClick={() => seq.choose(i)}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
          <div className="rcm-compare">
            <div className="rcm-side">
              <small>As reported</small>
              <strong>
                <Count value={before} />
              </strong>
              <span>conversions</span>
              <p>
                {before
                  ? '$' +
                    Math.round(spend / before).toLocaleString('en-US') +
                    ' each'
                  : 'No recorded activity'}
              </p>
            </div>
            <div className="rcm-optics" aria-hidden="true">
              <svg viewBox="0 0 500 244" fill="none">
                <defs>
                  <linearGradient id="rcmBeam">
                    <stop stopColor="#ff8839" stopOpacity="0" />
                    <stop offset=".55" stopColor="#ffc080" />
                    <stop offset="1" stopColor="#ff5a1c" />
                  </linearGradient>
                  <linearGradient id="rcmWall" x2=".8" y2="1">
                    <stop stopColor="#fff0d3" />
                    <stop offset=".12" stopColor="#8e4f2c" />
                    <stop offset=".24" stopColor="#2a1c16" />
                    <stop offset=".47" stopColor="#ff9954" />
                    <stop offset=".55" stopColor="#fff0c2" />
                    <stop offset=".68" stopColor="#9d3a0e" />
                    <stop offset="1" stopColor="#191212" />
                  </linearGradient>
                  <radialGradient id="rcmGlass" cx=".65" cy=".5" r=".65">
                    <stop stopColor="#fff4c9" />
                    <stop offset=".12" stopColor="#ffa148" />
                    <stop offset=".46" stopColor="#ff5715" stopOpacity=".31" />
                    <stop offset=".8" stopColor="#541a09" stopOpacity=".7" />
                    <stop offset="1" stopColor="#ffb977" />
                  </radialGradient>
                </defs>
                {Array.from({ length: 26 }, (_, i) => {
                  const y = (i - 12.5) * 7.6
                  return (
                    <g key={i}>
                      <path
                        d={
                          'M0 ' +
                          (122 + y * 0.42) +
                          'Q120 ' +
                          (122 + y * 0.4) +
                          ' 245 122'
                        }
                        stroke="#adb0c5"
                        opacity={i < Math.round(pct * 26) ? 0.39 : 0.05}
                      />
                      <path
                        d={
                          'M249 122C330 122 367 ' +
                          (122 + y) +
                          ' 500 ' +
                          (122 + y)
                        }
                        stroke="url(#rcmBeam)"
                        opacity=".44"
                      />
                      {i % 3 === 0 && (
                        <path
                          d={
                            'M0 ' +
                            (122 + y * 0.42) +
                            'Q120 ' +
                            (122 + y * 0.4) +
                            ' 245 122C330 122 367 ' +
                            (122 + y) +
                            ' 500 ' +
                            (122 + y)
                          }
                          stroke="#ffce98"
                          strokeWidth="2"
                          pathLength="100"
                          className="rcm-ray"
                          style={delay(i)}
                        />
                      )}
                    </g>
                  )
                })}
                <g transform="rotate(14 250 122)">
                  {[10, 6, 0].map((x) => (
                    <ellipse
                      key={x}
                      cx={245 + x}
                      cy="122"
                      rx="48"
                      ry="106"
                      stroke="url(#rcmWall)"
                      strokeWidth={x ? 6 : 3}
                      fill={x === 0 ? 'url(#rcmGlass)' : '#39190e44'}
                    />
                  ))}
                  <ellipse
                    cx="245"
                    cy="122"
                    rx="42"
                    ry="98"
                    stroke="#ffd499"
                    strokeOpacity=".75"
                  />
                  <ellipse
                    cx="245"
                    cy="122"
                    rx="52"
                    ry="109"
                    stroke="#ffd499"
                    strokeDasharray="1 4"
                    className="rcm-ticks"
                  />
                </g>
                <ellipse
                  cx="252"
                  cy="122"
                  rx="6"
                  ry="5"
                  fill="#fff"
                  className="rcm-hot"
                />
              </svg>
            </div>
            <div className="rcm-side">
              <small>After audit</small>
              <strong>
                <Count value={after} />
              </strong>
              <span>conversions</span>
              <p>${Math.round(spend / after).toLocaleString('en-US')} each</p>
            </div>
          </div>
          <div className="rcm-insight" key={name}>
            <b>${spend.toLocaleString('en-US')} spent</b>
            <span>{insight}</span>
          </div>
        </div>
        <p className="rcm-note">
          These are tracked actions. To find the cost per signed client, we
          match inquiries to sales records.
        </p>
      </div>
    </section>
  )
}
const platforms = [
  [
    'Google Ads',
    'Capture existing demand.',
    'We check the actual searches you paid for, cut irrelevant terms and bid toward qualified calls and bookings.',
    'Search campaign',
    'Book a private tour',
    'Schedule a visit',
  ],
  [
    'Meta',
    'Create a reason to stop.',
    'We test angles, watch for creative fatigue and follow inquiries through to booked appointments.',
    'Social campaign',
    'A new view of the city',
    'Explore residences',
  ],
  [
    'TikTok',
    'Test the opening seconds.',
    'We compare short video hooks and keep the ones that lead to meaningful visits and inquiries.',
    'Short video',
    'Inside the penthouse',
    'Watch the tour',
  ],
  [
    'Microsoft',
    'Find the overlooked searches.',
    'We test incremental demand against Google and compare qualified inquiry costs before adding budget.',
    'Search campaign',
    'Downtown residences',
    'View floor plans',
  ],
  [
    'X',
    'Reach a specific audience.',
    'When buyers gather around a topic, we test a focused message and check whether the clicks become real conversations.',
    'Promoted post',
    'Preview the new release',
    'Request details',
  ],
]
function Skyline() {
  return (
    <svg
      className="rcm-tower"
      viewBox="0 0 360 216"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="rcmSky" x2=".23" y2="1">
          <stop stopColor="#15182c" />
          <stop offset=".44" stopColor="#764853" />
          <stop offset=".72" stopColor="#ff9050" />
          <stop offset="1" stopColor="#ffdd92" />
        </linearGradient>
        <linearGradient id="rcmBalcony">
          <stop stopColor="#181926" />
          <stop offset=".7" stopColor="#3a303e" />
          <stop offset="1" stopColor="#b77350" />
        </linearGradient>
        <pattern
          id="rcmPane"
          width="15"
          height="12"
          patternUnits="userSpaceOnUse"
        >
          <path d="M0 0v12M0 11h15" stroke="#12131b" strokeWidth="2" />
          <path d="M2 2h7v6H2z" fill="#ffbd7d" opacity=".35" />
        </pattern>
      </defs>
      <path fill="url(#rcmSky)" d="M0 0H360V216H0z" />
      <circle cx="91" cy="135" r="34" fill="#ffdb96" />
      {Array.from({ length: 32 }, (_, i) => (
        <rect
          key={i}
          x={i * 12}
          y={134 + ((i * 23) % 54)}
          width="14"
          height="95"
          fill="#302538"
          opacity=".67"
        />
      ))}
      <g className="rcm-pan">
        <path fill="url(#rcmBalcony)" d="M143 218V56L222 8l85 31v179" />
        <path fill="url(#rcmPane)" d="M145 218V58L222 12l83 30v176" />
        <path fill="#0b1021aa" d="M222 8l85 31v179h-85" />
        {Array.from({ length: 13 }, (_, i) => (
          <path
            key={i}
            d={
              'M134 ' +
              (55 + i * 15) +
              'L222 ' +
              (7 + i * 18) +
              ' 316 ' +
              (40 + i * 16)
            }
            fill="none"
            stroke="#150f1e"
            strokeWidth="6"
          />
        ))}
        {Array.from({ length: 13 }, (_, i) => (
          <path
            key={i}
            d={
              'M134 ' +
              (53 + i * 15) +
              'L222 ' +
              (5 + i * 18) +
              ' 316 ' +
              (38 + i * 16)
            }
            fill="none"
            stroke="#ffc18b"
            opacity=".9"
            strokeWidth="1.6"
          />
        ))}
      </g>
    </svg>
  )
}
export function Work() {
  const seq = useSequence(5, 6400)
  const [platform, title, text, kind, ad, cta] = platforms[seq.index]
  return (
    <section className="rcm rcm-work">
      <div ref={seq.ref} className={'pm2-wrap rcm-workgrid ' + seq.state}>
        <div className="rcm-worktext">
          <p className="rcm-k">The work</p>
          <h2>
            Where your next
            <br />
            <span>client finds you.</span>
          </h2>
          <p>
            Google and Meta are where we start. TikTok, Microsoft and X earn a
            place when the audience and the numbers support it.
          </p>
          <div className="rcm-networks">
            {platforms.map(([label], i) => (
              <button
                key={label}
                type="button"
                aria-pressed={i === seq.index}
                onClick={() => seq.choose(i)}
              >
                {label}
              </button>
            ))}
          </div>
          <div key={platform} className="rcm-direction">
            <h3>{title}</h3>
            <p>{text}</p>
          </div>
        </div>
        <div className="rcm-scene">
          <div className="rcm-rings" aria-hidden="true">
            {Array.from({ length: 8 }, (_, i) => (
              <i style={delay(i)} key={i} />
            ))}
          </div>
          <div className="rcm-phone">
            <div className="rcm-speaker" />
            <div className="rcm-feed" key={platform}>
              <div className="rcm-network">
                <b>{platform}</b>
                <span>{kind}</span>
              </div>
              <div className="rcm-ad">
                <Skyline />
                {seq.index === 2 && <i>▶</i>}
              </div>
              <small>Sponsored · Dallas, TX</small>
              <strong>{ad}</strong>
              <span className="rcm-adlink">
                {cta}
                <b>↗</b>
              </span>
            </div>
            <i className="rcm-home" />
          </div>
          <div className="rcm-toast" key={platform + '-event'}>
            <i>✓</i>
            <div>
              Tour requested<small>Source · {platform}</small>
            </div>
          </div>
          <div className="rcm-scenefoot">
            <span>Interactive campaign example</span>
          </div>
        </div>
      </div>
    </section>
  )
}
const topics = [
  [
    'Spend by channel',
    'Follow the money.',
    'We reconcile each campaign’s spend against tracked inquiries and sales. A budget that looked efficient can tell a different story once calls are included.',
    'Paid search',
    '$6,420',
    'Paid social',
    '$3,180',
    'Display',
    '$2,940',
    'Retargeting',
    '$1,150',
  ],
  [
    'Conversion tracking',
    'Stop counting twice.',
    'We trace events from the first visit through submission and check for tags firing on page load, duplicate events and missing calls.',
    'False or duplicate',
    '−9',
    'Untracked actions',
    '+5',
    'Missing calls',
    '+19',
    'Unfinished forms',
    '+21',
  ],
  [
    'Lead quality',
    'What did a client cost?',
    'We separate recorded inquiries from signed clients. A sales export lets us match the leads that converted to the ads that produced them.',
    'Ad spend',
    '$13,690',
    'Recorded actions',
    '54',
    'Cost per action',
    '$254',
    'Signed clients',
    'CRM match',
  ],
  [
    'Budget drift',
    'Spot the expensive detours.',
    'We break down spend by market, device and placement to see where cheap clicks are consuming budget without producing appointments.',
    'Location',
    'Markets',
    'Device',
    'Mobile vs desktop',
    'Placement',
    'Inventory',
    'Quality',
    'Appointments',
  ],
  [
    'Search terms',
    'Read the buyer’s words.',
    'We compare the keywords you bid on with the searches you actually paid for. Irrelevant queries become candidates for exclusion.',
    'private tour',
    'Review',
    'condos for sale',
    'Review',
    'leasing jobs',
    'Exclude',
    'free wallpaper',
    'Exclude',
  ],
  [
    'Landing experience',
    'Find the point of friction.',
    'We test mobile load time, form length and every handoff from ad to inbox. The first broken step gets flagged for repair.',
    'Ad click',
    'Destination',
    'Landing page',
    'Speed',
    'Form',
    'Validation',
    'Inbox',
    'Delivery',
  ],
  [
    'First priorities',
    'Fix the most costly issue first.',
    'We rank changes by the money or demand at risk. Tracking errors take priority when they distort every bidding decision.',
    '01',
    'Duplicate events',
    '02',
    'Missing calls',
    '03',
    'Lead values',
    '04',
    'Budget mix',
  ],
  [
    'Budget allocation',
    'Put spend behind outcomes.',
    'We compare channels by qualified demand and propose where to hold, test or move budget. Each recommendation comes with a reason.',
    'Search',
    'Check intent',
    'Social',
    'Test creative',
    'Display',
    'Check quality',
    'Retargeting',
    'Watch frequency',
  ],
  [
    'Measurement plan',
    'Give each signal a job.',
    'We map the actions to capture, what to send back to ad platforms and how to check the results against your sales records.',
    'Form start',
    'Intent',
    'Inquiry',
    'Contact',
    'Appointment',
    'Qualified',
    'Signed client',
    'Revenue',
  ],
  [
    'What stays',
    'Protect the work that pays.',
    'We identify campaigns, creative and audiences already producing clients. Those stay in place while we test changes elsewhere.',
    'Campaigns',
    'Keep winners',
    'Audiences',
    'Protect reach',
    'Creative',
    'Keep control',
    'Bidding',
    'Test in isolation',
  ],
]
const fixes = [
  [
    '−5',
    'Page views counted as leads',
    'Fire the conversion tag only after the form confirms a submission.',
  ],
  [
    '−4',
    'Duplicate leads',
    'Remove the second tag and count each submission once.',
  ],
  [
    'Value',
    'Every lead had the same weight',
    'Give inquiries and signed clients separate values so bidding reflects what they’re worth.',
  ],
  [
    '+5',
    'Missing campaign results',
    'Connect the campaign to the five outcomes missing from its report.',
  ],
  [
    '+19',
    'Calls missing from the report',
    'Attribute calls to the ads that prompted them.',
  ],
  [
    '+21',
    'Unfinished inquiries',
    'Record eligible form starts separately so they stay distinct from completed forms.',
  ],
]
function Recap() {
  const [expanded, toggle] = useState(false)
  const [ready, activate] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          activate(true)
          observer.disconnect()
        }
      },
      { threshold: 0.15 },
    )
    observer.observe(ref.current!)
    return () => observer.disconnect()
  }, [])
  return (
    <div
      className={'sa-verdict rc-ledger' + (ready ? ' rc-ready' : '')}
      ref={ref}
    >
      <div className="rc-balance">
        <div>
          <p className="rcm-k">Sample audit · $13,690 in ad spend</p>
          <h3>What the report missed.</h3>
          <p>
            We removed nine false or duplicate conversions and found 45 actions
            the account missed. The same spend told a different story.
          </p>
        </div>
        <div className="rc-meter">
          {[
            'Reported conversions',
            'After removing errors',
            'Including missed actions',
          ].map((s, k) => (
            <div key={s}>
              <div>
                {s}
                <b>
                  <Count value={ready ? [18, 9, 54][k] : 0} />
                </b>
              </div>
              <div className="rc-bars" aria-hidden="true">
                {Array.from({ length: 54 }, (_, j) => (
                  <i
                    key={j}
                    className={j < [18, 9, 54][k] ? 'lit' : ''}
                    style={delay(j + k * 14)}
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
      <button
        type="button"
        className="rc-fix"
        aria-expanded={expanded}
        aria-controls="sample-fixes"
        onClick={() => toggle((v) => !v)}
      >
        {expanded ? 'Hide the six fixes' : 'See all six fixes'}
        <i aria-hidden="true" />
      </button>
      <div className="rc-repairs" id="sample-fixes" aria-hidden={!expanded}>
        <div>
          <ol>
            {fixes.map(([n, t, d]) => (
              <li key={t}>
                <b>{n}</b>
                <div>
                  <strong>{t}</strong>
                  <p>{d}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </div>
  )
}

export function Audit() {
  const seq = useSequence(10, 8500)
  const i = seq.index,
    plan = i >= 6
  return (
    <section className="rcm rcm-audit">
      <div className="pm2-wrap">
        <div className="rcm-intro">
          <div>
            <p className="rcm-k">The audit</p>
            <h2>
              Your account,
              <br />
              <span>page by page.</span>
            </h2>
          </div>
          <p>
            Send exports for a period you’re comfortable sharing. You’ll get a
            breakdown of what happened and a plan for what to do next. Explore
            the two parts of a sample audit below.
          </p>
        </div>
        <div className={'rcm-book ' + seq.state} ref={seq.ref}>
          <div className="rcm-bookmenu">
            <div className="rcm-tabs">
              {['The teardown', 'The strategy'].map((x, k) => (
                <button
                  type="button"
                  key={x}
                  onClick={() => seq.choose(k * 6)}
                  aria-pressed={plan === !!k}
                >
                  {x}
                </button>
              ))}
            </div>
            <div className="rcm-indices">
              {[
                [0, 6],
                [6, 10],
              ].map(([start, end], part) => (
                <div
                  className="rcm-index"
                  key={start}
                  aria-hidden={plan !== !!part}
                >
                  {topics.slice(start, end).map(([x], k) => (
                    <button
                      type="button"
                      key={x}
                      aria-pressed={i === start + k}
                      onClick={() => seq.choose(start + k)}
                    >
                      <small>{String(start + k + 1).padStart(2, '0')}</small>
                      {x}
                      <span>↗</span>
                    </button>
                  ))}
                </div>
              ))}{' '}
            </div>
          </div>
          <div className="rcm-files">
            <div className="rcm-sheets">
              {topics.map((page, num) => (
                <article
                  key={num}
                  aria-hidden={num !== i}
                  className="rcm-report"
                >
                  <div className="rcm-folio">
                    <span>
                      <b>+</b> ReCapture
                    </span>
                    <span>
                      Sample audit &nbsp; / &nbsp;{' '}
                      {String(num + 1).padStart(2, '0')}
                    </span>
                  </div>
                  <h3>{page[1]}</h3>
                  <p>{page[2]}</p>
                  <div className="rcm-extract">
                    {[0, 1, 2, 3].map((k) => (
                      <div key={k} style={delay(k)}>
                        <span>{page[3 + 2 * k]}</span>
                        {num === 0 ? (
                          <i>
                            <em
                              style={{
                                width: [100, 49.53, 45.79, 17.91][k] + '%',
                              }}
                            />
                          </i>
                        ) : (
                          <i className="rcm-dotline" />
                        )}
                        <b>{page[4 + 2 * k]}</b>
                      </div>
                    ))}
                  </div>
                </article>
              ))}
            </div>
            <div className="rcm-pages" role="group" aria-label="Audit pages">
              <button
                type="button"
                aria-label="Previous audit page"
                onClick={() => seq.choose((i + 9) % 10)}
              >
                <svg
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.85"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M20 12H4m7 -7 -7 7 7 7" />
                </svg>
              </button>
              <div role="img" aria-label={`Page ${i + 1} of ${topics.length}`}>
                {topics.map(([s], k) => (
                  <i key={s} className={k === i ? 'rcm-lit' : ''} />
                ))}
              </div>
              <button
                type="button"
                aria-label="Next audit page"
                onClick={() => seq.choose((i + 1) % 10)}
              >
                <svg
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.85"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M4 12H20m-7 -7 7 7 -7 7" />
                </svg>
              </button>
            </div>
          </div>
        </div>
        <Recap />
        <div className="rcm-request">
          <p>Want the same review for your business?</p>
          <Link href="/audit" className="pm2-cta-btn">
            Request a free audit <span aria-hidden="true">→</span>
          </Link>
        </div>
      </div>
    </section>
  )
}
const steps = [
  [
    'Measure',
    'Start with reliable data.',
    'We audit your tags, fix tracking and rebuild campaigns around what produces signed clients. Consulting stands on its own.',
  ],
  [
    'Recover',
    'The visitor leaves mid-form.',
    'With ReCapture installed, eligible contact details from an unfinished form can reach your team for follow-up.',
  ],
  [
    'Feed back',
    'Show the platforms what happened.',
    'ReCapture sends intent-weighted conversion signals back to Google and Meta, so bidding can learn from more than completed forms.',
  ],
]
export function Software() {
  const seq = useSequence(3, 4900)
  const i = seq.index
  return (
    <section className="rcm rcm-soft">
      <div className="pm2-wrap">
        <p className="rcm-k">The software</p>
        <h2>
          What happens <span>before submit?</span>
        </h2>
        <p>
          Our consulting work exposed a gap. Someone could type their contact
          details and leave, and the ad account would never know. We built
          ReCapture to close it.
        </p>
        <div
          className={'rcm-engine rcm-step' + i + ' ' + seq.state}
          ref={seq.ref}
        >
          <div className="rcm-machine">
            <div className="rcm-input">
              <div className="rcm-window">
                <i />
                <i />
                <i />
              </div>
              <b>Request a tour</b>
              <span>Sarah M.</span>
              <span>••• ••• 0188</span>
              <em>{i === 0 ? 'Form started' : 'Tab closed'}</em>
            </div>
            <div className="rcm-circuit">
              <svg
                viewBox="0 0 600 240"
                preserveAspectRatio="none"
                aria-hidden="true"
              >
                {Array.from({ length: 9 }, (_, j) => {
                  const y = 24 + j * 24
                  const d =
                    'M0 ' +
                    y +
                    'H75 Q97 ' +
                    y +
                    ' 115 ' +
                    (y + (120 - y) * 0.36) +
                    'L185 ' +
                    (120 + (j - 4) * 7) +
                    ' H390 L486 ' +
                    (y + (120 - y) * 0.36) +
                    'Q503 ' +
                    y +
                    ' 524 ' +
                    y +
                    'H600'
                  return (
                    <g key={j}>
                      <path d={d} stroke="#ff7b3938" />
                      <path
                        d={d}
                        stroke="url(#copperPath)"
                        strokeWidth="2"
                        className="rcm-burst"
                        pathLength="100"
                        style={delay(j)}
                      />
                    </g>
                  )
                })}
                <defs>
                  <linearGradient id="copperPath">
                    <stop stopColor="#ff6d24" />
                    <stop offset=".5" stopColor="#fff1c9" />
                    <stop offset="1" stopColor="#ff7744" />
                  </linearGradient>
                </defs>
              </svg>
              <div className="rcm-chip" aria-hidden="true">
                <i />
                <i />
                <i>
                  <svg viewBox="0 0 100 100">
                    <path
                      d="M50 17V83M17 50H83"
                      stroke="currentColor"
                      strokeWidth="13"
                      strokeLinecap="round"
                    />
                  </svg>
                </i>
              </div>
            </div>
            <div className="rcm-output">
              {['Sales inbox', 'Google Ads', 'Meta'].map((x, j) => (
                <div key={x} className={i > (j ? 1 : 0) ? 'rcm-sent' : ''}>
                  <i>{i > (j ? 1 : 0) ? '✓' : '·'}</i>
                  <span>
                    {x}
                    <small>
                      {i > (j ? 1 : 0)
                        ? j
                          ? 'Signal sent'
                          : 'Contact saved'
                        : 'Waiting'}
                    </small>
                  </span>
                </div>
              ))}
            </div>
          </div>
          <div className="rcm-softnav">
            {steps.map(([s], k) => (
              <button
                type="button"
                key={s}
                aria-pressed={k === i}
                onClick={() => seq.choose(k)}
              >
                {s}
              </button>
            ))}
          </div>
          <div className="rcm-message" key={i}>
            <h3>{steps[i][1]}</h3>
            <p>{steps[i][2]}</p>
          </div>
        </div>
        <p className="rcm-note">
          If 34 of 100 form starters submit, 66 leave early. Recovery depends on
          the details they entered and applicable permissions. ReCapture is
          optional.
        </p>
      </div>
    </section>
  )
}

function Surface() {
  return (
    <style>{`.pmc .rcm{padding:clamp(76px,8vw,128px) 0;border-top:1px solid #ffffff12;--hot:#ff8149;--muted:#b9b9c0;--edge:#ffffff19;background:#09090b;color:#fafafa}
.rcm h2,.rcm h3,.rcm p,.rcm ol{margin:0}
.rcm p{font-size:clamp(16px,1.28vw,18px);line-height:1.59;color:var(--muted);letter-spacing:-.015em}
.rcm h2{font-size:clamp(42px,4.6vw,68px);line-height:1.03;font-weight:620;letter-spacing:-.06em;text-wrap:balance}
.rcm h2 span{color:#99999f}
.rcm h3{font-size:clamp(24px,2.3vw,34px);font-weight:570;letter-spacing:-.045em;line-height:1.14}
.rcm .rcm-k{font-size:11px;letter-spacing:.17em;color:#ff9664;text-transform:uppercase;font-weight:630;margin-bottom:18px}
.rcm-intro{display:grid;grid-template-columns:1.26fr 1fr;align-items:end;gap:6%;margin-bottom:48px}
.rcm .rcm-note{font-size:14px;text-align:center;color:#aaaab1;max-width:82ch;margin:22px auto 0}
.rcm button{font:inherit;background:none;border:0;color:#bdbdc5;cursor:pointer;padding:0;transition:background .3s,color .3s,box-shadow .3s}
.rcm button:hover{color:white;background:#ffffff0c}
.rcm :is(button,summary):focus-visible{outline:2px solid #ff9358;outline-offset:3px}
.rcm button[aria-pressed=true]{background:#2c2928;color:white;box-shadow:inset 0 1px 1px #ffffff29,0 3px 9px #0004}
.rcm-lab,.rcm-engine{border-radius:32px;border:1px solid #ffffff20;background:radial-gradient(ellipse at center,#431c0b77,transparent 58%),linear-gradient(120deg,#1b1919,#101012 48%,#151313);box-shadow:inset 0 1px #ffffff0b,0 20px 55px #0005}
.rcm-rail,.rcm-rail>div,.rcm-softnav,.rcm-tabs,.rcm-networks,.rcm-pages,.rcm-request,.rcm-scenefoot{display:flex;align-items:center;justify-content:center;gap:6px}
.rcm-rail{padding:26px 4% 0;gap:20px}
.rcm-rail>div,.rcm-softnav,.rcm-tabs{background:#09090aab;border-radius:30px;border:1px solid var(--edge);padding:4px}
.rcm-rail>div button,.rcm-networks button,.rcm-tabs button,.rcm-softnav button[aria-pressed]{font-size:14px;font-weight:530;border-radius:26px;min-height:42px;padding:0 clamp(12px,1.4vw,23px)}
.rcm-compare{display:grid;grid-template-columns:1fr 1.95fr 1fr;align-items:center;padding:28px 6% 38px;min-height:320px}
.rcm-side{text-align:center;position:relative}
.rcm-side small{color:#c6c5ca;font-size:15px}
.rcm-side strong{font-size:clamp(80px,8.6vw,128px);letter-spacing:-.08em;font-weight:570;line-height:1.06;display:block;margin:12px 0 4px}
.rcm-side:last-child strong{color:#ff8242;text-shadow:0 0 47px #ff641b50}
.rcm-side span{color:#b8b6b8;font-size:15px}
.rcm-side p{font-size:17px;font-weight:530;margin-top:9px;color:white}
.rcm-optics svg{display:block;width:100%;overflow:visible}
.rcm-ray{stroke-dasharray:5 95;animation:rcm-stream 3s calc(var(--i)*-.37s) linear infinite}
.rcm-hot{filter:drop-shadow(0 0 10px #fff)}
.rcm-ticks{animation:rcm-turn 14s infinite linear}
.rcm-insight{padding:22px 6%;border-top:1px solid var(--edge);display:flex;gap:24px;align-items:center;justify-content:center;min-height:94px;color:#d2d1d3;font-size:15px;line-height:1.5}
.rcm-insight b{color:#ff9962;font-weight:570;white-space:nowrap}
.rcm-insight span,.rcm-direction,.rcm-message{animation:rcm-appear .55s ease-out}
@keyframes rcm-appear{from{opacity:.1;transform:translateY(7px)}}
@keyframes rcm-turn{to{stroke-dashoffset:-155}}
@keyframes rcm-stream{to{stroke-dashoffset:-100}}
.pmc .rcm-work{background:linear-gradient(139deg,#141416,#09090a)}
.rcm-workgrid{display:grid;grid-template-columns:1.03fr 1fr;align-items:center;gap:6%}
.rcm-worktext{grid-column:2;grid-row:1}
.rcm-worktext h2{margin-bottom:24px}
.rcm-networks{flex-wrap:wrap;justify-content:flex-start;margin:26px 0 22px;gap:8px}
.rcm-networks button{border:1px solid var(--edge);padding:0 14px}
.rcm-networks button[aria-pressed=true]{background:#ff763b;color:#17100a}
.rcm-direction{min-height:140px;border-top:1px solid var(--edge);padding-top:20px}
.rcm-direction h3{font-size:24px;margin-bottom:10px}
.rcm-direction p{font-size:16px}
.rcm-scene{grid-column:1;grid-row:1;isolation:isolate;position:relative;display:grid;justify-items:center;padding:40px 0 0;perspective:1300px}
.rcm-rings{width:100%;height:100%;position:absolute;display:grid;place-items:center;background:radial-gradient(ellipse,#ff5d1826,transparent 70%);mask-image:radial-gradient(ellipse,#000 53%,transparent 73%)}
.rcm-rings i{position:absolute;width:calc(58% + var(--i)*7%);aspect-ratio:1;transform:rotate(-15deg) scaleY(.73);border-radius:50%;border:1px solid #ff834747;animation:rcm-orbit 6s calc(var(--i)*-.36s) ease-in-out infinite alternate}
@keyframes rcm-orbit{to{transform:rotate(20deg) scaleY(.91);border-color:#ffae6850}}
.rcm-phone{width:min(277px,72%);border-radius:43px;padding:6px;background:linear-gradient(112deg,#73635e,#ffcdaf 10%,#483a32 17%,#19171a 43%,#d4956d 82%,#ffdec4 89%,#503e34);box-shadow:-5px 4px 0 #48342a,-6px 5px 1px #8d6a54,0 35px 55px #000c;transform:rotateY(14deg) rotateZ(-7deg);animation:rcm-hover 5.5s ease-in-out infinite alternate}
@keyframes rcm-hover{to{transform:translateY(-10px) rotateY(4deg) rotateZ(-3deg)}}
.rcm-speaker,.rcm-home{position:absolute;left:50%;transform:translateX(-50%);background:#020203;top:17px;width:29%;height:16px;border-radius:18px;z-index:2}
.rcm-home{top:auto;bottom:16px;width:34%;height:4px;background:#aaa}
.rcm-feed{border:4px solid #080809;overflow:hidden;border-radius:38px;background:#18181c;padding:45px 0 41px}
.rcm-network{display:flex;justify-content:space-between;align-items:center;padding:0 14px 15px;letter-spacing:-.02em;font-size:16px}
.rcm-network span,.rcm-feed small,.rcm-toast small{font-size:11px;color:#bfbfc5}
.rcm-ad{overflow:hidden;position:relative}
.rcm-ad svg{width:100%;display:block;animation:rcm-pan 7s ease-out both}
@keyframes rcm-pan{from{transform:scale(1.22) translateX(-6%)}to{transform:scale(1.03)}}
.rcm-ad i{position:absolute;left:44%;top:40%;font-style:normal;font-size:26px}
.rcm-feed small,.rcm-feed strong{display:block;margin:14px 16px 0}
.rcm-feed strong{font-size:20px;font-weight:550;letter-spacing:-.04em;line-height:1.2;margin-top:5px;min-height:48px}
.rcm-adlink{display:flex;justify-content:space-between;align-items:center;margin:12px 14px 0;border-radius:10px;background:#343438;padding:10px 12px;font-size:12px}
.rcm-toast{position:absolute;display:flex;align-items:center;gap:12px;right:1%;top:49%;border:1px solid #ffffff42;background:linear-gradient(120deg,#32271eef,#171617ef);backdrop-filter:blur(17px);padding:15px 22px;border-radius:19px;box-shadow:0 12px 38px #0009;font-weight:550;animation:rcm-toast .72s .78s cubic-bezier(.2,.9,.2,1.2) backwards}
.rcm-toast i,.rcm-output i{display:grid;place-items:center;width:34px;height:34px;font-style:normal;border-radius:50%;background:#ff702f;color:#19100b}
.rcm-toast small{display:block;font-weight:420}
@keyframes rcm-toast{from{opacity:0;transform:translate(10px,16px) scale(.83)}}
.rcm-scenefoot{margin-top:44px;color:#bfbec2;gap:18px;font-size:13px;position:relative}
.rcm-book{display:grid;grid-template-columns: .85fr 1.35fr;align-items:start;gap:8%;margin-top:68px}
.rcm-tabs button{flex:1;padding:0 6px}
.rcm-index{margin-top:24px}
.rcm-index button{width:100%;display:flex;align-items:center;gap:14px;padding:16px 14px;text-align:left;border-bottom:1px solid var(--edge);font-size:17px;letter-spacing:-.018em;border-radius:10px}
.rcm-index span{margin-left:auto;opacity:0}
.rcm-index button[aria-pressed=true]{background:linear-gradient(90deg,#ff6b3524,transparent);box-shadow:none;color:#ff995d}
.rcm-index button[aria-pressed=true] span{opacity:1}
.rcm-index small,.rcm-folio span:last-child{font:12px var(--font-geist-mono),monospace;letter-spacing:.04em}
.rcm-files{position:relative;isolation:isolate;perspective:1250px;margin-top:10px}
.rcm-files:before,.rcm-files:after{position:absolute;content:'';border-radius:22px;inset:0 2% 20%;z-index:-1;border:1px solid #ff9b6b8a;background:linear-gradient(135deg,#ff6b35,#732b12);transform:rotate(4deg) translateY(-14px)}
.rcm-files:after{background:linear-gradient(120deg,#44362e,#161416);transform:rotate(-2.3deg) translateY(-10px);border-color:#ffffff36}
.rcm-report{padding:clamp(24px,3.2vw,44px);background:linear-gradient(140deg,#242427,#121214 80%);position:relative;box-shadow:0 23px 55px #0009,inset 0 1px #ffffff18;border-radius:22px;border:1px solid #ffffff24;transform-origin:0 50%;animation:rcm-page .65s cubic-bezier(.2,.8,.25,1)}
@keyframes rcm-page{from{opacity:.15;transform:rotateY(-24deg) translateY(9px)}}
.rcm-folio{display:flex;justify-content:space-between;align-items:center;gap:8px;color:white;font-weight:610;letter-spacing:-.03em}
.rcm-folio b{color:var(--hot);font:600 25px/1 var(--font-geist-sans);vertical-align:-2px}
.rcm-folio span:last-child{font-size:11px;color:#b2b2b8}
.rcm-report h3{margin:28px 0 12px}
.rcm-report p{font-size:16px;min-height:80px}
.rcm-extract{margin-top:22px}
.rcm-extract>div{display:flex;align-items:center;gap:20px;font-size:15px;height:46px;border-top:1px solid var(--edge);animation:rcm-appear .42s calc(.1s + var(--i)*.09s) backwards}
.rcm-extract span{min-width:100px;color:#d2d2d3}
.rcm-extract i{flex:1;height:6px;border-radius:6px;background:#ffffff0e}
.rcm-extract em{display:block;height:100%;border-radius:inherit;background:linear-gradient(90deg,#ff5116,#ffb065);transform-origin:left;animation:rcm-fill 1.2s ease-out}
@keyframes rcm-fill{from{transform:scaleX(0)}}
.rcm-extract .rcm-dotline{background:none;height:1px;border-bottom:1px dotted #ffffff30}
.rcm-extract b{font-weight:530;text-align:right;color:#ffab72}
.rcm-request{margin-top:35px;gap:28px;flex-wrap:wrap}
.pmc .rcm-soft{text-align:center;background:radial-gradient(ellipse at 50% 70%,#251309,transparent 65%),#0c0c0d}
.rcm-soft .pm2-wrap>p:not(.rcm-k){max-width:62ch;margin:22px auto 0}
.rcm-engine{margin-top:43px;position:relative;padding:50px 5% 36px;overflow:hidden}
.rcm-machine{display:grid;grid-template-columns:22% 56% 22%;align-items:center;position:relative;isolation:isolate}
.rcm-machine:before{content:'';position:absolute;inset:-25% -10%;z-index:-1;background:radial-gradient(#ffffff28 .7px,transparent 1px) center/16px 16px;mask-image:radial-gradient(ellipse,black 20%,transparent 74%)}
.rcm-input,.rcm-output>div{background:linear-gradient(140deg,#2c2b2e,#121214);box-shadow:0 15px 36px #0006,inset 0 1px #ffffff17;border:1px solid #ffffff1e;border-radius:17px;text-align:left}
.rcm-input{padding:19px;font-size:15px}
.rcm-window{display:flex;gap:4px;margin-bottom:15px}
.rcm-window i{width:6px;height:6px;background:#77777f;border-radius:50%}
.rcm-window i:first-child{background:var(--hot)}
.rcm-input b{font-weight:540}
.rcm-input span,.rcm-input em{display:block;padding:7px 10px;font-size:13px;color:#ddd;background:#111113;border-radius:6px;margin-top:9px}
.rcm-input em{color:#ff9865;text-align:center;background:#ff67231a;font-style:normal}
.rcm-circuit{position:relative;display:grid;place-items:center;min-height:285px;perspective:850px}
.rcm-circuit>svg{position:absolute;inset:0;width:100%;height:100%;fill:none}
.rcm-burst{animation:rcm-stream 3s calc(var(--i)*-.64s) linear infinite;stroke-dasharray:6 94}
.rcm-step0 .rcm-burst{clip-path:inset(0 50% 0 0)}
.rcm-chip{width:37%;aspect-ratio:1;position:relative;transform-style:preserve-3d;animation:rcm-drift 5s ease-in-out infinite alternate;transform:rotateX(45deg) rotateZ(-36deg)}
.rcm-chip i{position:absolute;inset:0;border-radius:23%;background:linear-gradient(130deg,#44342a,#181513 45%,#492311);box-shadow:0 2px 0 #ffe2bf,0 7px 0 #6e300e,0 12px 1px #110d0a,0 15px 0 #ff914a,0 18px 24px #ff52065c,inset 0 1px 4px #fff5;display:grid;place-items:center;border:1px solid #ffc09f}
.rcm-chip i:nth-child(2){transform:translateZ(16px);background:#ff6017;box-shadow:0 8px 26px #ff702a,0 3px 0 #ffdcbb}
.rcm-chip i:last-child{transform:translateZ(33px);background:radial-gradient(ellipse at center,#ff7e31,#7f2809c9 72%),linear-gradient(135deg,#ffb274,#703509);box-shadow:inset 0 0 16px #ffcc8d,0 4px 0 #ffb574,0 11px 0 #852901,0 15px 0 #ffb65a,0 22px 32px #ff580e}
.rcm-chip svg{width:62%;filter:drop-shadow(0 0 8px #ffddad)}
@keyframes rcm-drift{to{transform:translateY(10px) rotateX(37deg) rotateZ(-50deg)}}
.rcm-output{display:grid;gap:11px}
.rcm-output>div{font-size:15px;padding:12px 15px;display:flex;align-items:center;gap:12px;line-height:1.4;transition:border-color .4s,transform .42s}
.rcm-output i{background:#ffffff0e;color:#aaa;transition:background .4s}
.rcm-output small{display:block;font-size:12px;color:#a8a8af}
.rcm-output .rcm-sent{border-color:#ff813970;transform:translateX(-6px)}
.rcm-sent i{background:#ff793b;color:#201108}
.rcm-sent small{color:#ffab74}
.rcm-softnav{width:fit-content;margin:28px auto 24px;position:relative}
.rcm-message{min-height:115px}
.rcm-message p{margin:10px auto 0;max-width:56ch;font-size:16px}
.rcm .rest :is(.rcm-ray,.rcm-ticks,.rcm-rings i,.rcm-phone,.rcm-burst,.rcm-chip,.rcm-ad svg){animation-play-state:paused}
@media(max-width:980px){
.rcm-workgrid{gap:3%}
.rcm-input{padding:12px}
.rcm-output>div{padding:10px 8px;gap:7px}
.rcm-book{gap:5%}
.rcm-extract>div{gap:10px}
.rcm-rail>div button{font-size:13px;padding-inline:10px}
}
@media(max-width:800px){
.pmc .rcm{padding-block:65px}
.rcm h2{font-size:clamp(34px,8vw,49px)}
.rcm-intro,.rcm-workgrid,.rcm-book{grid-template-columns:1fr;gap:20px}
.rcm-intro{margin-bottom:28px}
.rcm-worktext,.rcm-scene{grid-area:auto}
.rcm-worktext h2{margin-bottom:18px}
.rcm-worktext h2 br{display:none}
.rcm-worktext h2 span:before{content:' '}
.rcm-scene{padding-top:14px;width:min(100%,440px);margin:auto}
.rcm-phone{width:min(236px,73%);border-radius:39px}
.rcm-feed{padding:36px 0 33px;border-radius:33px}
.rcm-feed strong{font-size:18px;min-height:43px}
.rcm-network{font-size:14px;padding:0 11px 12px}
.rcm-network span{font-size:10px}
.rcm-toast{padding:11px 14px;font-size:14px;right:-3%;top:45%}
.rcm-direction{min-height:120px;padding-top:18px}
.rcm-direction h3{font-size:21px}
.rcm-direction p{font-size:15px}
.rcm-networks{margin:20px 0 16px;gap:5px}
.rcm-networks button{padding:0 12px;font-size:13px}
.rcm-scenefoot{margin-top:27px}
.rcm-rail{padding:15px 12px 0;gap:7px}
.rcm-rail>div{flex-wrap:wrap;background:none;padding:0;border:0;gap:2px}
.rcm-rail>div button{padding:0 11px;font-size:13px;min-height:40px}
.rcm-compare{grid-template-columns:1fr 1.3fr 1fr;padding:18px 4% 22px;min-height:218px}
.rcm-side strong{font-size:clamp(46px,11vw,78px);margin:9px 0 2px}
.rcm-side p,.rcm-side span,.rcm-side small{font-size:13px}
.rcm-insight{align-items:start;gap:6px;flex-direction:column;font-size:14px;min-height:112px;padding:17px 6%}
.rcm-book{margin-top:26px;gap:35px}
.rcm-index{display:grid;grid-template-columns:1fr 1fr;gap:4px;margin-top:14px}
.rcm-index button{font-size:14px;gap:7px;padding:9px 6px;min-height:45px}
.rcm-index small{font-size:10px}
.rcm-index span{display:none}
.rcm-index button[aria-pressed=true]{background:#ff79391c}
.rcm-report{padding:24px 20px;min-height:380px}
.rcm-report h3{margin:20px 0 9px;font-size:23px}
.rcm-report p{font-size:14px;line-height:1.48;min-height:86px}
.rcm-folio{font-size:14px}
.rcm-folio span:last-child{font-size:10px}
.rcm-extract{margin-top:15px}
.rcm-extract>div{font-size:13px;height:40px;gap:9px}
.rcm-extract span{min-width:auto}
.rcm-request{text-align:center;gap:14px}
.rcm-engine,.rcm-lab{border-radius:22px}
.rcm-engine{padding:24px 14px;margin-top:26px}
.rcm-machine{grid-template-columns:1fr;justify-items:center}
.rcm-input{width:min(100%,320px);display:grid;grid-template-columns:1fr 1fr;gap:6px;padding:10px 13px;align-items:center;text-align:left}
.rcm-input .rcm-window{display:none}
.rcm-input b,.rcm-input em,.rcm-input span{font-size:12px}
.rcm-input em{grid-area:1/2;text-align:center}
.rcm-input em,.rcm-input span{margin:0;padding:5px}
.rcm-circuit{height:201px;min-height:0;width:100%}
.rcm-circuit>svg{transform:rotate(90deg);width:202px;height:230px;top:calc(50% - 115px);left:calc(50% - 101px)}
.rcm-chip{width:107px;margin-top:18px}
.rcm-output{grid-template-columns:repeat(3,minmax(0,1fr));width:100%;max-width:380px;gap:5px}
.rcm-output>div{flex-direction:column;text-align:center;font-size:12px;padding:9px 1px;gap:4px;border-radius:13px}
.rcm-output small{font-size:10px}
.rcm-output i{width:21px;height:21px}
.rcm-output .rcm-sent{transform:translateY(-3px)}
.rcm-softnav{gap:1px;padding:3px;margin:21px auto 18px}
.rcm-softnav button[aria-pressed]{padding:0 10px;white-space:nowrap;font-size:13px}
.rcm-message{min-height:122px}
.rcm-message p{font-size:14px}
.rcm-message h3{font-size:22px}
}
@media(max-width:540px){
.rcm-optics{margin:0 -20%;overflow:hidden}
.rcm-optics svg{width:155%;margin-left:-27.5%}
.rcm-compare{grid-template-columns:1fr 1.16fr 1fr;padding:12px 3% 20px;min-height:187px}
.rcm-side small,.rcm-side p,.rcm-side span{font-size:12px}
.rcm-side p{min-height:36px;line-height:1.35}
.rcm-side{z-index:1}
.rcm-insight{min-height:133px}
.rcm-rail{flex-direction:column;position:relative;padding-right:12px}
.rcm-rail>div button{font-size:12px;padding-inline:7px}
.rcm .rcm-note{font-size:13px}
.rcm-bookmenu{min-width:0}
.rcm-index button{font-size:13px}
.rcm-report{min-height:412px}
.rcm-report p{min-height:104px}
.rcm-engine .rcm-softnav button[aria-pressed]{padding-inline:7px;font-size:12px}
}
@media(max-width:370px){
.rcm-softnav{flex-wrap:wrap}
.rcm .rcm-folio span:last-child{font-size:9px}
.rcm-rail>div button{font-size:11px}
.rcm-side p,.rcm-side small{font-size:11px}
}
.rcm .rc-ledger{margin-top:clamp(36px,5vw,78px);background:radial-gradient(ellipse at 95% 5%,#ff70200e,transparent 48%),linear-gradient(145deg,#19191c,#0f0f11);border:1px solid #ffffff1c;border-radius:26px;box-shadow:inset 0 1px #ffffff08;--pad:clamp(20px,3.4vw,52px)}
.rc-balance{display:grid;align-items:center;grid-template-columns:1fr 1fr;gap:8%;padding:var(--pad)}
.rc-balance h3{font-size:clamp(29px,3vw,44px);letter-spacing:-.052em;line-height:1.04;margin-bottom:16px}
.rc-balance .rcm-k{margin-bottom:14px}
.rc-meter{display:grid;gap:17px}
.rc-meter>div>div:first-child{display:flex;justify-content:space-between;align-items:baseline;color:#d4d4d8;font-size:clamp(13px,1.15vw,16px);letter-spacing:-.018em}
.rc-meter b{font-size:24px;letter-spacing:-.045em;font-weight:590;color:white;font-variant-numeric:tabular-nums}
.rc-bars{display:grid;grid-template-columns:repeat(54,1fr);gap:clamp(1px,.23vw,4px);margin-top:7px}
.rc-bars i{height:18px;border-radius:2px;background:#ffffff13}
.rc-ready .rc-bars i.lit{background:#a6a6ae;animation:rc-lit .48s calc(.014s * var(--i)) backwards}
.rc-ready .rc-meter>div:last-child .lit{background:linear-gradient(#ffad67,#ff6224);box-shadow:0 0 10px #ff6a243f}
.rc-meter>div:last-child b,.rc-repairs li>b{color:#ff9357}
@keyframes rc-lit{from{opacity:.2;transform:scaleY(.2)}}
.rcm button.rc-fix{border-top:1px solid var(--edge);display:flex;align-items:center;justify-content:space-between;width:100%;padding:20px var(--pad);color:white;font-size:16px;font-weight:540;letter-spacing:-.025em}
.rc-fix i,.rc-fix i:before{display:block;width:17px;height:2px;background:#ff9058;border-radius:2px}
.rc-fix i:before{content:'';transform:rotate(90deg);transition:transform .42s}
.rc-fix[aria-expanded=true] i:before{transform:none}
.rc-repairs{display:grid;grid-template-rows:0fr;opacity:0;transition:grid-template-rows .52s cubic-bezier(.22,1,.36,1),opacity .4s}
.rc-repairs[aria-hidden=false]{grid-template-rows:1fr;opacity:1}
.rc-repairs>div{min-height:0;overflow:hidden}
.rc-repairs ol{display:grid;grid-template-columns:1fr 1fr;column-gap:6%;padding:0 var(--pad) 16px;list-style:none}
.rc-repairs li{display:grid;grid-template-columns:46px 1fr;gap:9px;border-top:1px solid var(--edge);padding:20px 0;font-size:16px}
.rc-repairs p{margin-top:6px;font-size:15px;line-height:1.48}
.rc-repairs li>b{font-weight:550}
@media(max-width:840px){.rc-balance,.rc-repairs ol{grid-template-columns:1fr}.rc-balance{gap:24px}.rc-bars i{height:14px}.rc-balance .rcm-k{font-size:10px;letter-spacing:.09em}.rc-repairs li{grid-template-columns:41px 1fr}}
.rcm-indices,.rcm-sheets{display:grid;grid-template-columns:minmax(0,1fr)}
.rcm-indices>.rcm-index,.rcm-sheets>.rcm-report{grid-area:1/1}
.rcm-index[aria-hidden=true],.rcm-report[aria-hidden=true]{visibility:hidden;pointer-events:none}
.rcm-report[aria-hidden=true],.rcm-report[aria-hidden=true] *{animation:none}
.rcm-files{min-width:0}
.rcm .rcm-pages{position:relative;margin:24px auto 0;width:fit-content;max-width:100%;box-sizing:border-box;border:1px solid #ffffff1f;border-radius:40px;gap:clamp(6px,1.2vw,16px);padding:5px;background:linear-gradient(170deg,#1e1e21,#101011);box-shadow:0 10px 32px #0006,inset 0 1px #ffffff08}
.rcm .rcm-pages button{display:grid;place-items:center;width:44px;height:44px;border-radius:50%;border:1px solid #ffffff1f;flex:none;color:#fafafa;background:linear-gradient(160deg,#323234,#19191b);transition:background .25s,border-color .25s,transform .25s}
.rcm .rcm-pages button:hover{background:#43251a;border-color:#ff854991;color:#ffae79}
.rcm .rcm-pages button:active{transform:scale(.93)}
.rcm-pages button svg{width:20px;height:20px;transition:translate .28s}
.rcm-pages button:first-child:hover svg{translate:-2px 0}
.rcm-pages button:last-child:hover svg{translate:2px 0}
.rcm .rcm-pages>div{display:flex;align-items:center;gap:clamp(4px,1.45vw,8px);padding:0 3px}
.rcm .rcm-pages i{display:block;position:relative;width:6px;height:6px;border-radius:9px;background:#626267;transition:width .46s cubic-bezier(.2,.75,.2,1),background .4s}
.rcm .rcm-pages i.rcm-lit{width:clamp(20px,6.8vw,32px);background:#894225;overflow:hidden;box-shadow:0 0 12px #ff682548}
.rcm-lit:after{content:'';position:absolute;inset:0;border-radius:9px;background:linear-gradient(90deg,#ff6322,#ffb36a);transform-origin:left;animation:rcm-time 8.5s linear both}
.rcm-book.rest .rcm-lit:after{animation-play-state:paused}
@keyframes rcm-time{from{transform:scaleX(.2)}to{transform:scaleX(1)}}
@media(prefers-reduced-motion:reduce){.rcm-lit:after{animation:none}.pmc .rcm *{animation:none!important;transition:none!important}}
`}</style>
  )
}

const weeks = [
  [
    'Search terms & bids',
    'Which clicks are worth paying for?',
    'We check the searches behind your clicks, exclude irrelevant terms and adjust bids around the inquiries your team wants.',
    'Search terms reviewed',
  ],
  [
    'Creative fatigue',
    'Is the audience tuning out?',
    'We compare how often people see each ad with the inquiries it generates. If response drops, we test a new angle.',
    'Creative checked',
  ],
  [
    'Budget allocation',
    'Where should the next dollar go?',
    'We compare campaigns by the quality of the leads they bring in and move spend toward the ones earning their budget.',
    'Spend reviewed',
  ],
  [
    'Written report',
    'What changed this month?',
    'You get a written breakdown of spend, results, the changes we made and what we’ll test next.',
    'Monthly report delivered',
  ],
]
export function Cadence() {
  const seq = useSequence(4, 6500)
  const i = seq.index
  return (
    <section className="rcm rc-week">
      <style>{`
.rc-week{overflow:clip}
.rc-week .rcm-intro{align-items:center}
.rc-desk{display:grid;grid-template-columns:46% 54%;background:radial-gradient(ellipse at 22% 54%,#53231070,transparent 45%),linear-gradient(130deg,#191719,#101012 68%);border:1px solid #ffffff20;border-radius:32px;box-shadow:inset 0 1px #ffffff0c;overflow:hidden;position:relative}
.rc-calendar{display:grid;place-items:center;align-content:center;min-height:435px;position:relative;perspective:1200px;isolation:isolate}
.rc-calendar:before{position:absolute;content:'';inset:0;background:radial-gradient(#ffba8a40 1px,transparent 1px) 0 0 / 15px 15px;mask-image:radial-gradient(ellipse,black,transparent 72%);z-index:-1}
.rc-clock{width:min(72%,318px);aspect-ratio:1.18;position:relative;transform:rotateY(14deg) rotateX(7deg) rotate(-5deg);transform-style:preserve-3d;box-shadow:-2px 3px #77533c,-4px 5px #281d19,-6px 7px #e99a63,-9px 10px #392119,-12px 13px #120e0c,-16px 26px 45px #000c,0 5px 70px #f65a1738;border-radius:9%;background:#1c1818}
.rc-clock:before,.rc-clock:after{content:'';position:absolute;top:-6%;height:17%;width:6%;border-radius:40%;background:linear-gradient(90deg,#422115,#f5934d 20%,#ffdfb2 39%,#ce6f37 58%,#522014 88%,#ffc188);box-shadow:0 6px 6px #0008,0 3px #190e0a;left:18%;z-index:2}
.rc-clock:after{left:auto;right:18%}
.rc-leaf{position:absolute;inset:0;display:grid;grid-template-rows:25% 55% 20%;justify-items:center;align-items:center;border-radius:9%;border:1px solid #f7b687a8;background:linear-gradient(148deg,#464143,#242327 48%,#151418);box-shadow:inset 0 1px 1px #ffffff73,inset 0 -3px #0a0808;overflow:hidden;transform-origin:50% 0;animation:rc-flip .78s cubic-bezier(.19,.8,.24,1);container-type:inline-size}
.rc-leaf small{align-self:stretch;display:grid;place-items:center;width:100%;background:linear-gradient(115deg,#ffb077,#ff6124 56%,#d74210);color:#29130a;font-weight:700;font-size:4.2cqw;letter-spacing:.2em;box-shadow:0 2px #110b09}
.rc-leaf b{font:620 49cqw/.94 var(--font-geist-sans),sans-serif;letter-spacing:-.079em;padding-right:.07em;background:linear-gradient(#fff,#e6e2dd 55%,#afa9a6);background-clip:text;color:transparent;font-variant-numeric:tabular-nums}
.rc-leaf div{height:100%;display:flex;align-items:center;justify-content:center;gap:2.5cqw;border-top:1px solid #ffffff17;width:85%}
.rc-leaf i{width:1.9cqw;height:1.9cqw;background:#585657;border-radius:50%}
.rc-leaf i.lit{background:#ff8a4e;box-shadow:0 0 8px #ff692b}
@keyframes rc-flip{from{transform:perspective(800px) rotateX(-77deg);filter:brightness(.42)}}
.rc-weekcopy{padding:clamp(30px,4vw,58px) 10% clamp(30px,4vw,58px) 4%;display:flex;flex-direction:column;justify-content:center;min-width:0}
.rc-weekcopy nav{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin-bottom:32px}
.rc-week .rc-weekcopy button{position:relative;font-size:14px;padding:12px 0;border-radius:7px 7px 0 0;white-space:nowrap;border-bottom:2px solid #ffffff20;color:#b4b4bd;font-weight:540}
.rc-week .rc-weekcopy button[aria-pressed=true]{color:#ffa66d;background:linear-gradient(#ff6a2600,#ff6a2619);box-shadow:none;border-color:#ff713648}
.rc-weekcopy button[aria-pressed=true]:after{content:'';position:absolute;inset:auto 0 -2px;height:2px;background:#ff8a46;box-shadow:0 0 10px #ff7227;transform-origin:left;animation:rc-weekly 6.5s linear both}
@keyframes rc-weekly{from{transform:scaleX(0)}}
.rc-weektext{display:grid}
.rc-weektext>div{grid-area:1/1}
.rc-weektext>div[aria-hidden=true]{visibility:hidden}
.rc-weektext>div[aria-hidden=false]{animation:rcm-appear .54s ease-out}
.rc-weektext h3{margin:0 0 14px;text-wrap:balance}
.rc-weektext .rcm-k{margin-bottom:12px}
.rc-weektext span{display:flex;align-items:center;gap:9px;font-size:14px;color:#ffaf79;margin-top:24px}
.rc-weektext span:before{content:'';height:7px;width:7px;border-radius:50%;background:#ff7a38;box-shadow:0 0 10px #ff762e}
.rc-week .rest button:after,.rc-week .rest .rc-leaf{animation-play-state:paused}
.rc-week .rcm-note{font-size:16px;max-width:68ch;margin:32px auto 0;text-wrap:balance}
@media(max-width:840px){.rc-desk{grid-template-columns:1fr;border-radius:23px}.rc-calendar{min-height:0;padding:40px 0 25px}.rc-clock{width:min(51%,222px)}.rc-weekcopy{padding:0 6% 28px}.rc-weekcopy nav{margin-bottom:23px}.rc-week .rc-weekcopy button{font-size:13px}.rc-weektext p:not(.rcm-k){font-size:15px}.rc-week .rcm-note{font-size:15px}}
@media(prefers-reduced-motion:reduce){.rc-weekcopy button:after{animation:none!important}}
`}</style>
      <div className="pm2-wrap">
        <div className="rcm-intro">
          <div>
            <p className="rcm-k">The cadence</p>
            <h2>
              What happens <span>each week.</span>
            </h2>
          </div>
          <p>
            We check bids, creative and spend several times a week. Here’s how
            those decisions might play out over a month.
          </p>
        </div>
        <div ref={seq.ref} className={'rc-desk ' + seq.state}>
          <div className="rc-calendar" aria-hidden="true">
            <div className="rc-clock">
              <div key={i} className="rc-leaf">
                <small>WEEK</small>
                <b>0{i + 1}</b>
                <div>
                  {Array.from({ length: 16 }, (_, j) => (
                    <i
                      key={j}
                      className={Math.floor(j / 4) === i ? 'lit' : ''}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>
          <div className="rc-weekcopy">
            <nav aria-label="Sample month">
              {weeks.map(([name], k) => (
                <button
                  key={name}
                  type="button"
                  onClick={() => seq.choose(k)}
                  aria-pressed={k === i}
                >
                  Week {k + 1}
                </button>
              ))}
            </nav>
            <div className="rc-weektext">
              {weeks.map(([name, question, body, note], k) => (
                <div key={name} aria-hidden={k !== i}>
                  <p className="rcm-k">{name}</p>
                  <h3>{question}</h3>
                  <p>{body}</p>
                  <span>{note}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
        <p className="rcm-note">
          If something important changes, we tell you right away. When you email
          us, you reach the person managing your account.
        </p>
      </div>
    </section>
  )
}

export function ChannelStudy() {
  const seq = useSequence(2, 5400, 1)
  const column = seq.index === 1 ? 3 : 2
  const total = channels[0][column]
  const palette = ['#ff733a', '#ff9854', '#ffc292', '#ffdfba']
  return (
    <div
      ref={seq.ref}
      className="conversion13"
      role="group"
      aria-label="Sample account comparison"
      data-mode={seq.state}
    >
      <style>{`
.conversion13{position:relative;width:100%;max-width:580px;min-width:0;margin:auto;container-type:inline-size;font-variant-numeric:tabular-nums;isolation:isolate}
.conversion13:before{content:'';position:absolute;pointer-events:none;inset:-6% -12% 0;z-index:-1;background:radial-gradient(ellipse at 57% 45%,#ff6b1710 0%,transparent 60%)}
.conversion13 svg{width:100%;display:block;overflow:visible;font-family:var(--font-geist-sans),sans-serif}
.conversion13 .arc13{transition:stroke-dashoffset 1.28s cubic-bezier(.22,.85,.24,1),opacity .5s}
.conversion13 .trail13{animation:line13 4s linear infinite}
.conversion13 .needle13{transition:transform 1.28s cubic-bezier(.22,.85,.24,1),opacity .5s;transform-origin:287px 247px}
.conversion13 .spark13{animation:flash13 2.4s ease-in-out infinite alternate}
.conversion13[data-mode=rest] :is(.spark13,.trail13){animation-play-state:paused}
@keyframes line13{to{stroke-dashoffset:-100}}
@keyframes flash13{to{opacity:.45}}
.conversion13 .switch13{display:grid;grid-template-columns:1fr 1fr;width:min(92%,430px);margin:clamp(18px,5cqw,26px) auto 0;position:relative;border-bottom:1px solid #ffffff25}
.conversion13 .switch13:before{content:'';position:absolute;inset:0 50% -1px 0;border-bottom:2px solid #ff8549;background:linear-gradient(transparent,#ff792519);transform:translateX(var(--tab13));transition:transform .61s cubic-bezier(.22,.85,.25,1)}
.conversion13 .switch13 button{background:none;border:0;border-radius:0;cursor:pointer;position:relative;color:#b9b5b4;font-family:inherit;letter-spacing:-.02em;font-weight:540;font-size:clamp(14px,3.5cqw,17px);padding:14px 0;line-height:1.3;transition:color .42s}
.conversion13 .switch13 button[aria-pressed=true]{color:#ffac73}
.conversion13 .switch13 button:hover{color:white}
.conversion13 .switch13 button:focus-visible{outline:2px solid #ff9754;outline-offset:2px}
.pmc .conversion13 .sample13{text-align:center;letter-spacing:.005em;font-size:clamp(12px,3cqw,14px);color:#b5afac;margin:18px auto 0;line-height:1.5}
.conversion13 .sample13 b{font-weight:550;color:#eae2de}
@media(max-width:760px){.conversion13{max-width:430px}.conversion13 .switch13{width:100%}}
@media(prefers-reduced-motion:reduce){.conversion13 *,.conversion13 .switch13:before{transition:none!important;animation:none!important}}
`}</style>
      <svg
        viewBox="0 0 540 488"
        role="img"
        aria-label={
          channels
            .slice(1)
            .map((row) => row[0] + ' ' + row[column])
            .join(', ') +
          '. ' +
          total +
          ' recorded conversions at $' +
          Math.round(13690 / total) +
          ' each.'
        }
      >
        <defs>
          <radialGradient id="hot13">
            <stop stopColor="#ffbd73" />
            <stop offset=".22" stopColor="#ff772d" stopOpacity=".74" />
            <stop offset="1" stopColor="#ff5000" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="haze13">
            <stop stopColor="#ff884c" stopOpacity=".05" />
            <stop offset=".8" stopColor="#ff661e" stopOpacity=".01" />
            <stop offset="1" stopColor="#fc711a" stopOpacity=".15" />
          </radialGradient>
          <linearGradient id="lead13">
            <stop stopColor="#ff9b53" stopOpacity=".07" />
            <stop offset="1" stopColor="#ffab64" stopOpacity=".68" />
          </linearGradient>
        </defs>
        <circle
          cx="287"
          cy="247"
          r="99"
          fill="url(#haze13)"
          stroke="#ff99582a"
        />
        <path
          d="M287 17 A230 230 0 1 1 57 247"
          fill="none"
          stroke="#ffb17470"
          strokeWidth="7"
          strokeDasharray="1 7"
        />
        <path
          d="M287 22 A225 225 0 1 1 62 247"
          fill="none"
          stroke="#ffac6933"
        />
        {channels.slice(1).map((row, j) => {
          const radius = 211 - 32 * j,
            y = 247 - radius,
            angle = (270 * row[column]) / 24,
            color = palette[j]
          const d =
            'M287 ' +
            y +
            ' A' +
            radius +
            ' ' +
            radius +
            ' 0 1 1 ' +
            (287 - radius) +
            ' 247'
          const style = {
            strokeDashoffset: 100 - angle / 2.7,
            opacity: angle ? 1 : 0,
          }
          return (
            <g key={row[0]}>
              <text
                x="8"
                y={y + 7}
                fontWeight="500"
                fontSize="20"
                letterSpacing="-.55"
                fill="#eeebe9"
              >
                {row[0]}
              </text>
              <text
                x="169"
                y={y + 7}
                fontWeight="620"
                fontSize="22"
                textAnchor="end"
                fill={color}
              >
                <Count value={row[column]} />
              </text>
              <path
                d={'M185 ' + y + ' H287'}
                stroke="url(#lead13)"
                strokeWidth="1"
              />
              <path
                d={'M185 ' + y + ' H287'}
                pathLength="100"
                stroke={color}
                strokeDasharray="13 87"
                strokeWidth="1.5"
                className="trail13"
                style={{ animationDelay: j * -0.82 + 's' }}
              />
              <g fill="none" strokeLinecap="round">
                <path d={d} stroke="#ffe3cd14" strokeWidth="8" />
                <path
                  d={d}
                  stroke={color}
                  strokeWidth="19"
                  strokeOpacity=".075"
                  className="arc13"
                  pathLength={100}
                  strokeDasharray="100 101"
                  style={style}
                />
                <path
                  d={d}
                  stroke={color}
                  strokeWidth="7"
                  className="arc13"
                  pathLength={100}
                  strokeDasharray="100 101"
                  style={style}
                />
                <path
                  d={d}
                  stroke="#fff"
                  strokeOpacity=".36"
                  strokeWidth="1.6"
                  className="arc13"
                  pathLength={100}
                  strokeDasharray="100 101"
                  style={style}
                />
              </g>
              <g
                className="needle13"
                style={{
                  transform: 'rotate(' + angle + 'deg)',
                  opacity: angle ? 1 : 0,
                }}
              >
                <circle
                  className="spark13"
                  cx="287"
                  cy={y}
                  r="27"
                  fill="url(#hot13)"
                  style={{ animationDelay: -0.51 * j + 's' }}
                />
                <circle
                  cx="287"
                  cy={y}
                  r="5.5"
                  fill="#fff6dc"
                  stroke={color}
                  strokeWidth="1.5"
                />
              </g>
            </g>
          )
        })}
        <g textAnchor="middle" fill="#fff">
          <text
            x="287"
            y="244"
            fontSize="83"
            fontWeight="650"
            letterSpacing="-5"
          >
            <Count value={total} />
          </text>
          <text
            x="287"
            y="271"
            fontSize="18"
            fill="#e4dad5"
            letterSpacing="-.4"
          >
            Conversions
          </text>
          <text x="287" y="304" fontSize="22" fontWeight="560" fill="#ffae77">
            $<Count value={Math.round(channels[0][1] / total)} /> each
          </text>
        </g>
      </svg>
      <div
        className="switch13"
        style={{ '--tab13': seq.index * 100 + '%' } as CSSProperties}
      >
        {['As reported', 'After audit'].map((label, i) => (
          <button
            type="button"
            key={label}
            aria-pressed={seq.index === i}
            onClick={() => seq.choose(i)}
          >
            {label}
          </button>
        ))}
      </div>
      <p className="sample13">
        Sample account &nbsp;·&nbsp; <b>$13,690 spent</b> in both views
      </p>
    </div>
  )
}
