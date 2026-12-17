'use client'
import { useState, useEffect, useRef } from 'react'

const demos = [
  {
    name: 'Intent Signals',
    title: 'A third visit means more than a click.',
    copy: 'Spot people who come back and start a form. Connect each inquiry to its campaign and send Meta and Google a single event for each action.',
    notes: [
      'First visit from Google Ads',
      'A third visit raises the score',
      'Contact details add a stronger signal',
    ],
    icon: 'M2 13h4l3-9 5 16 3-10 2 3h3',
  },
  {
    name: 'Exclusion Signals',
    title: 'Show your campaigns what to skip.',
    copy: 'Bot traffic, quick bounces and leads your team marks as junk become exclusion signals for Meta and Google. Keep the feedback from genuine prospects separate.',
    notes: [
      'Incoming sessions',
      'Low-quality visits flagged',
      'Exclusions sent separately',
    ],
    icon: 'M3 5h18l-7 8v5l-4 2v-7z',
  },
  {
    name: 'Breakpoint',
    title: 'Find the field that costs you leads.',
    copy: 'Compare where mobile and desktop visitors leave a form. See how many reach each field, including the people who never submit.',
    notes: [
      '100 form starts per device',
      'Compare field completion',
      'The biggest gap is at Phone',
    ],
    icon: 'M3 4v16h18M7 8h13M7 12h9M7 16h4',
  },
  {
    name: 'Finish Anywhere',
    title: 'One text can finish the form.',
    copy: 'With SMS consent in place, ask for the missing detail by text. The reply goes straight into the original lead record, with no second visit or retyping.',
    notes: [
      'One answer missing',
      'Sarah replies by text',
      'Reply saved to the original lead',
    ],
    icon: 'M4 4h16v13H9l-5 4zM8 9h8m-8 4h5',
  },
  {
    name: 'Live Visitors',
    title: 'Watch a visit become an inquiry.',
    copy: 'Follow traffic sources, active pages and engagement as they change. See when a visitor starts a form and when an unfinished inquiry is captured.',
    notes: [
      'Visitor arrives from paid search',
      'Consultation form opened',
      'Tab closed · Contact saved',
    ],
    icon: 'M12 12l8-8M17 3a10 10 0 1 0 4 5M13 7a5 5 0 1 0 4 5',
  },
  {
    name: 'Response Guard',
    title: 'See who’s still waiting for a call.',
    copy: 'See the value of unanswered inquiries. Reminders escalate after 5, 15 and 30 business minutes. The clock stops when your team marks the lead contacted.',
    notes: [
      '5 minutes · First reminder',
      '15 minutes · Follow-up due',
      '30 minutes · Escalated',
    ],
    icon: 'M12 7v5l4 2M9 2h6M12 4a9 9 0 1 0 .01 0',
  },
  {
    name: 'Measurement Integrity',
    title: 'Quiet week or broken tracking?',
    copy: 'Check script coverage, loading, domain, account key and capture activity. If a form stops reporting, see which page needs attention and why.',
    notes: [
      'Checking pages with forms',
      'A script failed to load',
      'Traffic continues without captures',
    ],
    icon: 'M12 2l9 4v6q-1 6-9 10-8-4-9-10V6zM8 12l3 3 5-6',
  },
]
function Dial({
  value,
  label,
  sub,
}: {
  value: number
  label: string
  sub: string
}) {
  return (
    <div className="st-dial">
      <svg viewBox="0 0 220 220" aria-hidden="true">
        <circle
          cx="110"
          cy="110"
          r="105"
          stroke="#ffffff25"
          strokeDasharray="1 5"
          strokeWidth="6"
        />
        <circle cx="110" cy="110" r="92" stroke="#ffffff13" strokeWidth="7" />
        <circle
          cx="110"
          cy="110"
          r="92"
          pathLength="100"
          stroke="#ff773c"
          strokeWidth="7"
          strokeLinecap="round"
          strokeDasharray="100"
          className="st-arc"
          style={{ strokeDashoffset: 100 - value }}
          transform="rotate(-90 110 110)"
        />
      </svg>
      <strong key={label}>{label}</strong>
      <small>{sub}</small>
    </div>
  )
}
function Demo({
  index,
  beat,
  done,
  contact,
}: {
  index: number
  beat: number
  done: boolean
  contact: (v: boolean) => void
}) {
  const [device, swap] = useState(0)

  if (index === 0)
    return (
      <div className="st-flow">
        <svg
          viewBox="0 0 600 220"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          {[0, 1, 2].map((i) => (
            <g key={i} opacity={i <= beat ? 1 : 0.14}>
              <path
                d={
                  'M120 ' +
                  (45 + i * 65) +
                  ' C190 ' +
                  (45 + i * 65) +
                  ' 161 110 239 110'
                }
              />
              <path
                className="spark"
                pathLength="100"
                d={
                  'M120 ' +
                  (45 + i * 65) +
                  ' C190 ' +
                  (45 + i * 65) +
                  ' 161 110 239 110'
                }
              />
            </g>
          ))}
          {[74, 146].map((y) => (
            <g key={y}>
              <path d={'M360 110 C440 110 405 ' + y + ' 487 ' + y} />
              <path
                className="spark"
                pathLength="100"
                d={'M360 110 C440 110 405 ' + y + ' 487 ' + y}
              />
            </g>
          ))}
        </svg>
        <div>
          {['Ad click', 'Visit 03', 'Form fill'].map((n, i) => (
            <span key={n} className={i <= beat ? 'lit' : ''}>
              {n}
            </span>
          ))}
        </div>
        <Dial
          value={[18, 52, 84][beat]}
          label={String([18, 52, 84][beat])}
          sub="Intent score"
        />
        <div>
          <span>Meta</span>
          <span>Google</span>
        </div>
      </div>
    )
  if (index === 1)
    return (
      <div className="st-filter">
        {['Return visit', 'Bot activity', '4 sec bounce', 'Marked junk'].map(
          (v, i) => (
            <div key={v} className={beat > 0 ? 'lit' : ''}>
              <b>{v}</b>
              <i />
              <span>
                {beat === 0 ? 'Reviewing' : i === 0 ? 'Keep' : 'Exclude'}
              </span>
            </div>
          ),
        )}
      </div>
    )
  if (index === 2)
    return (
      <div className="st-funnel">
        <div role="group" aria-label="Compare devices">
          {['Mobile', 'Desktop'].map((v, i) => (
            <button key={v} aria-pressed={device === i} onClick={() => swap(i)}>
              {v}
            </button>
          ))}
        </div>
        {['Name', 'Email', 'Phone', 'Service'].map((v, i) => {
          const n = [
            [100, 92, 54, 49],
            [100, 95, 88, 82],
          ][device][i]
          return (
            <div key={v} className="st-bar">
              <span>{v}</span>
              <i>
                <em
                  style={{
                    width: n + '%',
                    background: i === 2 ? '#ff773c' : '',
                  }}
                />
              </i>
              <b>{n}%</b>
            </div>
          )
        })}
      </div>
    )
  if (index === 3)
    return (
      <div className="st-chat">
        <p>
          Hi Sarah, this is Northgate. What service do you need? Reply STOP to
          opt out.
        </p>
        {beat === 0 ? (
          <i>
            Typing<span>•••</span>
          </i>
        ) : (
          <p>Estate planning, please.</p>
        )}
        {beat === 2 && <b>✓ Service saved · Estate planning</b>}
      </div>
    )
  if (index === 4)
    return (
      <div className="st-live">
        <style>{`
          .st-stage .st-live{display:grid;grid-template-columns:36% 44%;column-gap:9%;max-width:700px;justify-content:center;container-type:inline-size}
          .st-live .st-radar{width:100%}
          .st-stage .st-live .st-radar + div{max-width:none;min-width:0}
          .st-stage .st-live strong{font-size:clamp(18px,6.45cqw,42px);white-space:nowrap}
          @media(max-width:860px){.st-stage .st-live{grid-template-columns:41% 53%;column-gap:6%}.st-stage .st-live strong{font-size:clamp(17px,7.4cqw,32px)}}
        `}</style>
        <div className="st-radar">
          {[0, 1, 2, 3, 4, 5, 6].map((i) => (
            <i
              key={i}
              style={{
                left: 18 + ((i * 31) % 67) + '%',
                top: 23 + ((i * 22) % 54) + '%',
                animationDelay: -i * 0.42 + 's',
              }}
            />
          ))}
        </div>
        <div>
          <small>Google Ads · Dallas</small>
          <strong key={beat}>
            {['/services', '/consultation', 'Lead saved'][beat]}
          </strong>
          <span>
            {['Exploring services', '3 fields entered', 'Sarah Mitchell'][beat]}
          </span>
        </div>
      </div>
    )
  if (index === 5)
    return (
      <div className="st-guard">
        <Dial
          value={done ? 100 : [17, 50, 100][beat]}
          label={done ? '✓' : ['05', '15', '30'][beat]}
          sub={done ? 'Contacted' : 'Minutes'}
        />
        <div>
          <small>Megan Whitfield</small>
          <strong>$6,500</strong>
          <span>Estimated value</span>
          <button onClick={() => contact(!done)}>
            {done ? 'Reset example' : 'Mark contacted'}
          </button>
        </div>
      </div>
    )
  return <IntegrityDemo beat={beat} />
}
function IntegrityDemo({ beat }: { beat: number }) {
  const blocked = beat > 0
  return (
    <div className={'rc-health rc-step-' + beat}>
      <style>{`
    .rc-health{width:min(100%,570px);margin:auto;min-width:0;color:#f7f6f5;font-size:14px;font-weight:500;letter-spacing:-.02em}
    .rc-health header,.rc-status,.rc-tests,.rc-tests span,.rc-trace>div{display:flex;align-items:center}
    .rc-health header,.rc-tests,.rc-trace>div{justify-content:space-between}
    .rc-health header{font-size:16px;letter-spacing:-.03em}
    .rc-status{font-size:12px;gap:7px;color:#ffac7c;letter-spacing:0}
    .rc-status:before{content:'';width:6px;height:6px;border-radius:50%;background:currentColor;box-shadow:0 0 10px #ff7839}
    .rc-traces{border-block:1px solid #ffffff19;margin:12px 0;padding:8px 0;background:linear-gradient(90deg,#ffffff09 1px,transparent 1px) center/10% 100%,linear-gradient(#ffffff06 1px,transparent 1px) center/100% 25%}
    .rc-trace{color:#a3edcf;position:relative}
    .rc-trace+ .rc-trace{color:#ff884b;margin-top:5px}
    .rc-trace>div{font-size:13px;line-height:20px}
    .rc-trace span:first-child{color:#e0dee0}
    .rc-graph{position:relative;height:43px;margin:0 5px;clip-path:inset(-12px calc(48% - 4px) -12px -12px);transition:clip-path 1.25s cubic-bezier(.3,.65,.35,1);animation:rc-reveal 1.7s ease-out}
    .rc-step-1 .rc-traffic,.rc-step-2 .rc-graph{clip-path:inset(-12px)}
    .rc-graph svg{stroke:none;width:100%;height:100%;display:block;overflow:visible}
    .rc-graph path{vector-effect:non-scaling-stroke}
    .rc-light{stroke-dasharray:6 94;animation:rc-pass 2.8s linear infinite;filter:drop-shadow(0 0 3px currentColor)}
    .rc-end{position:absolute;left:52%;top:59%;width:7px;height:7px;border-radius:50%;background:currentColor;box-shadow:0 0 9px currentColor;transform:translate(-50%,-50%);transition:opacity .3s}
    .rc-end:after{content:'';position:absolute;inset:-5px;border:1px solid;border-radius:50%;animation:rc-echo 1.8s ease-out infinite}
    .rc-end:last-child,.rc-step-1 .rc-traffic .rc-end,.rc-step-2 .rc-graph .rc-end{opacity:0}
    .rc-graph .rc-end:last-child{left:100%;top:25%}
    .rc-capture .rc-end:last-child{top:85%}
    .rc-step-1 .rc-traffic .rc-end:last-child,.rc-step-2 .rc-graph .rc-end:last-child{opacity:1;transition-delay:1.15s}
    .rc-tests{gap:4px;color:#d5d5da;font-size:13px}
    .rc-tests span{gap:6px;animation:rc-test .45s both}
    .rc-tests svg{width:16px;height:16px;flex:none}
    .rc-message{display:flex;align-items:center;justify-content:center;gap:8px;font-size:14px;min-height:37px;margin-top:12px;padding:6px 4px;border-radius:10px;color:#cbcbd0;border:1px solid #ffffff14;background:#ffffff05}
    .rc-message.rc-alert{color:#ffb88e;border-color:#ff874442;background:linear-gradient(100deg,#ff7c3510,#ff6a2327,#ff7c3510);animation:rc-test .45s both}
    .rc-message svg{flex:none}
    @keyframes rc-pass{to{stroke-dashoffset:-100}}
    @keyframes rc-test{from{opacity:0;transform:translateY(4px)}}
    @keyframes rc-reveal{from{clip-path:inset(-12px 100% -12px -12px)}to{clip-path:inset(-12px calc(48% - 4px) -12px -12px)}}
    @keyframes rc-echo{from{transform:scale(.45);opacity:1}to{transform:scale(1.5);opacity:0}}
    @media(max-width:600px){.rc-health header{font-size:14px}.rc-tests,.rc-status{font-size:11px}.rc-tests span{gap:3px}.rc-tests svg{width:13px}.rc-message{font-size:12px;gap:5px}.rc-graph{height:36px}}
    `}</style>
      <header>
        /consultation
        <span className="rc-status">
          {blocked ? 'Issue detected' : 'Running checks'}
        </span>
      </header>
      <div className="rc-traces">
        {['Traffic', 'Captures'].map((name, i) => {
          const d = i
            ? 'M0 34H20Q24 34 28 22T36 10C42 10 40 34 50 34H80C89 34 86 16 95 16S101 34 110 34H136C145 34 141 6 151 6S157 34 167 34H188C195 34 195 23.6 208 23.6S216 34 228 34H400'
            : 'M0 30C14 30 15 13 30 15S48 29 60 22S76 3 87 5S104 27 119 25S136 11 150 15S164 28 177 22S193 15 208 23.6S228 5 244 7S260 26 278 20S296 3 309 6S331 29 344 21S357 8 369 15S386 10 400 10'
          const id = 'rc-fill-' + i
          return (
            <div key={name} className="rc-trace">
              <div>
                <span>{name}</span>
                <span>
                  {i ? (beat === 2 ? 'No captures' : 'Checking…') : 'Active'}
                </span>
              </div>
              <div className={'rc-graph ' + (i ? 'rc-capture' : 'rc-traffic')}>
                <svg
                  viewBox="0 0 400 40"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                >
                  <defs>
                    <linearGradient id={id} x2="0" y2="1">
                      <stop stopColor="currentColor" stopOpacity=".32" />
                      <stop
                        offset="1"
                        stopColor="currentColor"
                        stopOpacity="0"
                      />
                    </linearGradient>
                  </defs>
                  <path
                    stroke="none"
                    d={d + 'V40H0Z'}
                    fill={'url(#' + id + ')'}
                  />
                  <path
                    d={d}
                    stroke="currentColor"
                    fill="none"
                    strokeWidth="1.8"
                  />
                  <path
                    className="rc-light"
                    d={d}
                    pathLength="100"
                    stroke="#fff"
                    strokeOpacity=".83"
                    fill="none"
                    strokeWidth="2"
                  />
                </svg>
                <i className="rc-end" />
                <i className="rc-end" />
              </div>
            </div>
          )
        })}
      </div>
      <div className="rc-tests">
        {['Script installed', 'Domain', 'Account key'].map((s, i) => (
          <span key={s} style={{ animationDelay: 0.2 + 0.55 * i + 's' }}>
            <svg viewBox="0 0 18 18" role="img" aria-label="Passed">
              <circle cx="9" cy="9" r="8" fill="#88ffd51c" stroke="#97edce88" />
              <path
                d="m5.5 9 2.4 2.5 4.7-5"
                stroke="#a3edcf"
                strokeWidth="1.6"
                strokeLinecap="round"
                fill="none"
              />
            </svg>
            {s}
          </span>
        ))}
      </div>
      <div className={'rc-message' + (blocked ? ' rc-alert' : '')}>
        {blocked && (
          <svg
            width="16"
            height="16"
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.4"
            aria-hidden="true"
          >
            <circle cx="8" cy="8" r="6.6" />
            <path d="M8 4v5m0 1.5V12" />
          </svg>
        )}
        {blocked
          ? 'Consent banner blocked the script'
          : 'Checking script loading…'}
      </div>
    </div>
  )
}

