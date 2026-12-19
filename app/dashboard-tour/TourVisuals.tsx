'use client'
import { useAutoplay, useSectionPlayback } from '../components/useSectionPlayback'

import { useEffect, useRef, useState } from 'react'
import './tour-visuals.css'

function useInView<T extends HTMLElement>() {
  const ref = useRef<T | null>(null)
  const seen = useSectionPlayback(ref)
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
  const [active, setActive] = useState(0)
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
      const q = Math.max(0, Math.min(1, (t - start) / 750))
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
    'Of 47 captured inquiries, 24 reached a conversation and 5 became sales. Each bar shows the share of the original 47 that reached that step.',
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
const tourModes = ['Brief', 'Rankings', 'Alerts', 'Setup', 'Reports']
const tourCopy = [
  [
    'Start with the change.',
    'Compare logged payments for inquiries from the last 30 days with the previous 30. See which client moved the total and who needs a call.',
  ],
  [
    'See who gained ground.',
    'Rank clients by logged payments, dollar growth, inquiry volume or pending follow-up. Open a client to see the inquiries behind the numbers.',
  ],
  [
    'Know when a site goes quiet.',
    'The dashboard checks for visits while it’s open. Set a 24, 48 or 72-hour threshold and snooze individual alerts while you investigate.',
  ],
  [
    'Confirm the first visit.',
    'Invite a client to approve access. Share their installation instructions, then check for a visit on the right domain.',
  ],
  [
    'Put your name on the report.',
    'Eligible agencies can use their logo and colors on client reports. Break down payments by source, save a PDF or create a passcode-protected snapshot.',
  ],
]
const tourClients = [
  ['Aster Legal', 13200, -1800, 2],
  ['Summit Planning', 6300, 0, 1],
  ['Northgate Studio', 6250, 0, 2],
  ['Beacon Property', 4590, 4590, 1],
  ['Cedar Dental', 3460, 865, 1],
] as const
function ReportPicker({
  index,
  choose,
  opened,
}: {
  index: number
  choose: (i: number) => void
  opened: (open: boolean) => void
}) {
  const [open, set] = useState(false)
  const trigger = useRef<HTMLButtonElement>(null)
  const box = useRef<HTMLDivElement>(null)
  function display(value: boolean) {
    set(value)
    opened(value)
  }
  useEffect(() => {
    if (!open) return
    const outside = (e: PointerEvent) => {
      if (!box.current?.contains(e.target as Node)) {
        set(false)
        opened(false)
      }
    }
    document.addEventListener('pointerdown', outside)
    return () => document.removeEventListener('pointerdown', outside)
  }, [open, opened])
  function focus(i: number) {
    box.current
      ?.querySelectorAll<HTMLButtonElement>('[role="option"]')
      [(i + tourClients.length) % tourClients.length]?.focus()
  }
  return (
    <div
      ref={box}
      className="aqPicker"
      onBlur={(e) => {
        if (open && !e.currentTarget.contains(e.relatedTarget as Node | null)) display(false)
      }}
      onKeyDown={(e) => {
        if (e.key === 'Escape' && open) {
          e.preventDefault()
          display(false)
          trigger.current?.focus()
        }
        if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) return
        e.preventDefault()
        const current = Number((e.target as HTMLElement).dataset.index ?? index)
        const target =
          e.key === 'Home'
            ? 0
            : e.key === 'End'
              ? tourClients.length - 1
              : open
                ? current + (e.key === 'ArrowUp' ? -1 : 1)
                : index
        if (!open) display(true)
        requestAnimationFrame(() => focus(target))
      }}
    >
      <button
        type="button"
        ref={trigger}
        className="aqTrigger"
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-controls="aqClients"
        onClick={() => {
          display(!open)
          if (!open) requestAnimationFrame(() => focus(index))
        }}
      >
        <span>Client</span>
        <b>{tourClients[index][0]}</b>
        <svg width="18" height="18" viewBox="0 0 20 20" aria-hidden="true">
          <path
            d="m4 7 6 6 6-6"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>
      <div id="aqClients" role="listbox" aria-label="Sample client" hidden={!open}>
        {tourClients.map(([name], i) => (
          <button
            type="button"
            role="option"
            tabIndex={i === index ? 0 : -1}
            aria-selected={i === index}
            data-index={i}
            key={name}
            onClick={() => {
              choose(i)
              display(false)
              trigger.current?.focus()
            }}
          >
            {name}
            {i === index && (
              <svg width="18" height="18" viewBox="0 0 20 20" aria-hidden="true">
                <path d="m3 10 5 5 9-10" fill="none" stroke="currentColor" strokeWidth="2" />
              </svg>
            )}
          </button>
        ))}
      </div>
    </div>
  )
}

