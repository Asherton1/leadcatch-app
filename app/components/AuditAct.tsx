'use client'

import { useEffect, useRef, useState } from 'react'
import { useAudit } from './SelfAudit'
import './audit-act.css'

/**
 * Act one: the account being taken apart, as the thing you scroll through.
 *
 * The argument used to be told three times. A pair of big numbers corrected
 * themselves on a timer, a status bar counted findings, and two paragraphs
 * said the same in words. Three tellings, none of them the main event, which
 * is most of why the page read as an essay.
 *
 * It is one thing now. The figures pin, the findings come past them, and every
 * step the numbers take has a finding behind it. Nothing moves on a timer, so
 * nothing resolves that the reader has not been shown the reason for.
 */

const FINDINGS: { id: string; n: string; title: string; body: string; effect: string }[] = [
  {
    id: 'f1',
    n: '01',
    title: 'The tag fires on page load, not on submit',
    body: 'Every visitor who reached the form was being recorded as a conversion, whether they filled it in or closed the tab.',
    effect: 'Five conversions that never happened',
  },
  {
    id: 'f2',
    n: '02',
    title: 'Two tags counting the same lead twice',
    body: 'A tag manager container and a hard-coded snippet, both live, both firing on the same thank-you page.',
    effect: 'Four more that were already counted',
  },
  {
    id: 'f3',
    n: '03',
    title: 'No value attached to any conversion',
    body: 'Every lead was worth exactly one, so the platforms optimised toward whichever campaign produced the most of them rather than the most valuable ones.',
    effect: 'Separate inquiries from signed clients',
  },
  {
    id: 'f4',
    n: '04',
    title: 'Budget running to a campaign with no recorded outcome',
    body: 'Spending every month, reporting nothing, and nobody had asked it to justify itself since launch.',
    effect: 'Five previously untracked conversions',
  },
  {
    id: 'f5',
    n: '05',
    title: 'Phone calls from ads never tracked at all',
    body: 'The highest-intent action on the site, somebody picking up the phone, was invisible to every platform buying the traffic.',
    effect: 'Nineteen calls added to the count',
  },
  {
    id: 'f6',
    n: '06',
    title: 'Optimising against a fraction of real demand',
    body: 'Half-completed forms left no trace, so the algorithms learned from the people who finished and ignored everybody who nearly did.',
    effect: 'Twenty-one unfinished inquiries identified',
  },
]

function FindingCard({ f, i }: { f: (typeof FINDINGS)[number]; i: number }) {
  const { report } = useAudit()
  const ref = useRef<HTMLLIElement | null>(null)
  const [on, setOn] = useState(false)

  useEffect(() => {
    const el = ref.current
    if (!el || on) return
    // A jump can move a finding past the viewport without intersecting it.
    function reveal() {
      setOn(true)
      report({ id: f.id, label: f.title })
      window.removeEventListener('scroll', check)
      window.removeEventListener('resize', check)
    }
    function check() {
      if (el && el.getBoundingClientRect().top <= window.innerHeight * 0.55) reveal()
    }
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      reveal()
      return
    }
    window.addEventListener('scroll', check, { passive: true })
    window.addEventListener('resize', check)
    check()
    return () => {
      window.removeEventListener('scroll', check)
      window.removeEventListener('resize', check)
    }
  }, [on, f.id, f.title, report])

  return (
    <li className={'aa-find' + (on ? ' is-on' : '')} ref={ref} style={{ ['--i' as string]: i }}>
      <span className="aa-find-n">{f.n}</span>
      <div className="aa-find-body">
        <h3 className="aa-find-title">{f.title}</h3>
        <p className="aa-find-text">{f.body}</p>
        <p className="aa-find-effect">{f.effect}</p>
      </div>
    </li>
  )
}

export default function AuditAct() {
  const { found, total, conversions, costPer } = useAudit()
  const n = found.length
  const pct = total > 0 ? (n / total) * 100 : 0

  return (
    <section className="aa" aria-label="An account taken apart">
      <div className="aa-wrap">
        <div className="aa-stage">
          <div className="aa-stage-in">
            <p className="aa-eyebrow">
              One month, measured twice
              <span className="aa-spend">$13,690 spent either way</span>
            </p>

            <div className="aa-figs">
              <div className="aa-fig">
                <p className="aa-num" key={costPer}>
                  <span className="aa-cur">$</span>{costPer.toLocaleString()}
                </p>
                <p className="aa-fig-label">Cost per conversion</p>
              </div>
              <div className="aa-fig">
                <p className="aa-num" key={conversions}>{conversions}</p>
                <p className="aa-fig-label">Recorded conversions</p>
              </div>
            </div>

            <div className="aa-meter">
              <div className="aa-meter-track"><i style={{ width: pct + '%' }} /></div>
              <p className="aa-meter-text">
                <b>{String(n).padStart(2, '0')}</b> of {String(total || 6).padStart(2, '0')} findings
              </p>
            </div>
          </div>
        </div>

        <ol className="aa-finds">
          {FINDINGS.map((f, i) => <FindingCard f={f} i={i} key={f.id} />)}
          <li className="aa-close">
            <p className="aa-close-text">
              Same spend. Same campaigns. Same month. The only thing that changed is
              that somebody went in and looked.
            </p>
          </li>
        </ol>
      </div>
    </section>
  )
}