// Lead with recovery and follow-up, then show diagnosis and measurement.
const order = [3,5,0,2,4,1,6]
const chapters = order.map(id=>demos[id])

export default function FeatureStudio() {
  const [index, pick] = useState(0),
    [beat, setBeat] = useState(0),
    [paused, pause] = useState(false),
    [seen, show] = useState(false),
    [cycle, restart] = useState(0)
  const root = useRef<HTMLDivElement>(null)
  const [done, contact] = useState(false)
  const [open, expand] = useState(false)
  const trigger = useRef<HTMLButtonElement>(null)
  const current = chapters[index]
  const [pending,queue] = useState<number|null>(null)
  const [hold,holdPlayback] = useState(false)
  useEffect(()=>{
    if(pending===null)return
    const timer=window.setTimeout(()=>{
      const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
      contact(false)
      pick(pending)
      restart(v=>v+1)
      setBeat(reduced||hold?2:0)
      queue(null)
    },matchMedia('(prefers-reduced-motion: reduce)').matches?0:200)
    return ()=>window.clearTimeout(timer)
  },[pending,hold])
  useEffect(() => {
    const media = matchMedia('(prefers-reduced-motion: reduce)')
    function sync() {
      pause(media.matches)
      if (media.matches) setBeat(2)
    }
    sync()
    const observer = new IntersectionObserver(([e]) => show(e.isIntersecting), {
      threshold: 0.35,
    })
    observer.observe(root.current!)
    media.addEventListener('change', sync)
    return () => {
      observer.disconnect()
      media.removeEventListener('change', sync)
    }
  }, [])
  function select(i: number) {
    if (open) {
      expand(false)
      trigger.current?.focus({ preventScroll: true })
    }
    queue((i + chapters.length) % chapters.length)
  }
  useEffect(() => {
    if (paused || hold || open || pending!==null || !seen) return
    const timer = setTimeout(
      () => {
        if (beat < 2) setBeat(beat + 1)
        else {
          queue((index + 1) % chapters.length)
        }
      },
      beat === 2 ? 4700 : 2900,
    )
    return () => clearTimeout(timer)
  }, [paused, hold, open, pending, seen, beat, index, cycle])
  return (
    <div
      className={
        'studio' +
        (!seen || paused || hold ? ' st-paused' : '') +
        (open ? ' st-open' : '')
      }
      ref={root} data-switching={pending!==null}
      onKeyDown={(e) => {
        if (open && e.key === 'Escape') {
          expand(false)
          trigger.current?.focus()
        }
      }}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) expand(false)
      }}
      data-recapture="ignore"
    >
      <button
        ref={trigger}
        className="st-select"
        aria-label={'Explore seven features, ' + current.name}
        aria-expanded={open}
        aria-controls="feature-index"
        onClick={() => expand(!open)}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d={current.icon} />
        </svg>
        {current.name}
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="m5 9 7 7 7-7" />
        </svg>
      </button>
      <div
        id="feature-index"
        className="st-nav"
        role="group"
        aria-label="Explore seven features"
      >
        {chapters.map((c, i) => (
          <button
            key={c.name}
            aria-pressed={index === i}
            onClick={() => select(i)}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d={c.icon} />
            </svg>
            {c.name}
            <span>0{i + 1}</span>
          </button>
        ))}
      </div>
      <div className="st-screen" onPointerDown={() => expand(false)}>
        <div className="st-playhead" aria-hidden="true">
          {[0, 1, 2].map((i) => (
            <i key={i} className={beat >= i ? 'st-lit' : ''} />
          ))}
        </div>
        <div className="st-copy" key={index+":"+cycle}>
          <h3>{current.title}</h3>
          <p>{current.copy}</p>
        </div>
        <div className="st-stage" key={index + '-' + cycle}>
          <Demo
            index={order[index]}
            beat={beat}
            done={done}
            contact={(v) => {
              if (v) {
                contact(true)
                setBeat(2)
                restart((v) => v + 1)
              } else select(order.indexOf(5))
            }}
          />
        </div>
        <div className="st-foot">
          <div>
            <small>Sample · 0{index + 1} / 07</small>
            <p key={index + '-' + beat}>
              {done
                ? 'Contacted · Reminders stopped'
                : order[index] === 2 && beat === 2
                  ? 'Compare the Phone field by device'
                  : current.notes[beat]}
            </p>
          </div>
          <div className="st-actions">
            {!paused && <button type="button" aria-label={hold?'Play features':'Pause features'} onClick={()=>holdPlayback(v=>!v)}>
              <svg width="17" height="17" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path d={hold?'M5 2L18 10L5 18Z':'M4 3h4v14H4zM12 3h4v14h-4z'}/></svg>
            </button>}
            <button
              aria-label="Previous feature"
              onClick={() => select((pending??index) - 1)}
            >
              ←
            </button>
            <button aria-label="Next feature" onClick={() => select((pending??index) + 1)}>
              →
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