function AgencyPreview() {
  const ref = useRef<HTMLDivElement>(null)
  const playing = useAutoplay(ref)
  const [choosing, setChoosing] = useState(false)
  const [mode, setMode] = useState(0)
  const [cycle, restart] = useState(0)
  const [sort, chooseSort] = useState(0)
  const [client, setClient] = useState(0)
  useEffect(() => {
    if (!playing || choosing) return
    const timer = setTimeout(
      () => {
        setMode((i) => (i + 1) % tourModes.length)
        chooseSort(0)
      },
      cycle ? 8500 : 6100,
    )
    return () => clearTimeout(timer)
  }, [mode, cycle, playing, choosing])
  const dollars = (n: number) => '$' + n.toLocaleString('en-US')
  const selected = tourClients[client]
  const scores = tourClients
    .map(([name, paid, change, waiting]) => ({ name, score: [paid, change, waiting][sort] }))
    .sort((a, b) => b.score - a.score)
  const sampleTotal = tourClients.reduce((v, r) => v + r[1], 0)
  const sampleChange = tourClients.reduce((v, r) => v + r[2], 0)
  return (
    <section id="agency-tour" className="r5-wrap r5-part split8">
      <div className="aqIntro">
        <p className="r5-k">05 / Agency console</p>
        <h2>
          One portfolio.
          <br />
          <span>Where to focus next.</span>
        </h2>
        <p>Compare client performance, check tracking and share results from one agency dashboard.</p>
      </div>
      <div ref={ref} className="aqView" data-playing={playing}>
        <div className="aqTabs" role="group" aria-label="Agency feature">
          {tourModes.map((m, i) => (
            <button
              key={m}
              aria-pressed={mode === i}
              onClick={() => {
                setChoosing(false)
                setMode(i)
                restart((n) => n + 1)
              }}
            >
              {m}
            </button>
          ))}
        </div>
        <div className="aqScene" key={mode}>
          <div className="aqTop">
            <span>Sample portfolio</span>
            <span>0{mode + 1} / 05</span>
          </div>
          {mode === 0 ? (
            <>
              <div className="aqBig">{dollars(sampleTotal)}</div>
              <div className="aqSub">Logged payments · 30 days</div>
              <div className="aqLine">
                <span>Previous 30 days</span>
                <b>{dollars(sampleTotal - sampleChange)}</b>
              </div>
              <div className="aqLine">
                <span>Net change</span>
                <b>+{dollars(sampleChange)}</b>
              </div>
              <div className="aqLine">
                <span>Largest gain · Beacon Property</span>
                <b>+$4,590</b>
              </div>
            </>
          ) : mode === 1 ? (
            <>
              <div className="aqMetrics" role="group" aria-label="Sample ranking metric">
                {['Payments', 'Growth', 'Follow-up'].map((m, i) => (
                  <button
                    key={m}
                    type="button"
                    aria-pressed={sort === i}
                    onClick={() => {
                      chooseSort(i)
                      restart((n) => n + 1)
                    }}
                  >
                    {m}
                  </button>
                ))}
              </div>
              {scores.map(({ name, score }, i) => (
                <div className="aqRank" key={sort + name}>
                  <div>
                    <span>{name}</span>
                    <b>
                      {sort === 2
                        ? score
                        : (score < 0 ? '−' : sort === 1 && score > 0 ? '+' : '') + dollars(Math.abs(score))}
                    </b>
                  </div>
                  <i
                    style={{
                      width: (Math.abs(score) / scores[0].score) * 100 + '%',
                      animationDelay: i * 65 + 'ms',
                      backgroundColor: score < 0 ? '#ffa3ae' : undefined,
                    }}
                  />
                </div>
              ))}
            </>
          ) : mode === 2 ? (
            <>
              <svg className="aqWave" viewBox="0 0 300 66" fill="none" aria-hidden="true">
                <path
                  stroke="#ff854f"
                  strokeWidth="2"
                  d="M0 37H56L64 26L73 45L85 6L96 58L105 37H175L183 26L192 45L204 6L215 58L224 37H300"
                />
              </svg>
              <div className="aqLine">
                <span>Aster Legal</span>
                <b>Quiet for 34h</b>
              </div>
              <div className="aqLine">
                <span>Cedar Dental</span>
                <b>Key needed</b>
              </div>
              <div className="aqLine">
                <span>Northgate Studio</span>
                <b>Visit in 24h</b>
              </div>
            </>
          ) : mode === 3 ? (
            <>
              <div className="aqTitle">Northgate Studio</div>
              {['Access approved', 'Script published', 'Visit detected'].map((m, i) => (
                <div className="aqLine aqStep" style={{ animationDelay: i * 450 + 'ms' }} key={m}>
                  <span>
                    0{i + 1} &nbsp; {m}
                  </span>
                  <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
                    <path d="m4 12 5 5L20 6" fill="none" stroke="currentColor" strokeWidth="2" />
                  </svg>
                </div>
              ))}
            </>
          ) : (
            <>
              <ReportPicker
                index={client}
                opened={setChoosing}
                choose={(i) => {
                  setClient(i)
                  restart((n) => n + 1)
                }}
              />
              <div className="aqSheet" key={client}>
                <strong>AC Performance Marketing</strong>
                <div className="aqTitle">{selected[0]}</div>
                <div className="aqLine">
                  <span>Logged payments</span>
                  <b>{dollars(selected[1])}</b>
                </div>
                <div className="aqLine">
                  <span>Prior period</span>
                  <b>{dollars(selected[1] - selected[2])}</b>
                </div>
              </div>
            </>
          )}
        </div>
        <div className="aqCaption">
          <strong>{tourCopy[mode][0]}</strong>
          <p>{tourCopy[mode][1]}</p>
        </div>
      </div>
      <style>{`
 #agency-tour{scroll-margin-top:150px}
 .aqView{border:1px solid #39393e;border-radius:22px;overflow:hidden;background:#101012;color:white;min-width:0;font-variant-numeric:tabular-nums}
 .aqTabs{display:grid;grid-template-columns:repeat(5,1fr);gap:3px}
 .aqTabs button{font:inherit;font-size:clamp(12px,1.15vw,14px);min-height:48px;cursor:pointer;color:#ccccd1;background:#18181b;border:0;border-bottom:2px solid #333339;padding:4px 2px;letter-spacing:-.02em}
 .aqTabs button[aria-pressed=true]{color:#ffab79;border-color:#ff753e;background:linear-gradient(#241d19,#412619)}
 .aqScene,.aqCaption{padding:22px clamp(16px,2vw,30px)}
 .aqScene{min-height:353px;background:radial-gradient(ellipse at 15% 0%,#482819,transparent 65%),#141416;animation:aqIn .35s ease-out}
 .aqTop,.aqLine,.aqRank div{display:flex;align-items:center;justify-content:space-between;gap:8px}
 .aqTop{font-size:11px;text-transform:uppercase;letter-spacing:.13em;color:#ffab79;margin-bottom:16px}
 .aqBig{font-size:clamp(38px,4vw,56px);font-weight:700;line-height:1.1;letter-spacing:-.06em}
 .aqSub{color:#ccc;font-size:14px;margin:4px 0 20px}
 .aqLine{border-top:1px solid #ffffff20;min-height:51px;font-size:14px}
 .aqLine b,.aqStep svg{color:#ffab79;white-space:nowrap}
 .aqRank{font-size:13px;padding:8px 0}
 .aqRank i{display:block;height:4px;background:#ff8248;margin-top:5px;transform-origin:left;animation:aqScale .55s both}
 .aqMetrics{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));border-block:1px solid #ffffff21;margin:0 0 6px}
 .aqMetrics button,.aqPicker button{box-sizing:border-box;appearance:none;background:transparent;color:#c9c9d0;font:inherit;font-size:14px;letter-spacing:-.015em;cursor:pointer;min-height:44px;margin:0;border:0;border-radius:0;padding:0}
 .aqMetrics button{font-size:clamp(12px,1.3vw,14px);font-weight:550;border-bottom:2px solid transparent}
 .aqMetrics button[aria-pressed=true]{border-color:#ff8248;background:linear-gradient(transparent,#ff762023);color:#ffb388}
 .aqPicker{position:relative;z-index:2}
 .aqPicker .aqTrigger,.aqPicker [role=option]{display:flex;align-items:center;justify-content:space-between;width:100%;gap:12px;text-align:left;padding:0 14px}
 .aqPicker .aqTrigger{background:linear-gradient(125deg,#262425,#19191c);border:1px solid #ffffff38;border-radius:10px;min-height:48px;color:#fff}
 .aqTrigger span{font-size:11px;letter-spacing:.1em;color:#ffab7a;text-transform:uppercase}
 .aqTrigger b{flex:1;font-weight:600}
 .aqPicker svg{flex-shrink:0;color:#ff935b;transition:transform .22s}
 .aqTrigger[aria-expanded=true] svg{transform:rotate(180deg)}
 #aqClients{position:absolute;inset:calc(100% + 5px) 0 auto;background:#19191c;box-shadow:0 12px 28px #0009;border:1px solid #514039;border-radius:10px;overflow:hidden}
 #aqClients[hidden]{display:none}
 #aqClients [aria-selected=true]{background:#3a251e;color:#ffb088}
 .aqPicker button:hover,.aqMetrics button:hover{background-color:#ffffff10;color:white}
 #agency-tour :is(.aqMetrics,.aqPicker,.aqTabs) button:focus-visible{outline:2px solid #ff935b;outline-offset:-3px}
 @media(max-width:370px){.aqPicker .aqTrigger{gap:8px;padding:0 10px;font-size:13px}}
.tour8 #overview8 select:where(:enabled,:disabled){appearance:none;-webkit-appearance:none;box-sizing:border-box;min-height:44px;cursor:pointer;color-scheme:dark;background-color:#19191c;background-image:linear-gradient(45deg,transparent 47%,#ff9862 49%,#ff9862 68%,transparent 70%),linear-gradient(135deg,transparent 47%,#ff9862 49%,#ff9862 68%,transparent 70%);background-repeat:no-repeat;background-position:right 20px center,right 14px center;background-size:7px 8px;padding-inline:13px 42px;border:1px solid #ffffff38;border-radius:9px}
.tour8 #overview8 select:focus-visible{outline:2px solid #ff9155;outline-offset:2px}
@media(forced-colors:active){.tour8 #overview8 select:where(:enabled,:disabled){appearance:auto;background-image:none;padding-right:10px}}

 .aqWave{width:100%;height:85px;margin-bottom:14px;stroke-dasharray:540;animation:aqDraw 2.2s ease-out both}
 .aqTitle{font-size:clamp(21px,2vw,28px);font-weight:650;letter-spacing:-.04em;margin:20px 0}
 .aqStep,.aqSheet{animation:aqIn .45s both}
 .aqSheet{padding:15px 16px;background:#222326;border-radius:12px;border-top:3px solid #89dbbf;margin-top:14px}
 .aqSheet strong,.aqSheet b{color:#89dbbf;font-size:13px}
 .aqSheet .aqTitle{margin:10px 0}
 .aqSheet .aqLine{min-height:42px}
 .aqCaption{min-height:166px;border-top:1px solid #ffffff18}
 .aqCaption strong{font-size:20px;letter-spacing:-.035em}
 #agency-tour .aqCaption p{margin:8px 0 0;font-size:14px;line-height:1.55;color:#bbbcc4}
 @keyframes aqScale{from{transform:scaleX(0)}}
 @keyframes aqDraw{from{stroke-dashoffset:540}to{stroke-dashoffset:0}}
 @keyframes aqIn{from{opacity:0;transform:translateY(9px)}to{opacity:1;transform:none}}
 @media(max-width:760px){.aqIntro,.aqCaption{text-align:center}.aqView{width:100%}.aqTabs{grid-template-columns:repeat(5,auto)}.aqTabs button{font-size:clamp(10px,3.1vw,13px)}.aqCaption{min-height:204px}.aqLine{font-size:13px}.aqScene{text-align:left}.aqRank{line-height:1.4}}
 .aqView[data-playing=false] *{animation:none}
 @media(prefers-reduced-motion:reduce){.aqView *{animation:none!important}}
 `}</style>
    </section>
  )
}

