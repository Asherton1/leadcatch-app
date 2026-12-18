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
              'id, client_id, name, status, estimated_value, converted_value, created_at, meta_conversion_sent, google_conversion_sent, suppressed_at, email, phone, suspected_bot, disqualified_at, proof_events',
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
  const [period, range] = useState(30)
  const [query, search] = useState('')
  const [view, select] = useState('Clients')
  const [priority, pin] = useState('')
  const [focus, choose] = useState('')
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
          <select
            aria-label="Reporting period"
            value={period}
            onChange={(e) => {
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
      <section className="bkHero">
        <div>
          <small>Logged payments</small>
          <strong>{money(paid)}</strong>
          <p>
            {all.filter((l) => paidCents(l) > 0).length} paid inquiries ·{' '}
            {money(sumDollars(all, saleCents))} in recorded sales
          </p>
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
                  <i style={{ width: (100 * amount(r)) / amount(leaders[0]) + '%' }} />
                </span>
              </button>
            ))
          ) : (
            <p>No {metric.toLowerCase()} in this period.</p>
          )}
        </div>
      </section>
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
const bookStyles = `.book{max-width:1160px;margin:auto;padding:36px 24px;--accent:#ff8954;--line:#323236;--muted:#b2b2bd;color:#fafafa;font:14px/1.5 var(--font-geist-sans,Geist),sans-serif;overflow-wrap:anywhere}
.book *{box-sizing:border-box}
.book p{margin:6px 0;color:var(--muted);font-size:13px}
.book :is(button,select,input){padding:10px 14px;min-height:44px;font:inherit;cursor:pointer;background:#17171a;color:inherit;border:1px solid var(--line);border-radius:9px;max-width:100%}
.book input{cursor:text;min-width:0}
.book button:hover{border-color:var(--accent)}
.book :focus-visible{outline:2px solid var(--accent);outline-offset:-2px}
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
}`
