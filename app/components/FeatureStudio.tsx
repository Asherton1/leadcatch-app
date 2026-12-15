'use client'
import { useState, useEffect, useRef } from 'react'

const chapters = [
  {
    name: 'Intent Signals',
    title: 'A third visit means more than a click.',
    copy: 'ReCapture weighs repeat visits and form activity, then sends hashed, deduplicated events to Meta and Google. See which campaign earned the inquiry, even if the visitor never pressed submit.',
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
    title: 'One reply finishes the form.',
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
    title: 'Put a clock on the first call.',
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
  return (
    <div className="st-check">
      <b>/consultation</b>
      {[
        'Script installed',
        'Domain matched',
        'Account key',
        'Script loading',
        'Capture activity',
      ].map((v, i) => (
        <div key={v}>
          <span>{v}</span>
          <i className={i >= 3 && beat >= i - 2 ? 'warn' : ''}>
            {i < 3
              ? '✓ Passed'
              : beat < i - 2
                ? 'Checking…'
                : i === 3
                  ? 'Blocked by consent banner'
                  : 'No captures'}
          </i>
        </div>
      ))}
    </div>
  )
}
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
  const manual = useRef(false)
  const current = chapters[index]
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
    contact(false)
    manual.current = true
    pick((i + 7) % 7)
    restart((v) => v + 1)
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
    setBeat(reduced ? 2 : 0)
    pause(reduced)
  }
  useEffect(() => {
    if (paused || !seen || open) return
    const timer = setTimeout(
      () => {
        if (beat < 2) setBeat(beat + 1)
        else if (manual.current || index === 6) pause(true)
        else {
          pick(index + 1)
          setBeat(0)
        }
      },
      beat === 2 ? 4700 : 2900,
    )
    return () => clearTimeout(timer)
  }, [paused, seen, beat, index, cycle, open])
  return (
    <div
      className={
        'studio' +
        (!seen || paused || open ? ' st-paused' : '') +
        (open ? ' st-open' : '')
      }
      ref={root}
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
        <div className="st-copy" key={index}>
          <h3>{current.title}</h3>
          <p>{current.copy}</p>
        </div>
        <div className="st-stage" key={index + '-' + cycle}>
          <Demo
            index={index}
            beat={beat}
            done={done}
            contact={(v) => {
              if (v) {
                contact(true)
                pause(true)
              } else select(5)
            }}
          />
        </div>
        <div className="st-foot">
          <div>
            <small>Sample · 0{index + 1} / 07</small>
            <p key={index + '-' + beat}>
              {done
                ? 'Contacted · Reminders stopped'
                : index === 2 && beat === 2
                  ? 'Compare the Phone field by device'
                  : current.notes[beat]}
            </p>
          </div>
          <div className="st-actions">
            <button
              aria-label="Previous feature"
              onClick={() => select(index - 1)}
            >
              ←
            </button>
            <button
              aria-label={
                done
                  ? 'Replay feature'
                  : paused
                    ? beat === 2
                      ? 'Replay feature'
                      : 'Play feature'
                    : 'Pause feature'
              }
              onClick={() => {
                if (done) {
                  select(5)
                  return
                }
                if (paused && beat === 2) {
                  setBeat(0)
                  restart((v) => v + 1)
                }
                pause(!paused)
              }}
            >
              {done ? '↻' : paused ? (beat === 2 ? '↻' : '▷') : 'Ⅱ'}
            </button>
            <button aria-label="Next feature" onClick={() => select(index + 1)}>
              →
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