function useCycle9(n: number, delay: number) {
  const ref = useRef<HTMLDivElement>(null)
  const active = useAutoplay(ref)
  const [frame, move] = useState(0)
  const [manual, hold] = useState(false)
  useEffect(() => {
    if (!active || manual) return
    const timer = setTimeout(() => move(i => (i + 1) % n), delay)
    return () => clearTimeout(timer)
  }, [active, frame, n, delay, manual])
  return [frame, (i: number) => { hold(true); move(i) }, ref] as const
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
  if(mode===3)return <div className="recoveryBars" role="group" aria-label="Recovery stages as a share of captured leads">
    {values.map((n,i)=>{
      const share=values[0]?n/values[0]:0
      return <div key={keys8[i]}>
        <div className="barCaption"><span>{keys8[i]}</span><strong>{n}<em>{Math.round(100*share)}%</em></strong></div>
        <div className="trackR"><i style={{width:(share*100)+'%',animationDelay:i*95+'ms'}}/></div>
      </div>
    })}
  </div>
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



const tourStops = [
  ['overview8','Overview','Overview','M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z'],
  ['queue-tour','Call list','Calls','M6 3h3l2 5-3 2c1 3 3 5 6 6l2-3 5 2v3q0 3-3 3C11 21 3 13 3 6Q3 3 6 3Z'],
  ['reports-tour','Reports','Reports','M4 20V12m8 8V4m8 16V8'],
  ['source-tour','Attribution','Sources','M12 3a9 9 0 1 0 9 9M12 8a4 4 0 1 0 4 4M12 12l9-9m-5 0h5v5'],
  ['agency-tour','Agency console','Agency','M3 21h18M5 21V3h10v18m0-12h4v12M9 7h2m-2 4h2m-2 4h2']
]
function TourDock(){
  const [current,select]=useState(0)
  useEffect(()=>{
    const stops=tourStops.map(([id])=>document.getElementById(id))
    let frame=0
    function measure(){
      frame=0
      let next=0
      stops.forEach((el,i)=>{if(el&&el.getBoundingClientRect().top<=Math.max(190,innerHeight*.37))next=i})
      select(next)
    }
    function queue(){if(!frame)frame=requestAnimationFrame(measure)}
    measure()
    window.addEventListener('scroll',queue,{passive:true})
    window.addEventListener('resize',queue)
    return ()=>{cancelAnimationFrame(frame);window.removeEventListener('scroll',queue);window.removeEventListener('resize',queue)}
  },[])
  return <nav className="tourDock" aria-label="Dashboard tour sections">
    <div>
      <i aria-hidden="true" style={{transform:'translateX('+current*100+'%)'}}/>
      {tourStops.map(([id,label,short,path],i)=><a key={id} href={'#'+id} aria-label={label} aria-current={current===i?'location':undefined}
        onClick={e=>{
          if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return
          const el=document.getElementById(id)
          if(!el)return
          e.preventDefault()
          history.replaceState(history.state,'','#'+id)
          el.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})
        }}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true"><path d={path}/></svg>
        <span>{label}</span><b>{short}</b>
      </a>)}
    </div>
  </nav>
}

