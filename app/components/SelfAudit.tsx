'use client'

import {
  createContext, useCallback, useContext, useEffect,
  useMemo, useRef, useState,
} from 'react'
import './self-audit.css'

/**
 * The page runs an audit on itself while you read it.
 *
 * The argument here is that accounts report numbers that are not true,
 * and that somebody has to go in and find out what is actually
 * happening. So the page opens reporting the wrong things, and as you
 * scroll it corrects them in front of you: figures move, confident
 * labels get struck out and rewritten, and a status bar along the
 * bottom counts the findings as they land, the way a real teardown
 * accumulates.
 *
 * It is a demonstration on a sample account, labelled as one on the
 * bar and in the verdict. The point is to show the method, not to
 * claim a result.
 */

type Finding = { id: string; label: string }

/**
 * What each finding does to the account's own numbers.
 *
 * The first two REMOVE conversions, because a tag firing on page load and
 * a second tag counting the same lead are both inventing them. Only then do
 * the missing ones get added back. A number that only ever climbs is a sales
 * animation; a number that falls first is what a real teardown looks like.
 *
 * Spend never moves. That is the whole argument: same month, same money.
 */
const SPEND = 13690
const CONVERSIONS_AS_REPORTED = 18
const DELTA: Record<string, number> = {
  f1: -5,   // tag fires on page load, not on submit
  f2: -4,   // two tags counting the same lead twice
  f3: 0,    // no value attached: changes what the number means, not the count
  f4: +5,   // budget running to a campaign with no recorded outcome
  f5: +19,  // phone calls from ads not tracked at all
  f6: +21,  // platforms optimising against a fraction of real demand
}

type Ctx = {
  found: Finding[]
  report: (f: Finding) => void
  total: number
  setTotal: (n: number) => void
  spend: number
  conversions: number
  costPer: number
  valued: boolean
}

const AuditCtx = createContext<Ctx | null>(null)

export function useAudit() {
  const c = useContext(AuditCtx)
  if (!c) throw new Error('useAudit outside SelfAudit')
  return c
}

/* ---------- the provider ---------- */

export function SelfAudit({ children }: { children: React.ReactNode }) {
  const [found, setFound] = useState<Finding[]>([])
  const [total, setTotal] = useState(0)

  const report = useCallback((f: Finding) => {
    setFound(prev => (prev.some(x => x.id === f.id) ? prev : [...prev, f]))
  }, [])

  const conversions = useMemo(
    () => found.reduce((n, f) => n + (DELTA[f.id] ?? 0), CONVERSIONS_AS_REPORTED),
    [found],
  )
  const valued = useMemo(() => found.some(f => f.id === 'f3'), [found])

  const value = useMemo(
    () => ({
      found, report, total, setTotal,
      spend: SPEND,
      conversions,
      costPer: conversions > 0 ? Math.round(SPEND / conversions) : 0,
      valued,
    }),
    [found, report, total, conversions, valued],
  )

  return (
    <AuditCtx.Provider value={value}>
      {children}
      <AuditBar />
    </AuditCtx.Provider>
  )
}

/* ---------- the status bar ---------- */

function AuditBar() {
  const { found, total } = useAudit()
  const [show, setShow] = useState(false)

  useEffect(() => {
    const onScroll = () => {
      // Arrives once you are past the opening screen, leaves when the
      // verdict takes over, because by then it has said its piece.
      const verdict = document.querySelector('.sa-verdict')
      const pastHero = scrollY > innerHeight * 0.55
      const atVerdict = verdict
        ? verdict.getBoundingClientRect().top < innerHeight * 0.85
        : false

      // Act one pins the same figures at full size. Two readouts of the same
      // account on screen at once is the duplication this page already had
      // too much of, so the bar waits until the act has gone by.
      const act = document.querySelector('.aa')
      let inAct = false
      if (act) {
        const r = act.getBoundingClientRect()
        inAct = r.top < innerHeight * 0.5 && r.bottom > innerHeight * 0.5
      }

      setShow(pastHero && !atVerdict && !inAct)
    }
    onScroll()
    addEventListener('scroll', onScroll, { passive: true })
    addEventListener('resize', onScroll)
    return () => {
      removeEventListener('scroll', onScroll)
      removeEventListener('resize', onScroll)
    }
  }, [])

  const latest = found[found.length - 1]
  const n = found.length

  return (
    <div className={'sa-bar' + (show ? ' is-on' : '')} aria-hidden="true">
      <div className="sa-bar-in">
        <span className="sa-bar-run">
          <span className="sa-bar-pip" />
          Auditing
        </span>
        <span className="sa-bar-acct">sample account</span>

        <span className="sa-bar-latest" key={latest?.id ?? 'none'}>
          {latest ? latest.label : 'reading the account as reported'}
        </span>

        {/* The instrument. The bar was already pinned to every screen and
            already counting, so the account's own numbers belong here
            rather than in a card three screens up that nobody can see
            while the findings are landing. */}
        <AuditReadout />

        <span className="sa-bar-count">
          <b>{String(n).padStart(2, '0')}</b>
          <i>/{String(total || n).padStart(2, '0')} found</i>
        </span>
      </div>
    </div>
  )
}

