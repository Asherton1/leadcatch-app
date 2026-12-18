'use client'
import MotionDeck from './MotionDeck'
import './feature-art.css'
import { useState, useEffect } from 'react'

const demos = [
  {
    name: 'Intent Signals',
    title: 'Who’s worth a call?',
    copy: 'Sarah came back twice after clicking your ad. On visit three, she left a phone number on an unfinished form.',
  },
  {
    name: 'Exclusion Signals',
    title: 'Keep junk out of your campaigns.',
    copy: 'Separate bots, quick exits and junk leads from the visits you send back to Meta and Google.',
  },
  {
    name: 'Breakpoint',
    title: 'Where do people give up?',
    copy: 'Compare mobile and desktop. In this example, the phone field loses the most people on mobile.',
  },
  {
    name: 'Finish Anywhere',
    title: 'One text can finish the form.',
    copy: 'With SMS consent, ask for the missing detail by text. The reply goes into the original inquiry.',
  },
  {
    name: 'Live Visitors',
    title: 'Catch the inquiry before it’s lost.',
    copy: 'Follow one visit from a Google ad to an unfinished form. See which details were saved.',
  },
  {
    name: 'Response Guard',
    title: 'Who’s still waiting?',
    copy: 'Reminders escalate after 5, 15 and 30 business minutes. Mark the lead contacted to stop them.',
  },
  {
    name: 'Measurement Integrity',
    title: 'Quiet week or broken tracking?',
    copy: 'Visits keep coming in, but the form goes silent. See which page needs a fix.',
  },
]
function Journey({ beat }: { beat: number }) {
  const path =
    'M0 105 C31 105 27 86 53 86 S108 93 126 72 S144 55 170 55 S209 65 235 36 S266 17 287 17 H340'
  const x = [53, 170, 287],
    y = [86, 55, 17]
  return (
    <>
      <div className="film-label">Google Ads · Consultation</div>
      <div key={beat} className="film-title">
        {['First visit', 'Third visit', 'Call Sarah Mitchell'][beat]}
      </div>
      <svg viewBox="0 0 340 128" className="film-plot" aria-hidden="true">
        <defs>
          <linearGradient id="intentGold">
            <stop stopColor="#ff5a1a" />
            <stop offset="1" stopColor="#ffc489" />
          </linearGradient>
          <linearGradient id="intentWash" x2="0" y2="1">
            <stop stopColor="#ff7632" stopOpacity=".42" />
            <stop offset="1" stopColor="#ff6120" stopOpacity="0" />
          </linearGradient>
          <clipPath id="intentClip">
            <rect
              width="340"
              height="130"
              style={{ transform: 'scaleX(' + x[beat] / 340 + ')' }}
              className="film-sweep"
            />
          </clipPath>
        </defs>
        {[20, 52, 84, 116].map((v) => (
          <path
            key={v}
            stroke="#ffffff17"
            strokeDasharray="2 5"
            d={'M0 ' + v + 'h340'}
          />
        ))}
        <path stroke="#ffffff26" strokeWidth="1.5" d={path} />
        <g clipPath="url(#intentClip)">
          <path d={path + ' V130 H0 Z'} fill="url(#intentWash)" stroke="none" />
          {Array.from({ length: 17 }, (_, i) => (
            <path
              key={i}
              d={path}
              transform={
                'translate(0 ' +
                (i + 1) * 7 +
                ') scale(1 ' +
                (1 - i * 0.052) +
                ')'
              }
              stroke="#ff8139"
              opacity={0.42 - i * 0.021}
              strokeWidth=".65"
            />
          ))}
          <path
            d={path}
            stroke="url(#intentGold)"
            strokeWidth="2.6"
            className="film-glow"
          />
        </g>
        {x.map((v, i) => (
          <g key={v} transform={'translate(' + v + ' ' + y[i] + ')'}>
            <path
              d={'M0 0 V' + (120 - y[i])}
              stroke={i <= beat ? '#ffa06a88' : '#ffffff20'}
              strokeDasharray="2 4"
            />
            <circle
              r="4"
              stroke={i <= beat ? '#ff965e' : '#605754'}
              fill="#171619"
              strokeWidth="2"
            />
          </g>
        ))}
        <g
          className="film-cursor"
          style={{
            transform: 'translate(' + x[beat] + 'px,' + y[beat] + 'px)',
          }}
        >
          <circle r="13" stroke="#ff884a" className="film-pulse" />
          <circle
            r="5"
            fill="white"
            stroke="#ff7738"
            strokeWidth="2.5"
            className="film-glow"
          />
        </g>
      </svg>
      <div className="film-axis">
        {['Ad click', 'Returned', 'Form started'].map((s, i) => (
          <span key={s} data-on={i <= beat}>
            {s}
          </span>
        ))}
      </div>
    </>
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
  const mobile = [100, 92, 54, 49],
    desktop = [100, 95, 88, 82]
  const values = device ? desktop : mobile
  const progress = done ? 2 : beat
  return (
    <div className="film">
      {index === 0 && <Journey beat={beat} />}
      {index === 1 && (
        <>
          <div className="film-label">Campaign feedback</div>
          <div className="film-title" key={beat}>
            {
              ['4 visits to review', '3 flagged visits', '1 genuine prospect'][
                beat
              ]
            }
          </div>
          <div className="film-grid">
            {[
              'Return visit',
              'Bot activity',
              '4 sec bounce',
              'Marked junk',
            ].map((s, i) => (
              <div
                className="film-row"
                key={s}
                style={{
                  transitionDelay: i * 70 + 'ms',
                  opacity: beat === 2 && i > 0 ? 0.55 : 1,
                }}
              >
                <span>{s}</span>
                <span className={beat && i === 0 ? 'film-hot' : ''} key={beat}>
                  {beat === 0 ? 'Checking…' : i === 0 ? 'Keep' : 'Exclude'}
                </span>
              </div>
            ))}
          </div>
        </>
      )}
      {index === 2 && (
        <>
          <div
            className="film-toggle"
            role="group"
            aria-label="Compare devices"
          >
            {['Mobile', 'Desktop'].map((v, i) => (
              <button
                key={v}
                aria-pressed={i === device}
                onClick={() => swap(i)}
              >
                {v}
              </button>
            ))}
          </div>
          <div className="film-bars">
            {['Name', 'Email', 'Phone', 'Service'].map((s, i) => (
              <div key={s} className={i === 2 && beat > 0 ? 'film-hot' : ''}>
                <span>{s}</span>
                <div>
                  <i
                    style={{
                      width: (beat || i === 0 ? values[i] : 0) + '%',
                      transitionDelay: i * 100 + 'ms',
                    }}
                  />
                </div>
                <span>{beat || !i ? values[i] + '%' : '…'}</span>
              </div>
            ))}
          </div>
          <div className="film-label">
            {
              [
                '100 starts per device',
                'Field completion',
                'Phone · 34 point gap',
              ][beat]
            }
          </div>
        </>
      )}
      {index === 3 && (
        <>
          <div className="film-label">Northgate · SMS to Sarah</div>
          <div className="film-chat">
            <div>Sarah, what service do you need? Reply STOP to opt out.</div>
            <div key={beat > 0 ? 'reply' : 'wait'}>
              {beat ? (
                'Estate planning, please.'
              ) : (
                <span className="film-dots">
                  <i />
                  <i />
                  <i />
                </span>
              )}
            </div>
          </div>
          <div className="film-row">
            <span>Service</span>
            <span
              key={beat === 2 ? 'saved' : 'empty'}
              className={beat === 2 ? 'film-hot' : ''}
            >
              {beat === 2 ? 'Estate planning' : 'Missing'}
            </span>
          </div>
        </>
      )}
      {index === 4 && (
        <>
          <div className="film-label">Google Ads · Single session</div>
          <div className="film-title" key={beat}>
            {['Visitor 042', 'Consultation form', 'Sarah Mitchell'][beat]}
          </div>
          <div className="film-trail">
            {[
              'Viewed services',
              'Entered contact details',
              'Left without submitting',
            ].map((label, i) => (
              <div key={label} data-on={i <= beat}>
                <i />
                {label}
                <time>{['9:40', '9:42', '9:43'][i]}</time>
              </div>
            ))}
          </div>
        </>
      )}
      {index === 5 && (
        <>
          <div className="film-label">Sarah Mitchell · Follow-up</div>
          <div className="film-title" key={done ? 'done' : beat}>
            {done
              ? 'Contacted'
              : ['5 min waiting', '15 min waiting', '30 min waiting'][beat]}
          </div>
          <div className="film-clock">
            {Array.from({ length: 31 }, (_, i) => (
              <i
                key={i}
                data-on={i <= [5, 15, 30][progress]}
                style={{ transitionDelay: (i % 15) * 38 + 'ms' }}
              />
            ))}
          </div>
          <div className="film-times">
            <span>0</span>
            <span>15</span>
            <span>30 min</span>
          </div>
          <button
            className="film-call"
            disabled={done}
            onClick={() => contact(true)}
          >
            {done ? 'Reminders stopped' : 'Mark contacted'}
          </button>
        </>
      )}
      {index === 6 && (
        <>
          <div className="film-label">/consultation · Tracking health</div>
          <div className="film-title" key={beat}>
            {
              ['Checking activity', 'Script failed to load', 'Check this page'][
                beat
              ]
            }
          </div>
          {['Page visits', 'Form captures'].map((s, i) => (
            <div key={s} className="film-trace">
              <span>{s}</span>
              <svg viewBox="0 0 200 50" aria-hidden="true">
                <path d="M0 43 H200" stroke="#ffffff26" />
                <path
                  d={
                    'M0 35 L14 27 21 31 35 8 49 26 65 17 76 23 88 12 101 31 ' +
                    (i && beat
                      ? '110 43 H200'
                      : '110 25 126 11 140 32 158 20 168 27 185 10 200 21')
                  }
                  key={i && beat ? 'failed' : 'ok'}
                  pathLength="1"
                  className="film-line"
                  stroke={i ? '#ff8a50' : '#eee'}
                  strokeWidth="2"
                />
              </svg>
            </div>
          ))}
        </>
      )}
    </div>
  )
}
// Lead with recovery and follow-up, then show diagnosis and measurement.
const order = [3, 5, 0, 2, 4, 1, 6]
const tabs = [
  'Text',
  'Alerts',
  'Intent',
  'Fields',
  'Visits',
  'Filters',
  'Tracking',
]
const chapters = order.map((id, i) => ({ ...demos[id], tab: tabs[i] }))

function FeatureArt({ index }: { index: number }) {
  const [beat, setBeat] = useState(0)
  const [done, contact] = useState(false)
  useEffect(() => {
    const preference = matchMedia('(prefers-reduced-motion: reduce)')
    const sync = () => {
      if (preference.matches) setBeat(2)
    }
    sync()
    preference.addEventListener('change', sync)
    return () => preference.removeEventListener('change', sync)
  }, [])
  return (
    <div className="featureArt" data-scene={index} data-beat={beat}>
      {[1, 2].map((n) => (
        <i
          key={n}
          className="featureCue"
          style={{ animationDelay: n * 1250 + 'ms' }}
          onAnimationEnd={() => setBeat(n)}
        />
      ))}
      <Demo index={index} beat={beat} done={done} contact={contact} />
    </div>
  )
}
export default function FeatureStudio() {
  return (
    <MotionDeck
      label="Follow-up and attribution"
      items={chapters}
      duration={4900}
      render={(i) => <FeatureArt index={order[i]} />}
    />
  )
}
