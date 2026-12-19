'use client'

import {
  eligibleInquiry,
  paidCents,
  currentOutcome,
  saleCents,
  pipelineCents,
  sumDollars,
  isOpenPipeline,
  type RevenueRow,
} from '@/lib/dashboard-summary'
import { useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import Logo from '../components/Logo'
import { agencyHeartbeats, inviteAgencyClient, reviewAgencyInvite, setupAgencyClient } from './onboarding'
import AdminNav from '../components/AdminNav'
import '../dashboard/dashboard.css'
import './agency.css'

interface Agency {
  id: string
  name: string
  logo_url: string | null
  brand_color: string | null
  white_label: boolean
}

interface ClientRow {
  id: string
  name: string | null
  company_name: string | null
  active: boolean
  avg_lead_value: number | null
}

interface LeadRow extends RevenueRow {
  visitor_session_id?: string | null
  client_id: string
  status: string | null
  estimated_value: number | null
  converted_value: number | null
  created_at: string
  google_conversion_sent: boolean | null
  meta_conversion_sent: boolean | null
  suppressed_at: string | null
  email: string | null
  phone: string | null
  id?: string
  name?: string | null
}

function money(n: number): string {
  return n.toLocaleString('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: Number.isInteger(n) ? 0 : 2,
  })
}

const day = 86400000
function nameOf(c: ClientRow) {
  return c.company_name?.trim() || c.name || 'Unnamed client'
}
function summarize(rows: LeadRow[], now: number) {
  const identities = new Map<string, number>()
  let last = 0
  for (const r of rows) {
    last = Math.max(last, Date.parse(r.created_at))
    const key = r.email?.trim().toLowerCase() || r.phone?.trim()
    if (key) identities.set(key, (identities.get(key) || 0) + 1)
  }
  const waiting = rows
    .filter(
      (l) =>
        isOpenPipeline(l) &&
        l.status !== 'contacted' &&
        !currentOutcome(l, 'booking') &&
        !currentOutcome(l, 'reply') &&
        Date.parse(l.created_at) > now - 2 * day &&
        (l.email?.trim() || l.phone?.trim()),
    )
    .sort((a, b) => Date.parse(a.created_at) - Date.parse(b.created_at))
  return {
    rows,
    waiting,
    last,
    paid: sumDollars(rows, paidCents),
    sales: sumDollars(rows, saleCents),
    pipeline: sumDollars(rows, pipelineCents),
    returning: [...identities.values()].filter((n) => n > 1).length,
    meta: rows.filter((l) => l.meta_conversion_sent).length,
    google: rows.filter((l) => l.google_conversion_sent).length,
    converted: rows.filter((l) => l.status === 'converted').length,
  }
}
function age(now: number, then: number) {
  if (!then) return 'No captures'
  const mins = Math.max(0, Math.floor((now - then) / 60000))
  return mins < 1
    ? 'Just now'
    : mins < 60
      ? mins + 'm ago'
      : mins < 1440
        ? Math.floor(mins / 60) + 'h ago'
        : Math.floor(mins / 1440) + 'd ago'
}
export default function AgencyConsole() {
  const [fragment, update] = useState<string | null>(null)
  useEffect(() => {
    function change() {
      update(
        window.location.hash.startsWith('#join=')
          ? window.location.hash
          : window.location.hash.startsWith('#report=')
            ? window.location.hash.slice(8)
            : '',
      )
    }
    change()
    window.addEventListener('hashchange', change)
    return () => window.removeEventListener('hashchange', change)
  }, [])
  if (fragment === null) return null
  if (fragment.startsWith('#join=')) return <AcceptAgency key={fragment} token={fragment.slice(6)} />
  return fragment ? <SharedReport key={fragment} token={fragment} /> : <AgencyWorkspace />
}
function AgencyWorkspace() {
  const router = useRouter()
  const [loading, setLoading] = useState(true)
  const [agency, setAgency] = useState<Agency | null>(null)
  const [clients, setClients] = useState<ClientRow[]>([])
  const [leads, setLeads] = useState<LeadRow[]>([])
  const [notAgency, setNotAgency] = useState(false)
  const [failed, fail] = useState(false)
  const [revision, refresh] = useState(0)
  const [now, stamp] = useState(0)
  const [admin, setAdmin] = useState(false)
  useEffect(() => {
    let cancelled = false
    setLoading(true)
    fail(false)
    setNotAgency(false)
    async function load() {
      const {
        data: { user },
      } = await supabase.auth.getUser()
      if (!user) {
        router.replace('/login')
        return
      }

      const { data: ag, error: agencyError } = await supabase
        .from('agencies')
        .select('id, name, logo_url, brand_color, white_label')
        .eq('user_id', user.id)
        .maybeSingle()

      if (agencyError) throw agencyError
      if (!ag) {
        if (!cancelled) {
          setNotAgency(true)
          setLoading(false)
        }
        return
      }

      const {
        data: cl,
        error: clientError,
        count,
      } = await supabase
        .from('clients')
        .select('id, name, company_name, active, avg_lead_value', { count: 'exact' })
        .eq('agency_id', (ag as Agency).id)
        .order('company_name')

      if (clientError || !cl || cl.length !== count) throw Error('Incomplete client list')
      const { data: owner } = await supabase
        .from('clients')
        .select('is_admin')
        .eq('user_id', user.id)
        .maybeSingle()
      const asOf = Date.now()
      const ld: LeadRow[] = []
      const ids = cl.map((c) => c.id)
      for (let start = 0; start < ids.length; start += 40) {
        let offset = 0
        while (!cancelled) {
          const {
            data,
            error,
            count: total,
          } = await supabase
            .from('leads')
            .select(
              'id, client_id, visitor_session_id, name, status, estimated_value, converted_value, created_at, meta_conversion_sent, google_conversion_sent, suppressed_at, email, phone, suspected_bot, disqualified_at, proof_events',
              { count: 'exact' },
            )
            .in('client_id', ids.slice(start, start + 40))
            .neq('status', 'submitted')
            .lte('created_at', new Date(asOf).toISOString())
            .order('created_at', { ascending: false })
            .order('id')
            .range(offset, offset + 499)
          if (error || !data || total == null) throw Error('Incomplete inquiries')
          ld.push(...(data as LeadRow[]))
          offset += data.length
          if (offset >= total) break
          if (!data.length) throw Error('Incomplete page')
        }
        if (cancelled) return
      }
      if (!cancelled) {
        setAdmin(owner?.is_admin === true)
        setAgency(ag as Agency)
        setClients(cl as ClientRow[])
        setLeads(ld.filter(eligibleInquiry))
        stamp(asOf)
        setLoading(false)
      }
    }
    load().catch(() => {
      if (!cancelled) {
        fail(true)
        setLoading(false)
      }
    })
    return () => {
      cancelled = true
    }
  }, [router, revision])
  return (
    <div className="ag-wrap">
      <AdminNav />
      {loading ? (
        <div className="ag-loading" role="status">
          Loading agency dashboard…
        </div>
      ) : failed ? (
        <div className="ag-empty">
          <p role="alert">Couldn’t load the full report. Try again to refresh the totals.</p>
          <button onClick={() => refresh((n) => n + 1)}>Try again</button>
        </div>
      ) : notAgency || !agency ? (
        <div className="ag-empty">
          <h1>Agency dashboard</h1>
          <p>This account has no agency workspace. Contact ReCapture to set one up.</p>
        </div>
      ) : (
        <Portfolio
          agency={agency}
          clients={clients}
          leads={leads}
          now={now}
          admin={admin}
          refresh={() => refresh((n) => n + 1)}
          open={(id) => router.push('/dashboard?client=' + encodeURIComponent(id))}
        />
      )}
    </div>
  )
}
type ClientResult = ReturnType<typeof summarize> & { c: ClientRow; name: string }
function rankClients(
  report: ClientResult[],
  leads: LeadRow[],
  now: number,
  period: number,
  metric: string,
) {
  const prior = new Map<string, number>()
  if (period) {
    const cut = now - period * day
    for (const l of leads) {
      const t = Date.parse(l.created_at)
      if (t >= cut - period * day && t < cut)
        prior.set(l.client_id, (prior.get(l.client_id) || 0) + paidCents(l))
    }
  }
  const sorted = report
    .map((r) => {
      const previous = prior.get(r.c.id) || 0
      const delta = Math.round(r.paid * 100) - previous
      const score =
        metric === 'Growth'
          ? delta
          : metric === 'Follow-up'
            ? r.waiting.length
            : metric === 'Inquiries'
              ? r.rows.length
              : Math.round(r.paid * 100)
      return { r, previous, delta, score }
    })
    .filter((x) => metric !== 'Follow-up' || (x.r.c.active && x.score > 0))
    .sort(
      (a, b) => b.score - a.score || a.r.name.localeCompare(b.r.name) || a.r.c.id.localeCompare(b.r.c.id),
    )
  let rank = 0
  return sorted.map((item, i) => {
    if (!i || item.score !== sorted[i - 1].score) rank = i + 1
    return { ...item, rank }
  })
}
function executiveBrief(report: ClientResult[], leads: LeadRow[], now: number, period: number) {
  const growth = rankClients(report, leads, now, period, 'Growth')
  const next = rankClients(report, leads, now, period, 'Follow-up')
  const total = growth.reduce((n, r) => n + r.score, 0)
  const before = growth.reduce((n, r) => n + r.previous, 0)
  const best = growth[0],
    worst = growth[growth.length - 1]
  return {
    total,
    before,
    best: period && best?.score > 0 ? best : null,
    worst: period && worst?.score < 0 ? worst : null,
    next: next[0],
    waiting: next.reduce((n, r) => n + r.score, 0),
  }
}
function ExecutiveBrief({
  report,
  leads,
  period,
  now,
  detail,
}: {
  report: ClientResult[]
  leads: LeadRow[]
  period: number
  now: number
  detail: (id: string, lead?: string) => void
}) {
  const b = useMemo(() => executiveBrief(report, leads, now, period), [report, leads, now, period])
  const label =
    b.total === 0 ? 'No change' : money(Math.abs(b.total) / 100) + (b.total > 0 ? ' more' : ' less')
  return (
    <div className="execBrief">
      <small>Executive summary</small>
      <p>
        {period
          ? label +
            ' in logged payments compared with the previous ' +
            period +
            ' days (' +
            money(b.before / 100) +
            ').'
          : 'Choose a date range to compare payments.'}
      </p>
      {b.best && (
        <button onClick={() => detail(b.best!.r.c.id)}>
          <span>Largest gain · {b.best.r.name}</span>
          <b>+{money(b.best.score / 100)}</b>
        </button>
      )}
      {b.worst && (
        <button onClick={() => detail(b.worst!.r.c.id)}>
          <span>Largest drop · {b.worst.r.name}</span>
          <b>{money(b.worst.score / 100)}</b>
        </button>
      )}
      {b.next ? (
        <button onClick={() => detail(b.next.r.c.id, b.next.r.waiting[0]?.id)}>
          <span>Follow up · {b.next.r.name}</span>
          <b>
            {b.next.score} of {b.waiting} waiting
          </b>
        </button>
      ) : (
        <p>No pending follow-ups for active clients in the last 48 hours.</p>
      )}
    </div>
  )
}