const practiceLeads = [
  {name:'Sarah M.',source:'Google Ads',detail:'Consultation request',age:'12 min',score:96,price:5000,part:1250},
  {name:'Jordan L.',source:'Instagram',detail:'Private showing',age:'38 min',score:92,price:8000,part:4000},
  {name:'Alex R.',source:'Organic',detail:'New patient visit',age:'2 hr',score:87,price:400,part:100}
]
const milestones=['Captured','Contacted','Sold','Part paid','Paid']
function PracticeDesk(){
  const [who,pickLead]=useState(0)
  const [steps,update]=useState([0,0,0])
  const panel=useRef<HTMLDivElement>(null)
  const lead=practiceLeads[who], step=steps[who]
  const sold=step>=2?lead.price:0
  const paid=step===4?sold:step===3?lead.part:0
  const amount=step===0?lead.score:step===1?lead.price:paid
  const titles=['Intent score','Estimated value','Sale recorded','Payment logged','Paid in full']
  const descriptions=[
    'Left the form '+lead.age+' ago. Check the source and decide who to call.',
    'Contacted. The estimate stays out of recorded sales until the lead converts.',
    dollars8(sold)+' recorded from '+lead.source+'. Log the first payment to see the balance fall.',
    dollars8(paid)+' received. The outstanding balance is '+dollars8(sold-paid)+'.',
    'Balance cleared. Both payments belong to one sale from '+lead.source+'.'
  ]
  const actions=['Mark contacted','Record '+dollars8(lead.price)+' sale','Log '+dollars8(lead.part)+' payment','Collect '+dollars8(sold-paid)+' balance','Next inquiry']
  const visible = useSectionPlayback(panel)
  const [playing,play] = useState(false)
  useEffect(() => {
    const m = matchMedia('(prefers-reduced-motion: reduce)')
    const sync = () => play(!m.matches)
    sync()
    m.addEventListener('change',sync)
    return () => m.removeEventListener('change',sync)
  },[])
  useEffect(()=>{
    if(!playing || !visible)return
    const timer=window.setTimeout(()=>{
      if(step===4){
        const next=(who+1)%practiceLeads.length
        pickLead(next)
        update(prev=>prev.map((v,i)=>i===next?0:v))
      }else update(prev=>prev.map((v,i)=>i===who?step+1:v))
    },3200)
    return ()=>window.clearTimeout(timer)
  },[playing,visible,step,who])
  function jump(n:number){
    update(prev=>prev.map((v,i)=>i===who?n:v))
  }
  function choose(i:number){pickLead(i)}
  const frac=[lead.score/100,1,0,lead.part/lead.price,1][step]
  return <div id="practice" ref={panel} data-recapture="ignore" role="group" aria-label="Interactive sample dashboard">
    <div className="pdHead"><span><i/>Sample workspace</span><div>

      <button onClick={()=>play(!playing)} aria-label={playing?'Pause tour':'Play tour'}><svg viewBox="0 0 16 16" width="14" height="14" fill="currentColor" aria-hidden="true"><path d={playing?'M3 2h3v12H3zM10 2h3v12h-3z':'M3 1l11 7-11 7z'}/></svg>{playing?'Pause':'Play'}</button>
    </div></div>
    <div className="pdPeople" role="group" aria-label="Choose an inquiry">{practiceLeads.map((p,i)=><button key={p.name} aria-pressed={who===i} onClick={()=>choose(i)}>{p.name}<small>{p.source}</small></button>)}</div>
    <div className="pdCenter">
      <div className="pdDial">
        <svg viewBox="0 0 180 180" aria-hidden="true">
          <circle cx="90" cy="90" r="85" fill="none" stroke="#ffffff36" strokeWidth="4" strokeDasharray="1 5"/>
          <circle cx="90" cy="90" r="75" fill="none" stroke="#ffffff13" strokeWidth="4"/>
          <circle cx="90" cy="90" r="75" fill="none" stroke="#ff7944" strokeWidth="4" pathLength="100" strokeDasharray="100" strokeDashoffset={100*(1-frac)} strokeLinecap="round" transform="rotate(-90 90 90)"/>
        </svg>
        <strong key={who+'-'+(step===0?'score':step===1?'estimate':'cash')}><Number8 n={amount} money={step!==0}/></strong>
        <small>{['Intent / 100','Potential sale','Collected',Math.round(frac*100)+'% collected','Collected'][step]}</small>
      </div>
      <div className="pdCopy" key={who+'-'+step}><small>{lead.detail}</small><h3>{titles[step]}</h3><p>{descriptions[step]}</p></div>
    </div>
    <div className="pdPath" role="group" aria-label="Select a stage">{milestones.map((s,i)=><button key={s} aria-pressed={i===step} data-lit={i<=step} onClick={()=>jump(i)}>{s}</button>)}</div>
    <div className="pdTotals" key={who} aria-live={playing?'off':'polite'}>{['Recorded sale','Collected','Balance'].map((label,i)=><div key={label}><small>{label}</small><b><Number8 money n={[sold,paid,sold-paid][i]}/></b></div>)}</div>
    <button className="pdNext" onClick={()=>step===4?choose((who+1)%3):jump(step+1)}>{actions[step]}<span aria-hidden="true">→</span></button>
    <small className="pdNote">Simulation only. No calls, messages or payments are sent.</small>
  </div>
}

