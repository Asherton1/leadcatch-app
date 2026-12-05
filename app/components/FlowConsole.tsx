'use client'

import { useEffect, useRef, useState } from 'react'
import EmptyPanel from './EmptyPanel'
// EmptyPanel's own .ep-* styles live in split-flow.css. CallFlow imports
// that file too, so it stays whether or not SplitFlow does.
import './split-flow.css'
import './flow-console.css'

/**
 * How it works, as one console that follows you down the page.
 *
 * The page used to lay this out as eight identical two-column rows,
 * so the thing it is actually arguing, that your systems see nothing
 * while a real person is typing, was just eight more rows of text.
 *
 * Here there is one panel, and it sits beside whichever step you are
 * reading: level with step 01 when you are on step 01, sliding down to
 * each step as you reach it. It stays empty for the first three and
 * fills on the fourth. The blank is the argument, and a panel that
 * refuses to change while it travels three steps with you makes it
 * land.
 *
 * On a phone there is no room for a column beside the text, so the
 * console becomes a dock riding the bottom of the screen for the whole
 * section. Same argument, same panel: it reads "0 records" while you
 * scroll through three steps of a real person typing, then fills. It
 * also replaces eight stacked inline cards, which is most of a phone
 * screen each and was what made the page long.
 */

type Step = {
  num: string
  title: string
  body: string
  lit: boolean
  panel: React.ReactNode
  /* The phone reading of the same panel. One line of status and one
     line of detail, small enough to ride the bottom of the screen for
     the whole section. */
  dock: { label: string; status: string; line: string }
}

const Empty = ({ label, variant }: { label: string; variant: 'arrive' | 'typing' | 'gone' }) => (
  <div className="fc-empty">
    <EmptyPanel variant={variant} />
    <span className="fc-empty-label">{label}</span>
  </div>
)