function Rankings({
  report,
  leads,
  now,
  period,
  metric,
  measure,
  detail,
  close,
}: {
  report: ClientResult[]
  leads: LeadRow[]
  now: number
  period: number
  metric: string
  measure: (m: string) => void
  detail: (id: string, leadId?: string) => void
  close: () => void
}) {
  const [query, type] = useState(''),
    [limit, more] = useState(10)
  const ranked = useMemo(
    () => rankClients(report, leads, now, period, metric),
    [report, leads, now, period, metric],
  )
  const shown = ranked.filter((x) => x.r.name.toLowerCase().includes(query.trim().toLowerCase()))
  const peak = ranked.reduce((n, x) => Math.max(n, Math.abs(x.score)), 1)
  const signed = (n: number) => (n > 0 ? '+' : '') + money(n / 100)
  const growth = metric === 'Growth',
    follow = metric === 'Follow-up'
  const value = (n: number) =>
    growth ? signed(n) : metric === 'Payments' ? money(n / 100) : n.toLocaleString()
  return (
    <section className="prBoard" aria-label="Agency performance rankings">
      <div className="bkLine">
        <div>
          <small>Agency performance</small>
          <h2>Client rankings</h2>
        </div>
        <button onClick={close}>Overview</button>
      </div>
      <div className="prModes">
        {['Payments', 'Growth', 'Inquiries', 'Follow-up'].map((m) => (
          <button
            key={m}
            disabled={m === 'Growth' && !period}
            aria-pressed={m === metric}
            onClick={() => {
              measure(m)
              more(10)
            }}
          >
            {m}
          </button>
        ))}
      </div>
      <p>
        {follow
          ? 'Active clients ranked by contactable inquiries awaiting follow-up in the last 48 hours. Select a client to see the oldest one first.'
          : growth
            ? 'Change in net payments logged for inquiries from the last ' +
              period +
              ' days versus the previous ' +
              period +
              ' days. Bars extend left for declines and right for gains.'
            : metric === 'Payments'
              ? 'Latest net payments grouped by inquiry date. Recorded sales and open estimates are excluded.'
              : 'Eligible inquiries by client, including returning prospects.'}
      </p>
      {!period && !follow && <p>Choose 7, 30 or 90 days to compare payment growth.</p>}
      <div className="prControls">
        <input
          type="search"
          aria-label="Find ranked client"
          placeholder="Find a client"
          value={query}
          onChange={(e) => {
            type(e.target.value)
            more(10)
          }}
        />
        <p role="status">
          {shown.length} of {ranked.length} clients ·{' '}
          {follow ? 'Last 48 hours' : period ? 'Last ' + period + ' days' : 'All time'}
        </p>
      </div>
      {shown.slice(0, limit).map(({ r, rank, score, previous, delta }) => (
        <button
          className="prRow"
          key={r.c.id}
          onClick={() => detail(r.c.id, follow ? r.waiting[0]?.id : undefined)}
        >
          <span className="prNum">{String(rank).padStart(2, '0')}</span>
          <span className="prClient">
            <b>{r.name}</b>
            {!r.c.active && ' · Inactive'}
            <span>
              {follow
                ? 'Oldest · ' + age(now, Date.parse(r.waiting[0].created_at))
                : growth
                  ? 'Prior ' + money(previous / 100) + ' · Current ' + money(r.paid)
                  : metric === 'Payments'
                    ? r.rows.length + ' inquiries'
                    : money(r.paid) + ' logged'}
            </span>
          </span>
          <span aria-hidden="true" className={growth ? 'prBar prMid' : 'prBar'}>
            <i
              style={{
                width: ((growth ? 50 : 100) * Math.abs(score)) / peak + '%',
                left: growth ? (score < 0 ? 50 - (50 * Math.abs(score)) / peak : 50) + '%' : '0',
              }}
              data-down={score < 0}
            />
          </span>
          <span className="prAmount">
            <b data-down={score < 0}>{value(score)}</b>
            <span>
              {follow
                ? 'waiting'
                : growth
                  ? previous === 0 && delta > 0
                    ? 'From zero'
                    : delta === 0
                      ? 'Unchanged'
                      : 'vs. prior'
                  : metric === 'Payments' && period
                    ? signed(delta) + ' vs. prior'
                    : metric === 'Inquiries'
                      ? 'inquiries'
                      : 'logged'}
            </span>
          </span>
        </button>
      ))}
      {!shown.length && (
        <p>
          {query
            ? 'No clients match your search.'
            : follow
              ? 'No active clients have inquiries awaiting follow-up.'
              : 'No linked clients yet.'}
        </p>
      )}
      {shown.length > limit && <button onClick={() => more(limit + 10)}>Show more clients</button>}
    </section>
  )
}