export default function GuidedDashboard() {
  const [period, select] = useState(2),
    [metric, pick] = useState(1),
    [done, mark] = useState<number[]>([]),
    [device, swap] = useState(0)
  const [report, choose, reportRef] = useCycle9(5, 7400)
  const [channel, source, channelRef] = useCycle9(5, 5300)
  const [focus9, , callsRef] = useCycle9(3, 4600)
  const active9 =
    [focus9, (focus9 + 1) % 3, (focus9 + 2) % 3].find(
      (n) => !done.includes(n),
    ) ?? -1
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
    <div className="r5 tour8">
      <style>{`
.tour8 .opening8{display:grid;grid-template-columns:minmax(0,.88fr) minmax(510px,1.12fr);padding:clamp(126px,8vw,158px) 0 72px;gap:5%;text-align:left}
.tour8 .opening8 h1{font-size:clamp(44px,4.75vw,68px)!important;line-height:1.06!important}
.tour8 .opening8 h1 span,.tour8 .r5-k,.tour8 h2 span{background:none;color:#ff7645}
.tour8 h2{font-size:clamp(32px,3.7vw,50px)!important;line-height:1.09!important}
.tour8 .opening8 h1+p{font-size:clamp(17px,1.38vw,20px);max-width:40ch;margin-inline:0}
.tour8 .opening8 .r5-btn,.tour8 .r5-final .r5-btn{border-radius:12px;background:linear-gradient(#ff9058,#ff6b32);color:#160c08}
.tour8 .opening8 .demo8{display:inline-flex!important;margin:16px 0 0 18px!important}
.tour8 :is(button,a,select):focus-visible{outline:2px solid #ff9058;outline-offset:3px}
#practice{background:linear-gradient(150deg,#1c1c20,#0f0f11 62%);border:1px solid #38383b;border-radius:24px;isolation:isolate;position:relative;box-shadow:0 24px 65px #0007,0 0 100px #ff702110;min-width:0;padding:0 clamp(18px,2.3vw,32px) 21px;font-variant-numeric:tabular-nums;container-type:inline-size}
#practice button{font:inherit;background:none;border:0;box-shadow:none;min-height:44px;padding:0;color:#c4c3ca;font-size:14px;transition:color .22s,background .22s}
#practice button:hover{color:white}
#practice .pdHead,.pdHead>div,.pdHead button,.pdHead>span{display:flex;align-items:center;gap:8px}
#practice .pdHead{justify-content:space-between;border-bottom:1px solid #ffffff20;padding:8px 0}
.pdHead>span,.pdCopy small{font-size:11px;font-weight:620;letter-spacing:.11em;text-transform:uppercase}
.pdHead i{width:7px;height:7px;border-radius:50%;background:#ff7645;box-shadow:0 0 14px #ff7645}
#practice .pdHead button{font-size:13px;padding:0 6px;gap:5px}
.pdPeople,.pdTotals{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));margin-top:20px}
.pdPeople{border:1px solid #38383b;background:#111113;border-radius:13px}
#practice .pdPeople button{padding:13px 5px;border-radius:12px;font-size:clamp(14px,3cqw,17px);font-weight:580;letter-spacing:-.025em}
#practice .pdPeople button[aria-pressed=true]{background:linear-gradient(115deg,#392016,#261b18);color:white;box-shadow:0 0 0 1px #ff794478}
#practice .pdPeople button[aria-pressed=true] small{color:#ff9264}
#practice .pdPeople small{font-size:12px;margin-top:5px;font-weight:450}
.pdCenter{display:grid;grid-template-columns:40% 1fr;gap:6%;align-items:center;min-height:253px;position:relative}
.pdCenter:before{content:"";position:absolute;inset:0;z-index:-1;background:radial-gradient(#ff9e631f .9px,transparent 1px) 0 0/15px 15px,radial-gradient(ellipse at 20% 50%,#fe601636,transparent 58%);mask-image:linear-gradient(transparent,#000 24%,#000 76%,transparent)}
.pdDial{width:100%;aspect-ratio:1;display:flex;justify-content:center;align-items:center;flex-direction:column;position:relative;border-radius:50%;background:radial-gradient(ellipse at 50% 24%,#3c241a,#131315 60%);box-shadow:0 9px 24px #0007}
.pdDial svg{width:100%;height:100%;position:absolute;inset:0}
.pdDial circle:last-child{transition:stroke-dashoffset .85s cubic-bezier(.2,.78,.2,1);filter:drop-shadow(0 0 4px #ff702789)}
.pdDial strong{font-size:clamp(24px,7.7cqw,44px);letter-spacing:-.06em;font-weight:620}
#practice .pdDial small{font-size:clamp(11px,2.55cqw,14px);color:#ffad87;margin-top:4px}
#practice .pdCopy small{color:#ff9163;font-size:11px}
#practice .pdCopy h3{margin:10px 0;font-size:clamp(22px,5.55cqw,32px);letter-spacing:-.045em}
#practice .pdCopy p{color:#bbbcc3;font-size:clamp(14px,3cqw,16px);line-height:1.5;max-width:30ch}
.pdPath{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:5px}
#practice .pdPath button{position:relative;font-size:clamp(11px,2.6cqw,14px);letter-spacing:-.02em}
.pdPath button:before{content:"";position:absolute;inset:0 0 auto;height:3px;background:#353538;border-radius:5px;transition:background .38s}
#practice .pdPath button[data-lit=true]:before{background:#ff7944}
#practice .pdPath button[aria-pressed=true]{color:#ff9667;font-weight:620}
.pdTotals{margin:8px 0 18px;padding-top:17px;border-top:1px solid #ffffff1c;text-align:center}
.pdTotals>div+div{border-left:1px solid #ffffff1c}
#practice .pdTotals small{font-size:clamp(11px,2.6cqw,14px)}
.pdTotals b{display:block;margin-top:4px;font-size:clamp(19px,5.1cqw,28px);letter-spacing:-.046em;font-weight:590}
#practice .pdNext{display:flex;align-items:center;justify-content:center;gap:14px;width:100%;background:linear-gradient(#ff9058,#ff6b32);color:#180c06;border-radius:12px;min-height:50px;font-size:16px;font-weight:620;letter-spacing:-.02em}
#practice .pdNext:hover{filter:brightness(1.1)}
.pdNext span{font-size:22px}
#practice .pdNote{margin-top:13px;font-size:12px;text-align:center;line-height:1.5}




.tour8 .tourDock{position:sticky;top:96px;z-index:30;width:min(850px,calc(100% - 36px));margin:0 auto 24px;padding:6px;border:1px solid #ffffff26;border-radius:20px;background:linear-gradient(150deg,#242427ed,#111114f5);backdrop-filter:blur(22px);box-shadow:0 12px 34px #0008,inset 0 1px #ffffff0d}
.tourDock>div{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));position:relative}
.tour8 .tourDock a{display:flex;align-items:center;justify-content:center;gap:9px;height:48px;position:relative;font-size:14px;letter-spacing:-.02em;font-weight:530;color:#bbbcc4;text-decoration:none;border-radius:14px;transition:color .24s}
.tourDock a b{display:none;font-weight:550}
.tour8 .tourDock a[aria-current],.tour8 .tourDock a:hover{color:white}
.tourDock a[aria-current] svg,.tourDock a:hover svg{color:#ff8755}
.tourDock i{position:absolute;inset:0 auto 0 0;width:20%;border-radius:14px;border:1px solid #ff804952;background:linear-gradient(110deg,#4f2b1f,#2d201c);box-shadow:inset 0 1px #ffffff0c;transition:transform .4s cubic-bezier(.2,.78,.24,1)}
.tour8 section.r5-part[id]{scroll-margin-top:172px}
@media(max-width:860px){
.tour8 .tourDock{top:82px;padding:4px;border-radius:17px;width:calc(100% - 24px)}
.tour8 .tourDock a{flex-direction:column;gap:5px;height:54px;font-size:clamp(10px,2.9vw,13px)}
.tour8 .tourDock a span{display:none}
.tour8 .tourDock a b{display:block}
.tour8 section.r5-part[id]{scroll-margin-top:149px}
}
.tour8 .recoveryBars{display:grid;height:100%;gap:16px;align-content:center;align-items:center;font-variant-numeric:tabular-nums}
.recoveryBars .barCaption{display:flex;align-items:center;justify-content:space-between;gap:10px}
.recoveryBars .barCaption span{font-size:clamp(14px,1.48vw,18px);font-weight:540}
.recoveryBars .barCaption strong{font-size:clamp(18px,1.8vw,24px);letter-spacing:-.04em;font-weight:620}
.recoveryBars .barCaption em{display:inline-block;color:#b8b8c1;text-align:right;font-style:normal;font-size:14px;letter-spacing:-.01em;min-width:56px;font-weight:480}
.recoveryBars .trackR{height:8px;background:#ffffff12;border-radius:3px;margin-top:8px;overflow:hidden}
.recoveryBars .trackR i{display:block;height:100%;background:linear-gradient(90deg,#f5612d,#ff9762);border-radius:3px;transform-origin:left;animation:bar8 .8s cubic-bezier(.2,.8,.2,1) both}
.recoveryBars>div:last-child .barCaption :is(span,strong,em){color:#ff9365}
@media(max-width:600px){.tour8 .chartDeck8:has(.recoveryBars){min-height:236px!important}.tour8 .recoveryBars{gap:13px}}

@keyframes pdRise{from{opacity:0;transform:translateY(14px) scale(.98)}to{opacity:1;transform:none}}
@media(prefers-reduced-motion:no-preference){.pdCopy,.pdDial strong,#practice,.tour8 .opening8>div:first-child{animation:pdRise .5s cubic-bezier(.18,.78,.2,1) both}}
@media(max-width:1030px){.tour8 .opening8{grid-template-columns:1fr;gap:30px;max-width:640px;padding:112px 0 52px}.tour8 .opening8 h1{font-size:clamp(36px,9vw,55px)!important}.tour8 .opening8 .r5-btn{margin-top:20px}}
@container(max-width:415px){
.pdHead>span{font-size:10px;letter-spacing:.06em}
#practice .pdHead button{font-size:12px;padding:0 2px}
#practice .pdPeople small{font-size:11px}
.pdCenter{grid-template-columns:1fr;justify-items:center;text-align:center;gap:12px;padding:18px 0;min-height:316px;align-content:center}
.pdDial{width:152px}
.pdDial strong{font-size:30px}
.pdCenter:before{background:radial-gradient(ellipse at 50% 29%,#fe601633,transparent 53%)}
#practice .pdCopy h3{margin:5px 0}
#practice .pdCopy p{min-height:63px}
#practice .pdNext{font-size:14px}
.pdPath{gap:3px;margin:0 -6px}
#practice .pdPath button{font-size:clamp(10px,3.45cqw,12px)}
}
@media(max-width:500px){.tour8 .r5-wrap{width:calc(100% - 36px)}.tour8 .opening8 .demo8{display:flex!important;margin:16px 0 0!important;justify-content:center}.tour8 .opening8 .r5-btn{width:100%;justify-content:center}#practice{border-radius:20px;padding-inline:14px}}
`}</style>
      <section className="opening8 r5-wrap">
        <div>
          <p className="r5-k">Interactive dashboard tour</p>
          <h1>Pick a lead.<span>Follow the money.</span></h1>
          <p>Choose a sample inquiry. Mark it contacted, record a sale and log a payment. Watch the balance change as you go.</p>
          <a className="r5-btn" href="#overview8">Explore the reports <span aria-hidden="true">↓</span></a>
          <a className="demo8" href="/demo">Try the live demo ↗</a>
        </div>
        <PracticeDesk/>
      </section>
      <TourDock/>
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
            Explore a separate set of sample data. Change the date range and select a metric to see what it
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
              Export sample CSV ↓
            </button>
          </div>
        </div>
        <p className="note8">
          Illustrative data throughout. The sample CSV includes seven fields. Your
          dashboard exports 19 columns using the filters you select.
        </p>
      </section>
      <section id="queue-tour" className="r5-wrap r5-part split8">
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
          <div className="call9" ref={callsRef}>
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
      <section id="reports-tour" className="r5-wrap r5-part">
        <p className="r5-k">03 / Reports</p>
        <h2>
          Find the point <span>people leave.</span>
        </h2>
        <div className="glass8 board8" ref={reportRef}>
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
      <section id="source-tour" className="r5-wrap r5-part flow9">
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
        <div className="journey9" ref={channelRef}>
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
      <AgencyPreview />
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
        <a className="r5-btn" href="/start-trial">
          Start your 7-day free trial →
        </a>
        <a className="demo8" href="/form-audit">
          Run a free form audit
        </a>
      </section>
    </div>
  )
}
