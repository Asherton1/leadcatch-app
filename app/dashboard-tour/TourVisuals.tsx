'use client'

import { useEffect, useRef, useState } from 'react'
import './tour-visuals.css'

function useInView<T extends HTMLElement>() {
  const ref = useRef<T | null>(null)
  const [seen, setSeen] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el || seen) return
    const io = new IntersectionObserver(
      ([e]) => { if (e.isIntersecting) { setSeen(true); io.disconnect() } },
      { threshold: 0.35 }
    )
    io.observe(el)
    return () => io.disconnect()
  }, [seen])
  return { ref, seen }
}

function Counter({ to, prefix = '', suffix = '', run }: { to: number; prefix?: string; suffix?: string; run: boolean }) {
  const [v, setV] = useState(0)
  useEffect(() => {
    if (!run) return
    let f: number
    const start = performance.now()
    const tick = (now: number) => {
      const t = Math.min((now - start) / 900, 1)
      setV(Math.round(to * (1 - Math.pow(1 - t, 3))))
      if (t < 1) f = requestAnimationFrame(tick)
    }
    f = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(f)
  }, [run, to])
  return <>{prefix}{v.toLocaleString()}{suffix}</>
}

/* ─── The ten-card grid ─────────────────────────────── */
export function CardGrid() {
  const { ref, seen } = useInView<HTMLDivElement>()

  const row1 = [
    { label: 'Live Visitors', node: <Counter to={3} run={seen} />, live: true },
    { label: 'Leads Captured', node: <Counter to={47} run={seen} /> },
    { label: 'Completion Rate', node: <Counter to={58} suffix="%" run={seen} /> },
    { label: 'Avg. Time on Form', node: '2:14m' },
    { label: 'Peak Inquiry Hour', node: '9 PM', sub: '11 leads' },
  ]
  const row2 = [
    { label: 'Pipeline at Risk', node: <Counter to={94} prefix="$" suffix="k" run={seen} />, red: true },
    { label: 'Recorded Sales', node: <Counter to={40} prefix="$" suffix="k" run={seen} />, green: true },
    { label: 'Recovery Rate', node: <Counter to={11} suffix="%" run={seen} /> },
    { label: 'After Hours', node: <Counter to={73} suffix="%" run={seen} />, sub: 'before 8am or after 6pm' },
    { label: 'On Mobile', node: <Counter to={68} suffix="%" run={seen} />, sub: 'of captured inquiries' },
  ]

  const Card = (c: { label: string; node: React.ReactNode; live?: boolean; green?: boolean; red?: boolean; sub?: string }) => (
    <div className="tv-card" key={c.label}>
      <div className="tv-card-head">
        <span className="tv-card-label">
          {c.live && <span className="tv-live-dot" />}
          {c.label}
        </span>
      </div>
      <div className={'tv-card-value' + (c.green ? ' green' : '') + (c.red ? ' red' : '')}>{c.node}</div>
      {c.sub && <div className="tv-card-sub">{c.sub}</div>}
    </div>
  )

  return (
    <div className="tv-frame" ref={ref}>
      <div className="tv-grid">{row1.map(Card)}</div>
      <div className="tv-grid">{row2.map(Card)}</div>
    </div>
  )
}

/* ─── Field drop-off ────────────────────────────────── */
export function DropoffChart() {
  const { ref, seen } = useInView<HTMLDivElement>()
  const fields = [
    { name: 'First Name', pct: 100 },
    { name: 'Last Name', pct: 94 },
    { name: 'Email Address', pct: 81 },
    { name: 'Phone Number', pct: 52, drop: true },
    { name: 'Type of Matter', pct: 38 },
    { name: 'Briefly, what is going on?', pct: 12, drop: true },
  ]
  return (
    <div className="tv-frame" ref={ref}>
      <div className="tv-frame-title">Where People Stop</div>
      {fields.map((f, i) => (
        <div className="tv-drop" key={f.name}>
          <div className="tv-drop-head">
            <span className="tv-drop-name">{f.name}</span>
            <span className="tv-drop-pct">{f.pct}%</span>
          </div>
          <div className="tv-drop-track">
            <span
              className="tv-drop-bar"
              style={{ width: seen ? f.pct + '%' : '0%', transitionDelay: i * 90 + 'ms' }}
            />
          </div>
          {f.drop && i > 0 && (
            <div className="tv-drop-note">
              &minus;{fields[i - 1].pct - f.pct}% dropped here
            </div>
          )}
        </div>
      ))}
    </div>
  )
}

/* ─── 24-hour timing ────────────────────────────────── */
export function TimingChart() {
  const { ref, seen } = useInView<HTMLDivElement>()
  const hours = [1,0,0,0,0,0,1,2,3,4,3,5,6,4,3,4,5,7,9,12,14,11,7,3]
  const peak = Math.max(...hours)

  return (
    <div className="tv-frame" ref={ref}>
      <div className="tv-frame-title">When Inquiries Arrive</div>
      <div className="tv-hours-summary">
        <div><span className="tv-hours-num">73%</span><span className="tv-hours-lbl">Outside 8am&ndash;6pm</span></div>
        <div><span className="tv-hours-num">9 PM</span><span className="tv-hours-lbl">Busiest hour</span></div>
        <div><span className="tv-hours-num">68%</span><span className="tv-hours-lbl">On mobile</span></div>
      </div>
      <div className="tv-hours-chart">
        {hours.map((c, h) => (
          <div className="tv-hour-col" key={h}>
            <span
              className={'tv-hour-bar' + (h < 8 || h >= 18 ? ' after' : '')}
              style={{
                height: seen ? Math.max(3, (c / peak) * 100) + '%' : '2%',
                transitionDelay: h * 28 + 'ms',
              }}
            />
          </div>
        ))}
      </div>
      <div className="tv-hours-axis"><span>12a</span><span>6a</span><span>12p</span><span>6p</span><span>11p</span></div>
      <div className="tv-hours-legend">
        <span><i className="tv-sw biz" /> Business hours</span>
        <span><i className="tv-sw aft" /> After hours</span>
      </div>
    </div>
  )
}

