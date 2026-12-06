'use client'

import { useEffect, useRef, useState } from 'react'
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
        <div className="fs-said">
          <p className="fs-p">
            Meta and Google only find out someone was interested when they press submit.
          </p>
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
        </div>
        <div className="fs-shown">
          <SignalShift />
          <SignalCards />
        </div>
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
        <div className="fs-said">
          <p className="fs-p">
            Which is exactly why they keep finding you more of them. An ad platform learns
            from what you feed it, and if the only thing you ever feed it is your successes
            it has no idea what failure looks like.
          </p>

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
        </div>
        <div className="fs-shown"><ExclusionFlow /></div>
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
        <div className="fs-said">
          <p className="fs-p">
            This is the failure nobody in this category checks for. A consent banner
            goes up, a form moves to a new page, a domain changes, and the tracking
            stops. Your visitor count keeps moving. No error is raised anywhere. The
            first sign is that the leads went quiet, and by then it has been a month.
          </p>
          <p className="fs-p fs-p-last">
            Checked continuously and written in plain words, so when something does
            break you know what to tell whoever looks after your site.
          </p>
        </div>

        <div className="fs-shown">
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

        </div>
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
        <div className="fs-said">
          <p className="fs-p">
            Analytics stops at the pageview. Your CRM starts at the submission. The part in
            between, where people actually give up, is invisible to every tool you own.
          </p>

          <p className="fs-p fs-p-last">
            Breakpoint names the field, split by mobile and desktop, using the sessions that
            never submitted. One broken phone input on a mobile layout can cost a third of
            your inquiries, and nothing else you run would ever tell you.
          </p>
        </div>
        <div className="fs-shown"><BreakpointSim /></div>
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
        <div className="fs-said">
          <p className="fs-p">
            Every recovery tool sends a link and asks the person to start over. Retyping
            what you already typed is worse than never starting, so almost nobody does it.
            This removes the going back.
          </p>
          <p className="fs-p fs-p-last">
            The answer lands on the lead next to everything they already typed. No link, no
            second visit, no retyping. It only runs for businesses who have added a consent
            line to their form, because this is a text to somebody who never pressed submit,
            and that is not a corner worth cutting.
          </p>
        </div>

        <div className="fs-shown">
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

        </div>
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
      <div className="fs-said">
        <p className="fs-p">
          The alert arrives, the front desk is busy, it scrolls up the channel, and an
          inquiry worth thousands sits there for three days. Response Guard puts a clock
          on it.
        </p>
        <p className="fs-p fs-p-last">
          The money is the part that works. Three uncontacted leads is easy to ignore.
          Nineteen thousand dollars waiting is not. The clock only runs during your own
          opening hours, so nothing is overdue at midnight, and it stops the moment
          somebody marks the lead contacted.
        </p>
      </div>

      <div className="fs-shown">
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

      </div>
    </>
  )
}

export default function FeatureShowcase() {
  const [active, setActive] = useState<Key>(TABS[0].key)
  const runRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    const run = runRef.current
    if (!run) return
    const panels = Array.from(run.querySelectorAll<HTMLElement>('.fs-stage'))

    /* All seven are in the DOM from first paint now, so a panel's own
       animations would otherwise run off-screen and be over before
       anyone scrolled to them. They start when the panel is looked at. */
    const seen = new IntersectionObserver(
      entries => {
        for (const e of entries) {
          if (!e.isIntersecting) continue
          e.target.classList.add('is-seen')
          seen.unobserve(e.target)
        }
      },
      { rootMargin: '0px 0px -12% 0px' }
    )
    panels.forEach(p => seen.observe(p))

    /* The index follows the feature you are reading. Measured against a
       line about a third down the viewport rather than by intersection
       ratio, because the panels differ in height by more than 2x and a
       ratio would favour the short ones. */
    let frame = 0
    const track = () => {
      frame = 0
      const line = window.innerHeight * 0.34
      let current = panels[0]
      for (const p of panels) {
        if (p.getBoundingClientRect().top <= line) current = p
      }
      const key = current?.dataset.key as Key | undefined
      if (key) setActive(prev => (prev === key ? prev : key))
    }
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(track)
    }

    track()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      seen.disconnect()
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      if (frame) cancelAnimationFrame(frame)
    }
  }, [])

  return (
    <div className="fs">
      <div className="fs-grid">
        <nav className="fs-index" aria-label="What ReCapture does">
          {TABS.map(t => (
            <a
              key={t.key}
              href={`#f-${t.key}`}
              className={'fs-tab' + (active === t.key ? ' is-on' : '')}
              aria-current={active === t.key ? 'true' : undefined}
            >
              <span className="fs-tab-n">{t.n}</span>
              <span className="fs-tab-name">{t.name}</span>
            </a>
          ))}
        </nav>

        <div className="fs-run" ref={runRef}>
          {TABS.map(t => (
            <section className="fs-stage" id={`f-${t.key}`} data-key={t.key} key={t.key}>
              <div className="fs-panel">
                <Panel k={t.key} />
              </div>
            </section>
          ))}
        </div>
      </div>
    </div>
  )
}