function Portfolio({
  agency,
  clients,
  leads,
  now,
  refresh,
  admin,
  open,
}: {
  agency: Agency
  clients: ClientRow[]
  leads: LeadRow[]
  now: number
  refresh: () => void
  admin: boolean
  open: (id: string) => void
}) {
  const [setup, startSetup] = useState<string | null>(null)
  const [reportId, reportFor] = useState('')
  const [period, range] = useState(30)
  const [query, search] = useState('')
  const [view, select] = useState('Clients')
  const [priority, pin] = useState('')
  const [focus, choose] = useState('')
  const [ranking, expandRanking] = useState(false)
  const [metric, measure] = useState('Payments')
  const [more, show] = useState(10)
  const [sort, order] = useState('Follow-up')
  const report = useMemo(() => {
    const groups = new Map<string, LeadRow[]>(clients.map((c) => [c.id, []]))
    for (const l of leads)
      if (!period || Date.parse(l.created_at) >= now - period * day) groups.get(l.client_id)?.push(l)
    return clients.map((c) => ({ c, name: nameOf(c), ...summarize(groups.get(c.id) || [], now) }))
  }, [clients, leads, period, now])
  const all = report.flatMap((r) => r.rows)
  const waiting = report
    .flatMap((r) => r.waiting.map((l) => ({ l, r })))
    .sort((a, b) => Date.parse(a.l.created_at) - Date.parse(b.l.created_at))
  const matches = (v: string) => v.toLowerCase().includes(query.trim().toLowerCase())
  const list = report
    .filter((r) => matches(r.name))
    .sort(
      (a, b) =>
        (sort === 'Payments'
          ? b.paid - a.paid
          : sort === 'Inquiries'
            ? b.rows.length - a.rows.length
            : sort === 'Follow-up'
              ? b.waiting.length - a.waiting.length
              : 0) || a.name.localeCompare(b.name),
    )
  const queue = waiting.filter(
    ({ l, r }) =>
      matches(r.name) || matches(l.name || '') || matches(l.email || '') || matches(l.phone || ''),
  )
  const amount = (r: (typeof report)[number]) => (metric === 'Payments' ? r.paid : r.rows.length)
  const leaders = [...report]
    .filter((r) => amount(r) > 0)
    .sort((a, b) => amount(b) - amount(a))
    .slice(0, 4)
  const selected = report.find((r) => r.c.id === focus)
  const paid = sumDollars(all, paidCents)
  const format = (n: number) => (metric === 'Payments' ? money(n) : n.toLocaleString())
  const changeView = (v: string) => {
    select(v)
    choose('')
    search('')
    show(10)
  }
  function detail(id: string, leadId = '') {
    pin(leadId)
    choose(id)
    show(10)
    requestAnimationFrame(() => {
      const el = document.getElementById('agencyList')
      el?.focus({ preventScroll: true })
      el?.scrollIntoView({ block: 'start' })
    })
  }
  if (setup !== null)
    return (
      <ClientSetup
        clients={clients}
        initial={setup}
        close={() => startSetup(null)}
        refresh={() => {
          startSetup(null)
          refresh()
        }}
      />
    )
  if (reportId)
    return (
      <Reports
        key={reportId}
        clients={clients}
        agency={agency}
        leads={leads}
        now={now}
        initial={reportId}
        close={() => reportFor('')}
      />
    )
  return (
    <main className="book">
      <style>{bookStyles}</style>
      <header>
        <div>
          <small>Agency dashboard</small>
          <h1>{agency.name}</h1>
          <p>
            {clients.filter((c) => c.active).length} active of {clients.length} clients · Updated{' '}
            {new Date(now).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}
          </p>
        </div>
        <div className="bkTools">
          <button onClick={() => startSetup('')}>Add client</button>
          <button
            disabled={!clients.length}
            onClick={() => reportFor(selected?.c.id || clients[0]?.id || '')}
          >
            Client reports
          </button>
          <select
            aria-label="Reporting period"
            value={period}
            onChange={(e) => {
              if (!Number(e.target.value) && metric === 'Growth') measure('Payments')
              range(Number(e.target.value))
              show(10)
            }}
          >
            {[7, 30, 90, 0].map((n) => (
              <option value={n} key={n}>
                {n ? 'Last ' + n + ' days' : 'All time'}
              </option>
            ))}
          </select>
          <button onClick={refresh}>Refresh</button>
        </div>
      </header>
      <Heartbeats agencyId={agency.id} clients={clients} setup={startSetup} />
      {ranking ? (
        <Rankings
          report={report}
          leads={leads}
          now={now}
          period={period}
          metric={metric}
          measure={measure}
          detail={detail}
          close={() => {
            expandRanking(false)
            if (metric === 'Growth' || metric === 'Follow-up') measure('Payments')
          }}
        />
      ) : (
        <section className="bkHero">
          <div>
            <small>Logged payments</small>
            <strong>{money(paid)}</strong>
            <p>
              {all.filter((l) => paidCents(l) > 0).length} paid inquiries ·{' '}
              {money(sumDollars(all, saleCents))} in recorded sales
            </p>
            <ExecutiveBrief report={report} leads={leads} period={period} now={now} detail={detail} />
            <p className="bkNote">
              Grouped by inquiry date. Payments reflect the latest net total logged for each inquiry.
            </p>
          </div>
          <div className="bkRank">
            <div className="bkLine">
              <b>Top clients</b>
              <select aria-label="Rank clients by" value={metric} onChange={(e) => measure(e.target.value)}>
                <option>Payments</option>
                <option>Inquiries</option>
              </select>
            </div>
            {leaders.length ? (
              leaders.map((r) => (
                <button key={r.c.id + metric} onClick={() => detail(r.c.id)}>
                  <span className="bkLine">
                    <span>{r.name}</span>
                    <b>{format(amount(r))}</b>
                  </span>
                  <span className="bkTrack">
                    <i
                      style={{
                        width: (100 * amount(r)) / amount(leaders[0]) + '%',
                      }}
                    />
                  </span>
                </button>
              ))
            ) : (
              <p>No {metric.toLowerCase()} in this period.</p>
            )}
            <button className="prOpen" onClick={() => expandRanking(true)}>
              View performance rankings
            </button>
          </div>
        </section>
      )}
      <div className="bkMetrics">
        {[
          ['Inquiries', all.length],
          ['Returning prospects', report.reduce((n, r) => n + r.returning, 0)],
          ['Conversions', all.filter((l) => l.status === 'converted').length],
          ['Open pipeline', money(sumDollars(all, pipelineCents))],
        ].map(([label, value]) => (
          <div key={label}>
            {label}
            <b>{value}</b>
          </div>
        ))}
      </div>
      <button
        className="bkAttention"
        onClick={() => {
          changeView('Follow-up')
          detail('')
        }}
      >
        <span>
          <b>{waiting.length} awaiting follow-up</b> · Last 48 hours
        </span>
        <span>
          {money(
            sumDollars(
              waiting.map((w) => w.l),
              pipelineCents,
            ),
          )}{' '}
          estimated
        </span>
      </button>
      <section id="agencyList" tabIndex={-1}>
        {selected ? (
          <>
            <div className="bkLine">
              <button onClick={() => choose('')}>Back to {view.toLowerCase()}</button>
              {admin && <button onClick={() => open(focus)}>Open dashboard</button>}
            </div>
            <h2>{selected.name}</h2>
            {selected.c.active && (
              <button
                onClick={() => {
                  startSetup(selected.c.id)
                  window.scrollTo(0, 0)
                }}
              >
                Tracking setup
              </button>
            )}
            <button
              onClick={() => {
                reportFor(selected.c.id)
                window.scrollTo(0, 0)
              }}
            >
              Client report
            </button>
            <p>
              {selected.c.active ? 'Active' : 'Inactive'} · {selected.rows.length} inquiries ·{' '}
              {selected.waiting.length} awaiting follow-up
            </p>
            <div className="bkMetrics">
              {[
                ['Recorded sales', money(selected.sales)],
                ['Logged payments', money(selected.paid)],
                ['Meta signals sent', selected.meta],
                ['Google signals sent', selected.google],
              ].map(([label, n]) => (
                <div key={label}>
                  {label}
                  <b>{n}</b>
                </div>
              ))}
            </div>
            <p>
              {selected.returning} returning prospects · {selected.converted} conversions ·{' '}
              {money(selected.pipeline)} open pipeline
            </p>
            <h3>Inquiry history</h3>
            {selected.rows
              .slice()
              .sort((a, b) => Number(b.id === priority) - Number(a.id === priority))
              .slice(0, more)
              .map((l) => (
                <div className="bkItem" key={l.id}>
                  <div>
                    {priority === l.id && <small>Selected inquiry</small>}
                    <b>{l.name || 'Unnamed inquiry'}</b>
                    <p>
                      {age(now, Date.parse(l.created_at))} · {l.status || 'Unknown'}
                    </p>
                  </div>
                  <div>
                    {l.suppressed_at ? 'Contact suppressed' : l.email || l.phone || 'No contact details'}
                  </div>
                  <div>
                    {money(saleCents(l) / 100)} sale<p>{money(paidCents(l) / 100)} paid</p>
                  </div>
                </div>
              ))}
            {!selected.rows.length && <p>No inquiries in this period.</p>}
          </>
        ) : (
          <>
            <div className="bkLine bkFilters">
              <nav aria-label="Agency reports">
                {['Clients', 'Follow-up'].map((v) => (
                  <button key={v} onClick={() => changeView(v)} aria-pressed={view === v}>
                    {v}
                  </button>
                ))}
              </nav>
              <div className="bkTools">
                <input
                  type="search"
                  aria-label="Search results"
                  placeholder={view === 'Clients' ? 'Search clients' : 'Client or contact'}
                  value={query}
                  onChange={(e) => {
                    search(e.target.value)
                    show(10)
                  }}
                />
                {view === 'Clients' && (
                  <select aria-label="Sort clients by" value={sort} onChange={(e) => order(e.target.value)}>
                    {['Follow-up', 'Payments', 'Inquiries', 'Name'].map((n) => (
                      <option key={n}>{n}</option>
                    ))}
                  </select>
                )}
              </div>
            </div>
            {view === 'Clients' ? (
              <>
                {list.slice(0, more).map((r) => (
                  <button className="bkClient" key={r.c.id} onClick={() => detail(r.c.id)}>
                    <span>
                      <b>{r.name}</b>
                      <span>
                        {r.c.active ? 'Active' : 'Inactive'} · {age(now, r.last)}
                      </span>
                    </span>
                    <span>
                      Inquiries<b>{r.rows.length}</b>
                    </span>
                    <span>
                      Sales<b>{money(r.sales)}</b>
                    </span>
                    <span>
                      Payments<b>{money(r.paid)}</b>
                    </span>
                    <span>
                      Follow-up<b className={r.waiting.length ? 'bkHot' : ''}>{r.waiting.length}</b>
                    </span>
                  </button>
                ))}
                {!list.length && (
                  <p>{clients.length ? 'No matching clients.' : 'No clients linked to this agency yet.'}</p>
                )}
              </>
            ) : (
              <>
                <p>Oldest first. Select an inquiry to review that client’s history.</p>
                {queue.slice(0, more).map(({ l, r }) => (
                  <button key={l.id} className="bkItem" onClick={() => detail(r.c.id, l.id)}>
                    <span>
                      <b>{l.name || 'Unnamed inquiry'}</b>
                      <span>{r.name}</span>
                    </span>
                    <span>{l.email || l.phone}</span>
                    <span>
                      {money(pipelineCents(l) / 100)} est.<span>{age(now, Date.parse(l.created_at))}</span>
                    </span>
                  </button>
                ))}
                {!queue.length && (
                  <p>
                    {query
                      ? 'No matching inquiries.'
                      : 'No eligible inquiries awaiting contact in the last 48 hours.'}
                  </p>
                )}
              </>
            )}
          </>
        )}
        {more < (selected ? selected.rows.length : view === 'Clients' ? list.length : queue.length) && (
          <button onClick={() => show((n) => n + 10)}>Show more</button>
        )}
      </section>
    </main>
  )
}
type Reading = { id: string; last: string | null; state: 'ok' | 'missing' | 'error' }
const signals = ['Setup needed', 'Unavailable', 'No visits yet', 'Quiet 24h', 'Visit in 24h', 'Checking']
function signalFor(r: Reading | undefined, at: number) {
  if (!r) return 5
  if (r.state === 'missing') return 0
  if (r.state === 'error') return 1
  if (!r.last) return 2
  const t = Date.parse(r.last)
  if (!Number.isFinite(t) || t > at + 60000) return 1
  return t >= at - day ? 4 : 3
}
function AgencyHeart({ recent }: { recent: boolean }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" width="22" height="22" className={recent ? 'phBeat' : ''}>
      <path fill="currentColor" d="M12 22C9 19 1 14 1 8a6 6 0 0 1 11-3 6 6 0 0 1 11 3c0 6-8 11-11 14Z" />
      <path fill="none" stroke="#151518" strokeWidth="1.8" d="M2 11h5l2-4 4 9 2-5h7" />
    </svg>
  )
}
type PulseRow = { c: ClientRow; s: number; last?: string | null }
type AlertPrefs = { hours: number; until: Record<string, number> }
function readAlerts(key: string): AlertPrefs {
  try {
    const p = JSON.parse(localStorage.getItem(key) || 'null')
    if (p && [24, 48, 72].includes(p.hours) && p.until && typeof p.until === 'object') return p
  } catch {}
  return { hours: 24, until: {} }
}
function alertList(rows: PulseRow[], stamp: number, prefs: AlertPrefs) {
  return rows.flatMap(({ c, s, last }) => {
    if (!stamp || s >= 4) return []
    const elapsed = s === 3 && last ? stamp - Date.parse(last) : 0
    if (s === 3 && elapsed <= prefs.hours * 3600000) return []
    const key = JSON.stringify([c.id, s, s === 3 ? last : null])
    const until = prefs.until[key]
    const snoozed = Number.isFinite(until) && until > stamp
    const title = [
      'Missing tracking key',
      'Check unavailable',
      'No visit recorded',
      Math.floor(elapsed / 3600000) + 'h since last visit',
    ][s]
    const message = [
      'Ask ReCapture to provision a tracking key before installing the script.',
      'Retry the check before changing the installation.',
      'Confirm the script is published, then open a form page to check for a visit.',
      'Compare this gap with normal traffic before checking the installation.',
    ][s]
    return [{ c, s, key, until, snoozed, title, message }]
  })
}
function AgencyAlerts({
  agencyId,
  rows,
  stamp,
  setup,
  recheck,
  busy,
}: {
  agencyId: string
  rows: PulseRow[]
  stamp: number
  setup: (id: string) => void
  recheck: () => void
  busy: boolean
}) {
  const key = 'recapture:agency-alerts:v1:' + agencyId
  const [prefs, change] = useState(() => readAlerts(key))
  const [open, toggle] = useState(false),
    [later, viewLater] = useState(false),
    [temporary, warn] = useState(false)
  const alerts = alertList(rows, stamp, prefs)
  const waiting = alerts.filter((a) => !a.snoozed)
  const showing = alerts.filter((a) => a.snoozed === later)
  function save(hours: number, id?: string, until?: number) {
    const active = new Set(alerts.map((a) => a.key))
    const next = {
      hours,
      until: Object.fromEntries(
        Object.entries(prefs.until).filter(([k, v]) => v > Date.now() && active.has(k)),
      ),
    }
    if (id) {
      if (until) next.until[id] = until
      else delete next.until[id]
    }
    change(next)
    try {
      localStorage.setItem(key, JSON.stringify(next))
      warn(false)
    } catch {
      warn(true)
    }
  }
  useEffect(() => {
    if (stamp && Object.keys(prefs.until).length > alerts.filter((a) => a.snoozed).length) save(prefs.hours)
  }, [stamp])
  const preview = waiting[0]
  return (
    <div className="aa">
      <button className="aaHead" aria-expanded={open} aria-controls="aaInbox" onClick={() => toggle(!open)}>
        <svg
          width="22"
          height="22"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M5 10a7 7 0 0 1 14 0c0 5 2 5 2 7H3c0-2 2-2 2-7M10 20q2 3 4 0" />
        </svg>
        <b>Agency alerts</b>
        <span className="aaCount" aria-live="polite">
          {stamp ? waiting.length + ' open' : 'Checking'}
        </span>
        <span className="aaBrief">
          {preview
            ? nameOf(preview.c) + ' · ' + preview.title
            : stamp
              ? alerts.length
                ? 'All current alerts snoozed'
                : 'No open alerts'
              : 'Waiting for heartbeats'}
        </span>
        <span>{open ? 'Hide' : 'View'}</span>
      </button>
      <div id="aaInbox" hidden={!open}>
        <div className="aaBar">
          <button aria-pressed={!later} onClick={() => viewLater(false)}>
            Open ({waiting.length})
          </button>
          <button aria-pressed={later} onClick={() => viewLater(true)}>
            Snoozed ({alerts.length - waiting.length})
          </button>
          <label>
            Traffic quiet for{' '}
            <select value={prefs.hours} onChange={(e) => save(Number(e.target.value))}>
              {[24, 48, 72].map((h) => (
                <option key={h} value={h}>
                  {h} hours
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="aaQueue">
          {showing.map((a) => (
            <div className="aaItem" key={a.key}>
              <div>
                <b>{nameOf(a.c)}</b>
                <span data-s={a.s}>{a.title}</span>
                <p>{later ? 'Snoozed until ' + new Date(a.until).toLocaleString() : a.message}</p>
              </div>
              <div className="aaButtons">
                {later ? (
                  <button onClick={() => save(prefs.hours, a.key)}>Restore</button>
                ) : (
                  <>
                    {a.s === 1 ? (
                      <button disabled={busy} onClick={recheck}>
                        {busy ? 'Checking…' : 'Retry checks'}
                      </button>
                    ) : a.s === 0 ? (
                      <a href="tel:+18886060630">Call ReCapture</a>
                    ) : (
                      <button
                        onClick={() => {
                          setup(a.c.id)
                          window.scrollTo(0, 0)
                        }}
                      >
                        Check site
                      </button>
                    )}
                    <button
                      aria-label={'Snooze ' + nameOf(a.c) + ' for 24 hours'}
                      onClick={() => save(prefs.hours, a.key, Date.now() + day)}
                    >
                      Snooze 24h
                    </button>
                  </>
                )}
              </div>
            </div>
          ))}
          {!showing.length && (
            <p role="status">
              {!stamp ? 'Checking clients…' : later ? 'No snoozed alerts.' : 'No open alerts.'}
            </p>
          )}
        </div>
        <p>
          Checks run every two minutes while this dashboard is visible. Alerts clear when the issue clears.
          The traffic threshold only affects sites with a previous visit. Preferences stay in this browser.
        </p>
        {temporary && <p role="alert">Storage unavailable. Changes last until you leave this screen.</p>}
      </div>
    </div>
  )
}

function Heartbeats({
  agencyId,
  clients,
  setup,
}: {
  agencyId: string
  clients: ClientRow[]
  setup: (id: string) => void
}) {
  const active = useMemo(() => clients.filter((c) => c.active), [clients])
  const [expanded, toggle] = useState(false),
    [filter, pick] = useState(-1),
    [search, type] = useState('')
  const [saved, save] = useState<Map<string, Reading>>(new Map()),
    [stamp, time] = useState(0),
    [busy, working] = useState(true),
    [revision, refresh] = useState(0)
  useEffect(() => {
    let off = false,
      timer = 0,
      running = false
    async function read() {
      if (off || running || document.hidden || !active.length) return
      running = true
      working(true)
      const next = new Map<string, Reading>()
      try {
        const token = await accessToken()
        for (let i = 0; i < active.length && !off; i += 20) {
          const ids = active.slice(i, i + 20).map((c) => c.id)
          try {
            const batch = await agencyHeartbeats(token, ids)
            for (const row of batch) next.set(row.id, row)
          } catch {
            continue
          }
        }
      } catch {
        /* Missing readings are unavailable, never counted as quiet. */
      }
      if (off) return
      for (const c of active) if (!next.has(c.id)) next.set(c.id, { id: c.id, state: 'error', last: null })
      save(next)
      time(Date.now())
      working(false)
      running = false
      timer = window.setTimeout(read, 120000)
    }
    function visibility() {
      clearTimeout(timer)
      if (!document.hidden) void read()
    }
    void read()
    document.addEventListener('visibilitychange', visibility)
    return () => {
      off = true
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', visibility)
    }
  }, [active, revision])
  if (!active.length) return null
  const rows = active
    .map((c) => ({ c, s: signalFor(saved.get(c.id), stamp), last: saved.get(c.id)?.last }))
    .sort((a, b) => a.s - b.s || nameOf(a.c).localeCompare(nameOf(b.c)))
  const counts = signals.map((_, i) => rows.filter((row) => row.s === i).length)
  const visible = rows.filter(
    ({ c, s }) =>
      (filter === -1 || filter === s) && nameOf(c).toLowerCase().includes(search.trim().toLowerCase()),
  )
  return (
    <section className="ph" aria-label="Client heartbeats">
      <button
        className="phToggle"
        aria-expanded={expanded}
        aria-controls="phPanel"
        onClick={() => toggle(!expanded)}
      >
        <span className="phName">
          <AgencyHeart recent={counts[4] > 0} />
          Heartbeat
        </span>
        <span>
          {!stamp
            ? 'Checking sites…'
            : counts[4] + ' of ' + rows.length + ' active clients with visits in 24h'}
        </span>
        <span className="phStrip" aria-hidden="true">
          {rows.slice(0, 32).map(({ s, c }) => (
            <i data-s={s} key={c.id} />
          ))}
        </span>
        <span>{expanded ? 'Hide' : 'Review'}</span>
      </button>
      <div id="phPanel" hidden={!expanded}>
        <div className="phFilters">
          {[-1, 4, 3, 2, 0, 1].map((i) => (
            <button key={i} aria-pressed={filter === i} onClick={() => pick(i)}>
              {i === -1 ? 'All' : signals[i]} <b>{i === -1 ? rows.length : counts[i]}</b>
            </button>
          ))}
        </div>
        <div className="phTools">
          <input
            aria-label="Search active clients"
            type="search"
            value={search}
            onChange={(e) => type(e.target.value)}
            placeholder="Find a client"
          />
          <p role="status">{busy ? 'Checking…' : 'Checked ' + new Date(stamp).toLocaleTimeString()}</p>
          <button disabled={busy} onClick={() => refresh((v) => v + 1)}>
            Check now
          </button>
        </div>
        <div className="phList">
          {visible.map(({ c, s, last }) => (
            <div className="phRow" key={c.id}>
              <b>{nameOf(c)}</b>
              <span data-s={s}>
                <AgencyHeart recent={s === 4} />
                {signals[s]}
              </span>
              <p>
                {last && (s === 3 || s === 4)
                  ? 'Last visit · ' + new Date(last).toLocaleString()
                  : ['No tracking key', 'Check failed', 'No recorded activity', '', '', 'Checking…'][s]}
              </p>
              <button
                onClick={() => {
                  setup(c.id)
                  window.scrollTo(0, 0)
                }}
                aria-label={'Tracking setup for ' + nameOf(c)}
              >
                Tracking setup
              </button>
            </div>
          ))}
          {!visible.length && <p>No clients match these filters.</p>}
        </div>
        <p>
          Orange means a visit in the past 24 hours. Gold means the last visit was earlier. Gray means no
          visit is visible. Pink flags missing keys or failed checks. A quiet day alone doesn’t mean
          tracking stopped.
        </p>
      </div>
      <AgencyAlerts
        key={agencyId}
        agencyId={agencyId}
        rows={rows}
        stamp={stamp}
        busy={busy}
        recheck={() => refresh((v) => v + 1)}
        setup={setup}
      />
    </section>
  )
}

const bookStyles = `
.execBrief{margin:22px 0 10px;border-top:1px solid #ffffff24;padding-top:18px}
.execBrief p{margin-bottom:12px}
.book .execBrief button{display:flex;justify-content:space-between;align-items:center;gap:12px;width:100%;padding:10px 0;background:none;border:0;border-top:1px solid #ffffff18;text-align:left;border-radius:0;font-size:13px}
.execBrief button b{color:#ffaf84;text-align:right}
.book .execBrief button:hover{color:var(--accent)}
.prBoard{border:1px solid var(--line);border-radius:18px;padding:26px 30px;background:radial-gradient(ellipse at top left,#362016,transparent 45%),#111114;font-variant-numeric:tabular-nums}
.prBoard h2{margin:6px 0}
.prModes{display:grid;grid-template-columns:repeat(4,1fr);gap:5px;margin:20px 0 14px}
.prModes button{background:#ffffff04;border:0;border-bottom:2px solid #38383e;border-radius:8px 8px 0 0;color:#cbcad1}
.prModes button[aria-pressed=true]{background:linear-gradient(transparent,#ff78332b);border-color:var(--accent);color:#ffad83;font-weight:650}
.prModes button:disabled{opacity:.6;cursor:default}
.prControls{display:flex;justify-content:space-between;align-items:center;gap:10px;margin:18px 0 12px;flex-wrap:wrap}
.book button.prRow{display:grid;grid-template-columns:38px minmax(0,1.2fr) minmax(0,1fr) minmax(135px,.65fr);align-items:center;gap:14px;text-align:left;width:100%;background:none;border:none;border-top:1px solid var(--line);border-radius:0;padding:17px 6px}
.book button.prRow:hover{background:#ffffff06}
.prNum{color:var(--accent);letter-spacing:.06em;font-size:13px}
.prClient b,.prAmount b{font-size:16px;letter-spacing:-.02em}
.prClient span,.prAmount span{display:block;color:var(--muted);font-size:13px;margin-top:3px}
.prAmount{text-align:right}.prAmount b{font-size:19px}.prAmount b[data-down=true]{color:#ffa3ae}
.prBar{height:8px;position:relative;background:#ffffff12;border-radius:2px}
.prBar i{position:absolute;height:100%;background:linear-gradient(100deg,#fa6028,#ffb679);border-radius:2px;transition:width .36s ease,left .36s ease}
.prBar i[data-down=true]{background:linear-gradient(90deg,#ffa6ac,#ce616a)}
.prMid:after{content:'';position:absolute;left:50%;top:-5px;height:18px;width:1px;background:#dadade}
.book .bkRank .prOpen{color:var(--accent);font-weight:650;border-top:1px solid var(--line);margin-top:10px;text-align:center}
@media(prefers-reduced-motion:reduce){.prBar i{transition:none}}
@media(max-width:720px){.prBoard{padding:18px 14px}.prModes{grid-template-columns:1fr 1fr}.prControls input{width:100%;font-size:16px}.book button.prRow{grid-template-columns:21px minmax(0,1fr) minmax(0,.8fr);gap:10px;padding:15px 0}.prAmount{grid-row:1;grid-column:3}.prBar{grid-row:2;grid-column:2/4;height:6px}.prClient b,.prAmount b{font-size:15px}.prClient span,.prAmount span{font-size:12px}.prBoard h2{font-size:22px}.prBoard .bkLine{flex-wrap:wrap}}
.aa{border-top:1px solid var(--line);background:#121214}
.aa .aaHead{display:grid;grid-template-columns:auto auto auto minmax(0,1fr) auto;gap:12px;text-align:left;align-items:center;width:100%;background:none;border:0;padding:16px 20px}
.aaHead svg,.aaCount,.aaHead span:last-child,.aaButtons a{color:var(--accent)}
.aaHead b{font-size:16px}
.aaCount{font-weight:650;font-variant-numeric:tabular-nums}
.aaBrief{color:var(--muted);text-overflow:ellipsis;white-space:nowrap;overflow:hidden}
#aaInbox{padding:0 20px 14px}
.aaBar,.aaItem,.aaButtons{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.aaBar{padding:6px 0 14px}
.aaBar label{margin-left:auto;color:var(--muted)}
.aaBar button[aria-pressed=true]{background:#39231b;border-color:var(--accent)}
.aaItem{border-top:1px solid var(--line);padding:16px 0;justify-content:space-between}
.aaItem>div:first-child{flex:1 1 300px;min-width:0}
.aaItem b{font-size:16px;margin-right:12px}
.aaItem span{display:inline-block;font-weight:600}
.aaButtons button,.aaButtons a{font-size:13px}
.aaButtons a{display:flex;align-items:center;min-height:44px;padding:0 6px}
.aaQueue{max-height:410px;overflow:auto;scrollbar-gutter:stable}
@media(max-width:700px){.aa .aaHead{grid-template-columns:auto 1fr auto auto;padding:14px;gap:8px}.aaHead b{font-size:14px}.aaBrief{grid-column:1/-1;grid-row:2;font-size:13px}.aaBar label{display:flex;align-items:center;justify-content:space-between;width:100%;margin:6px 0 0}.aaBar button,.aaButtons>*{flex:1;padding-inline:6px}.aaButtons{width:100%}.aaItem b{display:block}.aaButtons a{justify-content:center}#aaInbox{padding-inline:14px}}
.ph{margin:0 0 16px;background:linear-gradient(115deg,#211a17,#121215 50%);border:1px solid var(--line);border-radius:16px;overflow:hidden}
.ph .phToggle,.phTools,.phName,.phRow span,.phFilters,.phStrip{display:flex;align-items:center;gap:10px}
.ph .phToggle{background:none;border:0;width:100%;padding:17px 20px;text-align:left;justify-content:space-between;gap:18px;flex-wrap:wrap}
.ph .phToggle:hover{background:#ffffff06}
.phToggle span:nth-child(2){color:#cccbd1}
.phName{font-weight:650;font-size:16px}
.phName svg,.phToggle span:last-child,.ph [data-s="4"]{color:#ff8954}
.phStrip{flex:1;gap:4px;justify-content:center}
.phStrip i{height:18px;flex:1;max-width:28px;background:currentColor;border-radius:3px}
.ph [data-s]{color:#aaaab3}
.ph [data-s="0"],.ph [data-s="1"]{color:#ff9ca8}
.ph [data-s="3"]{color:#efc172}
#phPanel{padding:18px 20px;border-top:1px solid var(--line)}
.phFilters,.phTools{flex-wrap:wrap;margin-bottom:14px}
.phFilters button{font-size:13px;flex:1 0 auto}
.phFilters button[aria-pressed=true]{background:#39231b;border-color:#fb8047}
.phFilters b{margin-left:6px;color:#ffac83}
.phTools input{flex:1;min-width:150px}
.phList{max-height:420px;overflow:auto;margin-bottom:14px}
.phRow{display:grid;align-items:center;grid-template-columns:1fr 1fr 1.45fr auto;gap:12px;padding:12px 0;border-top:1px solid var(--line)}
.phRow svg{flex:none}
@media(prefers-reduced-motion:no-preference){.phBeat{animation:phBeat 2s ease-in-out infinite}}
@keyframes phBeat{0%,28%,100%{transform:scale(1)}9%,20%{transform:scale(1.12)}14%{transform:scale(.97)}}
@media(max-width:760px){.ph .phToggle{display:grid;grid-template-columns:1fr auto;gap:6px 12px;padding:15px}.phToggle span:nth-child(2){grid-row:2;grid-column:1/-1;font-size:13px}.phStrip{grid-row:3;grid-column:1/-1;justify-content:start;margin-top:6px}.phStrip i{height:5px;max-width:none}.phRow{grid-template-columns:minmax(0,1fr) auto;font-size:13px;gap:8px}.phRow button{padding:8px;font-size:12px}.phRow span{justify-self:end;gap:5px}.phRow svg{width:16px}#phPanel{padding:14px}.phTools input{flex-basis:100%}.phTools{justify-content:space-between}.phFilters{display:grid;grid-template-columns:1fr 1fr;gap:6px}.phFilters button{padding:7px 3px}}
.book{max-width:1160px;margin:auto;padding:36px 24px;--accent:#ff8954;--line:#323236;--muted:#b2b2bd;color:#fafafa;font:14px/1.5 var(--font-geist-sans,Geist),sans-serif;overflow-wrap:anywhere}
.book *{box-sizing:border-box}
.book p{margin:6px 0;color:var(--muted);font-size:13px}
.book :is(button,select,input){padding:10px 14px;min-height:44px;font:inherit;cursor:pointer;background:#17171a;color:inherit;border:1px solid var(--line);border-radius:9px;max-width:100%}
.book input{cursor:text;min-width:0}
.book button:hover{border-color:var(--accent)}
.book :focus-visible{outline:2px solid var(--accent);outline-offset:-2px}
.book header .bkTools{flex-wrap:wrap;justify-content:center}
.book header,.bkLine,.bkTools,.book nav,.book .bkAttention{display:flex;align-items:center;justify-content:space-between;gap:12px}
.book header{margin-bottom:24px}
.book small{color:var(--accent);font-weight:650;text-transform:uppercase;letter-spacing:.16em;font-size:11px}
.book h1,.book h2{letter-spacing:-.045em;line-height:1.1;margin:9px 0;font-weight:650;font-size:clamp(28px,4vw,42px)}
.book h2{font-size:27px;margin-top:22px}
.bkHero,.bkMetrics,#agencyList{border-radius:18px;overflow:hidden;border:1px solid var(--line);background:#131316}
.bkHero{display:grid;grid-template-columns:1fr 1fr;align-items:center;gap:32px;padding:28px 34px;background:radial-gradient(ellipse at 0% 100%,#502918,transparent 60%),linear-gradient(130deg,#201d1c,#111113 80%)}
.bkHero strong{display:block;line-height:1.1;font-size:clamp(40px,5vw,64px);letter-spacing:-.06em;margin:12px 0;font-variant-numeric:tabular-nums}
.book .bkNote{max-width:320px;margin-top:22px}
.bkRank{border-left:1px solid var(--line);padding-left:32px;min-width:0}
.bkRank select{font-size:13px}
.bkRank button{display:block;width:100%;border:none;background:none;padding:7px 0;font-size:13px;text-align:left}
.bkRank button:hover,.book .bkHot{color:var(--accent)}
.bkTrack{display:block;height:6px;margin-top:6px;background:#ffffff10;border-radius:2px}
.bkTrack i{display:block;height:100%;background:linear-gradient(90deg,#ec5922,#ffb37b);border-radius:2px;animation:bkIn .55s ease-out;transform-origin:left}
@keyframes bkIn{from{transform:scaleX(0)}}
@media(prefers-reduced-motion:reduce){.bkTrack i{animation:none}}
.bkMetrics{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:1px;margin:14px 0;background:var(--line)}
.bkMetrics div{background:#161619;padding:18px 22px;color:var(--muted);font-size:13px}
.bkMetrics b{display:block;color:white;font-weight:620;letter-spacing:-.04em;font-size:24px}
.book .bkAttention{width:100%;padding:15px 22px;border:1px solid #673c28;background:linear-gradient(110deg,#321e16,#191514);border-radius:13px;color:#ffab81;margin:14px 0 24px}
#agencyList{scroll-margin-top:90px;padding:20px;outline:none}
.bkFilters{flex-wrap:wrap;margin-bottom:14px}
.book nav button{background:transparent;border:0;border-bottom:2px solid transparent;border-radius:0;color:var(--muted)}
.book nav button[aria-pressed=true]{color:var(--accent);border-color:var(--accent);background:linear-gradient(transparent,#ff702812)}
.book .bkClient,.book .bkItem{display:grid;grid-template-columns:1.8fr repeat(4,1fr);align-items:center;gap:14px;text-align:left;width:100%;padding:17px 8px;border:0;border-radius:0;border-top:1px solid var(--line);background:transparent}
.book .bkItem{grid-template-columns:1fr 1.3fr .7fr}
.book .bkItem>:last-child{text-align:right}
.book button:is(.bkItem,.bkClient):hover{background:#ffffff05}
.bkClient span,.bkItem span span{display:block;font-size:12px;color:var(--muted)}
.bkClient b,.bkItem b{display:block;color:#fafafa;font-size:16px;font-weight:600}
@media(max-width:760px){
.book{padding:24px 14px}
.book header,.bkFilters,.book .bkAttention{flex-direction:column;text-align:center}
.bkHero{grid-template-columns:minmax(0,1fr);padding:20px;gap:16px;text-align:center}
.book .bkNote{margin:12px auto}
.bkRank{border:0;border-top:1px solid var(--line);padding:14px 0 0}
.bkMetrics{grid-template-columns:repeat(2,minmax(0,1fr))}
.bkMetrics div{padding:14px;font-size:12px;text-align:center}
.bkMetrics b{font-size:21px}
.book .bkAttention{gap:2px;padding:12px}
#agencyList{padding:14px}
.book .bkClient{grid-template-columns:1fr 1fr;padding:18px 8px;gap:9px}
.bkClient>span:first-child{grid-column:1/-1}
.book .bkItem{grid-template-columns:minmax(0,1fr) minmax(0,1fr);font-size:13px}
.bkItem>:nth-child(2){grid-column:1/-1;grid-row:2}
.bkTools{max-width:100%;gap:6px}
.book input,.book select{font-size:16px;padding:9px}
.book .bkTools select{max-width:55%}
.book header .bkTools select{max-width:none}
}.book.book select:where(:enabled,:disabled){appearance:none;-webkit-appearance:none;box-sizing:border-box;min-height:44px;cursor:pointer;color-scheme:dark;background-color:#19191c;background-image:linear-gradient(45deg,transparent 47%,#ff9862 49%,#ff9862 68%,transparent 70%),linear-gradient(135deg,transparent 47%,#ff9862 49%,#ff9862 68%,transparent 70%);background-repeat:no-repeat;background-position:right 20px center,right 14px center;background-size:7px 8px;padding-inline:13px 42px;border:1px solid #ffffff38;border-radius:9px}
.book.book select:focus-visible{outline:2px solid #ff9155;outline-offset:2px}
@media(forced-colors:active){.book.book select:where(:enabled,:disabled){appearance:auto;background-image:none;padding-right:10px}}
`
type Visit = {
  session_id: string
  utm_source: string | null
  utm_medium: string | null
  gclid: string | null
  fbclid: string | null
  page_url: string | null
}
function channel(v?: Visit) {
  if (!v) return 'Unknown'
  const src = (v.utm_source || '').toLowerCase(),
    m = (v.utm_medium || '').toLowerCase(),
    url = (v.page_url || '').toLowerCase()
  if (
    /[?&](?:utm_source|utm_medium|utm_campaign)=lsa(?:&|$)/.test(url) ||
    (url.includes('gad_source') && url.includes('local')) ||
    src.includes('lsa')
  )
    return 'Local Services Ads'
  if (v.gclid || (src === 'google' && ['cpc', 'ppc', 'paid'].includes(m))) return 'Google Ads'
  if (v.fbclid || ['facebook', 'meta', 'ig', 'instagram'].includes(src))
    return v.fbclid || /cpc|paid/.test(m) ? 'Meta ads' : 'Organic social'
  if (/cpc|ppc|paid/.test(m)) return 'Other paid'
  if (m.includes('email')) return 'Email'
  if (m.includes('organic')) return 'Organic search'
  return src ? 'Referral' : 'Direct'
}
async function sourcesFor(id: string, rows: LeadRow[], signal: AbortSignal) {
  const ids = Array.from(new Set(rows.map((l) => l.visitor_session_id).filter(Boolean) as string[]))
  const map = new Map<string, string>()
  for (let i = 0; i < ids.length; i += 40) {
    const { data, error } = await supabase
      .from('visitors')
      .select('session_id,utm_source,utm_medium,gclid,fbclid,page_url')
      .eq('client_id', id)
      .in('session_id', ids.slice(i, i + 40))
      .abortSignal(signal)
    if (error || !data) throw Error()
    for (const v of data) map.set(v.session_id, channel(v))
  }
  return map
}
function iso(t: number) {
  return new Date(t).toISOString().slice(0, 10)
}
function dateLabel(t: number) {
  return new Date(t).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  })
}
function periods(now: number) {
  const today = Date.parse(iso(now))
  const d = new Date(today),
    monday = today - ((d.getUTCDay() + 6) % 7) * day
  const month = (n: number) => Date.UTC(d.getUTCFullYear(), d.getUTCMonth() - n, 1)
  const weeks = Array.from({ length: 12 }, (_, i) => ({
    label: 'Week of ' + dateLabel(monday - (i + 1) * 7 * day),
    from: monday - (i + 1) * 7 * day,
    to: monday - i * 7 * day,
    prior: monday - (i + 2) * 7 * day,
  }))
  const months = Array.from({ length: 12 }, (_, i) => ({
    label: new Date(month(i + 1)).toLocaleDateString('en-US', {
      month: 'long',
      year: 'numeric',
      timeZone: 'UTC',
    }),
    from: month(i + 1),
    to: month(i),
    prior: month(i + 2),
  }))
  return [
    { label: 'Last 30 full days', from: today - 30 * day, to: today, prior: today - 60 * day },
    ...months,
    ...weeks,
  ]
}
type Span = { from: number; to: number; prior: number }
function aggregate(rows: LeadRow[]) {
  return {
    inquiries: rows.length,
    paid: rows.filter((l) => paidCents(l) > 0).length,
    cash: sumDollars(rows, paidCents),
    sales: sumDollars(rows, saleCents),
  }
}
function snapshot(
  agency: string,
  client: string,
  now: number,
  span: Span,
  rows: LeadRow[],
  sources: Map<string, string>,
) {
  const { from, to, prior } = span
  const before: LeadRow[] = [],
    during: LeadRow[] = [],
    groups = new Map<string, LeadRow[]>()
  for (const l of rows) {
    const t = Date.parse(l.created_at)
    if (t >= prior && t < from) before.push(l)
    if (t >= from && t < to) {
      during.push(l)
      const name = sources.get(l.visitor_session_id || '') || 'Unknown'
      if (!groups.has(name)) groups.set(name, [])
      groups.get(name)!.push(l)
    }
  }
  return {
    agency,
    client,
    now,
    from,
    to,
    prior,
    summary: aggregate(during),
    previous: aggregate(before),
    channels: Array.from(groups, ([name, list]) => ({ name, ...aggregate(list) })).sort(
      (a, b) => b.cash - a.cash || b.inquiries - a.inquiries,
    ),
  }
}
type Identity = { enabled: boolean; name: string; color: string; logo: string; mark: string }
function safeLogo(value: string) {
  try {
    const url = new URL(value)
    return url.protocol === 'https:' && !url.username && !url.password && value.length <= 500
      ? url.href
      : ''
  } catch {
    return ''
  }
}
function profile(agency: Agency, input?: Partial<Identity>): Identity {
  const name = input?.name?.trim().slice(0, 80) || agency.name
  const color = input?.color || agency.brand_color || ''
  return {
    enabled: agency.white_label === true && (input?.enabled ?? true),
    name,
    color: /^#[0-9a-f]{6}$/i.test(color) ? color : '#69d7bb',
    logo: safeLogo(input?.logo ?? agency.logo_url ?? ''),
    mark: input?.mark?.trim().slice(0, 3).toUpperCase() || name.split(/\s+/)[0].slice(0, 2).toUpperCase(),
  }
}
function AgencyMark({ brand }: { brand: Identity }) {
  const [broken, hide] = useState('')
  const logo = safeLogo(brand.logo)
  const color = /^#[0-9a-f]{6}$/i.test(brand.color) ? brand.color : '#69d7bb'
  const rgb = [1, 3, 5]
    .map((i) => parseInt(color.slice(i, i + 2), 16) / 255)
    .map((n) => (n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4))
  const dark = rgb[0] * 0.2126 + rgb[1] * 0.7152 + rgb[2] * 0.0722 > 0.179
  return (
    <div className="rpIdentity">
      {logo && broken !== logo ? (
        <img src={logo} alt="" referrerPolicy="no-referrer" onError={() => hide(logo)} />
      ) : (
        <span style={{ backgroundColor: color, color: dark ? 'black' : 'white' }}>{brand.mark}</span>
      )}
      <b>{brand.name}</b>
    </div>
  )
}
function BrandPanel({
  brand,
  update,
  agency,
}: {
  brand: Identity
  update: (b: Identity) => void
  agency: Agency
}) {
  const [message, notify] = useState('')
  const [url, setUrl] = useState(brand.logo)
  const apply = (changes: Partial<Identity>) => {
    update({ ...brand, ...changes })
    notify('')
  }
  const invalid = !!url && !safeLogo(url)
  return (
    <details className="rpBrand">
      <summary>
        Report branding <span>{brand.enabled ? 'Agency only' : 'ReCapture'}</span>
      </summary>
      <div className="rpControls">
        <label>
          Report header
          <select
            value={brand.enabled ? 'agency' : 'standard'}
            onChange={(e) => apply({ enabled: e.target.value === 'agency' })}
          >
            <option value="agency">Agency only</option>
            <option value="standard">ReCapture + agency</option>
          </select>
        </label>
        <label>
          Display name
          <input
            maxLength={80}
            placeholder={agency.name}
            value={brand.name}
            onChange={(e) => apply({ name: e.target.value })}
          />
        </label>
        {brand.enabled && (
          <>
            <label>
              Logo URL (optional)
              <input
                placeholder="https://"
                type="url"
                value={url}
                onChange={(e) => {
                  setUrl(e.target.value)
                  apply({ logo: safeLogo(e.target.value) })
                }}
              />
              {invalid && <span role="alert">Use a public HTTPS image URL under 500 characters.</span>}
            </label>
            <label>
              Fallback initials
              <input
                maxLength={3}
                value={brand.mark}
                onChange={(e) => apply({ mark: e.target.value.toUpperCase() })}
              />
            </label>
            <label>
              Accent · {brand.color.toUpperCase()}
              <input type="color" value={brand.color} onChange={(e) => apply({ color: e.target.value })} />
            </label>
            <div className="rpSwatches">
              {['#69d7bb', '#9aaaff', '#ff8046', '#e4bd78', '#ef90ba'].map((color) => (
                <button
                  key={color}
                  aria-label={'Use ' + color}
                  aria-pressed={color === brand.color}
                  style={{ backgroundColor: color }}
                  onClick={() => apply({ color })}
                />
              ))}
            </div>
          </>
        )}
      </div>
      <p>
        Changes preview below. Saved defaults apply to this agency in this browser. Existing snapshots stay
        unchanged. A hosted logo loads from its provider when a report opens.
      </p>
      <div className="rpActions">
        <button
          className="rpMain"
          disabled={invalid && brand.enabled}
          onClick={() => {
            try {
              localStorage.setItem('agency-report:' + agency.id, JSON.stringify(profile(agency, brand)))
              notify('Saved in this browser.')
            } catch {
              notify('Storage unavailable. Preview only.')
            }
          }}
        >
          Save defaults
        </button>
        <button
          onClick={() => {
            const original = profile(agency)
            update(original)
            setUrl(original.logo)
            notify('Original settings previewed. Save to keep them.')
          }}
        >
          Restore original
        </button>
      </div>
      <p role="status">{message}</p>
    </details>
  )
}

type ReportData = ReturnType<typeof snapshot> & { brand?: Identity }
const encode = (b: Uint8Array) =>
  btoa(Array.from(b, (n) => String.fromCharCode(n)).join(''))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replace(/=+$/, '')
const decode = (s: string) =>
  Uint8Array.from(atob(s.replaceAll('-', '+').replaceAll('_', '/')), (c) => c.charCodeAt(0))
async function sealReport(report: ReportData) {
  const key = crypto.getRandomValues(new Uint8Array(32)),
    iv = crypto.getRandomValues(new Uint8Array(12))
  const k = await crypto.subtle.importKey('raw', key, 'AES-GCM', false, ['encrypt'])
  const result = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    k,
    new TextEncoder().encode(JSON.stringify(report)),
  )
  return {
    pass: encode(key),
    token: (report.brand?.enabled ? 'agency.' : '') + encode(iv) + '.' + encode(new Uint8Array(result)),
  }
}
async function readReport(token: string, pass: string): Promise<ReportData> {
  const [iv, data] = token.replace(/^agency[.]/, '').split('.')
  const key = await crypto.subtle.importKey('raw', decode(pass.trim()), 'AES-GCM', false, ['decrypt'])
  const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: decode(iv) }, key, decode(data))
  const r = JSON.parse(new TextDecoder().decode(plain))
  if (!Array.isArray(r.channels) || !r.summary || !r.previous) throw Error()
  return r
}
function PrintReport({ r }: { r: ReportData }) {
  const range = (from: number, to: number) => dateLabel(from) + ' – ' + dateLabel(to - day)
  return (
    <article
      className={r.brand?.enabled ? 'rpPaper rpCustom' : 'rpPaper'}
      style={r.brand?.enabled ? { borderTop: '4px solid ' + r.brand.color } : undefined}
    >
      <div className="rpLine">
        {r.brand?.enabled ? (
          <AgencyMark brand={r.brand} />
        ) : (
          <>
            <Logo />
            <b>{r.agency}</b>
          </>
        )}
      </div>
      <small>Client recovery report</small>
      <h1>{r.client}</h1>
      <p>{range(r.from, r.to)} · UTC</p>
      <section className="rpTotals">
        {(['cash', 'sales', 'paid', 'inquiries'] as const).map((k, i) => {
          const val = r.summary[k],
            old = r.previous[k],
            fmt = (n: number) => (i < 2 ? money(n) : String(n))
          return (
            <div key={k}>
              {['Logged payments', 'Recorded sales', 'Paid inquiries', 'Inquiries'][i]}
              <strong>{fmt(val)}</strong>
              <span>Prior {fmt(old)}</span>
              <b>
                {old
                  ? ((val - old) / old).toLocaleString('en-US', {
                      style: 'percent',
                      maximumFractionDigits: 1,
                      signDisplay: 'exceptZero',
                    })
                  : val
                    ? 'New'
                    : 'No change'}
              </b>
            </div>
          )
        })}
      </section>
      <p>Prior period · {range(r.prior, r.from)}</p>
      <h2>Performance by source</h2>
      <table>
        <thead>
          <tr>
            <th>Source</th>
            <th>Inquiries</th>
            <th>Paid</th>
            <th>Sales</th>
            <th>Payments</th>
          </tr>
        </thead>
        <tbody>
          {r.channels.map((c) => (
            <tr key={c.name}>
              <th>
                {c.name}
                <i
                  style={{
                    backgroundColor: r.brand?.color,
                    width: (r.summary.cash ? (100 * c.cash) / r.summary.cash : 0) + '%',
                  }}
                />
              </th>
              <td>{c.inquiries}</td>
              <td>{c.paid}</td>
              <td>{money(c.sales)}</td>
              <td>{money(c.cash)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {!r.channels.length && <p>No eligible inquiries for this period.</p>}
      <p>
        Grouped by inquiry date. Payments show the latest net amounts logged for these inquiries as of{' '}
        {dateLabel(r.now)}. Sales and payments can differ after refunds or installments.
      </p>
      <p>
        Source reflects the linked visit. Unknown means no matching visit was available. Figures do not
        establish advertising lift or verify bank deposits.
      </p>
    </article>
  )
}
function SharedReport({ token }: { token: string }) {
  const [pass, enter] = useState(''),
    [error, fail] = useState(false),
    [report, show] = useState<ReportData | null>(null)
  return (
    <main className="rp">
      <style>{reportStyles}</style>
      {report ? (
        <>
          <button onClick={() => window.print()}>Print / Save PDF</button>
          <PrintReport r={report} />
        </>
      ) : (
        <form
          onSubmit={async (e) => {
            e.preventDefault()
            try {
              show(await readReport(token, pass))
              enter('')
            } catch {
              fail(true)
            }
          }}
        >
          {!token.startsWith('agency.') && <Logo />}
          <h1>Client report</h1>
          <label>
            Report passcode
            <input
              required
              type="password"
              autoComplete="off"
              value={pass}
              onChange={(e) => enter(e.target.value)}
            />
          </label>
          <button>Open report</button>
          {error && <p role="alert">Check the passcode and the full link.</p>}
        </form>
      )}
    </main>
  )
}
function Share({ r }: { r: ReportData }) {
  const [link, set] = useState<{ pass: string; token: string } | null>(null),
    [error, fail] = useState(false)
  const [preview, test] = useState(false)
  if (!link)
    return (
      <div>
        <button
          onClick={async () => {
            try {
              set(await sealReport(r))
            } catch {
              fail(true)
            }
          }}
        >
          Create protected link
        </button>
        {error && <p role="alert">Protected links require a secure browser context.</p>}
      </div>
    )
  const offline = location.protocol === 'file:' || location.protocol === 'blob:'
  return (
    <div className="rpShare">
      {offline ? (
        <p>Offline test only. No public link was created.</p>
      ) : (
        <label>
          Snapshot link
          <input
            readOnly
            onFocus={(e) => e.target.select()}
            value={location.origin + '/agency#report=' + link.token}
          />
        </label>
      )}
      <label>
        Passcode
        <input readOnly onFocus={(e) => e.target.select()} value={link.pass} />
      </label>
      <p>
        Share the passcode separately. Anyone with both can open this snapshot. It has no expiry or
        revocation.
      </p>
      <button onClick={() => test(!preview)}>{preview ? 'Close test' : 'Test passcode'}</button>
      {preview && <SharedReport token={link.token} />}
    </div>
  )
}

function Reports({
  clients,
  agency,
  leads,
  now,
  initial,
  close,
}: {
  clients: ClientRow[]
  agency: Agency
  leads: LeadRow[]
  now: number
  initial: string
  close: () => void
}) {
  const [brand, updateBrand] = useState(() => {
    try {
      return profile(agency, JSON.parse(localStorage.getItem('agency-report:' + agency.id) || 'null'))
    } catch {
      return profile(agency)
    }
  })
  const identity = profile(agency, brand)
  const options = periods(now)
  const [id, pick] = useState(initial),
    [preset, change] = useState(0)
  const [start, setStart] = useState(iso(options[0].from)),
    [end, setEnd] = useState(iso(options[0].to - day))
  const [sources, set] = useState<Map<string, string> | null>(null),
    [failed, fail] = useState(false),
    [attempt, retry] = useState(0)
  const rows = useMemo(() => leads.filter((l) => l.client_id === id), [id, leads])
  useEffect(() => {
    const control = new AbortController()
    set(null)
    fail(false)
    sourcesFor(id, rows, control.signal)
      .then((result) => {
        if (!control.signal.aborted) set(result)
      })
      .catch(() => {
        if (!control.signal.aborted) fail(true)
      })
    return () => control.abort()
  }, [rows, id, attempt])
  const from = Date.parse(start),
    to = Date.parse(end) + day
  const custom = { from, to, prior: from - (to - from) }
  const span = options[preset] || custom
  const valid = span.from < span.to && span.to <= Date.parse(iso(now)) + day
  const client = clients.find((c) => c.id === id)
  const r =
    client && sources && valid
      ? {
          ...snapshot(
            agency.white_label ? identity.name : agency.name,
            nameOf(client),
            now,
            span,
            rows,
            sources,
          ),
          brand: identity.enabled ? identity : undefined,
        }
      : null
  return (
    <main className="rp">
      <style>{reportStyles}</style>
      <div className="rpLine">
        <button onClick={close}>Back to agency</button>
        <b>Client reporting</b>
      </div>
      {agency.white_label && <BrandPanel brand={brand} agency={agency} update={updateBrand} />}
      <div className="rpControls">
        <label>
          Client
          <select
            value={id}
            onChange={(e) => {
              pick(e.target.value)
              set(null)
            }}
          >
            {clients.map((c) => (
              <option key={c.id} value={c.id}>
                {nameOf(c)}
              </option>
            ))}
          </select>
        </label>
        <label>
          Report period
          <select value={preset} onChange={(e) => change(Number(e.target.value))}>
            <option value={0}>{options[0].label}</option>
            <option value={-1}>Custom dates</option>
            <optgroup label="Completed months">
              {options.slice(1, 13).map((p, i) => (
                <option value={i + 1} key={p.from}>
                  {p.label}
                </option>
              ))}
            </optgroup>
            <optgroup label="Completed weeks">
              {options.slice(13).map((p, i) => (
                <option value={i + 13} key={p.from}>
                  {p.label}
                </option>
              ))}
            </optgroup>
          </select>
        </label>
        {preset === -1 && (
          <>
            <label>
              From
              <input type="date" max={iso(now)} value={start} onChange={(e) => setStart(e.target.value)} />
            </label>
            <label>
              Through
              <input type="date" max={iso(now)} value={end} onChange={(e) => setEnd(e.target.value)} />
            </label>
          </>
        )}
      </div>
      {failed ? (
        <p role="alert">
          Source data unavailable. <button onClick={() => retry((n) => n + 1)}>Try again</button>
        </p>
      ) : !valid ? (
        <p role="alert">Choose a valid date range ending today or earlier.</p>
      ) : r ? (
        <>
          <div className="rpActions">
            <button className="rpMain" onClick={() => window.print()}>
              Print / Save PDF
            </button>
            <Share key={JSON.stringify([id, span, identity])} r={r} />
          </div>
          <PrintReport r={r} />
        </>
      ) : (
        <p role="status">Matching visits…</p>
      )}
    </main>
  )
}
function siteHost(value: string) {
  const raw = value.trim()
  if (!raw || /[\s\\]/.test(raw)) return ''
  try {
    const url = new URL(/^https?:\/\//i.test(raw) ? raw : 'https://' + raw)
    if (url.username || url.password || url.port) return ''
    const host = url.hostname.replace(/\.$/, '')
    return host.length <= 253 && /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z][a-z0-9-]+$/i.test(host)
      ? host
      : ''
  } catch {
    return ''
  }
}
const setupDemo = false
async function accessToken() {
  const { data } = await supabase.auth.getSession()
  if (!data.session) throw Error()
  return data.session.access_token
}
function AcceptAgency({ token }: { token: string }) {
  const [details, set] = useState<{ agency: string; client: string } | null>(null)
  const [status, msg] = useState('Checking invitation…')
  async function inspect(accept: boolean) {
    set(null)
    try {
      const info = await reviewAgencyInvite(await accessToken(), token, accept)
      if (!info) throw Error()
      if (accept) msg('Connected. Your agency can now finish tracking setup.')
      else {
        set(info)
        msg('')
      }
    } catch {
      msg(
        'Sign in with the invited email and reopen this link. Invitations expire in 72 hours and require an active, unlinked client account.',
      )
    }
  }
  useEffect(() => {
    void inspect(false)
  }, [])
  return (
    <main className="rp">
      <style>{reportStyles}</style>
      <article className="rpPaper">
        <Logo />
        <h1>Agency invitation</h1>
        {details ? (
          <>
            <h2>
              Connect {details.client} to {details.agency}?
            </h2>
            <p>
              This gives the agency ongoing access to your inquiries, contact information, payment reports
              and tracking setup. Only approve an agency you recognize. Contact ReCapture to disconnect.
            </p>
            <button
              className="rpMain"
              onClick={() => {
                msg('Connecting…')
                void inspect(true)
              }}
            >
              Approve connection
            </button>{' '}
            <a href="/dashboard">Decline</a>
          </>
        ) : (
          <>
            <p role="status">{status}</p>
            <div className="rpLine">
              <a href="/login">Sign in</a>
              <a href="/signup">Create account</a>
              <a href="/dashboard">Dashboard</a>
            </div>
          </>
        )}
      </article>
    </main>
  )
}
function CopySetup({ text, label }: { text: string; label: string }) {
  const [note, set] = useState('')
  return (
    <>
      <textarea aria-label={label} readOnly value={text} onFocus={(e) => e.target.select()} />
      <button
        className="rpMain"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(text)
            set('Copied')
          } catch {
            set('Select the text above and copy it manually.')
          }
        }}
      >
        {label}
      </button>{' '}
      <span role="status">{note}</span>
    </>
  )
}
function ClientSetup({
  clients,
  initial,
  close,
  refresh,
}: {
  clients: ClientRow[]
  initial: string
  close: () => void
  refresh: () => void
}) {
  const [id, pick] = useState(initial),
    [site, edit] = useState(setupDemo ? 'aster.example.com' : ''),
    [step, go] = useState(0)
  const [email, address] = useState(''),
    [invite, show] = useState(''),
    [pending, busy] = useState(false),
    [error, fail] = useState('')
  const [key, install] = useState(''),
    [seen, confirm] = useState(''),
    [check, report] = useState(''),
    [tryAgain, retry] = useState(0)
  const client = clients.find((c) => c.id === id && c.active),
    host = siteHost(site)
  useEffect(() => {
    if (step !== 2 || !client || !host) return
    let active = true,
      timer = 0,
      count = 0
    async function watch() {
      try {
        const response = await setupAgencyClient(await accessToken(), id, host)
        if (!active) return
        if (response.seen) {
          confirm(response.seen)
          report('')
          return
        }
        if (++count >= 12) {
          report(
            'No matching visit yet. Check the published page, domain and consent settings, then try again.',
          )
          return
        }
        report('Listening for a visit on ' + host + '…')
        timer = window.setTimeout(watch, 5000)
      } catch {
        if (active) report('Couldn’t check tracking. Try again.')
      }
    }
    void watch()
    return () => {
      active = false
      clearTimeout(timer)
    }
  }, [step, id, host, client, tryAgain])
  async function next() {
    busy(true)
    fail('')
    try {
      const access = await accessToken()
      if (!client) {
        const token = await inviteAgencyClient(access, email)
        show(
          setupDemo
            ? 'Sample invitation for ' + email + ' · Preview only'
            : location.origin + '/agency#join=' + token,
        )
      } else {
        const response = await setupAgencyClient(access, id, '')
        if (!response.key) throw Error()
        install(response.key)
        go(1)
      }
    } catch {
      fail(
        client
          ? 'Tracking setup unavailable. Refresh your client list and try again.'
          : 'Couldn’t create the invitation. Check your sign-in and use the client’s verified email.',
      )
    } finally {
      busy(false)
    }
  }
  const script = key
    ? '<script src="https://' +
      (setupDemo ? 'example.com' : 'www.userecapture.com') +
      '/track.js?key=' +
      encodeURIComponent(key) +
      '"></scr' +
      'ipt>'
    : ''
  return (
    <main className="rp launch">
      <style>{reportStyles}</style>
      <div className="rpLine">
        <button onClick={close}>Back to agency</button>
        <b>{setupDemo ? 'Fictional setup' : 'Client onboarding'}</b>
      </div>
      <ol>
        {['Client', 'Install', 'Heartbeat'].map((label, i) => (
          <li key={label} aria-current={step === i ? 'step' : undefined}>
            <small>0{i + 1}</small>
            {label}
          </li>
        ))}
      </ol>
      <section className="rpPaper" key={step}>
        <small>{client ? nameOf(client) : 'New connection'}</small>
        {step === 0 ? (
          <form
            onSubmit={(e) => {
              e.preventDefault()
              void next()
            }}
          >
            <h1>Connect a client.</h1>
            <label>
              Workspace
              <select
                disabled={pending}
                value={id}
                onChange={(e) => {
                  pick(e.target.value)
                  edit('')
                  show('')
                  fail('')
                  install('')
                }}
              >
                <option value="">Invite a new client</option>
                {clients
                  .filter((c) => c.active)
                  .map((c) => (
                    <option key={c.id} value={c.id}>
                      {nameOf(c)}
                    </option>
                  ))}
              </select>
            </label>
            {client ? (
              <>
                <label>
                  Website
                  <input
                    required
                    disabled={pending}
                    value={site}
                    onChange={(e) => edit(e.target.value)}
                    placeholder="www.example.com"
                  />
                </label>
                <p>
                  {site && !host
                    ? 'Enter a valid website domain.'
                    : 'Use the domain where visitors fill out the form.'}
                </p>
              </>
            ) : (
              <>
                <label>
                  Client email
                  <input
                    required
                    type="email"
                    disabled={pending}
                    value={email}
                    placeholder="owner@example.com"
                    onChange={(e) => {
                      address(e.target.value)
                      show('')
                    }}
                  />
                </label>
                <p>
                  The client must sign in or sign up with this address, then reopen the invitation to
                  approve access. Nothing sends automatically.
                </p>
              </>
            )}
            {!invite && (
              <button disabled={pending || (!!client && !host)} className="rpMain">
                {pending ? 'Preparing…' : client ? 'Get installation code' : 'Create invitation'}
              </button>
            )}
            {error && <p role="alert">{error}</p>}
          </form>
        ) : null}
        {invite && (
          <>
            <CopySetup text={invite} label="Copy invitation" />
            <p>Valid for 72 hours. After approval, refresh the portfolio and select the linked client.</p>
            <button onClick={refresh}>Refresh portfolio</button>
            {setupDemo && (
              <button
                onClick={() => {
                  show('')
                  pick('1')
                  edit('aster.example.com')
                }}
              >
                Preview approved client
              </button>
            )}
          </>
        )}
        {step === 1 && (
          <>
            <h1>Install on {host}.</h1>
            <p>
              Add this script once to the shared footer before the closing body tag. Publish it on every
              page with a form.
            </p>
            <CopySetup text={script} label="Copy script" />
            <details>
              <summary>Hand off to a developer</summary>
              <CopySetup
                label="Copy instructions"
                text={
                  'Please install this script once before the closing body tag on all form pages at ' +
                  host +
                  '. Check for duplicates, publish, then open a live form page.\n\n' +
                  script
                }
              />
            </details>
            <div className="rpLine">
              <button onClick={() => go(0)}>Change site</button>
              <button
                onClick={() => {
                  confirm('')
                  report('Checking…')
                  go(2)
                }}
              >
                Check heartbeat
              </button>
            </div>
          </>
        )}
        {step === 2 && (
          <>
            <svg
              className={seen ? 'beating' : ''}
              viewBox="0 0 320 68"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              aria-hidden="true"
            >
              <path d="M0 36H110L121 24L133 44L145 6L159 61L172 23L183 36H320" />
            </svg>
            <h1>{seen ? 'Heartbeat detected.' : 'Open a live page.'}</h1>
            <p role="status">
              {seen
                ? (setupDemo ? 'Simulated visit' : 'Visit detected') +
                  ' on ' +
                  host +
                  ' · ' +
                  new Date(seen).toLocaleTimeString()
                : check}
            </p>
            <p>
              {seen
                ? 'This confirms a page visit. Check Inquiries separately for captured forms.'
                : 'Visit ' + host + ' in another tab. We’ll check every five seconds for up to a minute.'}
            </p>
            <div className="rpLine">
              <button onClick={() => go(1)}>Installation</button>
              {seen ? (
                <button className="rpMain" onClick={close}>
                  Finish setup
                </button>
              ) : (
                <button
                  onClick={() => {
                    report('Checking…')
                    retry((n) => n + 1)
                  }}
                >
                  Check now
                </button>
              )}
            </div>
          </>
        )}
      </section>
    </main>
  )
}

const reportStyles = `
.launch ol{display:grid;grid-template-columns:repeat(3,1fr);padding:0;gap:6px;margin:32px 0 20px}
.launch li{display:grid;gap:4px;text-align:center;color:#bcbcc5;border-bottom:2px solid #36363a;padding:14px 1px;font-weight:600;font-size:clamp(13px,2vw,16px)}
.launch li[aria-current]{color:#ff945e;border-color:#ff763a;background:linear-gradient(transparent,#ff682115)}
.launch .rpPaper{max-width:810px;margin:auto;padding:clamp(20px,5vw,54px)}
.launch form{margin:12px 0;max-width:none}
.launch label,.launch .rpPaper p,.launch .rpLine,.launch details{margin:20px 0;font-size:15px}
.launch summary,.launch button{cursor:pointer}
.launch button:disabled{opacity:.6;cursor:default}
.launch textarea{display:block;box-sizing:border-box;background:#09090b;color:#eee;width:100%;padding:18px;min-height:125px;border-radius:12px;border:1px solid #39393d;line-height:1.6;margin:16px 0;resize:vertical}
.launch svg{display:block;width:100%;margin:25px auto;color:#bcbcc5}
.launch svg.beating,.rp a{color:#ff8953}
@media(prefers-reduced-motion:no-preference){.launch svg.beating{stroke-dasharray:460;animation:heartTrace 1.8s ease-out infinite}.launch section{animation:setupIn .28s ease-out}}
@keyframes heartTrace{from{stroke-dashoffset:460}70%,to{stroke-dashoffset:0}}
@keyframes setupIn{from{opacity:0;transform:translateY(8px)}}

.rp{background:#0a0a0c;color:#fff;max-width:940px;padding:28px 20px;margin:auto;font:15px/1.5 var(--font-geist-sans,Geist),sans-serif;min-height:100vh;color-scheme:dark}
.rp *{box-sizing:border-box}
.rp :is(button,select,input){border-radius:9px;border:1px solid #414146;padding:11px 14px;color:white;background:#18181b;cursor:pointer;font:inherit;min-height:44px}
.rp :is(select,input){display:block;width:100%;margin-top:5px;font-size:16px}
.rp label,.rp p{color:#bcbcc5;font-size:13px;display:block;margin:8px 0}
.rp .rpMain{color:#160902;background:#ff8046;font-weight:650}
.rpLine,.rpActions{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap}
.rpActions{justify-content:flex-start;align-items:start;margin-bottom:18px}
.rpActions>div{flex:1;min-width:200px}
.rp .rp{min-height:auto}
.rp form{max-width:460px;margin:40px auto}
.rpControls,.rpTotals{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin:16px 0}
.rpPaper{border-radius:18px;padding:clamp(20px,4vw,40px);background:linear-gradient(135deg,#1f1c1a,#111114 48%);border:1px solid #38383e;overflow-wrap:anywhere}
.rpPaper .rpLine{padding-bottom:20px;margin-bottom:26px;border-bottom:1px solid #444}
.rpPaper small{color:#ff965e;text-transform:uppercase;font-size:11px;letter-spacing:.16em;font-weight:700}
.rpPaper h1{letter-spacing:-.05em;font-size:clamp(26px,5vw,42px);margin:6px 0;line-height:1.12}
.rpPaper h2{font-size:21px;margin:26px 0 8px;letter-spacing:-.03em}
.rpTotals{grid-template-columns:repeat(4,minmax(0,1fr));gap:1px;border-radius:12px;background:#3a3735;overflow:hidden}
.rpTotals div{padding:14px;background:#212124;font-size:12px;color:#ceced5}
.rpTotals strong{display:block;font-size:clamp(18px,2.5vw,25px);color:#fff;letter-spacing:-.04em;margin:7px 0}
.rpTotals div:first-child strong,.rpTotals b{color:#ff965e}
.rpTotals b{display:block}
.rpPaper table{border-collapse:collapse;width:100%;font-size:14px;font-variant-numeric:tabular-nums;margin-bottom:25px}
.rpPaper :is(td,th){text-align:right;padding:11px 0;border-bottom:1px solid #35353b}
.rpPaper th:first-child{text-align:left;width:29%}
.rpPaper th i{height:4px;display:block;margin-top:6px;background:#ff793d;border-radius:1px}
.rpPaper thead{color:#bcbcc5}
.rpBrand{border-block:1px solid #353539;margin-top:18px;padding:14px 0}
.rpBrand summary{cursor:pointer;font-weight:650;padding:6px 0}
.rpBrand summary span{float:right;color:#ff965e;font-size:13px}
.rpSwatches,.rpIdentity{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
.rpSwatches{align-self:center;margin-top:18px}
.rpSwatches button{width:44px}
.rpSwatches button[aria-pressed=true]{outline:2px solid white;outline-offset:2px}
.rpIdentity{font-size:18px;letter-spacing:-.025em;min-width:0}
.rpIdentity img{max-width:150px;max-height:54px;object-fit:contain}
.rpIdentity span{display:grid;place-items:center;width:48px;height:48px;font-weight:750;border-radius:10px}
.rpCustom.rpPaper{background:#131416}
.rpCustom.rpPaper :is(small,.rpTotals b,.rpTotals strong){color:#fafafa}
@media screen and (max-width:660px){
.rp{padding:16px 10px}.rpControls{grid-template-columns:1fr;gap:0}.rpTotals{grid-template-columns:1fr 1fr}.rpPaper{padding:16px}.rpPaper table{font-size:12px}.rpPaper :is(th,td){padding:10px 2px}.rpPaper tr{display:grid;grid-template-columns:1fr .7fr 1.3fr 1.3fr}.rpPaper th:first-child{width:100%;grid-column:1/-1;border:0;padding-bottom:0}.rpPaper thead th:first-child{display:none}.rpPaper :is(th,td):nth-child(2){text-align:left}.rpActions>div{flex-basis:100%}}
@media print{
 @page{margin:12mm}
 body:has(.rpPaper){background:white!important;margin:0!important}
 body:has(.rpPaper) :is(header,nav,footer,.sample,.rpBrand,.rpActions,.rpControls,.rp>button,.rp>.rpLine,.rpShare,.admin-nav){display:none!important}
 body:has(.rpPaper) :is(.ag-wrap,.rp){background:white!important;padding:0!important;min-height:0!important}
 .rpPaper{background:white!important;color:#151518!important;border:0;padding:0;--logo-ink:#111;--logo-brand-ink:#c44712;print-color-adjust:exact}
 .rpPaper .recapture-logo{--logo-brand-ink:#ff6b35}
 .rpPaper .rpLine{margin-bottom:14px;padding-bottom:12px}
 .rpPaper p,.rpPaper thead{color:#161619;font-size:11px}
 .rpPaper :is(td,th){padding:7px 0;border-color:#ddd;font-size:12px}
 .rpPaper tr,.rpTotals{break-inside:avoid}
 .rpPaper small,.rpCustom.rpPaper small{color:#161619}
}
.rp.rp select:where(:enabled,:disabled){appearance:none;-webkit-appearance:none;box-sizing:border-box;min-height:44px;cursor:pointer;color-scheme:dark;background-color:#19191c;background-image:linear-gradient(45deg,transparent 47%,#ff9862 49%,#ff9862 68%,transparent 70%),linear-gradient(135deg,transparent 47%,#ff9862 49%,#ff9862 68%,transparent 70%);background-repeat:no-repeat;background-position:right 20px center,right 14px center;background-size:7px 8px;padding-inline:13px 42px;border:1px solid #ffffff38;border-radius:9px}
.rp.rp select:focus-visible{outline:2px solid #ff9155;outline-offset:2px}
@media(forced-colors:active){.rp.rp select:where(:enabled,:disabled){appearance:auto;background-image:none;padding-right:10px}}
`
