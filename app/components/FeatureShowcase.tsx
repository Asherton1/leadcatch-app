'use client'

import { Fragment, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import SignalShift from './SignalShift'
import SignalCards from './SignalCards'
import BreakpointSim from './BreakpointSim'
import LiveVisitorsDemo from './LiveVisitorsDemo'
import ExclusionFlow from './ExclusionFlow'
import IntegrityWatch from './IntegrityWatch'
import './feature-showcase.css'

type Key = 'signals' | 'exclusion' | 'integrity' | 'breakpoint' | 'live' | 'finish' | 'guard'

// Exclusion was a closing paragraph inside the Intent Signals panel. It is the
// one claim in this product no competitor can match, so it gets its own tab
// and sits second. Leak Map was rebuilt as Measurement Integrity, which has a
// real panel in the dashboard behind it.
const TABS: { key: Key; n: string; name: string }[] = [
  { key: 'signals', n: '01', name: 'Intent Signals' },
  { key: 'exclusion', n: '02', name: 'Exclusion Signals' },
  { key: 'breakpoint', n: '03', name: 'Breakpoint' },
  { key: 'finish', n: '04', name: 'Finish Anywhere' },
  { key: 'live', n: '05', name: 'Live Visitors' },
  { key: 'guard', n: '06', name: 'Response Guard' },
  { key: 'integrity', n: '07', name: 'Measurement Integrity' },
]

function Panel({ k }: { k: Key }) {
  if (k === 'signals') {
    return (
      <>
        <p className="fs-kicker">Intent Signals</p>
        <h3 className="fs-h">
          <span className="fs-h-muted">Your ad platforms are learning</span>
          <br />
          from a fraction of your demand.
        </h3>
        <p className="fs-p">
          Meta and Google only find out someone was interested when they press submit.
        </p>

        <SignalShift />
        <SignalCards />

        <p className="fs-p fs-p-last">
          Every event is weighted by how much intent the person actually showed, so the
          algorithm learns hardest from your strongest prospects instead of treating
          every unfinished form the same. A third-time returner does not look like a
          bounce.
        </p>
        <p className="fs-p fs-p-last">
          You keep running your campaigns exactly as you do now. The platforms just stop
          working from the leftovers, and you finally know which ones are working.
        </p>
      </>
    )
  }

  if (k === 'exclusion') {
    return (
      <>
        <p className="fs-kicker">Exclusion Signals</p>
        <h3 className="fs-h">
          <span className="fs-h-muted">Every other tool sends only the wins.</span>
          <br />
          Nobody tells the platforms what a bad lead looks like.
        </h3>
        <p className="fs-p">
          Which is exactly why they keep finding you more of them. An ad platform learns
          from what you feed it, and if the only thing you ever feed it is your successes
          it has no idea what failure looks like.
        </p>

        <ExclusionFlow />
        <p className="fs-p">
          Bots, four-second bounces and anything your team marks as junk go back to Meta
          and Google as a negative signal. They stop hunting for more people like that,
          and your budget stops paying to find them.
        </p>
        <p className="fs-p fs-p-last">
          This is the one thing here that nobody else does. Ask any tool you are
          comparing us against whether it sends exclusions. It does not, and that is the
          difference between a platform that learns and a platform that only ever hears
          good news.
        </p>
      </>
    )
  }

  if (k === 'integrity') {
    return (
      <>
        <p className="fs-kicker">Measurement Integrity</p>
        <h3 className="fs-h">
          <span className="fs-h-muted">An install that quietly stops working</span>
          <br />
          looks exactly like a quiet week.
        </h3>
        <p className="fs-p">
          This is the failure nobody in this category checks for. A consent banner
          goes up, a form moves to a new page, a domain changes, and the tracking
          stops. Your visitor count keeps moving. No error is raised anywhere. The
          first sign is that the leads went quiet, and by then it has been a month.
        </p>

        <IntegrityWatch />

        <p className="fs-sub">What the check actually looks at, on every page, every day:</p>

        <div className="fs-checks">
          {[
            ['Is the script on every page that has a form', 'Not just the homepage'],
            ['Is it actually loading, or only present', 'A consent gate can stop it dead'],
            ['Is your site serving from the address we expect', 'A redirect quietly breaks capture'],
            ['Is the key the one for your account', 'Otherwise it goes somewhere else'],
            ['Traffic arriving with nothing captured', 'The symptom, whatever the cause'],
          ].map(([q, why]) => (
            <div className="fs-check" key={q}>
              <span className="fs-check-mark" aria-hidden="true" />
              <span className="fs-check-q">{q}</span>
              <span className="fs-check-why">{why}</span>
            </div>
          ))}
        </div>

        <p className="fs-p fs-p-last">
          Checked continuously and written in plain words, so when something does
          break you know what to tell whoever looks after your site.
        </p>
      </>
    )
  }

  if (k === 'breakpoint') {
    return (
      <>
        <p className="fs-kicker">Breakpoint</p>
        <h3 className="fs-h">
          <span className="fs-h-muted">You know your forms leak.</span>
          <br />
          You do not know where.
        </h3>
        <p className="fs-p">
          Analytics stops at the pageview. Your CRM starts at the submission. The part in
          between, where people actually give up, is invisible to every tool you own.
        </p>

        <BreakpointSim />

        <p className="fs-p fs-p-last">
          Breakpoint names the field, split by mobile and desktop, using the sessions that
          never submitted. One broken phone input on a mobile layout can cost a third of
          your inquiries, and nothing else you run would ever tell you.
        </p>
      </>
    )
  }

  if (k === 'live') {
    return (
      <div className="fs-split">
        <div>
          <p className="fs-kicker">Live Visitors</p>
          <h3 className="fs-h">
            <span className="fs-h-muted">Not just who you lost.</span>
            <br />
            Who is on your site right now.
          </h3>
          <p className="fs-p">
            Recovery is the second half. The first is seeing the people who are still
            deciding. Live Visitors shows who is on your site at this moment, what page
            they are on, where they came from, and how engaged they are.
          </p>
          <p className="fs-p">
            When someone opens your form, you see it happen. When they leave without
            submitting, you already know who they were.
          </p>
        </div>
        <LiveVisitorsDemo />
      </div>
    )
  }

  if (k === 'finish') {
    return (
      <>
        <p className="fs-kicker">Finish Anywhere</p>
        <h3 className="fs-h">
          <span className="fs-h-muted">Nobody goes back</span>
          <br />
          and fills it in again.
        </h3>
        <p className="fs-p">
          Every recovery tool sends a link and asks the person to start over. Retyping
          what you already typed is worse than never starting, so almost nobody does it.
          This removes the going back.
        </p>

        <div className="fa-thread">
          <div className="fa-msg fa-out">
            Hi, it&apos;s Northgate Furniture. You started getting in touch and did not
            quite finish. No need to go back to the site, just reply here and tell us:
            what are you looking for. Reply STOP to opt out.
          </div>
          <div className="fa-msg fa-in">a dining table for six</div>
          <div className="fa-msg fa-out">
            Perfect, that is everything we needed. Someone will be in touch shortly.
          </div>
        </div>

        <p className="fs-p fs-p-last">
          The answer lands on the lead next to everything they already typed. No link, no
          second visit, no retyping. It only runs for businesses who have added a consent
          line to their form, because this is a text to somebody who never pressed submit,
          and that is not a corner worth cutting.
        </p>
      </>
    )
  }

  return (
    <>
      <p className="fs-kicker">Response Guard</p>
      <h3 className="fs-h">
        <span className="fs-h-muted">Catching the lead</span>
        <br />
        was the easy part.
      </h3>
      <p className="fs-p">
        The alert arrives, the front desk is busy, it scrolls up the channel, and an
        inquiry worth thousands sits there for three days. Response Guard puts a clock
        on it.
      </p>

      <div className="rg-ladder">
        <div className="rg-step">
          <span className="rg-when">5 minutes</span>
          <span className="rg-msg">Still waiting: Megan Whitfield, worth about $6,500, came in five minutes ago and nobody has picked it up.</span>
        </div>
        <div className="rg-step">
          <span className="rg-when">15 minutes</span>
          <span className="rg-msg">Megan Whitfield has been sitting for fifteen minutes. Speed matters more than anything else here.</span>
        </div>
        <div className="rg-step rg-step-last">
          <span className="rg-when">30 minutes</span>
          <span className="rg-msg">Megan Whitfield has gone thirty minutes with no contact. This one is going cold.</span>
        </div>
      </div>

      <p className="fs-p fs-p-last">
        The money is the part that works. Three uncontacted leads is easy to ignore.
        Nineteen thousand dollars waiting is not. The clock only runs during your own
        opening hours, so nothing is overdue at midnight, and it stops the moment
        somebody marks the lead contacted.
      </p>
    </>
  )
}

export default function FeatureShowcase() {
  const [open, setOpen] = useState<Key | null>(null)
  const panelRef = useRef<HTMLDivElement | null>(null)
  const [stageH, setStageH] = useState<number | undefined>(undefined)

  // Mobile lands with everything collapsed. On desktop the index sits beside
  // the stage, so one is opened on mount to avoid a blank panel area.
  useEffect(() => {
    if (window.matchMedia('(min-width: 861px)').matches) setOpen('signals')
  }, [])

  /* The stage used to hold a flat 1120px so the page would not jump between
     tabs. The panels run from 498px to 1280px, so Live Visitors sat in 620px
     of empty space. Measuring the open panel and animating the stage to it
     gives neither the dead air nor the jump. Phones get neither: there the
     panel is inside an accordion that sizes itself. */
  useLayoutEffect(() => {
    const panel = panelRef.current
    if (!panel || !window.matchMedia('(min-width: 861px)').matches) {
      setStageH(undefined)
      return
    }
    const measure = () => setStageH(panel.offsetHeight)
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(panel)
    return () => ro.disconnect()
  }, [open])

  return (
    <div className="fs">
      <div className="fs-grid">
        {TABS.map((t, i) => (
          <Fragment key={t.key}>
            <button
              type="button"
              className={'fs-tab' + (open === t.key ? ' is-on' : '')}
              style={{ ['--o']: i + 1 } as CSSProperties}
              aria-expanded={open === t.key}
              onClick={() =>
                setOpen(prev => {
                  if (prev !== t.key) return t.key
                  // only a phone or tablet can close an open row
                  return window.matchMedia('(max-width: 860px)').matches ? null : prev
                })
              }
            >
              <span className="fs-tab-n">{t.n}</span>
              <span className="fs-tab-name">{t.name}</span>
              <span className="fs-tab-mark" aria-hidden="true" />
            </button>

            {open === t.key && (
              <div className="fs-stage" style={stageH ? { height: stageH } : undefined}>
                <div className="fs-panel" key={t.key} ref={panelRef}>
                  <Panel k={t.key} />
                </div>
              </div>
            )}
          </Fragment>
        ))}
      </div>
    </div>
  )
}