/* ---------- the live account numbers, inside the bar ---------- */

function AuditReadout() {
  const { spend, conversions, costPer, found } = useAudit()
  const moved = found.length > 0

  return (
    <span className="sa-read">
      <span className="sa-read-cell">
        <b>${spend.toLocaleString()}</b>
        <i>spend</i>
      </span>
      <span className="sa-read-cell">
        <b className={'sa-read-live' + (moved ? ' is-moved' : '')} key={conversions}>
          {conversions}
        </b>
        <i>conversions</i>
      </span>
      <span className="sa-read-cell">
        <b className={'sa-read-live' + (moved ? ' is-moved' : '')} key={costPer}>
          ${costPer.toLocaleString()}
        </b>
        <i>each</i>
      </span>
    </span>
  )
}

/* ---------- an inline correction ---------- */

export function Fix({
  id, wrong, right, finding,
}: { id: string; wrong: string; right: string; finding: string }) {
  const { report } = useAudit()
  const ref = useRef<HTMLSpanElement | null>(null)
  const [on, setOn] = useState(false)

  useEffect(() => {
    const el = ref.current
    if (!el || on) return
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setOn(true)
      report({ id, label: finding })
      return
    }
    let timer: ReturnType<typeof setTimeout>
    const io = new IntersectionObserver(([e]) => {
      clearTimeout(timer)
      if (e.intersectionRatio < 0.9) return
      // A beat on the wrong wording first. A correction you did not see
      // happen is just text.
      timer = setTimeout(() => { setOn(true); report({ id, label: finding }) }, 520)
    }, { threshold: 0.9, rootMargin: '0px 0px -8% 0px' })
    io.observe(el)
    return () => {clearTimeout(timer); io.disconnect()}
  }, [on, id, finding, report])

  return (
    <span className={'sa-fix' + (on ? ' is-on' : '')} ref={ref}>
      <span className="sa-wrong">{wrong}</span>
      <span className="sa-right">{right}</span>
    </span>
  )
}

/* ---------- declares how many findings the page holds ---------- */

export function AuditTotal({ n }: { n: number }) {
  const { setTotal } = useAudit()
  useEffect(() => { setTotal(n) }, [n, setTotal])
  return null
}

/* ---------- the verdict ---------- */

export function Verdict() {
  const { found, total } = useAudit()
  const complete = total > 0 && found.length >= total

  return (
    <div className={'sa-verdict' + (complete ? ' is-complete' : '')}>
      <div className="sa-verdict-head">
        <span className="sa-verdict-label">What that pass turned up</span>
        <span className="sa-verdict-count">
          {String(found.length).padStart(2, '0')} findings
        </span>
      </div>

      <ol className="sa-verdict-list">
        {found.map((f, i) => (
          <li key={f.id} style={{ ['--i' as string]: i }}>
            <span className="sa-verdict-n">{String(i + 1).padStart(2, '0')}</span>
            <span className="sa-verdict-text">{f.label}</span>
          </li>
        ))}
        {found.length === 0 && (
          <li className="sa-verdict-empty">
            <span className="sa-verdict-text">
              Scroll back up. The findings land as you pass them.
            </span>
          </li>
        )}
      </ol>

      <p className="sa-verdict-foot">
        That was a sample account, and the whole pass took a page of reading. Yours
        takes longer and turns up different things, which is the point of doing it
        on your numbers rather than on an example.
      </p>
    </div>
  )
}