/* ─── Needs-attention strip ─────────────────────────── */
export function AttentionStrip() {
  const { ref, seen } = useInView<HTMLDivElement>()
  const [open, setOpen] = useState(false)

  useEffect(() => {
    if (!seen) return
    const t = setTimeout(() => setOpen(true), 700)
    return () => clearTimeout(t)
  }, [seen])

  const rows = [
    { name: 'M. Alvarez', contact: 'm.alvarez@gmail.com', score: 'Hot 88', time: '4h ago', value: '$22,000' },
    { name: 'D. Whitfield', contact: '(214) 555-0119', score: 'Hot 81', time: '11h ago', value: '$15,000' },
    { name: 'R. Okafor', contact: 'r.okafor@yahoo.com', score: 'Hot 74', time: '1d ago', value: '$28,000' },
  ]

  return (
    <div className={'tv-attn' + (open ? ' open' : '')} ref={ref}>
      <div className="tv-attn-bar">
        <span className="tv-attn-dot" />
        <span className="tv-attn-text">
          <b>3 hot inquiries</b> from the last 48 hours have not been contacted
          <span className="tv-attn-value">$65,000 in pipeline</span>
        </span>
        <span className="tv-attn-cta">Review</span>
      </div>
      {open && (
        <div className="tv-attn-body">
          {rows.map(r => (
            <div className="tv-attn-row" key={r.name}>
              <span className="tv-attn-row-main">
                <span className="tv-attn-name">{r.name}</span>
                <span className="tv-attn-contact">{r.contact}</span>
              </span>
              <span className="tv-attn-meta">
                <span className="tv-attn-score">{r.score}</span>
                <span className="tv-attn-time">{r.time}</span>
                <span className="tv-attn-val">{r.value}</span>
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

/* ─── Pipeline by intent ────────────────────────────── */
export function PipelineBands() {
  const { ref, seen } = useInView<HTMLDivElement>()
  const bands = [
    { label: 'Hot', color: '#ef4444', value: '$52,000', pct: 55, count: '9 inquiries' },
    { label: 'Warm', color: '#f59e0b', value: '$28,000', pct: 30, count: '14 inquiries' },
    { label: 'Cool', color: '#9c9ca4', value: '$14,000', pct: 15, count: '24 inquiries' },
  ]
  return (
    <div className="tv-frame" ref={ref}>
      <div className="tv-frame-title">Pipeline at Risk by intent</div>
      {bands.map((b, i) => (
        <div className="tv-band" key={b.label}>
          <div className="tv-band-head">
            <span className="tv-band-dot" style={{ background: b.color }} />
            <span className="tv-band-label">{b.label}</span>
            <span className="tv-band-value">{b.value}</span>
          </div>
          <div className="tv-band-track">
            <span style={{ width: seen ? b.pct + '%' : '0%', background: b.color, transitionDelay: i * 110 + 'ms' }} />
          </div>
          <div className="tv-band-meta">{b.count} &middot; {b.pct}% of value</div>
        </div>
      ))}
    </div>
  )
}

/* ─── Recovery funnel ───────────────────────────────── */
export function RecoveryFunnel() {
  const { ref, seen } = useInView<HTMLDivElement>()
  const steps = [
    { name: 'Captured', pct: 100, count: '47 of 47', note: 'Started but never submitted' },
    { name: 'Recovery email sent', pct: 83, count: '39 of 47', note: 'Follow-up delivered' },
    { name: 'Contacted', pct: 51, count: '24 of 47', note: 'Your team reached out' },
    { name: 'Converted', pct: 11, count: '5 of 47', note: 'Became a client' },
  ]
  return (
    <div className="tv-frame" ref={ref}>
      <div className="tv-frame-title">Recovery Funnel</div>
      {steps.map((s, i) => (
        <div className="tv-drop" key={s.name}>
          <div className="tv-drop-head">
            <span className="tv-drop-name">{s.name}</span>
            <span className="tv-drop-pct">{s.pct}%</span>
          </div>
          <div className="tv-drop-track">
            <span className="tv-drop-bar" style={{ width: seen ? s.pct + '%' : '0%', transitionDelay: i * 110 + 'ms' }} />
          </div>
          <div className="tv-funnel-meta">
            <span>{s.count}</span><span>{s.note}</span>
          </div>
        </div>
      ))}
    </div>
  )
}

/* ─── Intent signals sent to ad platforms ───────────── */
export function IntentSignals() {
  const { ref, seen } = useInView<HTMLDivElement>()
  const rows = [
    { platform: 'Meta Conversions API', to: 47, note: 'Server-side Lead events' },
    { platform: 'Google Ads', to: 47, note: 'Offline conversion import' },
  ]
  return (
    <div className="tv-frame" ref={ref}>
      <div className="tv-frame-title">Intent Signals Sent</div>

      <div className="tv-sig-compare">
        <div className="tv-sig-side">
          <div className="tv-sig-side-label">Submitted the form</div>
          <div className="tv-sig-side-num tv-sig-dim"><Counter to={18} run={seen} /></div>
          <div className="tv-sig-side-note">What your ad platforms already knew</div>
        </div>
        <div className="tv-sig-plus">+</div>
        <div className="tv-sig-side">
          <div className="tv-sig-side-label">Started and left</div>
          <div className="tv-sig-side-num tv-sig-accent"><Counter to={47} run={seen} /></div>
          <div className="tv-sig-side-note">What they never saw until now</div>
        </div>
      </div>

      <div className="tv-sig-rows">
        {rows.map((r, i) => (
          <div className="tv-sig-row" key={r.platform} style={{ transitionDelay: i * 140 + 'ms', opacity: seen ? 1 : 0, transform: seen ? 'none' : 'translateY(6px)' }}>
            <span className="tv-sig-dot" />
            <span className="tv-sig-platform">{r.platform}</span>
            <span className="tv-sig-note">{r.note}</span>
            <span className="tv-sig-count"><Counter to={r.to} run={seen} /> sent</span>
          </div>
        ))}
      </div>

      <div className="tv-sig-foot">Hashed before they leave. Deduplicated against your existing pixel.</div>
    </div>
  )
}

/* ─── Reporting window + export ─────────────────────── */
export function ReportingWindow() {
  const { ref, seen } = useInView<HTMLDivElement>()
  const [active, setActive] = useState(2)
  const windows = ['7d', '14d', '30d', '90d', 'MTD']
  const data = [
    { leads: 12, rate: 61, delta: '+9%' },
    { leads: 24, rate: 58, delta: '+4%' },
    { leads: 47, rate: 62, delta: '+18%' },
    { leads: 138, rate: 60, delta: '+12%' },
    { leads: 31, rate: 63, delta: '+7%' },
  ]

  useEffect(() => {
    if (!seen) return
    const seq = [0, 1, 2]
    let i = 0
    const iv = setInterval(() => { i += 1; setActive(seq[i % seq.length]) }, 1800)
    return () => clearInterval(iv)
  }, [seen])

  const d = data[active]

  return (
    <div className="tv-frame" ref={ref}>
      <div className="tv-frame-title">Reporting Window</div>

      <div className="tv-rep-chips">
        {windows.map((w, i) => (
          <span key={w} className={'tv-rep-chip' + (i === active ? ' on' : '')}>{w}</span>
        ))}
      </div>

      <div className="tv-rep-stats">
        <div className="tv-rep-stat">
          <div className="tv-rep-num">{d.leads}</div>
          <div className="tv-rep-label">Leads captured</div>
        </div>
        <div className="tv-rep-stat">
          <div className="tv-rep-num">{d.rate}%</div>
          <div className="tv-rep-label">Avg completion</div>
        </div>
        <div className="tv-rep-stat">
          <div className="tv-rep-num tv-rep-delta">{d.delta}</div>
          <div className="tv-rep-label">vs prior period</div>
        </div>
      </div>

      <div className="tv-rep-export">
        <span className="tv-rep-export-label">Export</span>
        <span className="tv-rep-export-file">leads_{windows[active].toLowerCase()}.csv</span>
        <span className="tv-rep-export-cols">19 columns</span>
      </div>
    </div>
  )
}

/* ─── Agency console: one screen, whole book ────────── */
export function AgencyConsole() {
  const { ref, seen } = useInView<HTMLDivElement>()
  const clients = [
    { name: 'Preston Ridge Homes', captured: 47, signals: 44, waiting: 3 },
    { name: 'Whitmore Family Law', captured: 31, signals: 29, waiting: 0 },
    { name: 'Sterling Dental Group', captured: 22, signals: 20, waiting: 1 },
    { name: 'Bayview Aesthetics', captured: 18, signals: 16, waiting: 0 },
  ]
  const totalWaiting = clients.reduce((s, c) => s + c.waiting, 0)

  return (
    <div className="tv-frame" ref={ref}>
      <div className="tv-frame-title">Agency Console</div>

      <div className={'tv-ac-alert' + (seen ? ' in' : '')}>
        <span className="tv-ac-alert-dot" />
        <span><b>{totalWaiting} inquiries</b> across your book have not been contacted</span>
      </div>

      <div className="tv-ac-totals">
        <div className="tv-ac-total">
          <div className="tv-ac-total-num"><Counter to={118} run={seen} /></div>
          <div className="tv-ac-total-lbl">captured</div>
        </div>
        <div className="tv-ac-total">
          <div className="tv-ac-total-num"><Counter to={109} run={seen} /></div>
          <div className="tv-ac-total-lbl">signals sent</div>
        </div>
        <div className="tv-ac-total">
          <div className="tv-ac-total-num"><Counter to={4} run={seen} /></div>
          <div className="tv-ac-total-lbl">clients</div>
        </div>
      </div>

      <div className="tv-ac-rows">
        {clients.map((c, i) => (
          <div
            className={'tv-ac-row' + (c.waiting > 0 ? ' flag' : '')}
            key={c.name}
            style={{ opacity: seen ? 1 : 0, transform: seen ? 'none' : 'translateY(6px)', transitionDelay: i * 110 + 'ms' }}
          >
            <span className="tv-ac-dot" />
            <span className="tv-ac-name">{c.name}</span>
            <span className="tv-ac-stat">{c.captured}</span>
            <span className="tv-ac-stat">{c.signals}</span>
            <span className="tv-ac-wait">
              {c.waiting > 0 ? `${c.waiting} waiting` : 'None'}
            </span>
          </div>
        ))}
      </div>

      <div className="tv-ac-foot">Click any client to open their dashboard.</div>
    </div>
  )
}

/* ─── Channel attribution ───────────────────────────── */
export function ChannelAttribution() {
  const { ref, seen } = useInView<HTMLDivElement>()
  const rows = [
    { name: 'Paid Search', pct: 41, count: 19, tone: 'a' },
    { name: 'Organic Search', pct: 27, count: 13, tone: 'b' },
    { name: 'Paid Social', pct: 19, count: 9, tone: 'a' },
    { name: 'Direct', pct: 9, count: 4, tone: 'c' },
    { name: 'Referral', pct: 4, count: 2, tone: 'c' },
  ]
  return (
    <div className="tv-frame" ref={ref}>
      <div className="tv-frame-title">Where Inquiries Came From</div>

      {rows.map((r, i) => (
        <div className="tv-att-row" key={r.name}>
          <div className="tv-att-head">
            <span className="tv-att-name">{r.name}</span>
            <span className="tv-att-count">
              <Counter to={r.count} run={seen} /> inquiries
            </span>
          </div>
          <div className="tv-att-track">
            <span
              className={'tv-att-bar tv-att-' + r.tone}
              style={{ width: seen ? r.pct + '%' : '0%', transitionDelay: i * 110 + 'ms' }}
            />
          </div>
        </div>
      ))}

      <div className="tv-att-foot">
        Paid rows include people who started a form and never submitted, inquiries
        no campaign report you receive today accounts for.
      </div>
    </div>
  )
}

const windows8 = [
  'Last 7 days',
  'Last 14 days',
  'Last 30 days',
  'Last 90 days',
  'This month',
]
const channels8 = ['Google Ads', 'Meta', 'Organic', 'Referral', 'Direct']
const people8 = ['Sarah M.', 'Jordan L.', 'Alex R.']
const score8 = [96, 92, 87]
const value8 = [24000, 18000, 12000]
const sites8 = ['Uptown', 'Preston Hollow', 'Oak Lawn']
const dollars8 = (v: number) => '$' + v.toLocaleString('en-US')
function Number8({ n, money = false }: { n: number; money?: boolean }) {
  const [v, put] = useState(n)
  const current = useRef(n)
  useEffect(() => {
    const start = performance.now(),
      from = current.current
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      put(n)
      current.current = n
      return
    }
    let id = 0
    function step(t: number) {
      const q = Math.min(1, (t - start) / 750)
      current.current = Math.round(from + (n - from) * (1 - (1 - q) ** 4))
      put(current.current)
      if (q < 1) id = requestAnimationFrame(step)
    }
    id = requestAnimationFrame(step)
    return () => cancelAnimationFrame(id)
  }, [n])
  return <>{money ? dollars8(v) : v}</>
}
const reports8 = [
  [
    'Breakpoint',
    'Where do people stop?',
    'Compare how far visitors get on a phone and a computer. The biggest drop on mobile comes at the phone field. Try making it optional.',
  ],
  [
    'Timing',
    'When is the team needed?',
    'The busiest hour is 9 PM. Compare that peak with your response schedule before you increase the next campaign budget.',
  ],
  [
    'Intent',
    'Who needs a call first?',
    'See how much estimated pipeline sits in each intent band. A return visit and a nearly finished form can move an inquiry up the list.',
  ],
  [
    'Recovery',
    'Where does follow-up stall?',
    'Each mark represents one inquiry. Of the 24 people contacted, 5 became clients. The biggest drop came after the first conversation.',
  ],
  [
    'Leak Map',
    'Where else do people leave?',
    'Compare unfinished forms, unanswered call attempts and booking exits. Call and booking activity can reveal friction even without a contact record.',
  ],
]
function Strip8({
  items,
  i,
  pick,
  label,
}: {
  items: string[]
  i: number
  pick: (n: number) => void
  label: string
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className="strip8"
      style={{ gridTemplateColumns: 'repeat(' + items.length + ',1fr)' }}
    >
      <i
        style={{
          width: 100 / items.length + '%',
          transform: 'translateX(' + 100 * i + '%)',
        }}
      />
      {items.map((name, k) => (
        <button
          key={name}
          type="button"
          aria-pressed={k === i}
          onClick={() => pick(k)}
        >
          {name}
        </button>
      ))}
    </div>
  )
}
function Lines8({ n }: { n: number }) {
  const vals = Array.from(
    { length: 17 },
    (_, i) =>
      12 + 4 * i + Math.sin(1.3 * i + n) * 11 + Math.cos(0.9 * i - n) * 8,
  )
  function line(f: number) {
    return vals
      .map((v, i) => {
        const x = i * 42,
          y = 202 - v * f
        return i
          ? 'C' +
              (x - 23) +
              ' ' +
              (202 - vals[i - 1] * f) +
              ' ' +
              (x - 19) +
              ' ' +
              y +
              ' ' +
              x +
              ' ' +
              y
          : 'M0 ' + y
      })
      .join(' ')
  }
  return (
    <svg
      className="lines8"
      viewBox="0 0 680 224"
      role="img"
      aria-label="Sample activity illustration"
    >
      <defs>
        <linearGradient id="amber8" x1="0" y1="0" x2="0" y2="1">
          <stop stopColor="#ff7736" stopOpacity=".52" />
          <stop offset="1" stopColor="#ff6510" stopOpacity="0" />
        </linearGradient>
        <radialGradient id="pulse8">
          <stop stopColor="#fff" />
          <stop offset=".18" stopColor="#ffb573" />
          <stop offset="1" stopColor="#f64c02" stopOpacity="0" />
        </radialGradient>
      </defs>
      {[20, 65, 110, 155, 200].map((y) => (
        <path
          key={y}
          d={'M0 ' + y + 'H672'}
          stroke="#fff"
          opacity=".1"
          strokeDasharray="3 6"
        />
      ))}
      <g key={n} className="fade8">
        <path d={line(2.1) + ' L672 222H0Z'} fill="url(#amber8)" />
        {Array.from({ length: 18 }, (_, j) => (
          <path
            key={j}
            d={line(2.1 - j * 0.085)}
            stroke={j ? '#ff934f' : '#ffaf70'}
            strokeWidth={j ? 1 : 3}
            strokeOpacity={j ? 0.29 : 1}
            fill="none"
          />
        ))}
        {[0, 1, 2].map((j) => (
          <path
            key={j}
            d={line(2.1 - j * 0.425)}
            pathLength="100"
            strokeDasharray="5 95"
            stroke="#fff1d0"
            strokeLinecap="round"
            strokeWidth={j ? 1.4 : 3.5}
            fill="none"
            className="race8"
            style={{ animationDelay: -j * 1.6 + 's' }}
          />
        ))}
        <circle
          cx="672"
          cy={202 - vals[16] * 2.1}
          r="25"
          fill="url(#pulse8)"
          className="beacon8"
        />
        <circle cx="672" cy={202 - vals[16] * 2.1} r="5" fill="white" />
      </g>
    </svg>
  )
}
function useCycle9(n: number, delay: number) {
  const [frame, move] = useState({ i: 0 })
  useEffect(() => {
    const mode = matchMedia('(prefers-reduced-motion: reduce)')
    const timer = setInterval(() => {
      if (!mode.matches && !document.hidden)
        move((prev) => ({ i: (prev.i + 1) % n }))
    }, delay)
    return () => clearInterval(timer)
  }, [n, delay, frame])
  return [frame.i, (i: number) => move({ i })] as const
}
function ActionArrow({direction='right'}:{direction?:'right'|'down'|'out'|'reset'}){
  return <svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="white" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{display:'inline-block',verticalAlign:'middle',flexShrink:0}}>
    {direction==='reset' ? <path d="M4 10a8 8 0 1 1 2 8M4 4v6h6"/> : <path transform={'rotate(' + (direction==='down'?90:direction==='out'?-45:0) + ' 12 12)'} d="M3 12h17m-7-7 7 7-7 7"/>}
  </svg>
}
function ReportArt9({
  mode,
  values,
  keys8,
}: {
  mode: number
  values: number[]
  keys8: string[]
}) {
  const tones = ['#ff7735', '#ffbc81', '#a29aa5', '#fbe6c7']
  const heights = values.map((v) => 231 - v * 1.59)
  const line = (offset: number) =>
    heights
      .map((y, i) =>
        i
          ? ' C' +
            (i * 138 - 36) +
            ' ' +
            (heights[i - 1] + offset) +
            ' ' +
            (i * 138 - 16) +
            ' ' +
            (y + offset) +
            ' ' +
            (i * 138 + 43) +
            ' ' +
            (y + offset)
          : 'M43 ' + (y + offset),
      )
      .join('')
  return (
    <svg
      className="graphic9"
      viewBox="0 0 500 300"
      role="img"
      aria-label={
        mode === 1
          ? 'Inquiry peak at 9 PM'
          : keys8
              .map(
                (k, i) =>
                  k + ' ' + values[i] + (mode === 2 || mode === 0 ? '%' : ''),
              )
              .join(', ')
      }
    >
      <defs>
        <linearGradient id="caramel9" x2="0" y2="1">
          <stop stopColor="#ffe4bc" />
          <stop offset=".21" stopColor="#ff964e" />
          <stop offset="1" stopColor="#e23e04" stopOpacity=".19" />
        </linearGradient>
        <linearGradient id="recoveryAmber" x2="0" y2="1"><stop stopColor="#ffc082"/><stop offset="1" stopColor="#ff6828"/></linearGradient>
        <radialGradient id="pool9">
          <stop stopColor="#ff782d" stopOpacity=".42" />
          <stop offset="1" stopColor="#fb5104" stopOpacity="0" />
        </radialGradient>
      </defs>
      {mode === 0 ? (
        <g>
          {[72, 125, 178, 231].map((y) => (
            <path
              key={y}
              d={'M18 ' + y + 'H480'}
              stroke="#ffffff22"
              strokeDasharray="3 7"
            />
          ))}
          {Array.from({ length: 19 }, (_, i) => (
            <path
              key={i}
              d={line(i * 2.7)}
              fill="none"
              stroke={i ? '#ff843f' : '#ffb477'}
              strokeWidth={i ? 1 : 3}
              opacity={i ? 0.56 - i * 0.028 : 1}
            />
          ))}
          <path
            d={line(0)}
            strokeWidth="4"
            pathLength="100"
            stroke="#fff4df"
            fill="none"
            className="runner9"
          />
          {values.map((v, i) => (
            <g key={i} transform={'translate(' + (i * 138 + 43) + ' 0)'}>
              <path
                d={'M0 ' + heights[i] + 'V237'}
                stroke="#ff915970"
                strokeDasharray="3 4"
              />
              <circle
                cy={heights[i]}
                r="23"
                fill="url(#pool9)"
                className="breath9"
              />
              <circle
                cy={heights[i]}
                r="6"
                stroke="#ff863e"
                strokeWidth="3"
                fill="white"
              />
              <text y={heights[i] - 24} textAnchor="middle" fontSize="27">
                {v}%
              </text>
              <text y="271" textAnchor="middle" fontSize="19" fill="#c8c7cd">
                {keys8[i]}
              </text>
            </g>
          ))}
        </g>
      ) : mode === 1 ? (
        <g>
          <ellipse cx="420" cy="143" rx="109" ry="137" fill="url(#pool9)" />
          {values.map((v, i) => (
            <g key={i} transform={'translate(' + (14 + 19.9 * i) + ' 236)'}>
              <rect
                className="tower9"
                style={{ animationDelay: i * 0.045 + 's' }}
                width="13"
                y={-v * 1.72}
                height={v * 1.72}
                rx="4"
                fill={i >= 8 && i < 18 ? '#726e74' : 'url(#caramel9)'}
              />
              <circle
                cy={-v * 1.72}
                cx="6.5"
                r="3"
                fill={i === 21 ? 'white' : '#ffe1c2'}
              />
            </g>
          ))}
          <text x="437" y="41" fontSize="26" textAnchor="middle" fill="#ffbe83">
            9 PM
          </text>
          {['12 AM', '6 AM', 'Noon', '6 PM'].map((s, i) => (
            <text key={s} x={12 + i * 119} y="271" fontSize="20" fill="#c9c6cd">
              {s}
            </text>
          ))}
        </g>
      ) : mode === 2 ? (
        <g>
          <g transform="translate(144 148)">
            <circle r="141" fill="url(#pool9)" />
            {[0, 1, 2].map((i) => (
              <g key={i} transform="rotate(-90)">
                <circle
                  r={111 - i * 22}
                  fill="none"
                  stroke="#ffffff16"
                  strokeWidth="12"
                />
                <circle
                  className="arc9"
                  style={{ animationDelay: i * 0.14 + 's' }}
                  r={111 - i * 22}
                  stroke={tones[i]}
                  strokeWidth="12"
                  pathLength="100"
                  strokeDasharray={values[i] + ' 100'}
                  fill="none"
                  strokeLinecap="round"
                />
              </g>
            ))}
            <circle
              className="spin9"
              r="130"
              stroke="#ffa160"
              pathLength="100"
              strokeDasharray=".15 1.85"
              strokeWidth="4"
              fill="none"
            />
            <text y="2" fontSize="34" textAnchor="middle">
              64%
            </text>
            <text y="27" fontSize="17" textAnchor="middle" fill="#ffd8ba">
              Hot
            </text>
          </g>
          {values.map((v, i) => (
            <g key={i} transform={'translate(312 ' + (92 + i * 62) + ')'}>
              <circle r="6" fill={tones[i]} />
              <text x="17" y="7" fontSize="21">
                {keys8[i]}
              </text>
              <text
                x="175"
                y="8"
                textAnchor="end"
                fontSize="24"
                fill={tones[i]}
              >
                {v}%
              </text>
            </g>
          ))}
        </g>
      ) : mode === 3 ? (
        <g className="recoverySteps">
          {values.map((v, i) => {
            const prior = i ? values[i - 1] : values[0]
            const gap = prior - v
            return (
              <g key={keys8[i]} transform={'translate(8 ' + (i * 75 + 3) + ')'}>
                <text x="0" y="24" fontSize="21">{keys8[i]}</text>
                {gap > 0 && (
                  <text x="410" y="23" fill="#cfb9ab" textAnchor="end" fontSize="17">
                    {gap} fewer
                  </text>
                )}
                <text x="482" y="25" textAnchor="end" fontSize="27" fontWeight="650" fill="#ffaa70">{v}</text>
                {Array.from({length: values[0]}, (_, j) => (
                  <g key={j} transform={'translate(' + (484 * j / values[0]) + ' 37)'}>
                    <rect width="7.7" height="21" rx="3" fill="#ffffff12"/>
                    {j < prior && <rect className={j < v ? 'stepLit' : 'stepLost'}
                      style={{animationDelay:(i * 420 + j * 10) + 'ms'}}
                      width="7.7" height="21" rx="3"
                      fill={j < v ? 'url(#recoveryAmber)' : '#f98d532e'}/>}
                  </g>
                ))}
              </g>
            )
          })}
        </g>
      ) : (
        <g>
          {values.map((v, i) => (
            <g key={i}>
              {Array.from({ length: 11 }, (_, j) => {
                const d =
                  'M68 ' +
                  (134 + j * 3) +
                  ' C173 ' +
                  (135 + j * 3) +
                  ' 146 ' +
                  (48 + i * 98 + j * 2) +
                  ' 274 ' +
                  (48 + i * 98 + j * 2)
                return (
                  <g key={j}>
                    <path d={d} fill="none" stroke={tones[i]} opacity=".38" />
                    {j % 4 === 0 && (
                      <path
                        d={d}
                        pathLength="100"
                        className="runner9"
                        style={{ animationDelay: -j * 0.48 - i * 0.9 + 's' }}
                        stroke="#fff3d7"
                        strokeWidth="2"
                        fill="none"
                      />
                    )}
                  </g>
                )
              })}
              <text x="291" y={57 + i * 98} fontSize="20">
                {keys8[i]}
              </text>
              <text
                x="486"
                y={58 + i * 98}
                fontSize="27"
                fill={tones[i]}
                textAnchor="end"
              >
                {v}
              </text>
            </g>
          ))}
          <circle cx="62" cy="150" r="59" fill="url(#pool9)" />
          <circle cx="62" cy="150" r="38" fill="#241813" stroke="#ff8844" />
          <path
            d="M45 150h34M62 133v34"
            stroke="#ff9856"
            strokeWidth="7"
            strokeLinecap="round"
          />
        </g>
      )}
    </svg>
  )
}

export default function GuidedDashboard() {
  const [period, select] = useState(2),
    [metric, pick] = useState(1),
    [done, mark] = useState<number[]>([]),
    [device, swap] = useState(0),
    [office, location8] = useState(0)
  const [report, choose] = useCycle9(5, 7400)
  const [channel, source] = useCycle9(5, 5300)
  const [focus9] = useCycle9(3, 4600)
  const active9 =
    [focus9, (focus9 + 1) % 3, (focus9 + 2) % 3].find(
      (n) => !done.includes(n),
    ) ?? -1
  const [auto, tick] = useState(0)
  const root8 = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const media = matchMedia('(prefers-reduced-motion: reduce)')
    const timer = setInterval(() => {
      if (document.hidden || media.matches) return
      tick((n) => (n + 1) % 3)
    }, 4200)
    return () => clearInterval(timer)
  }, [])
  const count = [12, 23, 47, 135, 32][period],
    converted = [1, 2, 5, 17, 4][period]
  const saleAmount = 8000, openEstimate = 2200
  const sales = converted * saleAmount,
    risk = (count - converted) * openEstimate
  const metrics = [
    [
      'Live Visitors',
      '3',
      'See the page, traffic source and intent of each person browsing right now.',
    ],
    [
      'Leads Captured',
      String(count),
      'Visitors who shared contact details and left before submitting.',
    ],
    [
      'Completion Rate',
      [51, 56, 58, 62, 55][period] + '%',
      'See how much of a form people fill out before they leave.',
    ],
    [
      'Avg. Time on Form',
      ['1:51', '2:03', '2:14', '2:22', '2:09'][period],
      'Long visits can flag a question that takes too much work to answer.',
    ],
    [
      'Peak Inquiry Hour',
      '9 PM',
      'Plan coverage around the hour when inquiries are most frequent.',
    ],
    [
      'Pipeline at Risk',
      dollars8(risk),
      'Estimated opportunity value of unresolved inquiries in this sample.',
    ],
    [
      'Recorded Sales',
      dollars8(sales),
      'Sale amounts entered for converted inquiries. Payments are tracked separately.',
    ],
    [
      'Recovery Rate',
      Math.round((100 * converted) / count) + '%',
      'Converted inquiries divided by total captured inquiries.',
    ],
    [
      'After Hours',
      [67, 70, 72, 73, 69][period] + '%',
      'Inquiries arriving before 8 AM or after 6 PM.',
    ],
    [
      'On Mobile',
      [67, 65, 68, 70, 69][period] + '%',
      'The share of captured inquiries that came from phones.',
    ],
  ]
  const total = value8.reduce(
    (sum, v, i) => sum + (done.includes(i) ? 0 : v),
    0,
  )
  const data = [
    device ? [100, 96, 84, 79] : [100, 92, 51, 44],
    [
      4, 7, 6, 3, 3, 5, 7, 14, 24, 36, 42, 37, 34, 39, 44, 48, 53, 65, 72, 80,
      87, 100, 71, 26,
    ],
    [64, 25, 11],
    [47, 39, 24, 5],
    [47, 29, 12],
  ][report]
  const keys = [
    ['Name', 'Email', 'Phone', 'Message'],
    [],
    ['Hot', 'Warm', 'Cool'],
    ['Captured', 'Emailed', 'Contacted', 'Converted'],
    ['Form exits', 'Call attempts', 'Booking exits'],
  ][report]
  const chan = [21, 13, 7, 4, 2],
    wins = [2, 1, 1, 1, 0],
    sent = [16, 11, 5, 3, 1]
  function download() {
    const rows = Array.from({ length: count }, (_, i) => {
      const sold = period === 2 ? [0, 1, 21, 34, 41].includes(i) : i < converted
      return [
        i + 1,
        channels8[period === 2 ? (i < 21 ? 0 : i < 34 ? 1 : i < 41 ? 2 : i < 45 ? 3 : 4) : i % 5],
        i < Math.round(count * [0.67, 0.65, 0.68, 0.7, 0.69][period]) ? 'Mobile' : 'Desktop',
        Math.round(35 + ((i * 23) % 64)),
        sold ? 'Converted' : 'Open',
        sold ? saleAmount : 0,
        sold ? 0 : openEstimate,
      ].join(',')
    })
    const url = URL.createObjectURL(
      new Blob(
        [
          ['Sample ID,Source,Device,Intent,Status,Recorded sales USD,Estimated pipeline USD', ...rows].join(
            '\r\n',
          ),
        ],
        { type: 'text/csv' },
      ),
    )
    const a = document.createElement('a')
    a.href = url
    a.download = 'recapture-sample-' + period + '.csv'
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  return (
    <div className="r5 tour8" ref={root8}>
      <section className="opening8 r5-wrap">
        <div>
          <p className="r5-k">Dashboard tour</p>
          <h1>
            Who needs a call <span>right now?</span>
          </h1>
          <p>
            See who left a form unfinished, which ad brought them in, and how
            much business your team recovered.
          </p>
          <a
            className="r5-btn"
            href="#overview8"
            onClick={(e) => {
              e.preventDefault()
              document.getElementById('overview8')?.scrollIntoView({
                behavior: matchMedia('(prefers-reduced-motion: reduce)').matches
                  ? 'instant'
                  : 'smooth',
              })
            }}
          >
            Explore the dashboard <span aria-hidden="true"><ActionArrow direction="down"/></span>
          </a>
          <a className="demo8" href="/demo">
            Try the live demo <ActionArrow direction="out"/>
          </a>
        </div>
        <div className="device8">
          <div className="glass8">
            <div className="row8">
              <strong>
                <em>+</em> ReCapture
              </strong>
              <small>Sample · 30 days</small>
            </div>
            <div className="heroStats8">
              <div>
                <small>Leads captured</small>
                <b>47</b>
              </div>
              <div>
                <small>Recorded sales</small>
                <b>$40,000</b>
              </div>
            </div>
            <Lines8 n={0} />
            <div className="row8">
              <small>Inquiries</small>
              <small>3 awaiting contact</small>
            </div>
            {people8.map((p, i) => (
              <div className={'person8 ' + (auto === i ? 'lit8' : '')} key={p}>
                <b>{p}</b>
                <span>{channels8[i]}</span>
                <strong>{score8[i]} / 100</strong>
              </div>
            ))}
          </div>
        </div>
      </section>
      <section className="r5-part r5-wrap" id="overview8">
        <div className="heading8">
          <div>
            <p className="r5-k">01 / Overview</p>
            <h2>
              From first visit
              <br />
              <span>to recovered revenue.</span>
            </h2>
          </div>
          <p>
            Change the reporting window, then select a metric to see what it
            tells you. The visitor count always reflects the present.
          </p>
        </div>
        <div className="glass8 board8">
          <div className="row8">
            <strong>Sample dashboard</strong>
            <select
              aria-label="Reporting window"
              value={period}
              onChange={(e) => select(Number(e.target.value))}
            >
              {windows8.map((w, i) => (
                <option key={w} value={i}>
                  {w}
                </option>
              ))}
            </select>
          </div>
          <div className="metrics8">
            {metrics.map(([k, v], i) => (
              <button
                key={k}
                aria-pressed={i === metric}
                onClick={() => pick(i)}
              >
                <small>{k}</small>
                <strong>
                  {i === 1 || i === 5 || i === 6 ? (
                    <Number8
                      n={i === 1 ? count : i === 5 ? risk : sales}
                      money={i !== 1}
                    />
                  ) : (
                    v
                  )}
                </strong>
              </button>
            ))}
          </div>
          <div className="readout8">
            <div key={metric} className="fade8">
              <b>{metrics[metric][0]}</b>
              <p>{metrics[metric][2]}</p>
            </div>
            <button className="export8" onClick={download}>
              Export sample CSV <ActionArrow direction="down"/>
            </button>
          </div>
        </div>
        <p className="note8">
          Illustrative data throughout. The sample CSV includes seven fields. Your
          dashboard exports 19 columns using the filters you select.
        </p>
      </section>
      <section className="r5-wrap r5-part split8">
        <div>
          <p className="r5-k">02 / Needs attention</p>
          <h2>
            Three people.
            <br />
            <span>One call list.</span>
          </h2>
          <p>
            In this separate example, high-intent inquiries from the last 48 hours appear here until
            someone follows up. Mark a sample inquiry contacted to see the
            remaining value change.
          </p>
        </div>
        <div className="queue8">
          <div className="call9">
            <div className="orbit9">
              <svg viewBox="0 0 172 172" aria-hidden="true">
                <circle
                  cx="86"
                  cy="86"
                  r="75"
                  stroke="#ff9b61"
                  opacity=".62"
                  strokeDasharray="1 5"
                  strokeWidth="5"
                  fill="none"
                />
                <circle
                  cx="86"
                  cy="86"
                  r="64"
                  fill="none"
                  stroke="#ff8747"
                  strokeWidth="2"
                  strokeDasharray="65 30 9 298"
                  className="spin9"
                />
                <circle
                  cx="86"
                  cy="86"
                  r="53"
                  fill="#1c1513"
                  stroke="#844423"
                />
              </svg>
              <strong key={active9}>
                {active9 === -1
                  ? '✓'
                  : people8[active9]
                      .split(' ')
                      .map((x) => x[0])
                      .join('')}
              </strong>
            </div>
            <div className="dial9">
              <div key={active9} className="fade8">
                <small>
                  {active9 === -1
                    ? 'Queue clear'
                    : 'Sample follow-up · ' + channels8[active9]}
                </small>
                <b>{active9 === -1 ? 'All contacted' : people8[active9]}</b>
              </div>
              <div className="voice9" aria-hidden="true">
                {Array.from({ length: 45 }, (_, i) => (
                  <i
                    key={i}
                    style={{
                      height:
                        active9 === -1
                          ? '3px'
                          : 10 +
                            Math.abs(Math.sin(i * 0.23) * Math.cos(i * 0.45)) *
                              90 +
                            '%',
                      animationDelay: -i * 0.095 + 's',
                    }}
                  />
                ))}
              </div>
            </div>
          </div>

          <div className="row8">
            <div>
              <small>Awaiting contact</small>
              <h3 aria-live="polite">
                <Number8 n={total} money />
              </h3>
            </div>
            <button onClick={() => mark([])}>Reset example <ActionArrow direction="reset"/></button>
          </div>
          {people8.map((p, i) => (
            <div
              key={p}
              className={
                'task8 ' +
                (done.includes(i) ? 'worked8' : i === active9 ? 'active9' : '')
              }
            >
              <div>
                <b>{p}</b>
                <small>
                  {channels8[i]} · {['12 min', '38 min', '2 hr'][i]}
                </small>
              </div>
              <b>{dollars8(value8[i])}</b>
              <button
                aria-label={
                  (done.includes(i)
                    ? 'Undo contact for '
                    : 'Mark contacted for ') + p
                }
                onClick={() =>
                  mark(
                    done.includes(i)
                      ? done.filter((x) => x !== i)
                      : [...done, i],
                  )
                }
              >
                {done.includes(i) ? '✓ Undo' : 'Contacted'}
              </button>
            </div>
          ))}
        </div>
      </section>
      <section className="r5-wrap r5-part">
        <p className="r5-k">03 / Reports</p>
        <h2>
          Find the point <span>people leave.</span>
        </h2>
        <div className="glass8 board8">
          <Strip8
            items={reports8.map((r) => r[0])}
            label="Report"
            i={report}
            pick={choose}
          />
          <style>{`.call9{display:flex;align-items:center;gap:5%;padding:0 0 27px;margin-bottom:25px;border-bottom:1px solid #ffffff20;background:radial-gradient(ellipse at 16% 43%,#ff671523,transparent 50%)}
.orbit9{display:grid;width:31%;position:relative;place-items:center}
.orbit9 svg,.orbit9 strong{grid-area:1/1}
.orbit9 svg{width:100%}
.orbit9 strong{font-size:clamp(23px,2.5vw,34px);font-weight:525;letter-spacing:-.05em;animation:r5-rise .6s both}
.spin9{transform-box:fill-box;transform-origin:center;animation:rings9 10s linear infinite}
@keyframes rings9{to{transform:rotate(360deg)}}
.dial9{width:61%}
.dial9 b{display:block;font-size:clamp(23px,2.5vw,36px);font-weight:555;letter-spacing:-.045em;margin:6px 0 13px}
.voice9{display:flex;align-items:center;gap:1%;height:46px}
.voice9 i{display:block;width:1.2%;background:linear-gradient(#ffb472,#ff5e21);border-radius:2px;animation:voice9 1.45s ease-in-out infinite;box-shadow:0 0 10px #f6551326}
@keyframes voice9{0%,100%{transform:scaleY(.28)}35%{transform:scaleY(1)}65%{transform:scaleY(.46)}78%{transform:scaleY(.83)}}
.tour8 .task8{position:relative;transition:background .6s,color .6s;padding-inline:10px}
.task8.active9{background:linear-gradient(90deg,#ff732023,transparent);color:#ffb17b}
.task8.active9:before{content:'';position:absolute;inset:0 auto 0 0;width:2px;background:#ff883f;animation:r5-rise .48s both}
.tour8 .chartDeck8{position:relative;min-height:0!important;aspect-ratio:5/3;width:100%}
.chartDeck8>div{position:absolute;inset:0;animation:art9 .64s cubic-bezier(.24,.82,.2,1) both}
@media(prefers-reduced-motion:no-preference){.recoverySteps .stepLit,.recoverySteps .stepLost{transform-box:fill-box;transform-origin:center bottom;animation:rcFollow .45s cubic-bezier(.22,.8,.22,1) backwards}.recoverySteps .stepLost{animation-name:rcFadeStep}}
@keyframes rcFollow{from{opacity:0;transform:scaleY(.08)}to{opacity:1;transform:scaleY(1)}}
@keyframes rcFadeStep{0%{opacity:0}30%{fill:#ffb479}100%{fill:#f98d532e}}
.graphic9{display:block;width:100%;height:100%;overflow:visible;fill:#fff;font-weight:545;letter-spacing:-.025em}
.runner9{stroke-dasharray:5 95;animation:run9 4.4s linear infinite}
@keyframes run9{to{stroke-dashoffset:-100}}
@keyframes art9{from{opacity:0;transform:translateY(7px) scale(.98)}}
.tower9{transform-origin:center bottom;transform-box:fill-box;animation:grow9 .82s cubic-bezier(.24,.84,.2,1) backwards,shine9 3.2s ease-in-out infinite}
@keyframes grow9{from{transform:scaleY(.05)}}
@keyframes shine9{50%{opacity:.58}}
.breath9{animation:shine9 2s infinite}
.arc9{animation:arc9 1.4s cubic-bezier(.23,.9,.27,1) backwards}
@keyframes arc9{from{stroke-dasharray:0 100}}
.float9{animation:float9 3.6s ease-in-out infinite alternate}
@keyframes float9{from{transform:translateY(-5px)}to{transform:translateY(4px)}}
.tour8 .switch9{margin-top:54px}
.journey9{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));position:relative;margin:52px 0 40px;isolation:isolate}
.journey9>svg{position:absolute;left:0;top:0;width:100%;height:130px;overflow:visible;z-index:-1}
.silk9{transform-origin:center;animation:silk9 4.9s ease-in-out infinite alternate}
@keyframes silk9{from{transform:scaleY(.58)}to{transform:scaleY(1.72)}}
.node9{text-align:center}
.coin9{display:grid;place-items:center;width:82px;height:82px;margin:24px auto 44px;border:1px solid #ffad7f73;border-radius:23px;background:linear-gradient(145deg,#513729,#181514 40%,#261610);box-shadow:inset 0 1px #fff5,0 0 38px #ff712933;color:#ff9559;animation:relay9 4.6s ease-in-out infinite}
.coin9 svg{width:46%;display:block}
@keyframes relay9{0%,42%,100%{transform:translateY(0)}18%{transform:translateY(-5px);box-shadow:inset 0 0 34px #ff823f77,0 0 48px #ff620568;border-color:#ffb57c;color:#fff}}
.amount9 b{font-weight:600;font-size:clamp(34px,4vw,58px);letter-spacing:-.06em;display:block;margin-top:4px;font-variant-numeric:tabular-nums}
.node9:last-child b{color:#ff904c}
.flow9 .note8{text-align:center}
@media(max-width:960px){.chartDeck8{max-width:530px;margin:auto}.tour8 .report8{gap:28px}.orbit9{max-width:155px}.tour8 .chartDeck8{margin-top:15px}}
@media(max-width:650px){
.call9{gap:3%}.dial9{width:66%}.voice9{height:34px}
.tour8 .switch9{margin-top:30px}.switch9 button{min-height:59px}
.journey9{margin:32px 0;display:flex;flex-direction:column;gap:0}
.journey9>svg{transform:rotate(90deg);width:360px;height:90px;left:-135px;top:135px}
.node9{height:90px;display:grid;grid-template-columns:90px 1fr;align-items:center;text-align:left}
.coin9{height:54px;width:54px;border-radius:15px;margin:auto}
.amount9{display:flex;align-items:center;justify-content:space-between;margin-left:10px;gap:5px}
.amount9 b{font-size:clamp(22px,6.6vw,32px)}
.tour8 .amount9 small{font-size:14px}
.tour8 .task8{padding-inline:5px}
}

.tour8 .report8{grid-template-columns:repeat(2,minmax(0,1fr));align-items:center}
.tour8 .copyDeck8{display:grid;min-width:0}
.tour8 .copyDeck8>div{grid-area:1/1;align-self:center;min-width:0;transition:opacity .32s ease,transform .46s cubic-bezier(.22,.8,.22,1),visibility .32s}
.tour8 .copyDeck8>div[aria-hidden=true]{visibility:hidden;pointer-events:none;opacity:0;transform:translateY(-6px)}
.tour8 .copyDeck8>div[aria-hidden=false]{visibility:visible;opacity:1;transform:translateY(0);transition-delay:.18s}
.tour8 .chartDeck8{display:grid;align-items:center;min-width:0;min-height:300px}
.tour8 .report8 .bar8{margin:18px 0}
@media(max-width:960px){.tour8 .report8{grid-template-columns:minmax(0,1fr);row-gap:15px}.tour8 .chartDeck8{min-height:272px}.tour8 .report8 .bar8{margin:15px 0}}
@media(prefers-reduced-motion:reduce){.tour8 .copyDeck8>div{transition:none}}
`}</style>
          <div className="split8 report8">
            <div className="copyDeck8">
              {reports8.map(([name, title, desc], r) => (
                <div key={name} aria-hidden={r !== report}>
                  <small>Sample · 30 days</small>
                  <h3>{title}</h3>
                  <p>{desc}</p>
                  {r === 0 && (
                    <Strip8
                      label="Device"
                      items={['Mobile', 'Desktop']}
                      i={device}
                      pick={(v) => {
                        swap(v)
                        choose(0)
                      }}
                    />
                  )}
                </div>
              ))}
            </div>
            <div className="chartDeck8">
              <div key={'graphic-' + report + '-' + device}>
                <ReportArt9 mode={report} values={data} keys8={keys} />
              </div>
            </div>
          </div>
        </div>
      </section>
      <section className="r5-wrap r5-part flow9">
        <div className="heading8">
          <div>
            <p className="r5-k">04 / Attribution</p>
            <h2>
              Which channels
              <br />
              <span>brought business back?</span>
            </h2>
          </div>
          <p>
            Follow a channel from first inquiry to recorded sale. Ad
            signals tell Google and Meta about intent. Only leads your team
            marks converted with a sale amount count toward recorded sales.
          </p>
        </div>
        <div className="switch9">
          <Strip8
            items={channels8}
            i={channel}
            label="Acquisition channel"
            pick={source}
          />
        </div>
        <div className="journey9">
          <svg
            viewBox="0 0 1200 280"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="thread9">
                <stop stopColor="#ff601a" stopOpacity=".08" />
                <stop offset=".17" stopColor="#ff803d" />
                <stop offset=".5" stopColor="#ffbf81" />
                <stop offset=".87" stopColor="#ff7133" />
                <stop offset="1" stopColor="#ff7320" stopOpacity=".08" />
              </linearGradient>
            </defs>
            {Array.from({ length: 34 }, (_, j) => {
              const a = j - 16.5
              const d =
                'M-20 ' +
                (140 + a * 8) +
                ' Q80 140 150 140 C252 ' +
                (140 + a * 7) +
                ' 348 ' +
                (140 - a * 6) +
                ' 450 140 S660 ' +
                (140 + a * 7) +
                ' 750 140 S960 ' +
                (140 - a * 5) +
                ' 1050 140 Q1150 140 1220 ' +
                (140 + a * 7)
              return (
                <g
                  key={j}
                  className="silk9"
                  style={{ animationDelay: -j * 0.17 + 's' }}
                >
                  <path
                    d={d}
                    fill="none"
                    stroke="url(#thread9)"
                    strokeOpacity=".45"
                  />
                  {j % 5 === 0 && (
                    <path
                      d={d}
                      className="runner9"
                      pathLength="100"
                      strokeDasharray="4 96"
                      stroke="#ffdbac"
                      strokeWidth="2"
                      fill="none"
                      style={{ animationDelay: -j * 0.39 + 's' }}
                    />
                  )}
                </g>
              )
            })}
          </svg>
          {[
            chan[channel],
            sent[channel],
            wins[channel],
            wins[channel] * saleAmount,
          ].map((v, j) => (
            <div key={j} className="node9">
              <div className="coin9" style={{ animationDelay: j * 1.15 + 's' }}>
                <svg
                  viewBox="0 0 36 36"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path
                    d={
                      [
                        'M6 8h24v21H6z M6 10l12 10 12-10',
                        'M5 20v-4m6 10V10m7 21V5m7 20V11m6 10v-6',
                        'M6 18l8 8 16-17',
                        'M26 10q-2-3-8-3c-10 0-11 10 0 11s10 11 0 11q-6 0-9-4M18 3v30',
                      ][j]
                    }
                  />
                </svg>
              </div>
              <div className="amount9">
                <small>
                  {['Captured', 'Signals sent', 'Converted', 'Recorded sales'][j]}
                </small>
                <b>
                  <Number8 n={v} money={j === 3} />
                </b>
              </div>
            </div>
          ))}
        </div>
        <p className="note8">
          Sample · Last 30 days · {channels8[channel]} · Each converted inquiry
          is worth $8,000 in this example.
        </p>
      </section>
      <section className="r5-wrap r5-part split8">
        <div>
          <p className="r5-k">05 / Agency console</p>
          <h2>
            One view across <span>your accounts.</span>
          </h2>
          <p>
            Start with the whole book of business. Switch to any client to see
            who needs attention, how many inquiries came in and what the team
            recovered.
          </p>
        </div>
        <div className="glass8">
          <div className="row8">
            <strong>Sample clients</strong>
            <select
              aria-label="Sample client"
              value={office}
              onChange={(e) => location8(+e.target.value)}
            >
              {['All clients', ...sites8].map((x, i) => (
                <option value={i} key={x}>
                  {x}
                </option>
              ))}
            </select>
          </div>
          <div className="heroStats8">
            <div>
              <small>Leads captured</small>
              <b>
                <Number8 n={[127, 47, 54, 26][office]} />
              </b>
            </div>
            <div>
              <small>Recorded sales</small>
              <b>
                <Number8 n={[88000, 40000, 32000, 16000][office]} money />
              </b>
            </div>
          </div>
          <Lines8 n={office} />
          <div className="row8">
            <small>Awaiting contact</small>
            <strong>{[9, 3, 5, 1][office]} inquiries</strong>
          </div>
        </div>
      </section>
      <section className="r5-final">
        <p className="r5-k">Your dashboard</p>
        <h2>
          Those were sample leads.
          <br />
          <span>Who’s waiting on you?</span>
        </h2>
        <p>
          Connect your existing forms to see which inquiries your team could
          recover.
        </p>
        <a className="r5-btn" href="/signup?plan=pro">
          Start your 7-day free trial <ActionArrow/>
        </a>
        <a className="demo8" href="/form-audit">
          Run a free form audit
        </a>
      </section>
    </div>
  )
}