const STEPS: Step[] = [
  {
    num: '01',
    title: 'A visitor lands on your site',
    body: 'They arrive from Google, an ad, a referral, or social. They navigate to your contact form, consultation request, or booking page.',
    lit: false,
    dock: { label: 'Your CRM', status: '0 records', line: '1,204 pageviews today. Nobody you can put a name to.' },
    panel: <Empty variant="arrive" label="One anonymous pageview. No identity, no intent." />,
  },
  {
    num: '02',
    title: 'They start filling it in',
    body: 'Name. Email. Phone. Maybe a service selection. Real information, typed by a real person who wants something from you.',
    lit: false,
    dock: { label: 'Your CRM', status: '0 records', line: 'Someone is typing right now. None of it has reached you.' },
    panel: <Empty variant="typing" label="Still nothing. Analytics does not watch inside a form." />,
  },
  {
    num: '03',
    title: 'Something pulls them away',
    body: 'Their phone rings. They switch tabs. They lose their nerve. Whatever the reason, they leave without pressing submit.',
    lit: false,
    dock: { label: 'Your CRM', status: '0 records', line: 'Gone. Nothing on record that it ever happened.' },
    panel: <Empty variant="gone" label="This person is now indistinguishable from a bounce." />,
  },
  {
    num: '04',
    title: 'ReCapture fires',
    body: 'On exit intent, tab close, page unload, or a periodic check while the form sits incomplete, everything they entered is sent to your dashboard.',
    lit: true,
    dock: { label: 'Inquiry captured', status: '4 of 6 fields', line: 'Sarah Whitfield · s.whitfield@gmail.com · 214-555-0182' },
    panel: (
      <div className="fc-card">
        <div className="fc-card-head"><span className="fc-pip" aria-hidden="true" />Inquiry captured</div>
        <div className="fc-rows">
          <div className="fc-row"><span>Name</span><span>Sarah Whitfield</span></div>
          <div className="fc-row"><span>Email</span><span>s.whitfield@gmail.com</span></div>
          <div className="fc-row"><span>Phone</span><span>214-555-0182</span></div>
          <div className="fc-row"><span>Reached</span><span>4 of 6 fields</span></div>
        </div>
      </div>
    ),
  },
  {
    num: '05',
    title: 'The lead is scored',
    body: 'Fields completed, time on form, whether they have started before. Your team knows who to call first without reading a single row.',
    lit: true,
    dock: { label: 'Intent score', status: '78 · Hot', line: 'Fields completed, time on form, and she has started before.' },
    panel: (
      <div className="fc-card">
        <div className="fc-card-head"><span className="fc-pip" aria-hidden="true" />Intent score</div>
        <div className="fc-score">
          <span className="fc-score-num">78</span>
          <span className="fc-score-tag">Hot</span>
        </div>
        <div className="fc-bars">
          <div className="fc-bar"><span>Fields completed</span><i style={{ width: '67%' }} /></div>
          <div className="fc-bar"><span>Time on form</span><i style={{ width: '80%' }} /></div>
          <div className="fc-bar"><span>Returning visitor</span><i style={{ width: '100%' }} /></div>
        </div>
      </div>
    ),
  },
  {
    num: '06',
    title: 'Recovery runs on your terms',
    body: 'A branded email, an SMS to your intake team, an AI callback, or nothing at all until someone reviews it. You choose which channels fire and when.',
    lit: true,
    dock: { label: 'Channels', status: '3 on', line: 'Recovery email · SMS to intake · Dashboard' },
    panel: (
      <div className="fc-card">
        <div className="fc-card-head"><span className="fc-pip" aria-hidden="true" />Channels</div>
        <div className="fc-chans">
          <div className="fc-chan on"><span>Recovery email</span><span className="fc-toggle" /></div>
          <div className="fc-chan on"><span>SMS to intake</span><span className="fc-toggle" /></div>
          <div className="fc-chan"><span>AI voice callback (beta)</span><span className="fc-toggle" /></div>
          <div className="fc-chan on"><span>Dashboard only</span><span className="fc-toggle" /></div>
        </div>
      </div>
    ),
  },
  {
    num: '07',
    title: 'The signal goes back to your ad platforms',
    body: 'Meta and Google only ever learn from people who press submit. We send them the ones who did not, hashed, deduplicated against your pixel, and weighted by how much intent each one showed.',
    lit: true,
    dock: { label: 'Conversions sent', status: 'Meta + Google', line: 'Lead, weighted 1.8×, deduplicated against your pixel.' },
    panel: (
      <div className="fc-card">
        <div className="fc-card-head"><span className="fc-pip" aria-hidden="true" />Conversions sent</div>
        <div className="fc-rows">
          <div className="fc-row"><span>Meta CAPI</span><span>Lead &middot; weighted 1.8&times;</span></div>
          <div className="fc-row"><span>Google Ads</span><span>Offline conversion</span></div>
          <div className="fc-row"><span>Deduplicated</span><span>Against existing pixel</span></div>
          <div className="fc-row"><span>Attributed to</span><span>paid search &middot; brand-dfw</span></div>
        </div>
      </div>
    ),
  },
  {
    num: '08',
    title: 'It becomes revenue',
    body: 'They come back, they book, they sign. And when they do, the real value goes back to your ad platforms so your campaigns learn from the inquiries that actually closed.',
    lit: true,
    dock: { label: 'Closed', status: '$8,400', line: 'Pushed back to your ad platforms as a purchase conversion.' },
    panel: (
      <div className="fc-card fc-card-win">
        <div className="fc-card-head"><span className="fc-pip fc-pip-green" aria-hidden="true" />Closed</div>
        <div className="fc-win">
          <span className="fc-win-num">$8,400</span>
          <span className="fc-win-label">pushed back as a purchase conversion</span>
        </div>
      </div>
    ),
  },
]

// Where on screen a step counts as the one you are reading. Set high
// on purpose: at 0.45 the section could be sitting at the top of the
// screen with you looking at step 01 while the line had already landed
// inside step 02, so the console was laid one step below where you
// were reading.
const READ_LINE = 0.35

