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
    { label: 'Recovered Revenue', node: <Counter to={40} prefix="$" suffix="k" run={seen} />, green: true },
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
    { name: 'Recovery email sent', pct: 89, count: '42 of 47', note: 'Follow-up delivered' },
    { name: 'Contacted', pct: 34, count: '16 of 47', note: 'Your team reached out' },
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
        <span className="tv-rep-export-cols">16 columns</span>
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
    'Compare how far visitors get on a phone and a computer. Here, asking for a phone number costs more mobile visitors than any other field. Try making it optional.',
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
    'Trace inquiries from capture to conversion. A wide gap before contact points to a different problem than a drop after the first conversation.',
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
export default function GuidedDashboard() {
  const [period, select] = useState(2),
    [metric, pick] = useState(1),
    [done, mark] = useState<number[]>([]),
    [report, choose] = useState(0),
    [device, swap] = useState(0),
    [channel, source] = useState(0),
    [office, location8] = useState(0)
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
  const cash = converted * 8000,
    risk = (count - converted) * 2200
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
      'Recovered Revenue',
      dollars8(cash),
      'Value of captured leads marked converted by your team.',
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
    const rows = Array.from({ length: count }, (_, i) =>
      [
        i + 1,
        channels8[
          period === 2
            ? i < 21
              ? 0
              : i < 34
                ? 1
                : i < 41
                  ? 2
                  : i < 45
                    ? 3
                    : 4
            : i % 5
        ],
        i < Math.round(count * [0.67, 0.65, 0.68, 0.7, 0.69][period])
          ? 'Mobile'
          : 'Desktop',
        Math.round(35 + ((i * 23) % 64)),
        (period === 2 ? [0, 1, 21, 34, 41].includes(i) : i < converted)
          ? 'Converted'
          : 'Open',
        (period === 2 ? [0, 1, 21, 34, 41].includes(i) : i < converted)
          ? 8000
          : 2200,
      ].join(','),
    )
    const url = URL.createObjectURL(
      new Blob(
        [
          ['Sample ID,Source,Device,Intent,Status,Value USD', ...rows].join(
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
            Explore the dashboard <span aria-hidden="true">↓</span>
          </a>
          <a className="demo8" href="/demo">
            Try the live demo ↗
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
                <small>Recovered</small>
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
                      n={i === 1 ? count : i === 5 ? risk : cash}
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
              Export sample CSV ↓
            </button>
          </div>
        </div>
        <p className="note8">
          Illustrative data throughout. The sample CSV includes six fields. Your
          dashboard exports 16 columns using the filters you select.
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
            High-intent inquiries from the last 48 hours appear here until
            someone follows up. Mark a sample inquiry contacted to see the
            remaining value change.
          </p>
        </div>
        <div className="queue8">
          <div className="row8">
            <div>
              <small>Awaiting contact</small>
              <h3 aria-live="polite">
                <Number8 n={total} money />
              </h3>
            </div>
            <button onClick={() => mark([])}>Reset example ↺</button>
          </div>
          {people8.map((p, i) => (
            <div
              key={p}
              className={'task8 ' + (done.includes(i) ? 'worked8' : '')}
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
          {done.length === 3 && (
            <p className="fade8" role="status">
              Everyone on this list has been contacted.
            </p>
          )}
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
          <style>{`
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
                      pick={swap}
                    />
                  )}
                </div>
              ))}
            </div>
            <div className="chartDeck8">
              <div className="fade8" key={'chart-' + report}>
                {report === 1 ? (
                  <div>
                    <div
                      className="hours8"
                      aria-label="Hourly inquiry volume peaks at 9 PM"
                    >
                      {data.map((v, i) => (
                        <i
                          key={i}
                          style={{
                            height: v + '%',
                            animationDelay: i * 0.046 + 's',
                            background:
                              i === 21
                                ? '#ff975e'
                                : i >= 8 && i < 18
                                  ? '#636369'
                                  : '#bf5529',
                          }}
                        />
                      ))}
                    </div>
                    <div className="row8">
                      <small>12 AM</small>
                      <small>12 PM</small>
                      <small>9 PM</small>
                    </div>
                  </div>
                ) : (
                  <div>
                    {data.map((v, i) => (
                      <div className="bar8" key={i}>
                        <div className="row8">
                          <span>{keys[i]}</span>
                          <b>
                            {v}
                            {report === 0 || report === 2 ? '%' : ''}
                          </b>
                        </div>
                        <div>
                          <i
                            style={{
                              width:
                                (v /
                                  (report === 0 || report === 2
                                    ? 100
                                    : Math.max(...data))) *
                                  100 +
                                '%',
                              animationDelay: i * 0.09 + 's',
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>{' '}
      </section>
      <section className="r5-wrap r5-part split8">
        <div>
          <p className="r5-k">04 / Attribution</p>
          <h2>
            Which ads brought <span>business back?</span>
          </h2>
          <p>
            Trace captured inquiries to a channel or campaign. See which leads
            converted and how many intent signals went back to Google and Meta.
          </p>
          <p>
            Signals reflect how far someone got and whether they came back. The
            dashboard separates those signals from confirmed conversions.
          </p>
        </div>
        <div className="attribution8">
          <small>Sample · 30 days</small>
          {channels8.map((c, i) => (
            <button
              key={c}
              aria-pressed={i === channel}
              onClick={() => source(i)}
            >
              <span>{c}</span>
              <i>
                <u style={{ width: (chan[i] / 21) * 100 + '%' }} />
              </i>
              <b>{chan[i]}</b>
            </button>
          ))}
          <div className="results8 fade8" key={channel}>
            {['Captured', 'Signals sent', 'Converted'].map((k, i) => (
              <div key={k}>
                <small>{k}</small>
                <strong>
                  {[chan[channel], sent[channel], wins[channel]][i]}
                </strong>
              </div>
            ))}
          </div>
        </div>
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
              <small>Recovered</small>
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
          Start your 7-day free trial →
        </a>
        <a className="demo8" href="/form-audit">
          Run a free form audit
        </a>
      </section>
    </div>
  )
}