export default function FlowConsole() {
  const [active, setActive] = useState(0)
  const [offset, setOffset] = useState(0)
  const [dockOn, setDockOn] = useState(false)
  const rootRef = useRef<HTMLDivElement | null>(null)
  const colRef = useRef<HTMLDivElement | null>(null)
  const gridRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    const root = rootRef.current
    const col = colRef.current
    if (!root || !col) return
    const steps = Array.from(root.querySelectorAll<HTMLElement>('.fc-step'))
    if (!steps.length) return

    let raf = 0
    const read = () => {
      raf = 0
      const line = innerHeight * READ_LINE
      // The step you are reading is the last one whose top has passed
      // the reading line. Nearest-midpoint flickers between neighbours
      // when two steps are close in height.
      let next = 0
      for (let i = 0; i < steps.length; i++) {
        if (steps[i].getBoundingClientRect().top <= line) next = i
      }
      setActive(next)

      // The panel is laid level with that step's number, measured now
      // rather than assumed, because step heights depend on how the
      // titles wrap at this width.
      const colRect = col.getBoundingClientRect()
      const mark = steps[next].querySelector<HTMLElement>('.fc-num') ?? steps[next]
      setOffset(Math.round(mark.getBoundingClientRect().top - colRect.top))

      // The phone dock belongs to this section, so it arrives as the
      // flow does and leaves with it rather than hanging over the hero
      // or the setup block.
      const g = gridRef.current
      if (g) {
        const r = g.getBoundingClientRect()
        setDockOn(r.top < innerHeight * 0.45 && r.bottom > innerHeight * 0.3)
      }
    }

    const onScroll = () => { if (!raf) raf = requestAnimationFrame(read) }
    read()
    addEventListener('scroll', onScroll, { passive: true })
    addEventListener('resize', onScroll)

    // Titles rewrap and the column changes height when the font lands,
    // which moves every offset under it.
    const ro = new ResizeObserver(() => onScroll())
    ro.observe(col)
    const settle = [120, 500, 1400].map(ms => setTimeout(onScroll, ms))

    return () => {
      cancelAnimationFrame(raf)
      settle.forEach(clearTimeout)
      ro.disconnect()
      removeEventListener('scroll', onScroll)
      removeEventListener('resize', onScroll)
    }
  }, [])

  return (
    <div className="fc" ref={rootRef}>
      <div className="fc-head">
        <span className="fc-head-l">What actually happens</span>
        <span className="fc-head-r">What your systems see</span>
      </div>

      <div className="fc-grid" ref={gridRef}>
        <div className="fc-steps" ref={colRef}>
          {STEPS.map((s, i) => (
            <div
              className={
                'fc-step' + (i === active ? ' is-active' : '') + (s.lit ? ' is-lit' : '')
              }
              key={s.num}
            >
              <span className="fc-num">{s.num}</span>
              <h2 className="fc-title">{s.title}</h2>
              <p className="fc-body">{s.body}</p>
            </div>
          ))}

          {/* Inside the scrolling column, not after the grid, so the
              console is still beside you when you read it. */}
          <p className="fc-foot">
            The first three steps are the whole problem. Every tool you own
            starts counting at step four.
          </p>
        </div>

        {/* One console, laid level with the step you are reading and
            carried down to the next one as you get there. */}
        <div className="fc-stage" aria-hidden="true">
          <div
            className="fc-stage-inner"
            style={{ transform: `translate3d(0, ${offset}px, 0)` }}
          >
            {STEPS.map((s, i) => (
              <div
                className={'fc-panel' + (i === active ? ' is-on' : '')}
                key={s.num}
              >
                {s.panel}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Phones only. Sticks to the bottom of the screen while the
          section is passing, and reads out what your systems have at
          whichever step you are on. */}
      <div
        className={
          'fc-dock' +
          (dockOn ? ' is-on' : '') +
          (STEPS[active].lit ? ' is-live' : '') +
          (active === STEPS.length - 1 ? ' is-win' : '')
        }
        aria-hidden="true"
      >
        <div className="fc-dock-head">
          <span className="fc-dock-pip" />
          <span className="fc-dock-label">{STEPS[active].dock.label}</span>
          <span className="fc-dock-status">{STEPS[active].dock.status}</span>
        </div>
        {/* keyed on the step so the line replays its entrance when it
            changes rather than swapping silently */}
        <p className="fc-dock-line" key={active}>{STEPS[active].dock.line}</p>
      </div>
    </div>
  )
}
