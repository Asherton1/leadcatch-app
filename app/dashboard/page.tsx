'use client'

import Drop from '../Drop'
import { useEffect, useState, useMemo, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import { ensureClient } from '@/lib/provision'
import './dashboard.css'
import Footer from '../components/Footer'
import '../landing.css'
import AdminNav from '../components/AdminNav'
import { adviseOn } from '@/lib/breakpoint-advice'
import type { CaptureHealth } from '../components/MeasurementIntegrity'
import { eligibleInquiry, currentOutcome as workspaceOutcome, paidCents, saleCents, pipelineCents, isOpenPipeline, sumDollars, recordedSale, summarise, footnote, type SummaryInput } from '@/lib/dashboard-summary'
import Logo from '../components/Logo'
import ThemeToggle from '../components/ThemeToggle'
import Proof from './Proof'


// ── Types ─────────────────────────────────────────────────────────────────────

type Period = '7d' | '14d' | '30d' | '90d' | 'month' | 'all'
type LeadStatus = 'open' | 'contacted' | 'converted' | 'lost'

interface Client {
  id: string
  name: string
  first_name: string | null
  last_name: string | null
  company_name: string | null
  api_key: string
  active: boolean
  avg_lead_value?: number | null
}

interface Lead {
  proof_events?: React.ComponentProps<typeof Proof>["rows"][number]["proof_events"]
  meta_conversion_sent?: boolean | null
  suppressed_at?: string | null
  visitor_session_id?: string | null
  match_keys?: string[] | null
  match_strength?: number | null
  suspected_bot?: boolean | null
  bot_reason?: string | null
  disqualified_at?: string | null
  disqualified_reason?: string | null
  guard_level?: number | null
  guard_started_at?: string | null
  converted_value?: number | null
  google_conversion_sent?: boolean | null
  id: string
  session_id: string
  name: string | null
  email: string | null
  phone: string | null
  fields_completed: number
  total_fields: number
  time_on_form: number
  device_type: string | null
  estimated_value: number
  status: string
  created_at: string
  client_id: string
  email_sent: boolean
  email_sent_at: string | null
  form_data: Record<string, string> | null
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function displayName(c: Client): string {
  return c.company_name
    || (c.first_name && c.last_name ? `${c.first_name} ${c.last_name}` : null)
    || c.name || 'Unknown'
}

function formatCurrency(n:number){
  return n.toLocaleString('en-US',{style:'currency',currency:'USD',minimumFractionDigits:Number.isInteger(n)?0:2,maximumFractionDigits:2})
}
function inquiryValue(l:Lead){
  const paid=paidCents(l),sale=saleCents(l),estimate=pipelineCents(l)
  return paid?formatCurrency(paid/100)+' paid':sale?formatCurrency(sale/100)+' sale':estimate?formatCurrency(estimate/100)+' est.':isOpenPipeline(l)?'No estimate':'Closed or excluded'
}

function formatRelativeTime(dateStr: string) {
  const diff = Date.now() - new Date(dateStr).getTime()
  const mins = Math.floor(diff / 60_000)
  if (mins < 1)  return 'just now'
  if (mins < 60) return `${mins}m ago`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24)  return `${hrs}h ago`
  return `${Math.floor(hrs / 24)}d ago`
}

function formatAbsoluteTime(dateStr: string | null) {
  if (!dateStr) return 'None'
  return new Date(dateStr).toLocaleString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric',
    hour: 'numeric', minute: '2-digit', hour12: true,
  })
}

function formatDuration(seconds: number) {
  if (!seconds) return 'None'
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  return m > 0 ? `${m}:${String(s).padStart(2, '0')}m` : `0:${String(s).padStart(2, '0')}s`
}

function deviceLabel(type: string | null) {
  if (!type) return ',  Unknown'
  const t = type.toLowerCase()
  if (t.includes('mobile') || t.includes('phone')) return 'Mobile'
  if (t.includes('tablet')) return 'Tablet'
  return 'Desktop'
}

const DAY_MS = 24 * 60 * 60 * 1000

const PERIOD_LABELS: Record<Period, string> = {
  '7d': 'Last 7 days',
  '14d': 'Last 14 days',
  '30d': 'Last 30 days',
  '90d': 'Last 90 days',
  'month': 'This month',
  'all': 'All time',
}

/**
 * The page used to carry three separate date scopes: a dropdown at the top,
 * a chip row near the bottom, and a hard-coded calendar month inside the
 * hero. Two of them were invisible, so changing the one you could see moved
 * half the numbers and left the rest alone. Leads Captured read 4 and 46 on
 * the same screen for that reason.
 *
 * Every number on the dashboard now takes its window from here.
 */
function windowFor(period: Period): { from: number; to: number } {
  const now = new Date()
  const to = now.getTime() + 1
  if (period === 'all') return { from: 0, to }
  if (period === 'month') return { from: new Date(now.getFullYear(), now.getMonth(), 1).getTime(), to }
  const days = period === '7d' ? 7 : period === '14d' ? 14 : period === '90d' ? 90 : 30
  return { from: to - days * DAY_MS, to }
}

/** The matching earlier window, for the comparison band. All time has none. */
function previousWindowFor(period: Period): { from: number; to: number } | null {
  if (period === 'all') return null
  const now = new Date()
  const cur = windowFor(period)
  if (period === 'month') {
    return { from: new Date(now.getFullYear(), now.getMonth() - 1, 1).getTime(), to: cur.from }
  }
  return { from: cur.from - (cur.to - cur.from), to: cur.from }
}

function withinWindow(leads: Lead[], period: Period): Lead[] {
  if (period === 'all') return leads
  const { from, to } = windowFor(period)
  return leads.filter(l => {
    const t = new Date(l.created_at).getTime()
    return t >= from && t < to
  })
}

function recoveredValue(l: Lead): number {
  return recordedSale(l)
}

const STATUS_OPTIONS: { value: LeadStatus; label: string; color: string }[] = [
  { value: 'open',      label: 'Open',      color: 'var(--db-info)' },
  { value: 'contacted', label: 'Contacted', color: 'var(--db-warn)' },
  { value: 'converted', label: 'Converted', color: 'var(--db-good-deep)' },
  { value: 'lost',      label: 'Lost',      color: 'var(--db-text-muted)' },
]

function statusColor(status: string): string {
  return STATUS_OPTIONS.find(o => o.value === status)?.color ?? 'var(--db-text-faint)'
}

// ── Lead Scoring ──────────────────────────────────────────────────────────────

interface ScoreBreakdownItem {
  label: string
  points: number
  maxPoints: number
}

type Trajectory = 'climbing' | 'flat' | 'cooling'

interface LeadScore {
  score: number
  peak: number
  trajectory: Trajectory
  daysSince: number
  returnCount: number
  label: string
  color: string
  bg: string
  breakdown: ScoreBreakdownItem[]
}

function scoreLead(lead: Lead, returnCount = 1): LeadScore {
  const breakdown: ScoreBreakdownItem[] = []
  let score = 0

  // Contact info (up to 40 points)
  const emailPts = lead.email ? 20 : 0
  const namePts = lead.name ? 10 : 0
  const phonePts = lead.phone ? 10 : 0
  score += emailPts + namePts + phonePts
  breakdown.push({ label: 'Email provided', points: emailPts, maxPoints: 20 })
  breakdown.push({ label: 'Name provided', points: namePts, maxPoints: 10 })
  breakdown.push({ label: 'Phone provided', points: phonePts, maxPoints: 10 })

  // Field completion (up to 30 points)
  let fieldPts = 0
  if (lead.total_fields > 0) {
    const pct = lead.fields_completed / lead.total_fields
    fieldPts = Math.round(pct * 30)
  }
  score += fieldPts
  breakdown.push({ label: 'Fields completed', points: fieldPts, maxPoints: 30 })

  // Time on form (up to 15 points)
  let timePts = 0
  if (lead.time_on_form >= 60) timePts = 15
  else if (lead.time_on_form >= 30) timePts = 10
  else if (lead.time_on_form >= 10) timePts = 5
  score += timePts
  breakdown.push({ label: 'Time on form', points: timePts, maxPoints: 15 })

  // Form data richness (up to 15 points)
  let dataPts = 0
  if (lead.form_data && typeof lead.form_data === 'object') {
    const filled = Object.values(lead.form_data).filter(v => v && String(v).trim().length > 0).length
    if (filled >= 3) dataPts = 15
    else if (filled >= 2) dataPts = 10
    else if (filled >= 1) dataPts = 5
  }
  score += dataPts
  breakdown.push({ label: 'Form detail richness', points: dataPts, maxPoints: 15 })

  // Repeat intent (up to 25 points): the strongest signal available, because
  // it means the person came back on purpose after leaving once.
  let returnPts = 0
  if (returnCount >= 4) returnPts = 25
  else if (returnCount === 3) returnPts = 20
  else if (returnCount === 2) returnPts = 12
  score += returnPts
  breakdown.push({
    label: returnCount > 1 ? `Returned ${returnCount} times` : 'Returning visitor',
    points: returnPts,
    maxPoints: 25,
  })

  // ── Trajectory ───────────────────────────────────────────────────────────
  // The score above is a snapshot of one session. What a person is actually
  // worth depends on where they are heading: somebody on their third visit in
  // a fortnight is a different prospect from somebody who filled six fields
  // once and has not been seen since. We never touch the stored score or
  // anything already sent to the ad platforms, only how this ranks on screen.
  const daysSince = lead.created_at
    ? Math.max(0, Math.floor((Date.now() - new Date(lead.created_at).getTime()) / 86400000))
    : 0

  // Roughly two points a week, floored so a strong lead never reads as dead.
  const decay = Math.min(Math.round(daysSince * 0.28), Math.round(score * 0.35))
  const current = Math.max(score - decay, 0)

  let trajectory: Trajectory = 'flat'
  if (returnCount >= 2) trajectory = 'climbing'
  else if (daysSince >= 10) trajectory = 'cooling'

  if (decay > 0) {
    breakdown.push({ label: `Cooling over ${daysSince} days`, points: -decay, maxPoints: 0 })
  }

  const capped = Math.min(score, 100)
  const base = { score: Math.min(current, 100), peak: capped, trajectory, daysSince, returnCount, breakdown }

  if (current >= 70) return { ...base, label: 'Hot', color: 'var(--db-danger)', bg: 'rgba(var(--db-danger-rgb), 0.12)' }
  if (current >= 40) return { ...base, label: 'Warm', color: 'var(--db-warn)', bg: 'rgba(var(--db-warn-rgb), 0.12)' }
  return { ...base, label: 'Cold', color: 'var(--db-text-muted)', bg: 'rgba(var(--db-neutral-rgb), 0.12)' }
}


/**
 * The API key used to be printed in full in the dashboard header. Any
 * screenshot, screen share or demo of the dashboard handed it out. It is
 * masked now, with reveal and copy as deliberate acts.
 */
function ApiKeyField({ value }: { value: string }) {
  const [shown, setShown] = useState(false)
  const [copied, setCopied] = useState(false)
  const masked = '\u2022'.repeat(8) + value.slice(-4)

  return (
    <span className="cs-key">
      <span className="cs-key-label">api key</span>
      <code className="cs-key-value">{shown ? value : masked}</code>
      <button
        type="button"
        className="cs-key-btn"
        onClick={() => setShown(v => !v)}
        aria-label={shown ? 'Hide API key' : 'Reveal API key'}
      >
        {shown ? 'Hide' : 'Reveal'}
      </button>
      <button
        type="button"
        className="cs-key-btn"
        onClick={() => {
          navigator.clipboard.writeText(value).then(() => {
            setCopied(true)
            setTimeout(() => setCopied(false), 1400)
          }).catch(() => {})
        }}
        aria-label="Copy API key"
      >
        {copied ? 'Copied' : 'Copy'}
      </button>
    </span>
  )
}

function CopyContact({ value }: { value: string }) {
  const [done, setDone] = useState(false)
  return (
    <span
      role="button"
      tabIndex={0}
      className={'attn-copy' + (done ? ' copied' : '')}
      title="Click to copy"
      onClick={e => {
        e.stopPropagation()
        navigator.clipboard.writeText(value).then(() => {
          setDone(true)
          setTimeout(() => setDone(false), 1400)
        }).catch(() => {})
      }}
      onKeyDown={e => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          e.stopPropagation()
          navigator.clipboard.writeText(value).then(() => {
            setDone(true)
            setTimeout(() => setDone(false), 1400)
          }).catch(() => {})
        }
      }}
    >
      {done ? 'Copied' : value}
    </span>
  )
}

type Freshness = { key: string; label: string; color: string }
function freshnessOf(iso: string): Freshness {
  const mins = (Date.now() - new Date(iso).getTime()) / 60000
  if (mins < 5)  return { key: 'live',    label: 'Call now',      color: 'var(--db-danger)' }
  if (mins < 30) return { key: 'warm',    label: 'Still warm',    color: 'var(--db-warn)' }
  if (mins < 120) return { key: 'cooling', label: 'Cooling',      color: 'var(--db-text-muted)' }
  return { key: 'cold', label: 'Cold', color: 'var(--db-text-muted)' }
}

function hostOf(u: string | null): string {
  if (!u) return 'Direct'
  try { return new URL(u).hostname.replace(/^www\./, '') } catch { return 'Direct' }
}
function pathOf(u: string | null): string {
  if (!u) return ''
  try { return new URL(u).pathname } catch { return u }
}
function formatTimeShort(iso: string): string {
  try {
    return new Date(iso).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
  } catch { return '' }
}
function siteDuration(j: JourneyData): string {
  const first = j.events[0]?.created_at || j.visitor?.created_at
  const last = j.visitor?.last_ping_at || j.events[j.events.length - 1]?.created_at
  if (!first || !last) return '–'
  const secs = Math.max(0, Math.round((+new Date(last) - +new Date(first)) / 1000))
  if (secs < 60) return secs + 's'
  const m = Math.floor(secs / 60)
  return m + 'm ' + (secs % 60) + 's'
}

interface VisitorRow {
  page_url: string | null
  referrer: string | null
  country: string | null
  city: string | null
  region: string | null
  utm_source: string | null
  utm_medium: string | null
  utm_campaign: string | null
  utm_content: string | null
  utm_term: string | null
  gclid: string | null
  fbclid: string | null
  pages_visited: number | null
  created_at: string
  last_ping_at: string | null
}
interface JourneyEvent {
  page_url: string | null
  created_at: string
  metadata: Record<string, unknown> | null
}
interface JourneyData {
  visitor: VisitorRow | null
  events: JourneyEvent[]
}

// ── Lead Detail Modal ─────────────────────────────────────────────────────────

function LeadModal({
  lead,
  onClose,
  onStatusChange,
  onDeleted,
}: {
  lead: Lead
  onClose: () => void
  onStatusChange: (id: string, status: string, amount?: number) => void
  onDeleted?: (id: string) => void
}) {
  const [pendingStatus, setPendingStatus] = useState<string>(lead.status ?? 'open')
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [deleting, setDeleting]           = useState(false)
  const [saving, setSaving]               = useState(false)
  const [saved, setSaved]                 = useState(false)
  const [journey, setJourney] = useState<JourneyData | null>(null)
  const [convValue, setConvValue] = useState(() => String(recoveredValue(lead) || ''))
  const [saleMessage, setSaleMessage] = useState('')

  useEffect(() => {
    let cancelled = false
    async function loadJourney() {
      const vsid = lead.visitor_session_id || lead.session_id
      if (!vsid) return
      const vRes = await supabase.from('visitors')
        .select('page_url, referrer, country, city, region, utm_source, utm_medium, utm_campaign, utm_content, utm_term, gclid, fbclid, pages_visited, created_at, last_ping_at')
        .eq('session_id', vsid).limit(1).maybeSingle()
      const eRes = await supabase.from('visitor_events')
        .select('page_url, created_at, metadata')
        .eq('session_id', vsid)
        .order('created_at', { ascending: true })
        .limit(25)
      if (!cancelled) {
        setJourney({ visitor: vRes.data as VisitorRow | null, events: (eRes.data as JourneyEvent[]) || [] })
      }
    }
    loadJourney()
    return () => { cancelled = true }
  }, [lead.session_id, lead.visitor_session_id])

  // Lock body scroll while open
  useEffect(() => {
    document.body.style.overflow = 'hidden'
  

  return () => { document.body.style.overflow = '' }
  }, [])

  // Close on Escape
  useEffect(() => {
    function onKey(e: KeyboardEvent) { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])

  const amountText = convValue.trim()
  const amount = Number(amountText.replace(/,/g, ''))
  const statusChanged = pendingStatus !== (lead.status ?? 'open') ||
    (pendingStatus === 'converted' && !!amountText && !recoveredValue(lead))

  async function handleDelete() {
    if (!confirmDelete) { setConfirmDelete(true); return }
    setDeleting(true)
    try {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session?.access_token) { setDeleting(false); return }
      const res = await fetch('/api/leads/delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: session.access_token, leadId: lead.id }),
      })
      if (!res.ok) { setDeleting(false); setConfirmDelete(false); return }
      onDeleted?.(lead.id)
      onClose()
    } catch {
      setDeleting(false)
      setConfirmDelete(false)
    }
  }

  async function handleSave() {
    if (!statusChanged) return
    setSaving(true)

    // Converted with a real value: route through the API so the closed amount
    // is also pushed to the ad platforms as a Purchase conversion.
    setSaleMessage('')
    if (pendingStatus === 'converted' && amountText) {
      try {
        if (!/^(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d{1,2})?$/.test(amountText) || !Number.isFinite(amount) || amount <= 0) {
          setSaleMessage('Enter a positive amount or leave it blank.')
          return
        }
        const { data: { session } } = await supabase.auth.getSession()
        const convRes = await fetch('/api/lead-converted', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ lead_id: lead.id, converted_value: amount, token: session?.access_token }),
        })
        if (!convRes.ok) throw new Error('Sale not confirmed')
        const result = await convRes.json()
        onStatusChange(lead.id, pendingStatus, amount)
        if (result.failed?.length) setSaleMessage('Sale saved. Unconfirmed delivery to ' + result.failed.join(', ') + '.')
        setSaved(true)
        setTimeout(() => setSaved(false), 2000)
      } catch {
        setSaleMessage('Could not confirm the save. Refresh and check the lead.')
      } finally {
        setSaving(false)
      }
      return
    }

    const { error } = await supabase
      .from('leads')
      .update({
        status: pendingStatus,
        // Response Guard stops chasing once somebody has actually handled it.
        ...(pendingStatus === 'contacted' || pendingStatus === 'converted'
          ? { guard_cleared_at: new Date().toISOString() }
          : {}),
      })
      .eq('id', lead.id)
    if (!error) {
      onStatusChange(lead.id, pendingStatus)
      setSaved(true)
      setTimeout(() => setSaved(false), 2000)
    }
    setSaving(false)
  }

  const formFields = lead.form_data
    ? Object.entries(lead.form_data).filter(([, v]) => v && String(v).trim())
    : []

  return (
    <div className="modal-backdrop" onClick={e => { if (e.target === e.currentTarget) onClose() }}>
      <div className="modal-card">

        {/* Modal header */}
        <div className="modal-header">
          <div className="modal-header-left">
            <div className="modal-title-name">{lead.name ?? 'Unknown Lead'}</div>
            <div className="modal-title-time">{formatAbsoluteTime(lead.created_at)}</div>
          </div>
          <button className="modal-close" onClick={onClose} aria-label="Close">
            <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
              <path d="M4 4L14 14M14 4L4 14" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round"/>
            </svg>
          </button>
        </div>

        {/* ── Mini metrics row ──────────────────────────────────────────── */}
        <div className="modal-mini-metrics">
          <div className="modal-mini-card">
            <div className="modal-mini-label">Value</div>
            <div className="modal-mini-value accent">{inquiryValue(lead)}</div>
          </div>
          <div className="modal-mini-card">
            <div className="modal-mini-label">Time on Form</div>
            <div className="modal-mini-value">{formatDuration(lead.time_on_form)}</div>
          </div>
          <div className="modal-mini-card">
            <div className="modal-mini-label">Completion</div>
            <div className="modal-mini-value">
              {lead.total_fields > 0
                ? `${Math.round((lead.fields_completed / lead.total_fields) * 100)}%`
                : 'None'}
              <span className="modal-mini-sub">{lead.fields_completed}/{lead.total_fields} fields</span>
            </div>
          </div>
          <div className="modal-mini-card">
            <div className="modal-mini-label">Device</div>
            <div className="modal-mini-value">{deviceLabel(lead.device_type)}</div>
          </div>
        </div>

        <div
          className="modal-body"
          onWheel={(e) => {
            const el = e.currentTarget
            const atTop = el.scrollTop === 0
            const atBottom = el.scrollHeight - el.scrollTop === el.clientHeight
            if ((atTop && e.deltaY < 0) || (atBottom && e.deltaY > 0)) {
              e.preventDefault()
            }
            e.stopPropagation()
          }}
        >

          {/* Contact info */}
          <div className="modal-section">
            <div className="modal-section-label">Contact Information</div>
            <div className="modal-info-grid">
              <div className="modal-info-row">
                <span className="modal-info-key">Name</span>
                <span className="modal-info-val">{lead.name ?? 'None'}</span>
              </div>
              <div className="modal-info-row">
                <span className="modal-info-key">Email</span>
                <span className="modal-info-val">
                  {lead.email
                    ? <a href={`mailto:${lead.email}`} className="modal-link">{lead.email}</a>
                    : 'None'}
                </span>
              </div>
              <div className="modal-info-row">
                <span className="modal-info-key">Phone</span>
                <span className="modal-info-val">
                  {lead.phone
                    ? <a href={`tel:${lead.phone}`} className="modal-link">{lead.phone}</a>
                    : 'None'}
                </span>
              </div>
              <div className="modal-info-row">
                <span className="modal-info-key">Device</span>
                <span className="modal-info-val">{deviceLabel(lead.device_type)}</span>
              </div>
              <div className="modal-info-row">
                <span className="modal-info-key">Original estimate</span>
                <span className="modal-info-val modal-value">{formatCurrency(lead.estimated_value)}</span>
              </div>
            </div>
          </div>


          {/* Lead Score */}
          {(() => {
            const s = scoreLead(lead)
            return (
              <div className="modal-section">
                <div className="modal-section-label">Lead Score</div>
                <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "12px" }}>
                  <div style={{ display: "inline-flex", alignItems: "center", gap: "6px", padding: "4px 12px", borderRadius: "9999px", fontSize: "0.85rem", fontWeight: 700, border: "1px solid", color: s.color, borderColor: s.color + "40", background: s.bg }}>
                    <span style={{ width: 8, height: 8, borderRadius: "50%", background: s.color, display: "inline-block" }} />
                    {s.label}
                  </div>
                  <span style={{ fontSize: "0.85rem", color: "var(--db-text-faint)" }}>{s.score} / 100</span>
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                  {s.breakdown.map((item, idx) => (
                    <div key={idx} style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                      <span style={{ fontSize: "0.75rem", color: "var(--db-text-faint)", width: "120px", flexShrink: 0 }}>{item.label}</span>
                      <div style={{ flex: 1, height: 4, background: "var(--db-line-solid)", borderRadius: 2, overflow: "hidden" }}>
                        <div style={{ width: item.maxPoints > 0 ? (item.points / item.maxPoints * 100) + "%" : "0%", height: "100%", background: s.color, borderRadius: 2 }} />
                      </div>
                      <span style={{ fontSize: "0.7rem", color: "var(--db-text-faint)", width: "40px", textAlign: "right", flexShrink: 0 }}>{item.points}/{item.maxPoints}</span>
                    </div>
                  ))}
                </div>
              </div>
            )
          })()}
            {journey && (journey.visitor || journey.events.length > 0) && (
              <div className="modal-section">
                <div className="modal-section-label">Before They Started The Form</div>

                <div className="journey-summary">
                  {journey.visitor?.utm_source ? (
                    <div className="journey-fact">
                      <span className="journey-fact-label">Source</span>
                      <span className="journey-fact-value">
                        {journey.visitor.utm_source}
                        {journey.visitor.utm_medium ? ' / ' + journey.visitor.utm_medium : ''}
                      </span>
                    </div>
                  ) : journey.visitor?.referrer ? (
                    <div className="journey-fact">
                      <span className="journey-fact-label">Source</span>
                      <span className="journey-fact-value">{hostOf(journey.visitor.referrer)}</span>
                    </div>
                  ) : (
                    <div className="journey-fact">
                      <span className="journey-fact-label">Source</span>
                      <span className="journey-fact-value">Direct</span>
                    </div>
                  )}

                  {journey.visitor?.utm_campaign && (
                    <div className="journey-fact">
                      <span className="journey-fact-label">Campaign</span>
                      <span className="journey-fact-value">{journey.visitor.utm_campaign}</span>
                    </div>
                  )}

                  <div className="journey-fact">
                    <span className="journey-fact-label">Pages viewed</span>
                    <span className="journey-fact-value">
                      {journey.events.length || journey.visitor?.pages_visited || 1}
                    </span>
                  </div>

                  {journey.visitor && (
                    <div className="journey-fact">
                      <span className="journey-fact-label">Time on site</span>
                      <span className="journey-fact-value">{siteDuration(journey)}</span>
                    </div>
                  )}

                  {(journey.visitor?.city || journey.visitor?.country) && (
                    <div className="journey-fact">
                      <span className="journey-fact-label">Location</span>
                      <span className="journey-fact-value">
                        {[journey.visitor?.city, journey.visitor?.region, journey.visitor?.country].filter(Boolean).join(', ')}
                      </span>
                    </div>
                  )}
                </div>

                {journey.events.length > 0 && (
                  <div className="journey-path">
                    {journey.events.map((e, i) => (
                      <div className="journey-step" key={i}>
                        <span className="journey-step-dot" />
                        <span className="journey-step-page">
                          {(e.metadata && typeof e.metadata.title === 'string' && e.metadata.title) || pathOf(e.page_url) || 'Page'}
                        </span>
                        <span className="journey-step-time">{formatTimeShort(e.created_at)}</span>
                      </div>
                    ))}
                    <div className="journey-step journey-step-final">
                      <span className="journey-step-dot journey-step-dot-active" />
                      <span className="journey-step-page">Started the form</span>
                      <span className="journey-step-time">{formatTimeShort(lead.created_at)}</span>
                    </div>
                  </div>
                )}
              </div>
            )}

          {/* Captured form fields */}
          {formFields.length > 0 && (
            <div className="modal-section">
              <div className="modal-section-label">Captured Form Fields</div>
              <div className="modal-info-grid">
                {formFields.map(([key, val]) => (
                  <div key={key} className="modal-info-row">
                    <span className="modal-info-key">{key.replace(/_/g, ' ')}</span>
                    <span className="modal-info-val">{String(val)}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Email history */}
          <div className="modal-section">
            <div className="modal-section-label">Email Recovery</div>
            <div className="modal-email-status">
              <div className={`modal-email-badge ${lead.email_sent ? 'sent' : 'pending'}`}>
                {lead.email_sent ? (
                  <>
                    <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                      <path d="M2.5 7L5.5 10L11.5 4" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                    Email sent
                  </>
                ) : (
                  <>
                    <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                      <circle cx="7" cy="7" r="5.5" stroke="currentColor" strokeWidth="1.5"/>
                      <path d="M7 4.5V7.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
                      <circle cx="7" cy="9.5" r="0.75" fill="currentColor"/>
                    </svg>
                    Not yet sent
                  </>
                )}
              </div>
              {lead.email_sent && lead.email_sent_at && (
                <span className="modal-email-time">Sent {formatAbsoluteTime(lead.email_sent_at)}</span>
              )}
            </div>
          </div>

          {/* Status */}
          <div className="modal-section">
            <div className="modal-section-label">Not a real lead?</div>
            <p className="dq-note">
              Marking this as junk tells Meta this person was worth nothing, so your
              campaigns stop looking for more like them. It does not delete the lead.
            </p>
            <button
              type="button"
              className={'dq-btn' + (lead.disqualified_at ? ' is-on' : '')}
              onClick={async () => {
                const undo = !!lead.disqualified_at
                try {
                  const { data: { session } } = await supabase.auth.getSession()
                  const dqRes = await fetch('/api/leads/disqualify', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ lead_id: lead.id, undo, token: session?.access_token }),
                  })
                  if (!dqRes.ok) {
                    console.error('disqualify failed', dqRes.status)
                    return
                  }
                  onClose()
                } catch (e) {
                  console.error('disqualify failed', e)
                }
              }}
            >
              {lead.disqualified_at ? 'Marked as junk. Undo' : 'Mark as junk'}
            </button>
            {lead.disqualified_at && lead.disqualified_reason !== 'marked_by_client' && (
              <span className="dq-auto">Flagged automatically: {lead.disqualified_reason?.replace('_', ' ')}</span>
            )}
          </div>

          <div className="modal-section">
            <div className="modal-section-label">Lead Status</div>
            <div className="modal-status-grid">
              {STATUS_OPTIONS.map(opt => (
                <button
                  key={opt.value}
                  className={`modal-status-btn ${pendingStatus === opt.value ? 'active' : ''}`}
                  style={pendingStatus === opt.value ? { borderColor: opt.color, color: opt.color, background: `${opt.color}18` } : {}}
                  onClick={() => setPendingStatus(opt.value)}
                  type="button"
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {saleMessage && <p role="status">{saleMessage}</p>}
            {pendingStatus === 'converted' && (
              <div className="conv-value">
                <label className="conv-value-label" htmlFor={`cv-${lead.id}`}>
                  What did this end up being worth?
                </label>
                <div className="conv-value-row">
                  <span className="conv-value-prefix">$</span>
                  <input
                    id={`cv-${lead.id}`}
                    className="conv-value-input"
                    type="text"
                    inputMode="decimal"
                    placeholder="0"
                    readOnly={!!recoveredValue(lead)}
                    value={convValue}
                    onChange={e => setConvValue(e.target.value)}
                  />
                </div>
                <p className="conv-value-hint">
                  Enter the closed amount for reporting and connected ad platforms.
                  Leave it blank to count the conversion without adding revenue.
                </p>
              </div>
            )}
          </div>

          {/* Timeline */}
          <div className="modal-section">
            <div className="modal-section-label">Timeline</div>
            <div className="modal-timeline">
              <div className="modal-timeline-item">
                <div className="modal-timeline-dot" />
                <div className="modal-timeline-content">
                  <span className="modal-timeline-event">Form abandoned</span>
                  <span className="modal-timeline-time">
                    {formatAbsoluteTime(lead.created_at)}
                    {' · '}
                    {formatRelativeTime(lead.created_at)}
                  </span>
                </div>
              </div>
              {lead.email_sent && lead.email_sent_at && (
                <div className="modal-timeline-item">
                  <div className="modal-timeline-dot sent" />
                  <div className="modal-timeline-content">
                    <span className="modal-timeline-event">Recovery email sent</span>
                    <span className="modal-timeline-time">
                      {formatAbsoluteTime(lead.email_sent_at)}
                      {' · '}
                      {formatRelativeTime(lead.email_sent_at)}
                    </span>
                  </div>
                </div>
              )}
              {!lead.email_sent && (
                <div className="modal-timeline-item">
                  <div className="modal-timeline-dot" />
                  <div className="modal-timeline-content">
                    <span className="modal-timeline-event" style={{ color: 'var(--text-tertiary)', fontStyle: 'italic' }}>Recovery email pending…</span>
                    <span className="modal-timeline-time">Scheduled based on client delay</span>
                  </div>
                </div>
              )}
            </div>
          </div>

        </div>

        {/* Modal footer */}
        <div className="modal-footer">
          <div className="modal-fields-info">
            {lead.fields_completed}/{lead.total_fields} fields · {formatDuration(lead.time_on_form)} on form
          </div>
          <div className="modal-footer-actions">
            <button
              className={'modal-delete-btn' + (confirmDelete ? ' is-confirming' : '')}
              onClick={handleDelete}
              disabled={deleting}
              type="button"
            >
              {deleting ? 'Deleting…' : confirmDelete ? 'Delete permanently?' : 'Delete'}
            </button>
            <button className="modal-cancel-btn" onClick={() => { setConfirmDelete(false); onClose() }} type="button">Cancel</button>
            <button
              className="modal-save-btn"
              onClick={handleSave}
              disabled={!statusChanged || saving}
              type="button"
            >
              {saving ? 'Saving…' : saved ? '✓ Saved' : 'Save Changes'}
            </button>
          </div>
        </div>

      </div>
    </div>
  )
}

// ── Client Selector ───────────────────────────────────────────────────────────

function ClientSelector({
  clients,
  selected,
  onSelect,
  loading,
}: {
  clients: Client[]
  selected: Client | null
  onSelect: (c: Client) => void
  loading: boolean
}) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', handleOutside)
    return () => document.removeEventListener('mousedown', handleOutside)
  }, [])

  return (
    <div className="client-bar">
      <span className="client-bar-label">Viewing Client</span>
      <div className="cs-wrap" ref={ref} onKeyDown={e=>{if(e.key==='Escape'){setOpen(false);ref.current?.querySelector('button')?.focus()}}}>
        <button
          className={`cs-btn${open ? ' open' : ''}`}
          aria-expanded={open} onClick={() => setOpen(v => !v)}
          type="button"
          disabled={clients.length === 0}
        >
          <span className="cs-indicator" />
          <span className="cs-selected-name">
            {loading ? 'Loading…' : selected ? displayName(selected) : clients.length === 0 ? 'No clients' : 'Select client'}
          </span>
          <svg className={`cs-chevron${open ? ' open' : ''}`} width="12" height="12" viewBox="0 0 12 12" fill="none">
            <path d="M2 4L6 8L10 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </button>

        <Drop menu>{open && clients.length > 0 && (<>

            <div className="cs-menu-header"><span>{clients.length} client{clients.length !== 1 ? 's' : ''}</span></div>
            <div className="cs-menu-list">
              {clients.map(c => (
                <button
                  key={c.id}
                  className={`cs-item${c.id === selected?.id ? ' active' : ''}`}
                  onClick={() => { onSelect(c); setOpen(false) }}
                  type="button"
                >
                  <span className="cs-item-name">{displayName(c)}</span>
                  {c.id === selected?.id && (
                    <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                      <path d="M2.5 7L5.5 10L11.5 4" stroke="var(--db-brand)" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                  )}
                </button>
              ))}
            </div>

        </>)}</Drop>
      </div>

      <div className="client-bar-right">

        <ThemeToggle />
      </div>
    </div>
  )
}

// ── Main dashboard ────────────────────────────────────────────────────────────

function CountUp({ to, suffix = '' }: { to: number; suffix?: string }) {
  const ref = useRef<HTMLSpanElement | null>(null)
  const [v, setV] = useState(0)
  const [run, setRun] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el || run) return
    const io = new IntersectionObserver(
      ([e]) => { if (e.isIntersecting) { setRun(true); io.disconnect() } },
      { threshold: 0.4 }
    )
    io.observe(el)
    return () => io.disconnect()
  }, [run])
  useEffect(() => {
    if (!run) return
    let f = 0
    const start = performance.now()
    const tick = (now: number) => {
      const t = Math.min((now - start) / 850, 1)
      setV(Math.round(to * (1 - Math.pow(1 - t, 3))))
      if (t < 1) f = requestAnimationFrame(tick)
    }
    f = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(f)
  }, [run, to])
  return <span ref={ref}>{v}{suffix}</span>
}

export default function Dashboard() {
  const router = useRouter()
  const {tab,panel,visit}=useWorkspace()

  const [authed, setAuthed]                     = useState<boolean | null>(null)
  const [userEmail, setUserEmail]               = useState('')
  const [loggingOut, setLoggingOut]             = useState(false)
  const [allClients, setAllClients]             = useState<Client[]>([])
  const [statusFilter, setStatusFilter]         = useState<'all' | 'hot' | 'warm' | 'cold' | 'contacted' | 'converted' | 'paid'>('all')
  const [cardFilter, setCardFilter]             = useState<'none' | 'completion-desc' | 'value-desc' | 'emails-only'>('none')
  const [selectedClient, setSelectedClient]     = useState<Client | null>(null)
  const [liveSample, setLiveSample] = useState<{ id: string, count: number | null } | null>(null)
  const liveVisitors = liveSample && liveSample.id === selectedClient?.id ? (liveSample.count ?? 0) : 0
  const tracking = useTrackingStatus(selectedClient, liveVisitors > 0)
  const [capture, setCapture] = useState<CaptureHealth | null>(null)
  /**
   * The read must not start rotating over a set of slides that is still
   * changing shape underneath it. The install check is a separate fetch, so
   * the panel waits for it, and gives up waiting after three seconds in case
   * that check never answers at all.
   */
  const [readSettled, setReadSettled] = useState(false)
  useEffect(() => { if (capture) setReadSettled(true) }, [capture])
  useEffect(() => {
    const t = setTimeout(() => setReadSettled(true), 3000)
    return () => clearTimeout(t)
  }, [])
  const pausePollUntil = useRef<number>(0)
  const [chosenPeriod, setMomPeriod] = useState<Period | null>(null)

  // dashboard.css only exists on this route, so the theme tokens and the
  // light-mode overrides cannot leak onto the marketing pages.
  useEffect(() => {
    document.body.dataset.dbShell = 'on'
    return () => { delete document.body.dataset.dbShell }
  }, [])
  const [liveDrawerOpen, setLiveDrawerOpen] = useState(false)
  const [hoursDrawerOpen, setHoursDrawerOpen] = useState(false)
  const [returningDrawerOpen, setReturningDrawerOpen] = useState(false)

  // The wheel reaches the page behind the drawer because the cursor is over the
  // backdrop, not over the scrollable body. Catch it at the window and drive the
  // drawer body directly, then cancel it so nothing scrolls underneath.
  useEffect(() => {
    if (!returningDrawerOpen) return

    const scrollTop = window.scrollY
    const body = document.body
    const prevPos = body.style.position
    const prevTop = body.style.top
    const prevWidth = body.style.width

    body.style.position = 'fixed'
    body.style.top = `-${scrollTop}px`
    body.style.width = '100%'

    const onWheel = (e: WheelEvent) => {
      const panel = document.querySelector('.live-drawer-body')
      if (!panel) return
      panel.scrollTop += e.deltaY
      e.preventDefault()
    }
    window.addEventListener('wheel', onWheel, { passive: false })

    return () => {
      window.removeEventListener('wheel', onWheel)
      body.style.position = prevPos
      body.style.top = prevTop
      body.style.width = prevWidth
      window.scrollTo(0, scrollTop)
    }
  }, [returningDrawerOpen])
  const [campaignRows, setCampaignRows] = useState<{ session_id: string; utm_source: string | null; utm_medium: string | null; utm_campaign: string | null; gclid: string | null; fbclid: string | null; page_url: string | null }[]>([])
  const [campaignState,setCampaignState]=useState<'loading'|'ready'|'error'>('loading')
  const [fieldsDrawerOpen, setFieldsDrawerOpen] = useState(false)
  const [pipelineDrawerOpen, setPipelineDrawerOpen] = useState(false)

  const [deviceDrawerOpen, setDeviceDrawerOpen] = useState(false)
  const [funnelDrawerOpen, setFunnelDrawerOpen] = useState(false)
  const [nowTick, setNowTick] = useState(0)
  const [lastPollAt, setLastPollAt] = useState<number>(0)
  const [liveVisitorList, setLiveVisitorList] = useState<Array<{
    id: string
    session_id: string
    page_url: string | null
    referrer: string | null
    user_agent: string | null
    country: string | null
    city: string | null
    region: string | null
    utm_source: string | null
    utm_medium: string | null
    utm_campaign: string | null
    pages_visited: number
    form_started: boolean
    is_active: boolean
    created_at: string
    last_ping_at: string
    time_on_site_seconds: number
    intent_score: number
    intent_label: 'hot' | 'warm' | 'cool'
    journey: Array<{
      event_type: string
      page_url: string | null
      metadata: Record<string, unknown> | null
      created_at: string
    }>
  }>>([])

  useEffect(() => {
    if (!selectedClient?.api_key) return
    let cancelled = false
    const fetchLive = async () => {
      try {
        const res = await fetch('/api/live-visitors', {
          headers: { 'x-recapture-key': selectedClient.api_key },
        })
        const data = await res.json()
        if (!cancelled) setLiveSample({ id: selectedClient.id, count: res.ok && data.live_visitors != null && Number.isFinite(Number(data.live_visitors)) ? Number(data.live_visitors) : null })
      } catch { if (!cancelled) setLiveSample(null) }
    }
    fetchLive()
    const iv = setInterval(fetchLive, 5000)
    return () => { cancelled = true; clearInterval(iv) }
  }, [selectedClient?.id, selectedClient?.api_key])

  useEffect(() => {
    if (!liveDrawerOpen || !selectedClient?.api_key) return
    let cancelled = false
    const fetchList = async () => {
      try {
        const res = await fetch('/api/live-visitors-list', {
          headers: { 'x-recapture-key': selectedClient.api_key },
        })
        const data = await res.json()
        if (!cancelled) {
          setLiveVisitorList(data.visitors || [])
          setLastPollAt(Date.now())
        }
      } catch { /* silent */ }
    }
    fetchList()
    const iv = setInterval(fetchList, 5000)
    return () => { cancelled = true; clearInterval(iv) }
  }, [liveDrawerOpen, selectedClient?.api_key])

  useEffect(() => {
    if (!liveDrawerOpen) return
    const iv = setInterval(() => setNowTick(t => t + 1), 1000)
    return () => clearInterval(iv)
  }, [liveDrawerOpen])


  const [clientsLoading, setClientsLoading]     = useState(true)
  const [leads, setLeads]                       = useState<Lead[]>([])
  const [leadsLoading, setLeadsLoading]         = useState(false)
  const [leadsError, setLeadsError]             = useState<string | null>(null)
  const [search, setSearch]                     = useState('')
  const [modalLead, setModalLead]               = useState<Lead | null>(null)
  const [selectMode, setSelectMode]             = useState(false)
  const [showBots, setShowBots]                 = useState(false)
  const [selectedIds, setSelectedIds]           = useState<Set<string>>(new Set())
  const [bulkDeleting, setBulkDeleting]         = useState(false)
  const [confirmBulk, setConfirmBulk]           = useState(false)

  // ── Auth gate ──────────────────────────────────────────────────────────────
  useEffect(() => {
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      if (!session) { router.replace('/login'); return }
      await ensureClient(session.user.id, session.user.email ?? '')
      setUserEmail(session.user.email ?? '')
      setAuthed(true)
    })
    const { data: { subscription } } = supabase.auth.onAuthStateChange(event => {
      if (event === 'SIGNED_OUT') router.replace('/login')
    })
    return () => subscription.unsubscribe()
  }, [router])

  // ── Fetch clients (admin sees all, customers see only their own) ──────────
  const [isAdmin, setIsAdmin] = useState(false)

  // ── Audit: record admin access to a customer's data ───────────────────────
  // Fires when an admin opens a client that is not ReCapture's own record.
  // A customer viewing their own dashboard is not logged.
  const loggedClientRef = useRef<string | null>(null)
  useEffect(() => {
    if (!isAdmin || !selectedClient) return
    const isOwnRecord =
      selectedClient.name === 'ReCapture' || selectedClient.company_name === 'ReCapture'
    if (isOwnRecord) return
    if (loggedClientRef.current === selectedClient.id) return
    loggedClientRef.current = selectedClient.id

    ;(async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession()
        if (!session?.access_token) return
        await fetch('/api/audit', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            token: session.access_token,
            action: 'view_client_dashboard',
            clientId: selectedClient.id,
            notes: selectedClient.company_name || selectedClient.name || null,
          }),
        })
      } catch {
        // Audit failures must never interrupt the dashboard.
      }
    })()
  }, [isAdmin, selectedClient])


  useEffect(() => {
    if (!authed) return
    setClientsLoading(true)

    ;(async () => {
      // Get current user
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        setClientsLoading(false)
        return
      }

      // Check if this user is an admin
      const { data: meRow } = await supabase
        .from('clients')
        .select('is_admin')
        .eq('user_id', user.id)
        .single()

      const adminFlag = meRow?.is_admin === true
      setIsAdmin(adminFlag)

      // Deep link from the agency console: /dashboard?client=<id>
      const requestedClient = typeof window !== 'undefined'
        ? new URLSearchParams(window.location.search).get('client')
        : null

      if (adminFlag) {
        // Admin: fetch all clients
        const { data, error } = await supabase
          .from('clients')
          .select('id, name, first_name, last_name, company_name, api_key, active, avg_lead_value')
          .order('name')
        if (!error && data) {
          const rows = data as Client[]
          setAllClients(rows)
          if (rows.length > 0) {
            // Default to ReCapture admin row when logged in as founder
            const deepLinked = requestedClient ? rows.find(r => r.id === requestedClient) : null
            const recaptureRow = rows.find(r => r.name === 'ReCapture' || r.company_name === 'ReCapture')
            setSelectedClient(deepLinked ?? recaptureRow ?? rows[0])
          }
        }
      } else {
        // Customer: fetch ONLY their own client
        const { data, error } = await supabase
          .from('clients')
          .select('id, name, first_name, last_name, company_name, api_key, active, avg_lead_value')
          .eq('user_id', user.id)
          .single()
        if (!error && data) {
          const row = data as Client
          setAllClients([row])
          setSelectedClient(row)
        }
      }

      setClientsLoading(false)
    })()
  }, [authed])

  // ── Silent poll so new captures appear without a manual refresh ──────────
  useEffect(() => {
    if (!selectedClient) return
    let cancelled = false

    const poll = async () => {
      const { data, error } = await supabase
        .from('leads')
        .select('id, session_id, name, email, phone, fields_completed, total_fields, time_on_form, device_type, estimated_value, status, created_at, client_id, email_sent, email_sent_at, form_data, meta_conversion_sent, google_conversion_sent, suppressed_at, converted_value, match_keys, match_strength, visitor_session_id, suspected_bot, bot_reason, disqualified_at, disqualified_reason, guard_level, guard_started_at, proof_events')
        .eq('client_id', selectedClient.id)
        .neq('status', 'submitted')
        .order('created_at', { ascending: false })

      if (cancelled || error || !data) return
      if (Date.now() < pausePollUntil.current) return

      setLeads(prev => {
        // Only replace if something actually changed, so we don't fight the UI
        if (prev.length === data.length && prev[0]?.id === (data[0] as Lead)?.id) {
          const statusChanged = data.some((row, i) =>
            (row as Lead).status !== prev[i]?.status ||
            (row as Lead).email_sent !== prev[i]?.email_sent ||
            (row as Lead).id !== prev[i]?.id ||
            recoveredValue(row as Lead) !== recoveredValue(prev[i]) ||
            row.guard_level !== prev[i]?.guard_level ||
            row.suppressed_at !== prev[i]?.suppressed_at ||
            row.estimated_value !== prev[i]?.estimated_value ||
            row.disqualified_at !== prev[i]?.disqualified_at ||
            row.suspected_bot !== prev[i]?.suspected_bot ||
            JSON.stringify(row.proof_events) !== JSON.stringify(prev[i]?.proof_events)
          )
          if (!statusChanged) return prev
        }
        return data as Lead[]
      })
    }

    const iv = setInterval(poll, 12000)
    return () => { cancelled = true; clearInterval(iv) }
  }, [selectedClient])

  // ── Fetch leads for selected client ───────────────────────────────────────
  useEffect(() => {
    if (!selectedClient) return
    let stale = false
    setLeadsLoading(true)
    setLeadsError(null)
    setLeads([])
    setSearch('')
    supabase
      .from('leads')
      .select('id, session_id, name, email, phone, fields_completed, total_fields, time_on_form, device_type, estimated_value, status, created_at, client_id, email_sent, email_sent_at, form_data, meta_conversion_sent, google_conversion_sent, suppressed_at, converted_value, match_keys, match_strength, visitor_session_id, suspected_bot, bot_reason, disqualified_at, disqualified_reason, guard_level, guard_started_at, proof_events')
      .eq('client_id', selectedClient.id)
      .neq('status', 'submitted')
      .order('created_at', { ascending: false })
      .then(({ data, error }) => {
        if (stale) return
        if (error) setLeadsError(error.message)
        else setLeads((data ?? []) as Lead[])
        setLeadsLoading(false)
      })
    return () => { stale = true }
  }, [selectedClient?.id])

  // ── Logout ─────────────────────────────────────────────────────────────────
  async function handleLogout() {
    setLoggingOut(true)
    await supabase.auth.signOut()
    router.replace('/')
  }

  // ── Handle status update from modal ───────────────────────────────────────
  function handleStatusChange(id: string, status: string, amount?: number) {
    const patch = amount === undefined ? { status } : { status, converted_value: amount }
    setLeads(prev => prev.map(l => l.id === id ? { ...l, ...patch } : l))
    if (modalLead?.id === id) setModalLead(prev => prev ? { ...prev, ...patch } : null)
    // Pause the background poll briefly so it cannot overwrite a fresh write
    pausePollUntil.current = Date.now() + 6000
  }

  // ── Derived ────────────────────────────────────────────────────────────────
  const botCount = useMemo(() => leads.filter(l => l.suspected_bot).length, [leads])

  // Automated submissions are hidden unless explicitly requested. The
  // comparison band reads this too, so it can no longer count bots that the
  // cards below it leave out.
  const realLeads = useMemo(
    () => (showBots ? leads : leads.filter(l => !l.suspected_bot)),
    [leads, showBots],
  )


  // Resolve the automatic range from the account, independent of tab and search filters.
  const momPeriod = useMemo<Period>(() => {
    if (chosenPeriod) return chosenPeriod
    const { from, to } = windowFor('7d')
    const active = leads.some(lead => {
      if (lead.client_id !== selectedClient?.id || !eligibleInquiry(lead)) return false
      const date = Date.parse(lead.created_at)
      return date >= from && date < to
    })
    return active ? '7d' : 'all'
  }, [chosenPeriod, leads, selectedClient?.id])
  // Return count per identity, used to weight lead scoring.
  const returnCounts = useMemo(() => {
    const m = new Map<string, number>()
    for (const l of leads) {
      const key = (l.email ?? l.phone ?? '').trim().toLowerCase()
      if (!key) continue
      m.set(key, (m.get(key) ?? 0) + 1)
    }
    return m
  }, [leads])

  const rcFor = (l: Lead) => {
    const key = (l.email ?? l.phone ?? '').trim().toLowerCase()
    return key ? (returnCounts.get(key) ?? 1) : 1
  }
  const [inboxOrder,setInboxOrder]=useState('newest')
  const inboxMatches=useMemo(()=>{
    const rows=withinWindow(realLeads,momPeriod).filter(l=>l.client_id===selectedClient?.id)
    const matches=search.trim()?rows.filter(lead=>rescueMatches({name:lead.name||'',lead},search)):rows
    return cardFilter==='emails-only'?matches.filter(l=>l.email_sent):matches
  },[realLeads,momPeriod,search,cardFilter,selectedClient?.id])
  const inboxScores=useMemo(()=>new Map(inboxMatches.map(l=>[l.id,scoreLead(l,rcFor(l))])),[inboxMatches,returnCounts])
  function inGroup(l:Lead,group:typeof statusFilter){
    if(group==='all')return true
    if(group==='paid')return paidCents(l)>0
    if(group==='converted'||group==='contacted')return l.status===group
    return inboxScores.get(l.id)?.label.toLowerCase()===group
  }
  const filteredLeads = useMemo(() => {
    const rows=inboxMatches.filter(l=>inGroup(l,statusFilter))
    if(cardFilter==='completion-desc'){
      const completion=(l:Lead)=>l.total_fields>0?l.fields_completed/l.total_fields:0
      return rows.sort((a,b)=>completion(b)-completion(a))
    }
    if(cardFilter==='value-desc')return rows.sort((a,b)=>pipelineCents(b)-pipelineCents(a))
    if(inboxOrder==='intent')return rows.sort((a,b)=>(inboxScores.get(b.id)?.score??0)-(inboxScores.get(a.id)?.score??0))
    if(inboxOrder==='paid')return rows.sort((a,b)=>paidCents(b)-paidCents(a))
    if(inboxOrder==='oldest')return rows.sort((a,b)=>Date.parse(a.created_at)-Date.parse(b.created_at))
    return rows
  }, [inboxMatches,inboxScores,inboxOrder,statusFilter,cardFilter])
  function clearInbox(){setSearch('');setStatusFilter('all');setCardFilter('none');setInboxOrder('newest')}


  const stats = useMemo(() => {
    const total_leads        = filteredLeads.length
    const emails_deployed    = filteredLeads.filter(l => l.email_sent).length
    const openPipeline = sumDollars(filteredLeads,pipelineCents)
    const avg_completion_rate = total_leads > 0
      ? Math.round(filteredLeads.reduce((s, l) => s + (l.total_fields > 0 ? l.fields_completed / l.total_fields : 0), 0) / total_leads * 100)
      : 0
    const avg_time_on_form = total_leads > 0
      ? Math.round(filteredLeads.reduce((s, l) => s + (l.time_on_form ?? 0), 0) / total_leads)
      : 0
    const meta_signals   = filteredLeads.filter(l => l.meta_conversion_sent).length
    const google_signals = filteredLeads.filter(l => l.google_conversion_sent).length

    // Returning visitors: same contact identity across more than one form start.
    // These never submitted, so no CRM has any record of the repeat behaviour.
    const identityMap = new Map<string, number>()
    for (const l of filteredLeads) {
      const key = (l.email ?? l.phone ?? '').trim().toLowerCase()
      if (!key) continue
      identityMap.set(key, (identityMap.get(key) ?? 0) + 1)
    }
    const suppressed_count = filteredLeads.filter(l => l.suppressed_at).length

    // Match quality: how resolvable the events we sent actually were.
    const scored = filteredLeads.filter(l => typeof l.match_strength === 'number')
    const match_avg = scored.length > 0
      ? Math.round(scored.reduce((a, l) => a + (l.match_strength ?? 0), 0) / scored.length)
      : 0
    const missing_phone = scored.filter(l => !(l.match_keys ?? []).includes('phone')).length
    const missing_email = scored.filter(l => !(l.match_keys ?? []).includes('email')).length
    const match_scored = scored.length
    const returning_people   = [...identityMap.values()].filter(n => n > 1).length
    const returning_attempts = [...identityMap.values()].filter(n => n > 1).reduce((a, b) => a + b, 0)
    const most_attempts      = identityMap.size > 0 ? Math.max(...identityMap.values()) : 0

    return { total_leads, emails_deployed, openPipeline, avg_completion_rate, avg_time_on_form, meta_signals, google_signals, returning_people, returning_attempts, most_attempts, suppressed_count, match_avg, match_scored, missing_phone, missing_email }
  }, [filteredLeads])


  async function handleBulkDelete() {
    if (selectedIds.size === 0) return
    if (!confirmBulk) { setConfirmBulk(true); return }
    setBulkDeleting(true)
    try {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session?.access_token) { setBulkDeleting(false); return }
      const ids = Array.from(selectedIds)
      const res = await fetch('/api/leads/delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: session.access_token, leadIds: ids }),
      })
      if (res.ok) {
        setLeads(prev => prev.filter(l => !selectedIds.has(l.id)))
        setSelectedIds(new Set())
        setSelectMode(false)
      }
    } finally {
      setBulkDeleting(false)
      setConfirmBulk(false)
    }
  }

  // ── Campaign attribution: pull visitor rows for the leads we have ─────────
  useEffect(() => {
    let cancelled = false
    async function loadCampaigns() {
      const clientId=selectedClient?.id
      const ids=Array.from(new Set(leads.filter(l=>l.client_id===clientId).map(l=>l.visitor_session_id).filter(Boolean) as string[]))
      if (!clientId || !ids.length) { setCampaignRows([]); setCampaignState('ready'); return }
      setCampaignState('loading')
      const matches:typeof campaignRows=[]
      for(let offset=0;offset<ids.length;offset+=100){
        const {data,error}=await supabase.from('visitors')
          .select('session_id, utm_source, utm_medium, utm_campaign, gclid, fbclid, page_url')
          .eq('client_id',clientId)
          .in('session_id',ids.slice(offset,offset+100))
        if(cancelled)return
        if(error)throw error
        matches.push(...(data??[]))
      }
      setCampaignRows(matches)
      setCampaignState('ready')
    }
    loadCampaigns().catch(()=>{if(!cancelled){setCampaignRows([]);setCampaignState('error')}})
    return () => { cancelled = true }
  }, [leads,selectedClient?.id])

  // Classify a visitor session into a channel. Works even when the client's
  // agency has not tagged the URL, which is the common case.
  const classify = (v: { utm_source: string | null; utm_medium: string | null; utm_campaign: string | null; gclid: string | null; fbclid: string | null; page_url: string | null } | null,
                    referrer: string | null) => {
    if (!v) return { channel: 'Direct', platform: 'Direct', campaign: null as string | null }

    const src = (v.utm_source || '').toLowerCase()
    const med = (v.utm_medium || '').toLowerCase()
    const url = (v.page_url || '').toLowerCase()
    const ref = (referrer || '').toLowerCase()

    // Local Services Ads carry their own parameters and never a utm_campaign
    if (url.includes('lsa') || url.includes('gad_source') && url.includes('local') || src.includes('lsa')) {
      return { channel: 'Paid Search', platform: 'Local Services Ads', campaign: v.utm_campaign }
    }
    if (v.gclid || src === 'google' && (med === 'cpc' || med === 'ppc' || med === 'paid')) {
      return { channel: 'Paid Search', platform: 'Google Ads', campaign: v.utm_campaign }
    }
    if (v.fbclid || src === 'facebook' || src === 'meta' || src === 'ig' || src === 'instagram') {
      const paid = med.includes('cpc') || med.includes('paid') || !!v.fbclid
      return { channel: paid ? 'Paid Social' : 'Organic Social', platform: 'Meta', campaign: v.utm_campaign }
    }
    if (med.includes('cpc') || med.includes('ppc') || med.includes('paid')) {
      return { channel: 'Paid', platform: v.utm_source || 'Paid', campaign: v.utm_campaign }
    }
    if (med.includes('email')) return { channel: 'Email', platform: v.utm_source || 'Email', campaign: v.utm_campaign }
    if (med.includes('organic') || ref.includes('google.') || ref.includes('bing.') || ref.includes('duckduckgo')) {
      return { channel: 'Organic Search', platform: 'Search', campaign: v.utm_campaign }
    }
    if (src) return { channel: 'Referral', platform: v.utm_source as string, campaign: v.utm_campaign }
    if (ref) return { channel: 'Referral', platform: ref.replace(/^https?:\/\//, '').split('/')[0], campaign: null }
    return { channel: 'Direct', platform: 'Direct', campaign: null }
  }

  const attribution = useMemo(() => {
    const bySession = new Map(campaignRows.map(r => [r.session_id, r]))

    const chan = new Map<string, Lead[]>()
    const camp = new Map<string, { name: string; platform: string; channel: string; leads: Lead[] }>()

    for (const l of filteredLeads) {
      const v = l.visitor_session_id ? bySession.get(l.visitor_session_id) ?? null : null
      const c = classify(v as never, null)

      const ca = chan.get(c.channel) ?? []
      ca.push(l)
      chan.set(c.channel, ca)

      // Untagged paid traffic still gets a row rather than vanishing
      const label = c.campaign
        ? c.campaign
        : (c.channel.startsWith('Paid') ? c.platform + ' (untagged)' : null)
      if (!label) continue
      const key = c.platform + '||' + label
      const g = camp.get(key) ?? { name: label, platform: c.platform, channel: c.channel, leads: [] }
      g.leads.push(l)
      camp.set(key, g)
    }

    const shape = (leadsIn: Lead[]) => {
      const converted = leadsIn.filter(l => eligibleInquiry(l) && l.status === 'converted')
      return {
        count: leadsIn.length,
        avgScore: leadsIn.length ? Math.round(leadsIn.reduce((a, l) => a + scoreLead(l, rcFor(l)).score, 0) / leadsIn.length) : 0,
        recovered: sumDollars(converted,saleCents),
        pipeline: sumDollars(leadsIn,pipelineCents),
      }
    }

    const channels = [...chan.entries()]
      .map(([name, rows]) => ({ name, ...shape(rows) }))
      .sort((a, b) => b.count - a.count)

    const campaigns = [...camp.values()]
      .map(g => ({ name: g.name, platform: g.platform, channel: g.channel, ...shape(g.leads) }))
      .sort((a, b) => b.count - a.count)

    return { channels, campaigns, total: filteredLeads.length }
  }, [filteredLeads, campaignRows, returnCounts])

  // ── Returning visitor detail (for the drawer) ─────────────────────────────
  const returningDetail = useMemo(() => {
    const byIdentity = new Map<string, Lead[]>()
    for (const l of filteredLeads) {
      const key = (l.email ?? l.phone ?? '').trim().toLowerCase()
      if (!key) continue
      const arr = byIdentity.get(key) ?? []
      arr.push(l)
      byIdentity.set(key, arr)
    }
    return [...byIdentity.entries()]
      .filter(([, arr]) => arr.length > 1)
      .map(([key, arr]) => {
        const sorted = [...arr].sort((a, b) => +new Date(a.created_at) - +new Date(b.created_at))
        const first = sorted[0]
        const last = sorted[sorted.length - 1]
        const spanDays = Math.max(
          0,
          Math.round((+new Date(last.created_at) - +new Date(first.created_at)) / 86400000)
        )
        const devices = [...new Set(sorted.map(l => l.device_type).filter(Boolean))] as string[]
        const bestFields = Math.max(...sorted.map(l => l.fields_completed ?? 0))
        const interests = [...new Set(
          sorted.map(l => (l.form_data as Record<string, unknown> | null)?.community).filter(Boolean)
        )] as string[]
        return {
          key,
          name: last.name ?? first.name ?? 'Unknown',
          email: last.email ?? null,
          phone: last.phone ?? null,
          attempts: sorted.length,
          spanDays,
          devices,
          bestFields,
          totalFields: last.total_fields ?? 0,
          interests,
          value: pipelineCents(last)/100,
          firstSeen: first.created_at,
          lastSeen: last.created_at,
          leads: sorted,
        }
      })
      .sort((a, b) => b.attempts - a.attempts)
  }, [filteredLeads])


  // ── Period comparison ─────────────────────────────────────────────────────
  const monthCompare = useMemo(() => {
    const DAY = DAY_MS
    const cur = windowFor(momPeriod)
    const prev = previousWindowFor(momPeriod)

    const currentFrom = momPeriod === 'all'
      ? (realLeads.reduce((min, l) => Math.min(min, new Date(l.created_at).getTime()), cur.to) || cur.to)
      : cur.from
    const currentTo = cur.to

    const bucket = (from: number, to: number) => {
      const rows = realLeads.filter(l => {
        if(!eligibleInquiry(l))return false
        const t = new Date(l.created_at).getTime()
        return t >= from && t < to
      })
      return {
        count: rows.length,
        value: sumDollars(rows,pipelineCents),
        recovered: rows.filter(l => eligibleInquiry(l) && l.status === 'converted').length,
        emailed: rows.filter(l => l.email_sent).length,
      }
    }

    const current = bucket(cur.from, cur.to)
    const previous = prev ? bucket(prev.from, prev.to) : { count: 0, value: 0, recovered: 0, emailed: 0 }

    const delta = (a: number, b: number) => {
      if (b === 0) return a > 0 ? 100 : 0
      return Math.round(((a - b) / b) * 100)
    }

    // Daily buckets across the current window for the sparkline
    const spanDays = Math.max(1, Math.round((currentTo - currentFrom) / DAY))
    const buckets = Math.min(spanDays, 90)
    const step = (currentTo - currentFrom) / buckets
    const daily: number[] = []
    const dayLabels: string[] = []
    for (let i = 0; i < buckets; i++) {
      const from = currentFrom + i * step
      const to = from + step
      daily.push(leads.filter(l => {
        const t = new Date(l.created_at).getTime()
        return t >= from && t < to
      }).length)
      dayLabels.push(new Date(from).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }))
    }

    const conversionRate = current.count > 0
      ? Math.round((current.recovered / current.count) * 100)
      : 0

    const fmtRange = (from: number, to: number) => {
      const o: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric' }
      return new Date(from).toLocaleDateString('en-US', o) + ' \u2013 ' + new Date(to - 1).toLocaleDateString('en-US', o)
    }

    return {
      daily,
      dayLabels,
      conversionRate,
      current,
      previous,
      countDelta: delta(current.count, previous.count),
      valueDelta: delta(current.value, previous.value),
      recoveredDelta: delta(current.recovered, previous.recovered),
      emailedDelta: delta(current.emailed, previous.emailed),
      periodLabel: PERIOD_LABELS[momPeriod],
      currentRange: current.count > 0 ? fmtRange(currentFrom, currentTo) : '',
      previousRange: prev ? fmtRange(prev.from, prev.to) : '',
      hasPrevious: prev !== null && previous.count > 0,
      comparable: prev !== null,
    }
  }, [realLeads, momPeriod])

  const periodRecovered = useMemo(() => {
    const rows = withinWindow(realLeads, momPeriod).filter(l => eligibleInquiry(l) && l.status === 'converted')
    return {
      count: rows.length,
      value: sumDollars(rows,saleCents),
    }
  }, [realLeads, momPeriod])

  // ── Behavior metrics from captured leads ─────────────────────────────────
  const behavior = useMemo(() => {
    const rows = filteredLeads
    if (rows.length === 0) {
      return {
        afterHoursPct: 0, afterHoursCount: 0, mobilePct: 0,
        peakHour: null as string | null, peakCount: 0,
        responseMins: null as number | null,
        hourly: [] as { hour: number; label: string; count: number; afterHours: boolean; pct: number }[],
        topHours: [] as { hour: number; label: string; count: number; afterHours: boolean; pct: number }[],
        totalRows: 0,
      }
    }

    // After hours = before 8am or at/after 6pm, local time
    const afterHours = rows.filter(l => {
      const h = new Date(l.created_at).getHours()
      return h < 8 || h >= 18
    }).length

    const mobile = rows.filter(l => (l.device_type || '').toLowerCase().includes('mobile')).length

    // Peak hour of day
    const hours = new Array(24).fill(0)
    rows.forEach(l => { hours[new Date(l.created_at).getHours()]++ })
    let peakIdx = 0
    hours.forEach((c, i) => { if (c > hours[peakIdx]) peakIdx = i })
    const peakCount = hours[peakIdx]
    const fmtHour = (h: number) => {
      const ampm = h < 12 ? 'AM' : 'PM'
      const display = h % 12 === 0 ? 12 : h % 12
      return display + ' ' + ampm
    }

    // Median minutes between capture and recovery email
    const gaps = rows
      .filter(l => l.email_sent && l.email_sent_at)
      .map(l => (new Date(l.email_sent_at as string).getTime() - new Date(l.created_at).getTime()) / 60000)
      .filter(m => m >= 0)
      .sort((a, b) => a - b)
    const responseMins = gaps.length > 0 ? Math.round(gaps[Math.floor(gaps.length / 2)]) : null

    // Full 24h distribution for the drawer
    const hourly = hours.map((count, h) => ({
      hour: h,
      label: fmtHour(h),
      count,
      afterHours: h < 8 || h >= 18,
      pct: rows.length > 0 ? Math.round((count / rows.length) * 100) : 0,
    }))

    const topHours = [...hourly]
      .filter(x => x.count > 0)
      .sort((a, b) => b.count - a.count)
      .slice(0, 3)

    return {
      afterHoursPct: Math.round((afterHours / rows.length) * 100),
      afterHoursCount: afterHours,
      mobilePct: Math.round((mobile / rows.length) * 100),
      peakHour: peakCount > 0 ? fmtHour(peakIdx) : null,
      peakCount,
      responseMins,
      hourly,
      topHours,
      totalRows: rows.length,
    }
  }, [filteredLeads])

  // ── Field-level drop-off ─────────────────────────────────────────────────
  const fieldDropoff = useMemo(() => {
    const rows = filteredLeads
    if (rows.length === 0) return { fields: [] as { name: string; count: number; pct: number }[], total: 0 }

    const tally: Record<string, number> = {}
    rows.forEach(l => {
      if (!l.form_data) return
      Object.keys(l.form_data).forEach(k => {
        const val = l.form_data?.[k]
        if (val && String(val).trim()) tally[k] = (tally[k] || 0) + 1
      })
    })

    const pretty = (k: string) =>
      k.replace(/[_-]+/g, ' ')
       .replace(/([a-z])([A-Z])/g, '$1 $2')
       .replace(/\b\w/g, c => c.toUpperCase())
       .trim()

    const fields = Object.entries(tally)
      .map(([name, count]) => ({
        name: pretty(name),
        count,
        pct: Math.round((count / rows.length) * 100),
      }))
      .sort((a, b) => b.count - a.count)

    return { fields, total: rows.length }
  }, [filteredLeads])

  // ── Pipeline value by score band ─────────────────────────────────────────
  const pipelineBands = useMemo(() => {
    const rows = filteredLeads.filter(isOpenPipeline)
    const bands = [
      { key: 'hot',  label: 'Hot',  color: 'var(--db-danger)', min: 70, max: 101 },
      { key: 'warm', label: 'Warm', color: 'var(--db-warn)', min: 50, max: 70 },
      { key: 'cold', label: 'Cold', color: 'var(--db-text-muted)', min: 0,  max: 50 },
    ]
    const total = sumDollars(rows,pipelineCents)

    const out = bands.map(b => {
      const matched = rows.filter(l => {
        const sc = scoreLead(l, rcFor(l)).score
        return sc >= b.min && sc < b.max
      })
      const value = sumDollars(matched,pipelineCents)
      return {
        ...b,
        count: matched.length,
        value,
        pct: total > 0 ? Math.round((value / total) * 100) : 0,
      }
    })

    return { bands: out, total, count: rows.length }
  }, [filteredLeads])

  // ── Needs attention: hot, recent, still untouched ─────────────────────────
  const needsAttention = useMemo(() => {
    const cutoff = Date.now() - 48 * 60 * 60 * 1000
    const rows = withinWindow(leads,momPeriod).filter(l => {
      if(rescueEligible(l)?.reply!==false)return false
      const recent = new Date(l.created_at).getTime() >= cutoff
      const untouched = !['contacted', 'converted', 'lost'].includes(l.status ?? '')
      const hot = scoreLead(l, rcFor(l)).score >= 70
      return recent && untouched && hot
    })
    const oldest = rows.length > 0
      ? rows.reduce((a, b) => new Date(a.created_at) < new Date(b.created_at) ? a : b)
      : null
    // Response Guard: how long the worst one has been sitting, and whether the
    // escalation has already fired on anything.
    const waitingMins = oldest
      ? Math.max(0, Math.floor((Date.now() - new Date(oldest.created_at).getTime()) / 60000))
      : 0
    const escalated = rows.filter(l => (l.guard_level ?? 0) > 0).length

    return {
      count: rows.length,
      value: sumDollars(rows,pipelineCents),
      waitingMins,
      escalated,
      oldestAt: oldest ? oldest.created_at : null,
      rows: [...rows].sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()),
    }
  }, [leads, momPeriod, returnCounts])

  // ── Device + after-hours crossover ───────────────────────────────────────
  const deviceBreak = useMemo(() => {
    const rows = filteredLeads
    if (rows.length === 0) return { total: 0, mobile: 0, desktop: 0, tablet: 0, mobilePct: 0, mobileAfterHours: 0, mobileAfterHoursPct: 0, avgMobileFields: 0, avgDesktopFields: 0 }

    const isMob = (l: Lead) => (l.device_type || '').toLowerCase().includes('mobile')
    const isTab = (l: Lead) => (l.device_type || '').toLowerCase().includes('tablet')
    const mobileRows = rows.filter(isMob)
    const tabletRows = rows.filter(isTab)
    const desktopRows = rows.filter(l => !isMob(l) && !isTab(l))

    const afterHrs = (l: Lead) => { const h = new Date(l.created_at).getHours(); return h < 8 || h >= 18 }
    const mobileAfterHours = mobileRows.filter(afterHrs).length

    const avg = (arr: Lead[]) => arr.length > 0
      ? Math.round(arr.reduce((sum, l) => sum + (l.total_fields > 0 ? l.fields_completed / l.total_fields : 0), 0) / arr.length * 100)
      : 0

    return {
      total: rows.length,
      mobile: mobileRows.length,
      desktop: desktopRows.length,
      tablet: tabletRows.length,
      mobilePct: Math.round((mobileRows.length / rows.length) * 100),
      mobileAfterHours,
      mobileAfterHoursPct: mobileRows.length > 0 ? Math.round((mobileAfterHours / mobileRows.length) * 100) : 0,
      avgMobileFields: avg(mobileRows),
      avgDesktopFields: avg(desktopRows),
    }
  }, [filteredLeads])

  /**
   * The opening read. Every figure in it comes from the same memos that feed
   * the rest of the page, so the sentences cannot disagree with the numbers
   * underneath them.
   */
  const readLines = useMemo(() => {
    const input: SummaryInput = {
      periodLabel: monthCompare.periodLabel,
      comparable: monthCompare.comparable,
      captured: monthCompare.current.count,
      prevCaptured: monthCompare.previous.count,
      pipeline: monthCompare.current.value,
      emailed: monthCompare.current.emailed,
      converted: monthCompare.current.recovered,
      recovered: periodRecovered.value,
      liveNow: liveVisitors,
      hotUncontacted: needsAttention.count,
      hotValue: needsAttention.value,
      daysSinceLastCapture: capture?.daysSinceLastCapture ?? null,
      capturing: capture?.capturing ?? true,
      captureKnown: capture !== null,
      botsHidden: showBots ? 0 : botCount,
      returning: returningDetail.length,

      completionPct: stats.avg_completion_rate,
      avgSeconds: stats.avg_time_on_form,
      peakHour: behavior.peakHour,
      peakCount: behavior.peakCount,
      afterHoursPct: behavior.afterHoursPct,
      mobilePct: deviceBreak.mobilePct,
      topChannel: attribution.channels[0]?.name ?? null,
      topChannelPct: attribution.total > 0 && attribution.channels[0]
        ? Math.round((attribution.channels[0].count / attribution.total) * 100)
        : 0,
      worstField: fieldDropoff.fields[0]?.name ?? null,
      worstFieldPct: fieldDropoff.fields[0]?.pct ?? 0,
    }
    return { lines: summarise(input), foot: footnote(input) }
  }, [monthCompare, periodRecovered, liveVisitors, needsAttention, capture, showBots, botCount,
      returningDetail, stats, behavior, deviceBreak, attribution, fieldDropoff])


  // ── Recovery funnel ──────────────────────────────────────────────────────
  const recoveryFunnel = useMemo(() => {
    const rows = filteredLeads.filter(eligibleInquiry)
    const captured = rows.length
    const emailed = rows.filter(l => l.email_sent).length
    const contacted = rows.filter(l => ['contacted', 'converted'].includes(l.status ?? '')).length
    const converted = rows.filter(l => eligibleInquiry(l) && l.status === 'converted').length
    const lost = rows.filter(l => l.status === 'lost').length
    const open = captured - contacted - lost

    const pct = (n: number) => captured > 0 ? Math.round((n / captured) * 100) : 0

    return {
      captured, emailed, contacted, converted, lost, open,
      emailedPct: pct(emailed),
      contactedPct: pct(contacted),
      convertedPct: pct(converted),
      openPct: pct(open),
      convertedValue: sumDollars(rows,saleCents),
      unpriced: rows.filter(l => l.status === 'converted' && !recoveredValue(l)).length,
      contactToConvert: contacted > 0 ? Math.round((converted / contacted) * 100) : 0,
    }
  }, [filteredLeads])

  // ── CSV export of exactly what is on screen ───────────────────────────────
  const exportCSV = () => {
    const esc = (v: unknown) => {
      const str = v === null || v === undefined ? '' : String(v)
      return /[",\n]/.test(str) ? '"' + str.replace(/"/g, '""') + '"' : str
    }

    const headers = [
      'Captured At', 'Name', 'Email', 'Phone', 'Lead Score', 'Score Band',
      'Status', 'Fields Completed', 'Total Fields', 'Completion %',
      'Time on Form (sec)', 'Device', 'Estimated Value', 'Recovery Email Sent',
      'Recovery Email Sent At', 'Session ID', 'Open Pipeline', 'Recorded Sale', 'Collected',
    ]

    const rows = filteredLeads.map(l => {
      const sc = scoreLead(l, rcFor(l))
      const completion = l.total_fields > 0
        ? Math.round((l.fields_completed / l.total_fields) * 100)
        : 0
      return [
        new Date(l.created_at).toLocaleString('en-US', { timeZone: 'America/Chicago' }),
        l.name ?? '',
        l.email ?? '',
        l.phone ?? '',
        sc.score,
        sc.label,
        l.status ?? '',
        l.fields_completed,
        l.total_fields,
        completion,
        l.time_on_form ?? 0,
        l.device_type ?? '',
        l.estimated_value ?? 0,
        l.email_sent ? 'Yes' : 'No',
        l.email_sent_at ? new Date(l.email_sent_at).toLocaleString('en-US', { timeZone: 'America/Chicago' }) : '',
        l.session_id ?? '', (pipelineCents(l)/100).toFixed(2), (saleCents(l)/100).toFixed(2), (paidCents(l)/100).toFixed(2),
      ].map(esc).join(',')
    })

    const csv = [headers.join(','), ...rows].join('\n')
    const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    const stamp = new Date().toISOString().slice(0, 10)
    const who = selectedClient?.company_name || selectedClient?.name || 'recapture'
    a.href = url
    a.download = who.replace(/[^a-z0-9]+/gi, '-').toLowerCase() + '-leads-' + stamp + '.csv'
    document.body.appendChild(a)
    a.click()
    // Give the browser time to read the blob before releasing it.
    setTimeout(() => {
      document.body.removeChild(a)
      URL.revokeObjectURL(url)
    }, 2000)
  }

  const isLoading = leadsLoading || clientsLoading
  useEffect(()=>{
    setConfirmBulk(false)
    setSelectedIds(new Set())
    setSelectMode(false)
  },[selectedClient?.id,tab,momPeriod,statusFilter,search,showBots,inboxOrder])
  useEffect(()=>{
    setModalLead(null)
    setStatusFilter('all')
    setCardFilter('none')
    setInboxOrder('newest')
    setShowBots(false)
    setSearch('')
  },[selectedClient?.id,tab])
  const ownerRows=withinWindow(leads.filter(l=>l.client_id===selectedClient?.id&&eligibleInquiry(l)),momPeriod)
  const previousPeriod=previousWindowFor(momPeriod)
  const priorRows=previousPeriod?leads.filter(l=>l.client_id===selectedClient?.id&&eligibleInquiry(l)&&Date.parse(l.created_at)>=previousPeriod.from&&Date.parse(l.created_at)<previousPeriod.to):[]
  const sessions=new Map(campaignRows.map(v=>[v.session_id,v]))


  // ── Auth spinner ───────────────────────────────────────────────────────────
  if (authed === null) {
    return (
      <div style={{ minHeight: '100vh', background: 'var(--db-on-brand)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'var(--font-geist-sans), sans-serif' }}>
        <div style={{ color: 'var(--db-text-faint)', fontSize: '0.875rem', letterSpacing: '0.05em' }}>Authenticating…</div>
      </div>
    )
  }

  return (

    <div className="dashboard rcDesk">
      <style>{ownerStyles}</style>
      <AdminNav />
      <div className="rcContext">
        <nav className="rcNav" aria-label="Dashboard sections" style={{'--tab':workspaces.indexOf(tab)} as React.CSSProperties}>
          {workspaces.map(name=><button type="button" key={name} aria-current={tab===name?'page':undefined} onClick={()=>visit(name)}>{name}</button>)}
        </nav>
        {isAdmin ? <ClientSelector clients={allClients} selected={selectedClient} loading={clientsLoading}
          onSelect={c=>{if(c.id!==selectedClient?.id){setMomPeriod(null);setLeads([]);setCampaignRows([]);setLeadsLoading(true);setModalLead(null);setSelectedClient(c)}}}/> : <ThemeToggle />}
        {selectedClient && <Heartbeat key={selectedClient.id} account={selectedClient} status={tracking}
          count={liveSample && liveSample.id === selectedClient.id ? liveSample.count : null} />}
      </div>
      <div className="rcHeading">
        <div><small>{selectedClient?displayName(selectedClient):'ReCapture'}</small><h1>{workspaceNames[tab]}</h1></div>
        <div className="rcDates">
              <span className="mom-range">{monthCompare.currentRange}</span>
              <select
                className="mom-period"
                value={momPeriod}
                onChange={e => setMomPeriod(e.target.value as typeof momPeriod)}
                aria-label="Comparison period"
              >
                <option value="7d">Last 7 days</option>
                <option value="14d">Last 14 days</option>
                <option value="30d">Last 30 days</option>
                <option value="90d">Last 90 days</option>
                <option value="month">This month</option>
                <option value="all">All time</option>
              </select>

        </div>
      </div>
      {leads.length>=1000&&<p role="status">Results cover the latest 1,000 loaded inquiries.</p>}
      <div className="rcViewport"><div className="rcPanel" ref={panel}>
        {tab==='Overview' && (isLoading?<p role="status">Loading inquiries…</p>:leadsError?<p role="alert">Could not load inquiries. Refresh to retry.</p>:!selectedClient?<p>No account available.</p>:
          !isAdmin && !leads.some(l => l.client_id === selectedClient.id)
            ? <FirstInquiry key={selectedClient.id} account={selectedClient} seen={tracking.seen} visit={visit} />
            : <OwnerOverview rows={ownerRows} earlier={leads.some(l=>l.client_id===selectedClient.id&&eligibleInquiry(l))} all={()=>setMomPeriod('all')} visits={rcFor} review={setModalLead} visit={visit} period={momPeriod}
            campaignState={campaignState} source={l=>{const session=sessions.get(l.visitor_session_id||'');return session?classify(session,null):{channel:'Unknown',platform:'Unknown',campaign:null}}}/>) }
        {tab==='Proof' && <>

      {selectedClient && <Proof key={selectedClient.id + '|' + momPeriod}
        rows={withinWindow(leads.filter(l => l.client_id === selectedClient.id), momPeriod)}
        account={selectedClient.id} period={monthCompare.periodLabel}
        limited={leads.length >= 1000} loading={isLoading} error={!!leadsError}
        onSave={(id, proof_events) => {
          pausePollUntil.current = Date.now() + 6000
          setLeads(prev => prev.map(l => l.id === id ? {...l,proof_events} : l))
        }} />}

        </>}
        {tab==='Rescue' && <>

      {selectedClient && <RevenueRescue key={selectedClient.id+'|'+momPeriod}
        rows={withinWindow(leads.filter(l=>l.client_id===selectedClient.id),momPeriod)}
        visits={rcFor} period={monthCompare.periodLabel} review={l=>setModalLead(l)}
        loading={isLoading} error={!!leadsError} limited={leads.length>=1000} />}


        </>}
        {tab==='Analytics' && (isLoading?<p role="status">Loading analytics…</p>:leadsError?<p role="alert">Could not load analytics.</p>:!selectedClient?<p>No account available.</p>:<>
          {ownerRows.length>0||priorRows.length>0?<Performance campaignState={campaignState} key={selectedClient.id+'|'+momPeriod} rows={ownerRows} prior={priorRows} comparison={monthCompare.previousRange}
            returns={rcFor} review={setModalLead} visit={visit} period={momPeriod}
            source={l=>{const v=sessions.get(l.visitor_session_id||'');return v?classify(v,null):{channel:'Unknown',platform:'Unknown',campaign:null}}}/>:null}
          {!ownerRows.length&&<EmptyPeriod period={momPeriod} all={()=>setMomPeriod('all')}/>}
          {stats.total_leads>0?<section className="rcBox axBehavior">
            <div className="rcLine"><h2>Visitor activity</h2><button onClick={()=>setLiveDrawerOpen(true)}>{liveVisitors} live now</button></div>
            <p>All captured forms in this period, including any later completed or disqualified. Times are local to your browser.</p>
            {behavior.peakHour&&<button className="axHours" onClick={()=>setHoursDrawerOpen(true)} aria-label={'View hourly activity. Peak at '+behavior.peakHour}>
              {behavior.hourly.map(h=><span key={h.hour} title={h.label+' · '+h.count}><i style={{height:Math.max(2,h.count/behavior.peakCount*100)+'%',opacity:h.count?1:.12}}/>{h.hour%6===0&&<small>{h.label}</small>}</span>)}
            </button>}
            <div className="axActions">
             <button onClick={()=>setHoursDrawerOpen(true)}>Peak hour <b>{behavior.peakHour||'No data'}</b></button>
             <button onClick={()=>setDeviceDrawerOpen(true)}>Mobile <b>{stats.total_leads?behavior.mobilePct+'%':'No data'}</b></button>
             <button onClick={()=>setFieldsDrawerOpen(true)}>Fields completed <b>{stats.total_leads?stats.avg_completion_rate+'%':'No data'}</b></button>
             <button onClick={()=>setReturningDrawerOpen(true)}>Returning people <b>{stats.returning_people}</b></button>
             <button onClick={()=>setHoursDrawerOpen(true)}>After hours <b>{stats.total_leads?behavior.afterHoursPct+'%':'No data'}</b></button>
             <button onClick={()=>setFieldsDrawerOpen(true)}>Avg. time on form <b>{stats.total_leads?formatDuration(stats.avg_time_on_form):'No data'}</b></button>
             <button onClick={()=>setPipelineDrawerOpen(true)}>Open pipeline estimate <b>{formatCurrency(stats.openPipeline)}</b></button>
             <button onClick={()=>setFunnelDrawerOpen(true)}>Marked converted <b>{stats.total_leads?monthCompare.conversionRate+'%':'No data'}</b></button>
            </div>
          </section>:<button className="rcLiveLink" type="button" onClick={()=>setLiveDrawerOpen(true)}>Live visitors <b>{liveVisitors}</b> ›</button>}
          <Tracking key={selectedClient.id} account={selectedClient} admin={isAdmin} metrics={stats}
            period={monthCompare.periodLabel} notes={readLines} settled={readSettled} onHealth={setCapture}/>
        </>)}
        {tab==='Inquiries' && <>
      <div className="iqFilters" role="group" aria-label="Filter inquiries">
        {(['all','hot','warm','cold','contacted','converted','paid'] as const).map(group=>
          <button key={group} type="button" aria-pressed={statusFilter===group} onClick={()=>setStatusFilter(group)}>
            {group==='all'?'All':group[0].toUpperCase()+group.slice(1)}
            <b>{inboxMatches.filter(l=>inGroup(l,group)).length}</b>
          </button>)}
      </div>
      <div className="iqTools">
        <label className="iqSearch">
          <svg aria-hidden="true" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg>
          <input type="search" aria-label="Search inquiries" placeholder="Name, email or phone" value={search} onChange={e=>setSearch(e.target.value)}/>
        </label>
        <select className="rcSelect" aria-label="Sort inquiries" value={inboxOrder} onChange={e=>setInboxOrder(e.target.value)}>
          <option value="newest">Newest first</option><option value="oldest">Oldest first</option>
          <option value="intent">Highest intent</option><option value="paid">Most collected</option>
        </select>
          <button className="mom-export" onClick={exportCSV} type="button" title="Download the leads currently shown as CSV">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>
            </svg>
            Export CSV
          </button>

        </div>
      <div className="iqSummary"><span role="status">{filteredLeads.length} of {withinWindow(realLeads,momPeriod).length} inquiries · {PERIOD_LABELS[momPeriod]}</span>
        {(search||statusFilter!=='all'||inboxOrder!=='newest'||cardFilter!=='none')&&<button type="button" onClick={clearInbox}>Clear filters &amp; sort</button>}
      </div>
      {/* ── Leads Table ─────────────────────────────────────────────────────── */}
      <div className="table-container">

        <div className="lead-tools">
          {botCount > 0 && (
            <button
              className={'bot-toggle' + (showBots ? ' is-on' : '')}
              type="button"
              onClick={() => setShowBots(v => !v)}
              title="Submissions that look automated are hidden by default"
            >
              {showBots
                ? `Hiding nothing \u00b7 ${botCount} flagged`
                : `${botCount} filtered as automated`}
            </button>
          )}

          <button
            className={'select-toggle' + (selectMode ? ' is-on' : '')}
            type="button"
            onClick={() => {
              setSelectMode(m => !m)
              setSelectedIds(new Set())
              setConfirmBulk(false)
            }}
          >
            {selectMode ? 'Done' : 'Select'}
          </button>

          {selectMode && (
            <>
              <button
                className="select-all"
                type="button"
                onClick={() => {
                  setConfirmBulk(false)
                  setSelectedIds(prev =>
                    prev.size === filteredLeads.length
                      ? new Set()
                      : new Set(filteredLeads.map(l => l.id))
                  )
                }}
              >
                {selectedIds.size === filteredLeads.length && filteredLeads.length > 0 ? 'Clear all' : 'Select all'}
              </button>
              <span className="select-count">
                {selectedIds.size} selected
              </span>
              <button
                className={'bulk-delete' + (confirmBulk ? ' is-confirming' : '')}
                type="button"
                disabled={selectedIds.size === 0 || bulkDeleting}
                onClick={handleBulkDelete}
              >
                {bulkDeleting
                  ? 'Deleting…'
                  : confirmBulk
                    ? `Delete ${selectedIds.size} permanently?`
                    : 'Delete selected'}
              </button>
            </>
          )}
        </div>

        <div className={'iqHead'+(selectMode?' has-check':'')} aria-hidden="true">
          <span>Contact</span><span>Status / opened</span><span>Intent / form</span><span>Source / device</span><span>Value</span><span/>
        </div>

        <div
          className="table-body"
          onWheel={(e) => {
            const el = e.currentTarget
            const atTop = el.scrollTop === 0
            const atBottom = el.scrollHeight - el.scrollTop === el.clientHeight
            if ((atTop && e.deltaY < 0) || (atBottom && e.deltaY > 0)) {
              return
            }
            e.stopPropagation()
          }}
        >
          {isLoading && <div className="state-row">Loading leads…</div>}
          {leadsError && <div className="state-row" style={{ color: 'var(--db-danger-light)' }}>Error: {leadsError}</div>}
          {!isLoading && !leadsError && filteredLeads.length === 0 && (
            search.trim() || statusFilter!=='all' || cardFilter==='emails-only' ? (
              <div className="state-row">No inquiries match your filters.</div>
            ) : (
              <div className="empty-state">
                {realLeads.length > 0 && momPeriod !== 'all' ? <>
                  <h3 className="empty-title">No inquiries in this period.</h3>
                  <div className="fiActions"><button type="button" onClick={() => setMomPeriod('all')}>View all time</button></div>
                </> : <>
                  <h3 className="empty-title">No inquiries to show yet.</h3>
                  <p className="empty-body">Check website activity in Analytics. New unfinished inquiries will appear here.</p>
                  <div className="fiActions">
                    <button type="button" onClick={() => visit('Analytics')}>Review tracking</button>
                    {!isAdmin && selectedClient?.active && <a href="/get-started">Website setup</a>}
                  </div>
                </>}
              </div>
            )
          )}

          {!isLoading && filteredLeads.map((lead) => {
            const pct = lead.total_fields > 0 ? (lead.fields_completed / lead.total_fields) * 100 : 0
            const identity=lead.name?.trim()||lead.email||lead.phone||'Unnamed inquiry'
            const stage=lead.status==='lost'?'Lost':lead.status==='converted'?'Converted':workspaceOutcome(lead,'booking')?'Booked':workspaceOutcome(lead,'reply')?'Replied':lead.status==='contacted'?'Contacted':lead.status==='abandoned'?'Abandoned':'Open'
            const score=inboxScores.get(lead.id)??scoreLead(lead,rcFor(lead))
            const session=sessions.get(lead.visitor_session_id||'')
            const origin=session?classify(session,null):null
            return (
              <div key={lead.id} className={'iqRow'+(selectMode&&selectedIds.has(lead.id)?' chosen':'')}>
                {selectMode && (
                  <label className="row-check">
                    <input
                      type="checkbox" aria-label={'Select '+identity}
                      checked={selectedIds.has(lead.id)}
                      onChange={() => {
                        setSelectedIds(prev => {
                          const next = new Set(prev)
                          if (next.has(lead.id)) next.delete(lead.id); else next.add(lead.id)
                          return next
                        })
                        setConfirmBulk(false)
                      }}
                    />
                  </label>
                )}
                <button type="button" className="iqRecord" onClick={()=>setModalLead(lead)} aria-label={'Open inquiry for '+identity}>
                  <span className="iqIdentity">
                    <strong>{identity}</strong>
                    {lead.name?.trim()&&lead.email&&<small>{lead.email}</small>}
                    {lead.phone&&lead.phone!==identity&&<small>{lead.phone}</small>}
                    {!lead.email&&!lead.phone&&<small>No contact details</small>}
                  </span>
                  <span className="iqState">
                    <strong style={{color:paidCents(lead)>0?'var(--db-good)':statusColor(lead.status)}}>{paidCents(lead)>0?'Paid':stage}</strong>
                    <small>{formatRelativeTime(lead.created_at)}</small>
                    {lead.suspected_bot&&<small>Flagged as automated</small>}
                    {lead.suppressed_at&&<small>Suppressed</small>}
                    {lead.disqualified_at&&<small>Disqualified</small>}
                    {lead.email_sent&&<small>Email sent</small>}
                    {(lead.form_data as Record<string,unknown>|null)?._finished_by_text===true&&<small>Finished by text</small>}
                  </span>
                  <span className="iqIntent">
                    <strong><i style={{background:score.color}}/>{score.label} · {score.score}</strong>
                    <small>{lead.fields_completed}/{lead.total_fields} fields · {formatDuration(lead.time_on_form)}</small>
                    <span className="iqTrack" aria-hidden="true"><span style={{width:Math.min(100,Math.max(0,pct))+'%'}}/></span>
                  </span>
                  <span className="iqSource"><strong>{origin?.platform||'Unknown source'}</strong>
                    {origin?.campaign&&<small>{origin.campaign}</small>}<small>{deviceLabel(lead.device_type)}</small>
                  </span>
                  <span className="iqValue">{inquiryValue(lead)}</span>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg>
                </button>
              </div>
            )
          })}
        </div>
      </div>


        </>}
      </div></div>
      {/* ── Lead Detail Modal ────────────────────────────────────────────────── */}
      {modalLead && (
        <LeadModal
          lead={modalLead}
          onClose={() => setModalLead(null)}
          onDeleted={(id) => setLeads(prev => prev.filter(l => l.id !== id))}
          onStatusChange={handleStatusChange}
        />
      )}

      
      <Drop drawer={()=>setDeviceDrawerOpen(false)}>{deviceDrawerOpen && (<>


            <div className="live-drawer-header">
              <div className="live-drawer-title">Device Breakdown<span className="live-drawer-count">{deviceBreak.total}</span></div>
              <button className="live-drawer-close" onClick={() => setDeviceDrawerOpen(false)} type="button" aria-label="Close">
                <svg width="18" height="18" viewBox="0 0 18 18" fill="none"><path d="M4 4L14 14M14 4L4 14" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round"/></svg>
              </button>
            </div>
            <div className="live-drawer-body">
              {deviceBreak.total === 0 ? (
                <div className="live-drawer-empty">No captured inquiries yet.<br/><span className="live-drawer-empty-sub">Device patterns appear once inquiries start coming in.</span></div>
              ) : (
                <>
                  <p className="drop-intro">The device someone uses tells you when and how they are reaching out, and how much of the form they are likely to finish.</p>
                  <div className="band-list">
                    {[
                      { label: 'Mobile', count: deviceBreak.mobile, color: 'var(--db-brand)' },
                      { label: 'Desktop', count: deviceBreak.desktop, color: 'var(--db-accent-2)' },
                      { label: 'Tablet', count: deviceBreak.tablet, color: 'var(--db-text-muted)' },
                    ].filter(d => d.count > 0).map(d => {
                      const pct = Math.round((d.count / deviceBreak.total) * 100)
                      return (
                        <div className="band-row" key={d.label}>
                          <div className="band-head">
                            <span className="band-dot" style={{ background: d.color }} />
                            <span className="band-label">{d.label}</span>
                            <span className="band-value">{pct}%</span>
                          </div>
                          <div className="band-bar"><span style={{ width: Math.max(pct, 3) + '%', background: d.color }} /></div>
                          <div className="band-meta">{d.count} {d.count === 1 ? 'inquiry' : 'inquiries'}</div>
                        </div>
                      )
                    })}
                  </div>
                  {deviceBreak.mobile > 0 && (
                    <div className="hours-summary" style={{ marginTop: '1.75rem', paddingTop: '1.5rem', borderTop: '1px solid rgba(var(--db-ink), 0.06)', paddingBottom: 0, borderBottom: 'none' }}>
                      <div className="hours-summary-item">
                        <div className="hours-summary-value">{deviceBreak.mobileAfterHoursPct}%</div>
                        <div className="hours-summary-label">Of mobile inquiries arrive after hours</div>
                      </div>
                      <div className="hours-summary-divider" />
                      <div className="hours-summary-item">
                        <div className="hours-summary-value">{deviceBreak.avgMobileFields}%</div>
                        <div className="hours-summary-label">Avg. form completion on mobile</div>
                      </div>
                      {deviceBreak.desktop > 0 && (
                        <>
                          <div className="hours-summary-divider" />
                          <div className="hours-summary-item">
                            <div className="hours-summary-value">{deviceBreak.avgDesktopFields}%</div>
                            <div className="hours-summary-label">Avg. completion on desktop</div>
                          </div>
                        </>
                      )}
                    </div>
                  )}
                  <p className="hours-note">Mobile inquiries typically arrive outside business hours and complete less of the form. They are the hardest to catch and the easiest to lose.</p>
                </>
              )}
            </div>


      </>)}</Drop>

      <Drop drawer={()=>setFunnelDrawerOpen(false)}>{funnelDrawerOpen && (<>


            <div className="live-drawer-header">
              <div className="live-drawer-title">Recovery Funnel<span className="live-drawer-count">{recoveryFunnel.convertedPct}%</span></div>
              <button className="live-drawer-close" onClick={() => setFunnelDrawerOpen(false)} type="button" aria-label="Close">
                <svg width="18" height="18" viewBox="0 0 18 18" fill="none"><path d="M4 4L14 14M14 4L4 14" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round"/></svg>
              </button>
            </div>
            <div className="live-drawer-body">
              {recoveryFunnel.captured === 0 ? (
                <div className="live-drawer-empty">No captured inquiries yet.<br/><span className="live-drawer-empty-sub">The funnel appears once inquiries start coming in.</span></div>
              ) : (
                <>
                  <p className="drop-intro">Recovery rate is converted divided by captured. Here is every stage in between.</p>
                  <div className="drop-list">
                    {[
                      { name: 'Captured', count: recoveryFunnel.captured, pct: 100, note: 'Inquiries that started but never submitted' },
                      { name: 'Recovery email sent', count: recoveryFunnel.emailed, pct: recoveryFunnel.emailedPct, note: 'Follow-up delivered' },
                      { name: 'Contacted', count: recoveryFunnel.contacted, pct: recoveryFunnel.contactedPct, note: 'Someone on your team reached out' },
                      { name: 'Converted', count: recoveryFunnel.converted, pct: recoveryFunnel.convertedPct, note: 'Became a client' },
                    ].map(f => (
                      <div className="drop-row" key={f.name}>
                        <div className="drop-head">
                          <span className="drop-name">{f.name}</span>
                          <span className="drop-pct">{f.pct}%</span>
                        </div>
                        <div className="drop-bar"><span style={{ width: Math.max(f.pct, f.count > 0 ? 3 : 0) + '%' }} /></div>
                        <div className="drop-meta">{f.count} of {recoveryFunnel.captured}<span>{f.note}</span></div>
                      </div>
                    ))}
                  </div>
                  <div className="hours-summary" style={{ marginTop: '1.75rem', paddingTop: '1.5rem', borderTop: '1px solid rgba(var(--db-ink), 0.06)', paddingBottom: 0, borderBottom: 'none' }}>
                    <div className="hours-summary-item">
                      <div className="hours-summary-value">{recoveryFunnel.open}</div>
                      <div className="hours-summary-label">Still open</div>
                    </div>
                    <div className="hours-summary-divider" />
                    <div className="hours-summary-item">
                      <div className="hours-summary-value">{recoveryFunnel.contactToConvert}%</div>
                      <div className="hours-summary-label">Convert once contacted</div>
                    </div>
                    <div className="hours-summary-divider" />
                    <div className="hours-summary-item">
                      <div className="hours-summary-value">{formatCurrency(recoveryFunnel.convertedValue)}</div>
                      <div className="hours-summary-label">Recorded sales{recoveryFunnel.unpriced > 0 && ' (' + recoveryFunnel.unpriced + ' unpriced)'}</div>
                    </div>
                  </div>
                  <p className="hours-note">The gap between contacted and converted is a follow-up question. The gap between captured and contacted is a speed question.</p>
                </>
              )}
            </div>


      </>)}</Drop>

      <Drop drawer={()=>setFieldsDrawerOpen(false)}>{fieldsDrawerOpen && (<>


            <div className="live-drawer-header">
              <div className="live-drawer-title">
                Where People Stop
                <span className="live-drawer-count">{stats.avg_completion_rate}%</span>
              </div>
              <button className="live-drawer-close" onClick={() => setFieldsDrawerOpen(false)} type="button" aria-label="Close">
                <svg width="18" height="18" viewBox="0 0 18 18" fill="none"><path d="M4 4L14 14M14 4L4 14" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round"/></svg>
              </button>
            </div>
            <div className="live-drawer-body">
              {fieldDropoff.fields.length === 0 ? (
                <div className="live-drawer-empty">
                  No field data captured yet.<br/>
                  <span className="live-drawer-empty-sub">Drop-off patterns appear once inquiries start coming in.</span>
                </div>
              ) : (
                <>
                  <p className="drop-intro">
                    Of {fieldDropoff.total} captured {fieldDropoff.total === 1 ? 'inquiry' : 'inquiries'}, here is how far people got before leaving.
                  </p>
                  <div className="drop-list">
                    {fieldDropoff.fields.map((f, i) => {
                      const prev = i > 0 ? fieldDropoff.fields[i - 1].count : f.count
                      const lost = prev - f.count
                      return (
                        <div className="drop-row" key={f.name}>
                          <div className="drop-head">
                            <span className="drop-name">{f.name}</span>
                            <span className="drop-pct">{f.pct}%</span>
                          </div>
                          <div className="drop-bar">
                            <span style={{ width: f.pct + '%' }} />
                          </div>
                          <div className="drop-meta">
                            {f.count} of {fieldDropoff.total}
                            {lost > 0 && <span className="drop-lost">&minus;{lost} dropped here</span>}
                          </div>
                        </div>
                      )
                    })}
                  </div>
                  <p className="hours-note">
                    The steepest fall is where the form is costing the most. Removing or reordering that field is usually the fastest win.
                  </p>
                </>
              )}
            </div>


      </>)}</Drop>

      <Drop drawer={()=>setPipelineDrawerOpen(false)}>{pipelineDrawerOpen && (<>


            <div className="live-drawer-header">
              <div className="live-drawer-title">
                Open pipeline estimate
                <span className="live-drawer-count">{formatCurrency(pipelineBands.total)}</span>
              </div>
              <button className="live-drawer-close" onClick={() => setPipelineDrawerOpen(false)} type="button" aria-label="Close">
                <svg width="18" height="18" viewBox="0 0 18 18" fill="none"><path d="M4 4L14 14M14 4L4 14" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round"/></svg>
              </button>
            </div>
            <div className="live-drawer-body">
              {pipelineBands.count === 0 ? (
                <div className="live-drawer-empty">
                  No open inquiries in this period.
                </div>
              ) : (
                <>
                  <p className="drop-intro">
                    Unpaid open inquiries by engagement. Bookings stay open until paid or closed. Suppressed inquiries are excluded.
                  </p>
                  <div className="band-list">
                    {pipelineBands.bands.map(b => (
                      <div className="band-row" key={b.key}>
                        <div className="band-head">
                          <span className="band-dot" style={{ background: b.color }} />
                          <span className="band-label">{b.label}</span>
                          <span className="band-value">{formatCurrency(b.value)}</span>
                        </div>
                        <div className="band-bar">
                          <span style={{ width: Math.max(b.pct, b.count > 0 ? 3 : 0) + '%', background: b.color }} />
                        </div>
                        <div className="band-meta">
                          {b.count} {b.count === 1 ? 'inquiry' : 'inquiries'} &middot; {b.pct}% of value
                        </div>
                      </div>
                    ))}
                  </div>
                  <p className="hours-note">
                    Hot inquiries got furthest into the form and are the most likely to respond. That is where recovery effort returns the most.
                  </p>
                </>
              )}
            </div>


      </>)}</Drop>

      <Drop drawer={()=>setReturningDrawerOpen(false)}>{returningDrawerOpen && (<>


            <div className="live-drawer-header">
              <div className="live-drawer-title">
                Returning Intent
                <span className="live-drawer-count">{returningDetail.length}</span>
              </div>
              <button className="live-drawer-close" onClick={() => setReturningDrawerOpen(false)} type="button" aria-label="Close">
                <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                  <path d="M4 4L14 14M14 4L4 14" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round"/>
                </svg>
              </button>
            </div>
            <div className="live-drawer-body">
              {returningDetail.length === 0 ? (
                <div className="live-drawer-empty">
                  Nobody has returned yet.<br/>
                  <span className="live-drawer-empty-sub">Repeat form starts appear here as they happen.</span>
                </div>
              ) : (
                <>
                  <p className="ret-drawer-intro">
                    Each of these people started your form, left, and came back to try again.
                    None of them submitted, so no CRM has any record that they were ever here.
                    The number beside each attempt is how interested they looked that time, out of 100,
                    based on how much they filled in, how long they spent, and how often they have been back.
                  </p>
                  {returningDetail.map(r => (
                    <div className="ret-row" key={r.key}>
                      <div className="ret-row-head">
                        <div>
                          <div className="ret-row-name">{r.name}</div>
                          <div className="ret-row-contact">{r.email ?? r.phone ?? '–'}</div>
                        </div>
                        <div className="ret-row-attempts">
                          <span className="ret-row-attempts-n">{r.attempts}&times;</span>
                          <span className="ret-row-attempts-l">form starts</span>
                        </div>
                      </div>
                      <div className="ret-row-meta">
                        <span>{r.spanDays === 0 ? 'Same day' : `Over ${r.spanDays} day${r.spanDays === 1 ? '' : 's'}`}</span>
                        {r.devices.length > 0 && <span>{r.devices.join(' + ')}</span>}
                        <span>Best attempt: {r.bestFields} of {r.totalFields} fields</span>
                        {r.value > 0 && <span>{formatCurrency(r.value)} est. value</span>}
                      </div>
                      {r.interests.length > 0 && (
                        <div className="ret-row-interest">
                          <span className="ret-row-interest-label">Interested in</span>
                          {r.interests.join(', ')}
                        </div>
                      )}
                      <table className="ret-table">
                        <thead>
                          <tr>
                            <th>Visit</th>
                            <th>Date</th>
                            <th>Time</th>
                            <th>Fields</th>
                            <th>Interest</th>
                            <th>Change</th>
                          </tr>
                        </thead>
                        <tbody>
                          {r.leads.map((l, i) => {
                            const sc = scoreLead(l, i + 1)
                            const prev = i > 0 ? scoreLead(r.leads[i - 1], i) : null
                            const delta = prev ? sc.peak - prev.peak : 0
                            const d = new Date(l.created_at)
                            return (
                              <tr key={l.id}>
                                <td className="ret-td-n">{i + 1}</td>
                                <td>{d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</td>
                                <td>{d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })}</td>
                                <td>{l.fields_completed} of {l.total_fields}</td>
                                <td>
                                  <span className="ret-td-temp" style={{ color: sc.color, background: sc.bg, borderColor: sc.color + '40' }}>
                                    {sc.label} {sc.peak}
                                  </span>
                                </td>
                                <td className={'ret-td-delta' + (delta > 0 ? ' is-up' : delta < 0 ? ' is-down' : '')}>
                                  {delta > 0 ? `+${delta}` : delta < 0 ? `${delta}` : '–'}
                                </td>
                              </tr>
                            )
                          })}
                        </tbody>
                      </table>

                      {r.leads.length > 1 && (() => {
                        const first = scoreLead(r.leads[0], 1).peak
                        const last = scoreLead(r.leads[r.leads.length - 1], r.leads.length).peak
                        return (
                          <div className={'ret-row-verdict is-' + (last > first ? 'up' : last < first ? 'down' : 'flat')}>
                            {last > first
                              ? 'They are getting more serious each time they come back, and still nobody has their details but you.'
                              : last < first
                                ? 'They were most interested on the first visit and have cooled since.'
                                : 'Same level of interest each time they come back.'}
                          </div>
                        )
                      })()}
                    </div>
                  ))}
                </>
              )}
            </div>


      </>)}</Drop>

      <Drop drawer={()=>setHoursDrawerOpen(false)}>{hoursDrawerOpen && (<>


            <div className="live-drawer-header">
              <div className="live-drawer-title">
                When Inquiries Arrive
                <span className="live-drawer-count">{behavior.totalRows}</span>
              </div>
              <button className="live-drawer-close" onClick={() => setHoursDrawerOpen(false)} type="button" aria-label="Close">
                <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                  <path d="M4 4L14 14M14 4L4 14" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round"/>
                </svg>
              </button>
            </div>
            <div className="live-drawer-body">
              {behavior.totalRows === 0 ? (
                <div className="live-drawer-empty">
                  No captured inquiries yet.<br/>
                  <span className="live-drawer-empty-sub">Timing patterns appear once inquiries start coming in.</span>
                </div>
              ) : (
                <>
                  <div className="hours-summary">
                    <div className="hours-summary-item">
                      <div className="hours-summary-value">{behavior.afterHoursPct}%</div>
                      <div className="hours-summary-label">Arrive outside 8am&ndash;6pm</div>
                    </div>
                    <div className="hours-summary-divider" />
                    <div className="hours-summary-item">
                      <div className="hours-summary-value">{behavior.peakHour ?? '–'}</div>
                      <div className="hours-summary-label">Busiest hour</div>
                    </div>
                    <div className="hours-summary-divider" />
                    <div className="hours-summary-item">
                      <div className="hours-summary-value">{behavior.mobilePct}%</div>
                      <div className="hours-summary-label">On mobile</div>
                    </div>
                  </div>

                  <div className="hours-chart">
                    {behavior.hourly.map(h => {
                      const peak = Math.max(...behavior.hourly.map(x => x.count), 1)
                      return (
                        <div className="hours-col" key={h.hour}>
                          <div className="hours-bar-wrap">
                            <div
                              className={'hours-bar' + (h.count > 0 ? ' filled' : '') + (h.afterHours ? ' after' : '')}
                              style={{ height: h.count > 0 ? Math.max(6, (h.count / peak) * 100) + '%' : '2px' }}
                            >
                              {h.count > 0 && (
                                <span className="hours-tip">
                                  <b>{h.count}</b> {h.count === 1 ? 'inquiry' : 'inquiries'}
                                  <em>{h.label}</em>
                                </span>
                              )}
                            </div>
                          </div>
                          {h.hour % 6 === 0 && <div className="hours-axis">{h.label.replace(' ', '')}</div>}
                        </div>
                      )
                    })}
                  </div>

                  <div className="hours-legend">
                    <span><i className="hours-swatch biz" /> Business hours</span>
                    <span><i className="hours-swatch aft" /> After hours</span>
                  </div>

                  {behavior.topHours.length > 0 && (
                    <div className="hours-top">
                      <div className="hours-top-label">Busiest Windows</div>
                      {behavior.topHours.map(h => (
                        <div className="hours-top-row" key={h.hour}>
                          <span className="hours-top-time">{h.label}</span>
                          <span className="hours-top-bar">
                            <span style={{ width: h.pct + '%' }} className={h.afterHours ? 'after' : ''} />
                          </span>
                          <span className="hours-top-count">{h.count} &middot; {h.pct}%</span>
                        </div>
                      ))}
                    </div>
                  )}

                  <p className="hours-note">
                    Inquiries arriving outside business hours are the ones most likely to go unanswered until the next morning.
                  </p>
                </>
              )}
            </div>


      </>)}</Drop>

      <Drop drawer={()=>setLiveDrawerOpen(false)}>{liveDrawerOpen && (<>


            <div className="live-drawer-header">
              <div className="live-drawer-title">
                <span className="live-pulse-dot"></span>
                Live Visitors on Your Site
                <span className="live-drawer-count">{liveVisitorList.length}</span>
                {lastPollAt > 0 && (
                  <span className="live-drawer-updated">
                    {(() => {
                      void nowTick
                      const s = Math.max(0, Math.floor((Date.now() - lastPollAt) / 1000))
                      return s < 2 ? 'just now' : `updated ${s}s ago`
                    })()}
                  </span>
                )}
              </div>
              <button className="live-drawer-close" onClick={() => setLiveDrawerOpen(false)} type="button" aria-label="Close">
                <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                  <path d="M4 4L14 14M14 4L4 14" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round"/>
                </svg>
              </button>
            </div>
            <div className="live-drawer-body">
              {liveVisitorList.length === 0 ? (
                <div className="live-drawer-empty">
                  No visitors right now.<br/>
                  <span className="live-drawer-empty-sub">Anyone who lands on your site in the next 2 minutes will show up here.</span>
                </div>
              ) : (
                <div className="live-visitors-list">
                  {liveVisitorList.map(v => {
                    const isMobile = /Mobile|Android|iPhone|iPad|iPod/i.test(v.user_agent || '')
                    const currentPath = (() => {
                      try {
                        const u = new URL(v.page_url || '')
                        return u.pathname || '/'
                      } catch { return v.page_url || '/' }
                    })()
                    const source = (() => {
                      if (v.utm_source) return `${v.utm_source}${v.utm_medium ? ' / ' + v.utm_medium : ''}`
                      if (!v.referrer) return 'Direct'
                      try {
                        const u = new URL(v.referrer)
                        return u.hostname.replace(/^www\./, '')
                      } catch { return 'Direct' }
                    })()
                    const locationLabel = (() => {
                      const parts = [v.city, v.region, v.country].filter(Boolean)
                      return parts.length > 0 ? parts.join(', ') : 'Unknown location'
                    })()
                    void nowTick; // subscribe to nowTick so this re-renders every second
                    const nowMs = Date.now()
                    const serverTimeOnSite = v.time_on_site_seconds
                    const secondsSinceServerData = Math.floor((nowMs - new Date(v.last_ping_at).getTime()) / 1000)
                    const timeOnSite = serverTimeOnSite + Math.max(0, secondsSinceServerData)
                    const timeOnSiteLabel = timeOnSite < 60 ? `${timeOnSite}s` : `${Math.floor(timeOnSite/60)}m ${timeOnSite%60}s`
                    const lastSeenSec = Math.round((Date.now() - new Date(v.last_ping_at).getTime()) / 1000)
                    const lastSeenLabel = lastSeenSec < 15 ? 'active now' : lastSeenSec < 60 ? `${lastSeenSec}s ago` : `${Math.round(lastSeenSec/60)}m ago`
                    const pageViews = v.journey.filter(e => e.event_type === 'page_view')
                    const activityColor = v.is_active && lastSeenSec < 20 ? 'var(--db-good)' : lastSeenSec < 45 ? 'var(--db-warn)' : 'var(--db-text-faint)'

                    return (
                      <div key={v.id} className={`live-visitor-card intent-${v.intent_label}`}>
                        <div className="live-visitor-top">
                          <div className="live-visitor-top-left">
                            <div className="live-visitor-device-icon">
                              {isMobile ? (
                                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="6" y="2" width="12" height="20" rx="2"/><line x1="12" y1="18" x2="12" y2="18"/></svg>
                              ) : (
                                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="2" y="4" width="20" height="14" rx="2"/><line x1="2" y1="20" x2="22" y2="20"/></svg>
                              )}
                            </div>
                            <div className="live-visitor-location">{locationLabel}</div>
                          </div>
                          <div className="live-visitor-top-right">
                            <div className={`live-visitor-intent-pill intent-${v.intent_label}`}>
                              <span className="intent-pulse" style={{ background: v.intent_label === 'hot' ? 'var(--db-danger)' : v.intent_label === 'warm' ? 'var(--db-warn)' : 'var(--db-text-faint)' }}></span>
                              {v.intent_label === 'hot' ? 'Hot' : v.intent_label === 'warm' ? 'Warm' : 'Browsing'} · {v.intent_score}
                            </div>
                            <div className="live-visitor-last-seen" style={{ color: activityColor }}>
                              <span className="live-visitor-activity-dot" style={{ background: activityColor }}></span>
                              {lastSeenLabel}
                            </div>
                          </div>
                        </div>

                        <div className="live-visitor-current">
                          <div className="live-visitor-current-label">Currently on</div>
                          <div className="live-visitor-current-page">{currentPath}</div>
                          {v.form_started && (
                            <div className="live-visitor-form-badge">
                              <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><polyline points="20 6 9 17 4 12"/></svg>
                              Filling out form
                            </div>
                          )}
                        </div>

                        <div className="live-visitor-stats">
                          <div className="live-visitor-stat">
                            <div className="live-visitor-stat-value">{timeOnSiteLabel}</div>
                            <div className="live-visitor-stat-label">On Site</div>
                          </div>
                          <div className="live-visitor-stat">
                            <div className="live-visitor-stat-value">{v.pages_visited || 1}</div>
                            <div className="live-visitor-stat-label">Pages</div>
                          </div>
                          <div className="live-visitor-stat">
                            <div className="live-visitor-stat-value">{source}</div>
                            <div className="live-visitor-stat-label">Source</div>
                          </div>
                          <div className="live-visitor-stat">
                            <div className="live-visitor-stat-value">{isMobile ? 'Mobile' : 'Desktop'}</div>
                            <div className="live-visitor-stat-label">Device</div>
                          </div>
                        </div>

                        {pageViews.length > 1 && (
                          <div className="live-visitor-journey">
                            <div className="live-visitor-journey-label">Journey</div>
                            <div className="live-visitor-journey-path">
                              {pageViews.slice(-5).map((e, i, arr) => {
                                const path = (e.metadata as { path?: string })?.path || '/'
                                return (
                                  <span key={i} className="live-visitor-journey-step">
                                    <span className="live-visitor-journey-page">{path}</span>
                                    {i < arr.length - 1 && <span className="live-visitor-journey-arrow">→</span>}
                                  </span>
                                )
                              })}
                            </div>
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
              )}
            </div>


      </>)}</Drop>

      <Footer />
    </div>
  )
}
function rescueEligible(lead:Lead){
  if(lead.suppressed_at || lead.disqualified_at || lead.suspected_bot ||
    !['open','abandoned','contacted'].includes(lead.status) || !(lead.email?.trim()||lead.phone?.trim())) return null
  if(!isOpenPipeline(lead)||workspaceOutcome(lead,'booking'))return null
  return {reply:!!workspaceOutcome(lead,'reply')}
}
type RescueItem = {
  id:string
  name:string
  category:number
  age:string
  reason:string
  next:string
  value:number
  lead?:Lead
}
const rescueTabs=['All','Needs response','Replied','Follow up']
const rescueExamples:RescueItem[]=[
  {id:'a',name:'Maya Ellis',category:1,age:'18m',reason:'Response Guard escalated this inquiry. Only an automated email is logged.',next:'Check the inbox and call log. If nobody has responded, assign a personal follow-up.',value:1450},
  {id:'b',name:'Jordan Bell',category:2,age:'1h',reason:'A reply is logged in Proof. No booking is recorded.',next:'Read the reply and check the calendar before offering two appointment times.',value:950},
  {id:'c',name:'Sam Rivera',category:1,age:'32m',reason:'High interest. No human response is recorded.',next:'Review the request and confirm who will respond.',value:800},
  {id:'d',name:'Drew Taylor',category:3,age:'3d',reason:'Contacted inquiry, open for over 48 hours. No booking is recorded.',next:'Check the latest conversation for a promised next step.',value:1200},
]
function rescueQueue(rows:Lead[], now:number, visits:(lead:Lead)=>number):RescueItem[]{
  const queue: (RescueItem & {rank:number;time:number})[]=[]
  for(const lead of rows){
    const state=rescueEligible(lead)
    if(!state)continue
    const time=Date.parse(lead.created_at), minutes=Math.floor((now-time)/60000)
    if(!Number.isFinite(minutes)||minutes<0)continue
    const reply=state.reply,contacted=lead.status==='contacted'
    if(!reply && contacted && minutes<2880)continue
    const urgent=!reply&&!contacted&&(lead.guard_level??0)>0
    const hot=scoreLead(lead,visits(lead)).score>=70
    const category=reply?2:contacted?3:1
    const reason=reply?'A reply is logged in Proof. No booking is recorded.':
      contacted?'Contacted inquiry, open for over 48 hours. No booking is recorded.':
      (urgent?'Response Guard escalated this inquiry. ':hot?'High interest. ':'')+
      (lead.email_sent_at?'An automated email went out. ':'')+'No human response is recorded.'
    queue.push({id:lead.id,lead,name:lead.name?.trim()||lead.email||lead.phone||'Inquiry',
      category,reason,value:pipelineCents(lead)/100,
      age:minutes<60?minutes+'m':minutes<1440?Math.floor(minutes/60)+'h':Math.floor(minutes/1440)+'d',
      next:reply?'Read the reply and check the calendar before offering a time.':
        contacted?'Review the latest conversation for a promised next step.':
        'Check the inbox and call log. Confirm who will respond and log the outcome.',
      rank:urgent?0:reply?1:contacted?4:hot?2:3,time})
  }
  return queue.sort((a,b)=>a.rank-b.rank||a.time-b.time)
}

function rescueLinks(lead:Lead){
  const phone=lead.phone?.trim()||''
  const number=phone.replace(/[ ().-]/g,'')
  const email=lead.email?.trim()||''
  return {
    phone:/^\+?[0-9]{7,15}$/.test(number)?'tel:'+number:null,
    email:/^[A-Za-z0-9._+'-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+$/.test(email)
      ?'mailto:'+encodeURIComponent(email).replace('%40','@'):null
  }
}

function rescueMatches(item:Pick<RescueItem,'name'|'lead'>,query:string){
  const needle=query.trim().toLowerCase()
  if(!needle)return true
  const text=[item.name,item.lead?.email,item.lead?.phone].join(' ').toLowerCase()
  if(text.includes(needle))return true
  const digits=needle.replace(/\D/g,'')
  return !!digits && /^[+0-9 ().-]+$/.test(needle) && !!item.lead?.phone?.replace(/\D/g,'').includes(digits)
}

function RescueActions({lead,review}:{lead:Lead;review:(lead:Lead)=>void}){
  const links=rescueLinks(lead)
  return <div className="rr-actions" role="group" aria-label={'Follow up with '+(lead.name||'this inquiry')}>
    {links.phone&&<a href={links.phone} title={lead.phone||undefined}>
      <svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round"><path d="M5 3h4l2 5-3 2a15 15 0 0 0 6 6l2-3 5 2v4a2 2 0 0 1-2 2A18 18 0 0 1 3 5a2 2 0 0 1 2-2Z"/></svg>Call</a>}
    {links.email&&<a href={links.email} title={lead.email||undefined}>
      <svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round"><rect x="2" y="5" width="20" height="14" rx="3"/><path d="m3 7 9 6 9-6"/></svg>Email</a>}
    <button type="button" onClick={()=>review(lead)}>Review &amp; log outcome</button>
  </div>
}

function RevenueRescue({rows,visits,review,period,limited,loading,error}:{
  rows:Lead[];visits:(lead:Lead)=>number;review:(lead:Lead)=>void;period:string;limited:boolean;loading:boolean;error:boolean
}){
  const [demo,setDemo]=useState(()=>typeof window!=='undefined'&&window.location.hash==='#rescue-example'),[open,setOpen]=useState(true)
  const [filter,setFilter]=useState(0),[focus,setFocus]=useState<string|null>(null),[limit,setLimit]=useState(5)
  const [query,setQuery]=useState('')
  const [now,tick]=useState(Date.now)
  function reset(i:number){setFilter(i);setFocus(null);setLimit(5)}
  function searchQueue(text:string){setQuery(text);reset(filter)}
  function switchQueue(sample:boolean){setDemo(sample);setQuery('');setOpen(true);reset(0)}
  useEffect(()=>{
    const timer=window.setInterval(()=>tick(Date.now()),60000)
    function sync(){switchQueue(window.location.hash==='#rescue-example')}
    sync()
    window.addEventListener('hashchange',sync)
    window.addEventListener('popstate',sync)
    return ()=>{
      clearInterval(timer)
      window.removeEventListener('hashchange',sync)
      window.removeEventListener('popstate',sync)
    }
  },[])
  const pending=!demo&&(loading||error)
  const items=demo?rescueExamples:pending?[]:rescueQueue(rows,now,visits)
  const matches=items.filter(item=>rescueMatches(item,query))
  const list=matches.filter(item=>!filter||item.category===filter)
  const visible=list.slice(0,limit)
  const expanded=focus===''?'':visible.find(item=>item.id===focus)?.id??visible[0]?.id
  const value=items.reduce((n,item)=>n+Math.round(item.value*100),0)/100
  const money=formatCurrency
  return <section id="rescue" aria-label="Revenue Rescue">
    <style>{`
#rescue{--line:rgba(var(--db-ink),.13);--heat:var(--db-brand);width:100%;min-width:0;scroll-margin-top:100px;margin:20px auto;border:1px solid var(--line);border-radius:20px;background:radial-gradient(ellipse at 0 0,rgba(var(--db-brand-rgb),.08),transparent 52%);overflow:hidden;color:rgb(var(--db-ink))}
#rescue button,#rescue a{font:inherit;cursor:pointer;color:inherit;background:none;border:0;padding:0;text-decoration:none}
#rescue :focus-visible{outline:2px solid var(--heat);outline-offset:-2px}
#rescue .rr-head,#rescue .rr-bar,#rescue .rr-brief{display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap}
#rescue .rr-head{padding:22px 24px 12px;font-size:13px}
#rescue .rr-title{font-size:19px;letter-spacing:-.04em;display:flex;align-items:center;gap:10px}
#rescue .rr-title svg,#rescue a,#rescue .rr-act,#rescue .rr-label{color:var(--heat)}
#rescue .rr-bar{width:100%;text-align:left;padding:8px 24px 22px}
#rescue .rr-count{font-size:clamp(24px,2.4vw,36px);letter-spacing:-.05em;font-weight:650}
#rescue small{display:block;font-size:13px;line-height:1.55;color:var(--db-text-muted);margin-top:5px}
#rescue .rr-act{font-size:14px;font-weight:600}
#rescue .rr-tabs{display:flex;gap:6px;flex-wrap:wrap;padding:0 24px 16px}
#rescue .rr-tabs button{font-size:13px;border:1px solid var(--line);border-radius:9px;padding:9px 12px}
#rescue button[aria-pressed=true]{color:var(--heat);border-color:rgba(var(--db-brand-rgb),.48);background:rgba(var(--db-brand-rgb),.07)}
#rescue .rr-row{display:grid;width:100%;grid-template-columns:minmax(0,1fr) minmax(0,2fr) auto 18px;gap:18px;align-items:center;padding:18px 24px;text-align:left;border-top:1px solid var(--line);font-size:14px;line-height:1.5;overflow-wrap:anywhere}
#rescue .rr-row:hover,#rescue .rr-row[aria-expanded=true],#rescue .rr-brief{background:rgba(var(--db-brand-rgb),.045)}
#rescue .rr-label{font-size:11px;letter-spacing:.09em;text-transform:uppercase;display:block;font-weight:650;margin-bottom:4px}
#rescue .rr-brief,#rescue .rr-foot{padding:0 24px 20px;font-size:14px;line-height:1.55}
#rescue .rr-brief span{max-width:640px}
#rescue .rr-foot{padding-top:14px;border-top:1px solid var(--line)}
@media(max-width:680px){
#rescue .rr-row{grid-template-columns:minmax(0,1fr) auto 14px;gap:10px;padding:16px}
#rescue .rr-reason{grid-row:2;grid-column:1/-1}
#rescue .rr-head,#rescue .rr-tabs,#rescue .rr-brief,#rescue .rr-bar,#rescue .rr-foot{padding-inline:16px}
#rescue .rr-tabs{display:grid;grid-template-columns:1fr 1fr}
#rescue .rr-tabs button{padding:10px 3px;font-size:12px}
}`}</style>
    <div className="rr-head"><strong className="rr-title"><svg width="26" height="24" viewBox="0 0 26 24" fill="none" aria-hidden="true"><path d="M1 13h6l4-10 4 18 4-12 2 4h4" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round"/></svg>Revenue Rescue</strong>
      <a href={demo?'#rescue':'#rescue-example'} onClick={e=>{
        if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.button!==0)return
        e.preventDefault()
        window.history.pushState(null,'',demo?'#rescue':'#rescue-example')
        switchQueue(!demo)
      }}>{demo?'Return to live data':'Try example'}</a></div>
    <button type="button" className="rr-bar" aria-expanded={open} onClick={()=>setOpen(v=>!v)}>
      <span><span className="rr-count">{pending?(error?'Could not load inquiries':'Loading inquiries…'):items.length?items.length+(items.length===1?' inquiry to review':' inquiries to review'):'No follow-ups flagged'}</span>
      <small>{demo?'Example data':period}{!pending&&value>0?' · '+money(value)+' estimated pipeline':''}{!demo&&limited?' · Limited to loaded records':''}</small></span>
      <span className="rr-act">{open?'Hide queue −':'Review queue +'}</span>
    </button>
    <Drop>{open&&!pending&&<div>
      <div className="rr-tools">
      <div className="rr-tabs">{rescueTabs.map((label,i)=><button key={label} type="button" aria-pressed={filter===i} onClick={()=>reset(i)}>{label} · {i?matches.filter(x=>x.category===i).length:matches.length}</button>)}</div>
      <div className="rr-search">
        <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true" stroke="currentColor" strokeWidth="2" fill="none"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg>
        <input type="search" value={query} aria-label="Search follow-ups" placeholder={demo?'Search sample names':'Name, email or phone'} onChange={e=>searchQueue(e.target.value)}/>
        {query&&<button type="button" onClick={()=>searchQueue('')}>Clear</button>}
      </div>
      </div>
      {visible.map((item,i)=><div key={item.id}>
        <button type="button" className="rr-row" aria-expanded={expanded===item.id} onClick={()=>setFocus(expanded===item.id?'':item.id)}>
          <span><span className="rr-label">{!i&&!filter&&!query.trim()?'Review first':rescueTabs[item.category]}</span><strong>{item.name}</strong></span>
          <span className="rr-reason">{item.reason}</span>
          <span>{item.value?money(item.value)+' est.':'No estimate'}<small>Opened {item.age} ago</small></span>
          <b className="rr-act">{expanded===item.id?'−':'+'}</b>
        </button>
        <Drop>{expanded===item.id&&<div className="rr-brief"><span className="rr-plan"><b>Next step</b>{item.next}</span>
          {item.lead?<RescueActions lead={item.lead} review={review}/>:<small>Example only · No messages sent</small>}
        </div>}</Drop>
      </div>)}
      <div className="rr-foot">{list.length>limit&&<button type="button" className="rr-act" onClick={()=>setLimit(n=>n+5)}>Show more +</button>}
        {!list.length&&<p role="status">{query.trim()?'No matches in this group.':items.length?'No inquiries in this group.':'No follow-ups are due for this period.'}</p>}
        <small>{!demo&&<>Opening a call or email leaves the inquiry unchanged. Log the outcome after you follow up. </>}Follow up includes contacted inquiries opened at least 48 hours ago. Estimates are separate from collected revenue.</small>
      </div>
    </div>}</Drop>
  </section>
}


const workspaces=['Overview','Rescue','Inquiries','Proof','Analytics'] as const
type Workspace=typeof workspaces[number]
const workspaceNames={Overview:'Overview',Rescue:'Revenue Rescue',Inquiries:'Inquiries',Proof:'Recovery Proof',Analytics:'Analytics'}
function workspaceFromHash(){
  const tab=window.location.hash.slice(1).split('-')[0]
  return workspaces.find(s=>s.toLowerCase()===tab)??'Overview'
}
function useWorkspace(){
  const [tab,select]=useState<Workspace>('Overview')
  const previous=useRef<Workspace>('Overview')
  const panel=useRef<HTMLDivElement>(null)
  useEffect(()=>{
    const sync=()=>select(workspaceFromHash())
    sync()
    window.addEventListener('hashchange',sync)
    window.addEventListener('popstate',sync)
    return ()=>{window.removeEventListener('hashchange',sync);window.removeEventListener('popstate',sync)}
  },[])
  useEffect(()=>{
    const direction=Math.sign(workspaces.indexOf(tab)-workspaces.indexOf(previous.current))
    previous.current=tab
    if(direction) window.scrollTo({top:0,behavior:"instant"})
    if(!direction||window.matchMedia('(prefers-reduced-motion: reduce)').matches)return
    const motion=panel.current?.animate?.([
      {opacity:0,transform:'translateX('+direction*Math.min(84,window.innerWidth*.105)+'px)'},
      {opacity:1,transform:'translateX(0)'}
    ],{duration:380,easing:'cubic-bezier(.2,.72,.22,1)'})
    return ()=>motion?.cancel()
  },[tab])
  function visit(next:Workspace){
    if(next===tab)return
    window.history.pushState(null,'','#'+next.toLowerCase())
    select(next)
    window.scrollTo(0,0)
  }
  return {tab,panel,visit}
}

const dollars=formatCurrency
function Trend({rows,period}:{rows:Lead[];period:Period}){
  const [volume,setVolume]=useState(false)
  const [focus,inspect]=useState<number|null>(null)
  const {from,to}=windowFor(period)
  const start=period==='all'&&!rows.length?windowFor('7d').from:period==='all'?rows.reduce((a,r)=>Math.min(a,Date.parse(r.created_at)),to-1):from
  const n=Math.min(14,Math.max(1,Math.ceil((to-start)/DAY_MS)))
  const width=(to-start)/n
  const values=Array<number>(n).fill(0)
  for(const r of rows){
    const index=Math.floor((Date.parse(r.created_at)-start)/width)
    if(index>=0&&index<n)values[index]+=volume?1:paidCents(r)
  }
  const fmt=(v:number)=>volume?String(v):dollars(v/100)
  const max=Math.max(volume?4:400,Math.ceil(Math.max(...values)/4)*4)
  const short=(v:number)=>v>=100000?(volume?'':'$')+Intl.NumberFormat('en-US',{notation:'compact',maximumFractionDigits:1}).format(volume?v:v/100):fmt(v)
  const label=(i:number)=>new Date(start+width*(i+1)-1).toLocaleDateString('en-US',{month:'short',day:'numeric'})
  const points=values.map((v,i)=>({x:n===1?340:74+525*i/(n-1),y:181-v*151/max}))
  const path=points.map(({x,y},i)=>{
    if(!i)return 'M'+x+' '+y
    const prev=points[i-1],mid=(prev.x+x)/2
    return 'C'+mid+' '+prev.y+' '+mid+' '+y+' '+x+' '+y
  }).join(' ')
  const selected=focus!==null&&focus<n?focus:null
  return <section className="rcBox rcChart">
    <div className="rcLine"><h2>{volume?'Inquiry volume':'Cash collected'}</h2>
      <select className="rcSelect" aria-label="Chart metric" value={volume?'volume':'payments'} onChange={e=>{inspect(null);setVolume(e.target.value==='volume')}}>
        <option value="payments">Payments</option><option value="volume">Inquiries</option>
      </select></div>
    <svg className={rows.length?undefined:"ovZero"} viewBox="0 0 640 226" aria-label="Activity grouped by inquiry date" onMouseLeave={()=>inspect(null)}>
      <defs><linearGradient id="rcArea" x2="0" y2="1"><stop stopColor="var(--db-brand)" stopOpacity=".38"/><stop offset="1" stopColor="var(--db-brand)" stopOpacity="0"/></linearGradient></defs>
      {[0,1,2,3,4].map(i=><g key={i} transform={'translate(0 '+(181-i*151/4)+')'}>
        <path d="M74 0H600" stroke="var(--db-line-solid)" strokeDasharray="3 4"/><text x="0" y="4">{!rows.length&&i>0?'':short(max*i/4)}</text></g>)}
      {n>1&&<><path d={path+'V181H74Z'} fill="url(#rcArea)"/><path d={path} stroke="var(--db-brand)" strokeWidth="3" fill="none"/></>}
      {points.map(({x,y},i)=><g key={i}>
        <circle cx={x} cy={y} r={i===selected?7:4.5} fill="var(--db-surface)" stroke="var(--db-brand)" strokeWidth="2.5"/>
        <circle cx={x} cy={y} r="18" fill="transparent" tabIndex={0} aria-label={label(i)+' '+fmt(values[i])} onFocus={()=>inspect(i)} onBlur={()=>inspect(null)} onMouseEnter={()=>inspect(i)} onClick={()=>inspect(i)}/>
        {(i===n-1||(i%Math.ceil(n/7)===0&&n-1-i>=Math.ceil(n/7)))&&<text className={i%2&&i!==n-1?'rcTick':''} textAnchor="middle" x={x} y="210">{label(i)}</text>}
      </g>)}
    </svg>
    {!rows.length&&selected===null?<div className="rcNote"><strong>{period==='all'?'Last 7 days':'By inquiry date'}</strong>{volume?'New inquiries appear here as they come in.':'Record a payment in Proof to see it on this chart.'}</div>:
    <div className="rcNote"><strong>{selected===null?'By inquiry date':'Through '+label(selected)}</strong> {selected===null?(volume?'Each inquiry counts once.':rows.filter(r=>paidCents(r)>0).length+' of '+rows.length+' inquiries have a recorded payment. Estimates excluded.'):fmt(values[selected])+(volume?' inquiries':' collected')}</div>}
  </section>
}
const statIcons=['M12 2v20m5-16H9a3 3 0 0 0 0 6h6a3 3 0 0 1 0 6H6','M3 5h18v14H3z M3 12h5l2 3h4l2-3h5','M2 12h5l3-9 4 18 3-9h5','M3 5h18v16H3zM3 10h18M8 3v4m8-4v4m-8 8 3 3 5-5']
// A visit is evidence of page activity only. Never infer email delivery or
// successful form capture from an empty inquiry list.
type VisitState = 'checking' | 'seen' | 'none' | 'unavailable'

function useTrackingStatus(account: Client | null, live: boolean) {
  const id = account?.id
  const enabled = !!(account?.active && account.api_key)
  const [result, setResult] = useState<{ id: string, state: VisitState, last: string | null } | null>(null)
  useEffect(() => {
    if (!id || !enabled) {
      setResult(null)
      return
    }
    const clientId = id
    let cancelled = false
    let pending = false
    async function refresh() {
      if (cancelled || pending || document.hidden) return
      pending = true
      let state: VisitState = 'unavailable'
      let last: string | null = null
      try {
        const { data, error } = await supabase.from('visitors')
          .select('last_ping_at')
          .eq('client_id', clientId)
          .order('last_ping_at', { ascending: false, nullsFirst: false })
          .limit(1)
        if (!error) {
          const stamp = data?.[0]?.last_ping_at
          if (stamp && Number.isFinite(Date.parse(stamp))) last = stamp
          state = last && Date.parse(last) >= Date.now() - 86400000 ? 'seen' : 'none'
        }
      } catch { /* Show an explicit unavailable state on network errors. */ }
      pending = false
      if (!cancelled) setResult({ id: clientId, state, last })
    }
    refresh()
    const timer = window.setInterval(refresh, 60000)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      cancelled = true
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [id, enabled, live])

  const recent = result && result.id === id ? result.state : 'checking'
  const seen = enabled && (live || recent === 'seen')
  const label = !account ? 'Select a website' : !account.active ? 'Account inactive'
    : !enabled ? 'Setup needed' : live ? 'Live visit detected' : seen ? 'Visit detected in last 24h'
    : recent === 'checking' ? 'Checking activity…' : recent === 'unavailable' ? 'Activity unavailable' : 'No visits in last 24h'
  const tone = !enabled ? 'off' : live ? 'live' : seen ? 'recent'
    : recent === 'unavailable' ? 'error' : recent === 'checking' ? 'checking' : 'quiet'
  const last = enabled && result && result.id === id ? result.last : null
  return { seen, label, tone, last }
}

function Heartbeat({ account, status, count }: {
  account: Client
  status: ReturnType<typeof useTrackingStatus>
  count: number | null
}) {
  const [open, setOpen] = useState(false)
  const wrap = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (!open) return
    function outside(e: PointerEvent) {
      if (!wrap.current?.contains(e.target as Node)) setOpen(false)
    }
    function close(e: KeyboardEvent) {
      if (e.key === 'Escape') { setOpen(false); trigger.current?.focus() }
    }
    document.addEventListener('pointerdown', outside)
    document.addEventListener('keydown', close)
    return () => {
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('keydown', close)
    }
  }, [open])
  const { tone, label, last } = status
  const available = account.active && !!account.api_key
  const note = !account.active ? 'This account is inactive.'
    : !account.api_key ? 'Complete website setup to begin tracking.'
    : tone === 'error' ? 'We couldn’t check recent visits. We’ll retry automatically.'
    : tone === 'quiet' ? 'A quiet day can mean low traffic. Open your site to check for a new visit.'
    : 'Visits show page activity. Check Inquiries for captured forms.'
  return <div className="rcTracking" data-tone={tone} ref={wrap}
    onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOpen(false) }}>
    <button type="button" className="hbTrigger" ref={trigger} aria-expanded={open}
      aria-controls="hbDetails" onClick={() => setOpen(v => !v)}>
      <svg className="hbIcon" aria-hidden="true" viewBox="0 0 24 24" width="21" height="21">
        <path fill="currentColor" d="M12 21C10 19.6 1.5 13.8 1.5 7.9A5.65 5.65 0 0 1 12 5a5.65 5.65 0 0 1 10.5 2.9C22.5 13.8 14 19.6 12 21Z"/>
        <path d="M4.5 11h4l1.7-3.4 3 7.1 1.8-3.7h4.4" fill="none" stroke="var(--db-bg)" strokeWidth="1.45" strokeLinejoin="round" strokeLinecap="round"/>
      </svg>
      <span>Heartbeat</span><strong aria-live="polite">{label}</strong>
      <svg className="hbCue" aria-hidden="true" width="12" height="12" viewBox="0 0 12 12"><path d="m2 4 4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.5"/></svg>
    </button>
    <section tabIndex={-1} id="hbDetails" aria-label="Website activity" hidden={!open}>
      <b>{displayName(account)}</b>
      <dl>
        <div><dt>Tracking</dt><dd>{label}</dd></div>
        <div><dt>Live visitors</dt><dd>{!available ? 'Not tracking' : count ?? 'Unavailable'}</dd></div>
        <div><dt>Last activity</dt><dd>{last ? <time dateTime={last}>{new Date(last).toLocaleString(undefined, {dateStyle:'medium', timeStyle:'short'})}</time>
          : !available ? 'Not tracking' : tone === 'checking' ? 'Checking…' : tone === 'error' ? 'Unavailable' : tone === 'live' ? 'Now' : 'None recorded'}</dd></div>
      </dl>
      <p>{note}</p>
      <div className="hbLegend">
        <h3>Heartbeat colors</h3>
        <ul>
          {[
            ['live', 'Green', 'Visitors online now'],
            ['recent', 'Orange', 'Visit in the last 24 hours'],
            ['quiet', 'Gray', 'No recent visits or tracking inactive'],
            ['error', 'Red', 'Activity check failed'],
          ].map(([key, color, meaning]) => (
            <li key={key} data-tone={key}>
              <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true">
                <path fill="currentColor" d="M12 21C10 19.6 1.5 13.8 1.5 7.9A5.65 5.65 0 0 1 12 5a5.65 5.65 0 0 1 10.5 2.9C22.5 13.8 14 19.6 12 21Z"/>
              </svg>
              <strong>{color}</strong><span>{meaning}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  </div>
}

function FirstInquiry({ account, seen, visit }: {
  account: Client
  seen: boolean
  visit: (tab: Workspace) => void
}) {
  const inactive = !account.active
  const title = inactive ? 'Review your account.' : seen ? 'Your site has sent a visit.' : 'Connect your first form.'
  const copy = inactive ? 'Check your account settings before installing the tracker.'
    : seen ? 'Page activity reached this account. We haven’t seen a qualifying unfinished inquiry yet. Check your form coverage in Analytics.'
    : 'Publish your tracking script, then open a page with a form. Check for a visit before you wait for your first inquiry.'

  return <section className="rcBox fiStart" aria-labelledby="firstInquiry">
    <div className="fiCopy">
      <span className="fiStatus">First inquiry</span>
      <h2 id="firstInquiry">{title}</h2>
      <p>{copy}</p>
      <div className="fiActions">
        {inactive ? <a href="/settings">Account settings</a>
          : seen ? <button type="button" onClick={() => visit('Analytics')}>Review tracking</button>
          : <a href="/get-started">Open website setup</a>}
        {!inactive && (seen ? <a href="/get-started">View script</a>
          : <button type="button" onClick={() => visit('Analytics')}>Review tracking</button>)}
      </div>
    </div>
    <div className="fiSteps">
      <div><span>01</span><div><b>Website activity</b><p>{seen ? 'A recent visit was recorded.' : 'Check for a visit from your website.'}</p></div></div>
      <div><span>02</span><div><b>First inquiry</b><p>When a visitor leaves contact details on an unfinished form, look in Inquiries.</p></div></div>
      <div><span>03</span><div><b>Follow-up</b><p>Review the contact and your recovery settings before reaching out.</p></div></div>
    </div>
  </section>
}

type OverviewSource = {platform:string; channel:string; campaign:string|null}

function campaignSummary(rows:Lead[], source:(l:Lead)=>OverviewSource) {
  const groups=new Map<string,{name:string;platform:string;cash:number;paid:number;count:number}>()
  let untagged=0, missingCash=0
  for(const row of rows){
    const {platform,campaign}=source(row)
    const name=campaign?.trim()
    const cash=Math.max(0,paidCents(row))
    if(!name){untagged++;missingCash+=cash;continue}
    const key=JSON.stringify([platform,name])
    const group=groups.get(key)??{name,platform,cash:0,paid:0,count:0}
    group.count++
    group.cash+=cash
    if(cash>0)group.paid++
    groups.set(key,group)
  }
  return {groups:Array.from(groups.values()),untagged,missingCash}
}

function CampaignOverview({rows,source,visit}:{rows:Lead[];source:(l:Lead)=>OverviewSource;visit:(tab:Workspace)=>void}){
  const [volume,setVolume]=useState(false)
  const {groups,untagged,missingCash}=campaignSummary(rows,source)
  const metric=(g:typeof groups[number])=>volume?g.count:g.cash
  groups.sort((a,b)=>metric(b)-metric(a)||b.paid-a.paid||b.count-a.count||a.name.localeCompare(b.name))
  const peak=groups.length?metric(groups[0]):0
  return <section className="rcBox ovCampaign" aria-label="Campaign performance">
    <div className="rcLine">
      <h2>Campaign performance{groups.length>3?' · Top 3':''}</h2>
      {groups.length>0&&<select className="rcSelect" aria-label="Rank campaigns by" value={volume?'volume':'cash'} onChange={e=>setVolume(e.target.value==='volume')}>
        <option value="cash">By amount collected</option><option value="volume">By inquiries</option>
      </select>}
    </div>
    {groups.length>0?<div className="ovRanks">
      {groups.slice(0,3).map(g=><div className="ovRank" key={JSON.stringify([g.platform,g.name])}>
        <div><strong>{g.name}</strong><small>{g.platform}</small></div>
        <b>{volume?g.count:dollars(g.cash/100)}</b>
        <div className="ovTrack" aria-hidden="true"><i style={{width:(peak?100*metric(g)/peak:0)+'%'}}/></div>
        <small>{g.paid} of {g.count} paid{volume?' · '+dollars(g.cash/100)+' collected':''}</small>
      </div>)}
    </div>:<p>No campaigns matched. Add utm_campaign to your ad links to compare tagged inquiries here.</p>}
    <div className="rcLine ovCoverage">
      <span>{untagged?dollars(missingCash/100)+' collected across '+untagged+(untagged===1?' inquiry':' inquiries')+' without a matched campaign.':'All inquiries in this period have a campaign tag.'}</span>
      <button type="button" onClick={()=>visit('Analytics')}>View analytics</button>
    </div>
  </section>
}

function OwnerOverview({campaignState,rows,visits,source,period,visit,review,earlier,all}:{
  campaignState:'loading'|'ready'|'error';
  earlier:boolean;all:()=>void;
  rows:Lead[];visits:(lead:Lead)=>number;source:(lead:Lead)=>OverviewSource;period:Period;visit:(tab:Workspace)=>void;review:(lead:Lead)=>void
}){
  const [now,tick]=useState(Date.now)
  useEffect(()=>{const id=setInterval(()=>tick(Date.now()),60000);return ()=>clearInterval(id)},[])
  const queue=rescueQueue(rows,now,visits)
  const estimate=dollars(queue.reduce((a,r)=>a+Math.round(r.value*100),0)/100)
  const paid=rows.filter(l=>paidCents(l)>0)
  const booked=rows.filter(l=>!paidCents(l)&&workspaceOutcome(l,'booking'))
  const metrics=[
    ['Collected',dollars(paid.reduce((a,r)=>a+paidCents(r),0)/100),paid.length+(paid.length===1?' paid inquiry':' paid inquiries'),'Proof'],
    ['Inquiries',rows.length,'Unfinished forms','Inquiries'],
    ['Needs attention',queue.length,queue.length?estimate+' estimated':'No flagged inquiries','Rescue'],
    ['Booked or paid',booked.length+paid.length,booked.length+' booked without payment','Proof']
  ] as const
  const first=queue[0]?.lead
  return <>
    <div className="rcMetrics">{metrics.map(([name,value,note,target],i)=>
      <button key={name} type="button" onClick={()=>visit(target)}>
        <span><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={statIcons[i]}/></svg>{name}</span>
        <b>{value}</b><small>{note}</small>
      </button>)}</div>
    <div className="rcColumns">
      <Trend rows={rows} period={period}/>
      <section className="rcBox rcPriority">
        {!rows.length?<div className="ovGuide">
          <div className="rcLine"><h2>Revenue Rescue</h2><button type="button" onClick={()=>visit('Rescue')}>Open queue ›</button></div>
          <p>{earlier?'No inquiries in this date range.':'Here’s how your team can follow up on an unfinished form.'}</p>
          <div className="ovSteps">
           <div><b>01</b><span>Capture<small>See the contact details a visitor left behind.</small></span></div>
           <div><b>02</b><span>Follow up<small>Review unanswered inquiries and choose who to contact.</small></span></div>
           <div><b>03</b><span>Confirm the outcome<small>Log replies, bookings and payments in Proof.</small></span></div>
          </div>
          {earlier?<button type="button" className="rcPrimary" onClick={all}>View all time <span>›</span></button>:<a className="rcPrimary" href="#rescue-example">Explore a sample queue <span>›</span></a>}
        </div>:<>
        <div className="rcLine"><h2>Revenue Rescue</h2><button type="button" onClick={()=>visit('Rescue')}>{queue.length?'View all '+queue.length:'Open queue'} <svg aria-hidden="true" width="14" height="14" viewBox="0 0 16 16" style={{verticalAlign:"middle"}}><path d="M3 13L13 3M4 3H13V12" fill="none" stroke="currentColor" strokeWidth="1.7"/></svg></button></div>
        {first?<button type="button" className="ovFirst" onClick={()=>review(first)}>
          <span className="ovKicker">Review first · {queue[0].age} ago</span>
          <strong>{queue[0].name}</strong>
          <small>{queue[0].reason}</small>
          <small>{source(first).platform}{queue[0].value?' · '+dollars(queue[0].value)+' estimated':''}</small>
          <span className="ovReview">Review inquiry</span>
        </button>:<p>No follow-ups flagged for this period.</p>}
        {queue.slice(1,3).map((r,i)=><button className="rcCall ovNext" key={r.id} type="button" onClick={()=>{if(r.lead)review(r.lead)}}>
          <span>0{i+2}</span><span><b>{r.name}</b><small>{r.category===2?'Replied · No booking logged':r.category===3?'Open over 48h · Check progress':(r.lead?.guard_level??0)>0?'Escalated · No human response':'Awaiting a human response'}</small></span>
          <span><b>{r.value?dollars(r.value)+' est.':'No estimate'}</b><small>{r.age} ago</small></span>
        </button>)}
        </>}
      </section>
    </div>
    {rows.length>0&&(campaignState==='ready'?<CampaignOverview rows={rows} source={source} visit={visit}/>:<p role="status">{campaignState==='error'?'Campaign data is unavailable. Refresh to retry.':'Checking campaign data…'}</p>)}
    <section className="rcBox rcRecent">
      <div className="rcLine"><h2>Recent inquiries</h2><button type="button" onClick={()=>visit('Inquiries')}>All inquiries <svg aria-hidden="true" width="14" height="14" viewBox="0 0 16 16" style={{verticalAlign:"middle"}}><path d="M3 13L13 3M4 3H13V12" fill="none" stroke="currentColor" strokeWidth="1.7"/></svg></button></div>
      {rows.length>0&&<div className="rcEntry rcLegend" aria-hidden="true"><span>Name</span><span>Source</span><span>Status</span><span>Opened</span><span>Value</span><span/></div>}
      {rows.slice(0,5).map(l=>{
        const name=l.name?.trim()||l.email||l.phone||'Inquiry'
        const cash=paidCents(l)
        const status=cash?'Paid':l.status==='lost'?'Lost':l.status==='converted'?'Converted':workspaceOutcome(l,'booking')?'Booked':workspaceOutcome(l,'reply')?'Replied':l.status==='contacted'?'Contacted':l.suppressed_at?'Suppressed':'Open'
        return <button className="rcEntry" type="button" key={l.id} onClick={()=>review(l)}>
          <span><b>{name}</b><small>{l.device_type||'Unknown device'} · {l.fields_completed}/{l.total_fields} fields</small></span>
          <span>{source(l).channel}</span><span className="rcBadge" data-stage={status}>{status}</span><span>{formatRelativeTime(l.created_at)}</span>
          <span>{inquiryValue(l)}</span><span>›</span>
        </button>})}
      {!rows.length&&<div className="ovInbox">
        <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" aria-hidden="true"><path d="M3 13l4-8h10l4 8v6H3zM3 13h6l1 3h4l1-3h6"/></svg>
        <div><b>{earlier?'No inquiries in this period':'Your first inquiry will appear here'}</b><small>{earlier?'Expand the date range to see past activity.':'See who reached out, where they came from and what happened next.'}</small></div>
        {earlier?<button type="button" onClick={all}>View all time ›</button>:<a href="#proof-example">See a sample outcome ›</a>}
      </div>}
    </section>
  </>
}
function Performance({rows,prior,comparison,source,visit,review,returns,period,campaignState}:{
 rows:Lead[];prior:Lead[];comparison:string;source:(r:Lead)=>OverviewSource;
 visit:(t:Workspace)=>void;review:(l:Lead)=>void;returns:(l:Lead)=>number;period:Period
 campaignState:'loading'|'error'|'ready'
}){
 const [split,group]=useState('Channel')
 const [rank,sort]=useState('Collected')
 const [expanded,open]=useState('')
 const [more,show]=useState(false)
 const [clock,tick]=useState(Date.now)
 useEffect(()=>{const timer=setInterval(()=>tick(Date.now()),60000);return ()=>clearInterval(timer)},[])
 const queue=rescueQueue(rows,clock,returns)
 const flags=new Map(queue.map((item,i)=>[item.id,i]))
 const roll=(items:Lead[])=>{
   const paid=items.filter(r=>paidCents(r)>0)
   const cash=paid.reduce((n,r)=>n+paidCents(r),0)
   const booked=items.filter(r=>workspaceOutcome(r,'booking')).length
   return {cash,booked,count:items.length,paid:paid.length,rate:items.length?paid.length/items.length:0,
     waiting:items.filter(r=>flags.has(r.id)).length}
 }
 const now=roll(rows),before=roll(prior)
 const pct=(n:number,d:number)=>d?(100*n/d).toLocaleString('en-US',{maximumFractionDigits:1})+'%':'No data'
 const fmt=(n:number)=>dollars(n/100)
 const buckets=new Map<string,Lead[]>()
 for(const l of rows){
   const s=source(l)
   const name=split==='Channel'?s.channel:split==='Platform'?s.platform:(s.campaign?.trim()||'Untagged')+' · '+s.platform
   const bucket=buckets.get(name)||[]
   bucket.push(l)
   buckets.set(name,bucket)
 }
 const metric=(r:ReturnType<typeof roll>)=>rank==='Paid rate'?r.rate:rank==='Follow-ups'?r.waiting:r.cash
 const list=Array.from(buckets,([name,items])=>({name,items,...roll(items)})).sort((a,b)=>metric(b)-metric(a)||b.count-a.count||a.name.localeCompare(b.name))
 const first=list[0]
 const peak=first?metric(first):0
 const cards=[
   ['Collected',now.cash,before.cash,'Proof'],['Inquiries',now.count,before.count,'Inquiries'],
   ['Booked',now.booked,before.booked,'Proof'],['Paid',now.paid,before.paid,'Proof']
 ] as const
 function reset(){open('');show(false)}
 const waiting=rank==='Follow-ups'
 const rate=rank==='Paid rate'
 const focus=first&&peak>0?(rate?pct(first.paid,first.count):waiting?String(first.waiting):fmt(first.cash)):''
 return <div className="ax axReport">
   <div className="rcMetrics">{cards.map(([label,n,old,target],i)=>
    <button type="button" key={label} onClick={()=>visit(target)}><span>{label}</span><b>{i?n:fmt(n)}</b>
    <small>{prior.length?'Previously '+(i?old:fmt(old)):comparison?'No prior inquiries':'All time'}</small></button>)}</div>
   <div className="axHint">Grouped by inquiry date{comparison?' · Prior period '+comparison:''}. Collected amounts use logged payments.</div>
   {rows.length>0&&<>
   <section className="rcBox arSources" aria-label="Source performance">
    <div className="rcLine"><h2>Source performance</h2>
      <div className="arControls">
       <select aria-label="Group sources by" className="rcSelect" value={split} onChange={e=>{group(e.target.value);reset()}}>
        {['Channel','Platform','Campaign'].map(x=><option key={x}>{x}</option>)}</select>
       <select aria-label="Rank sources by" className="rcSelect" value={rank} onChange={e=>{sort(e.target.value);reset()}}>
        {['Collected','Paid rate','Follow-ups'].map(x=><option key={x}>{x}</option>)}</select>
      </div>
    </div>
    {campaignState!=='ready'?<p role="status">{campaignState==='loading'?'Matching inquiries to sources…':'Sources are unavailable. Refresh to retry.'}</p>:<>
     <div className="arFocus" aria-live="polite">
       {focus&&first?<><strong>{focus}</strong><div><b>{first.name}</b>
         <small>{rate?first.paid+' of '+first.count+' inquiries paid. Compare sample sizes before drawing conclusions.':waiting?'Inquiries flagged in Rescue out of '+first.count+' from this source.':pct(first.cash,now.cash)+' of collections · '+first.paid+' of '+first.count+' inquiries paid.'}</small></div></>
         :<b>{waiting?'No inquiries need follow-up in this period.':'No payments logged yet. Open a source to review bookings and follow-ups.'}</b>}
     </div>
     <div className="arGrid arLabels" aria-hidden="true"><span>{split}</span>{['Inquiries','Booked','Paid','Paid rate','Follow-ups','Collected'].map(x=><span key={x} className={rank===x?'arActive':''}>{x}</span>)}<span/></div>
     {list.slice(0,more?list.length:5).map(r=><div className="arGroup" key={r.name}>
       <button type="button" className="arGrid arRow" aria-expanded={expanded===r.name} onClick={()=>open(expanded===r.name?'':r.name)}>
         <span className="arName">{r.name}<i aria-hidden="true"><u style={{width:(peak?100*metric(r)/peak:0)+'%'}}/></i></span>
         {([['Inquiries',r.count],['Booked',r.booked],['Paid',r.paid],['Paid rate',pct(r.paid,r.count)],['Follow-ups',r.waiting],['Collected',fmt(r.cash)]] as const).map(([label,n])=>
          <span key={label} className={rank===label?'arActive':''}><small>{label}</small>{n}</span>)}
         <svg aria-hidden="true" width="14" height="14" viewBox="0 0 16 16" stroke="currentColor" strokeWidth="1.7" fill="none"><path d="m3 6 5 5 5-5"/></svg>
       </button>
       {expanded===r.name&&<div className="arItems">
         {[...r.items].sort((a,b)=>(flags.get(a.id)??Infinity)-(flags.get(b.id)??Infinity)).map(l=>
          <button type="button" className="axLead" key={l.id} onClick={()=>review(l)}><span>{l.name||l.email||'Inquiry'}</span>
           <span>{flags.has(l.id)?'Follow up':paidCents(l)?fmt(paidCents(l))+' paid':workspaceOutcome(l,'booking')?'Booked':workspaceOutcome(l,'reply')?'Replied':'No payment'} ›</span></button>)}
       </div>}
     </div>)}
     {list.length>5&&<button className="axNext" onClick={()=>show(!more)}>{more?'Show fewer':'Show all '+list.length+' sources'}</button>}
     <p>Paid rate is the share of inquiries with a logged payment. Select a row to see the inquiries, with follow-ups first.</p>
    </>}
   </section>
   <div className="rcColumns">
    <Trend rows={rows} period={period}/>
    <section className="rcBox axRates">
     <div className="rcLine"><h2>Recorded outcomes</h2><button onClick={()=>visit('Proof')}>View Proof</button></div>
     <p>Outcomes can overlap. Each share uses all {now.count} inquiries.</p>
     {([['Reply',rows.filter(l=>workspaceOutcome(l,'reply')).length],['Booking',now.booked],['Payment',now.paid]] as const).map(([name,n])=>
       <div className="axRate" key={name}><div>{name}<strong>{n} <small>{pct(n,now.count)}</small></strong></div>
       <i><u style={{width:100*n/now.count+'%'}}/></i></div>)}
     <div className="arQueue">{['Needs response','Replied, no booking','Open after 48 hours'].map((name,i)=><div key={name}><span>{name}</span><b>{queue.filter(r=>r.category===i+1).length}</b></div>)}</div>
     <button className="axNext" onClick={()=>visit('Rescue')}>{queue.length?queue.length+' to review in Rescue':'Open Revenue Rescue'} <span>›</span></button>
    </section>
   </div>
   </>}
 </div>
}

function EmptyPeriod({period,all}:{period:Period;all:()=>void}){
 return <section className="rcBox rcEmpty">
  <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 10h18m-13 6h8"/></svg>
  <div><h2>{period==='all'?'No unfinished inquiries yet':'No unfinished inquiries in this period'}</h2>
  <p>{period==='all'?'New inquiries will appear here when a visitor leaves a form unfinished.':'Choose a different date range to check earlier activity.'}</p></div>
  {period!=='all'&&<button type="button" onClick={all}>View all time</button>}
 </section>
}

type Severity = 'broken' | 'at_risk' | 'healthy' | 'unknown'

interface Finding { code: string; severity: Severity; says: string }

interface Health {
  severity: Severity
  headline: string
  findings: Finding[]
  site: string | null
  checked_pages: string[]
  visitors_30d: number
  leads_30d: number
  real_leads_30d: number
  last_capture_at: string | null
  checked_at: string
  window_days: number
}

const VERDICT: Record<Severity, string> = {
  broken: 'Not capturing',
  at_risk: 'Review needed',
  healthy: 'Capture active',
  unknown: 'Could not check',
}

const CHIP: Record<Severity, string> = {
  broken: 'Problem',
  at_risk: 'Worth fixing',
  healthy: 'All good',
  unknown: 'Unknown',
}

function when(iso: string | null): string {
  if (!iso) return 'never'
  const ms = Date.now() - new Date(iso).getTime()
  const mins = Math.round(ms / 60000)
  if (mins < 1) return 'just now'
  if (mins < 60) return `${mins} minute${mins === 1 ? '' : 's'} ago`
  const hrs = Math.round(mins / 60)
  if (hrs < 24) return `${hrs} hour${hrs === 1 ? '' : 's'} ago`
  const days = Math.round(hrs / 24)
  return `${days} day${days === 1 ? '' : 's'} ago`
}

const trackIcons=[
 'M3 4h18v13H3z M8 21h8M12 17v4 M8 10l3 3 5-6',
 'M4 19v-3m5 3v-7m5 7V8m5 11V4',
 'M3 4h12v5M15 15v5H3V4 M9 12h12m-3-3 3 3-3 3',
 'M6 3h3l1 5-3 2q2 5 7 7l2-3 5 1v3q0 3-3 3C10 21 3 14 3 6q0-3 3-3 M15 4q5 0 5 5',
 'M4 4h16v16H4z M8 9h8m-8 4h8m-8 4h4'
]
const trackViews=['Site check','Ad signals','Form exits','Callback offers','Summary'] as const
type TrackView=typeof trackViews[number]
function Tracking({account,admin,metrics,period,notes,settled,onHealth}:{
 account:Client;admin:boolean;period:string;settled:boolean;onHealth:(h:CaptureHealth|null)=>void
 metrics:{meta_signals:number;google_signals:number;suppressed_count:number;match_avg:number;match_scored:number;missing_email:number;missing_phone:number}
 notes:{lines:ReturnType<typeof summarise>;foot:ReturnType<typeof footnote>}
}){
 const [expanded,toggle]=useState(false)
 const [view,select]=useState<TrackView>('Site check')
 const [health,update]=useState<Health|null>(null)
 const [cycle,recheck]=useState(0)
 const [pending,wait]=useState(true)
 const [error,fail]=useState(false)
 const key=account.api_key
 useEffect(()=>{
   const controller=new AbortController()
   onHealth(null)
   if(!key){wait(false);return}
   wait(true);fail(false)
   fetch('/api/install-health'+(cycle?'?refresh=1':''),{signal:controller.signal,headers:{'x-recapture-key':key}})
    .then(r=>{if(!r.ok)throw Error();return r.json()})
    .then((h:Health)=>{
      if(controller.signal.aborted)return
      update(h)
      onHealth({capturing:h.severity==='healthy'||h.severity==='at_risk',realLeads30d:h.real_leads_30d,
       daysSinceLastCapture:h.last_capture_at?Math.max(0,Math.round((Date.now()-Date.parse(h.last_capture_at))/DAY_MS)):null})
    }).catch(()=>{if(!controller.signal.aborted){update(null);fail(true)}})
    .finally(()=>{if(!controller.signal.aborted)wait(false)})
   return ()=>controller.abort()
 },[key,cycle,onHealth])
 const status=!key?'Setup needed':pending?'Checking site':error||!health?'Check unavailable':VERDICT[health.severity]
 return <section className="td" aria-label="Tracking and delivery">
  <button type="button" className="tdTop" aria-expanded={expanded} aria-controls="tdArea" onClick={()=>toggle(!expanded)}>
   <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true"><path d="M2 13h5l3-9 4 16 3-10 2 3h3"/></svg>
   <span>Tracking &amp; delivery</span><span className="tdState" data-state={pending?'checking':health?.severity}>{status}</span>
   <svg width="16" height="16" viewBox="0 0 16 16" stroke="currentColor" fill="none" aria-hidden="true"><path d="M3 6l5 5 5-5"/></svg>
  </button>
  <div className="tdDrop" id="tdArea" aria-hidden={!expanded}><div>
   <div className="tdMenu">{trackViews.map((v,i)=><button type="button" key={v} aria-pressed={view===v} onClick={()=>select(v)}><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={trackIcons[i]}/></svg>{v}</button>)}</div>
   <div className="tdPane" key={view}>
    {view==='Site check'&&<>
     <div className="tdHead"><h3>{health?.site||'Website capture'}</h3>
      {key?<button type="button" disabled={pending} onClick={()=>recheck(n=>n+1)}>{pending?'Checking…':error?'Retry':'Run check'}</button>:<a href="/settings">Open settings</a>}
     </div>
     {health?<><p>{health.headline}</p>
      <div className="tdNumbers">
       <div>Visitors<b>{health.visitors_30d.toLocaleString()}</b></div>
       <div>Captured<b>{health.real_leads_30d.toLocaleString()}</b></div>
       <div>Last capture<b>{when(health.last_capture_at)}</b></div>
      </div>
      {health.findings.map(f=><div className="tdIssue" key={f.code}><strong data-state={f.severity}>{CHIP[f.severity]}</strong><span>{f.says}</span></div>)}
      <small>Last {health.window_days} days · Checked {when(health.checked_at)} · Captures exclude bots</small>
      {health.checked_pages.length>0&&<details><summary>Pages checked ({health.checked_pages.length})</summary>{health.checked_pages.map((s,i)=><p key={i}>{s}</p>)}</details>}
     </>:<p role="status">{!key?'Connect your site to start checking form capture.':pending?'Checking the installation and recent activity…':'The site check failed. Retry to get a current reading.'}</p>}
     {admin&&key&&<details><summary>Installation key</summary><ApiKeyField value={key}/></details>}
    </>}
    {view==='Ad signals'&&<>
     <div className="tdHead"><h3>Conversion events · {period}</h3><a href="/settings">Manage connections</a></div>
     <p>Counts show inquiries flagged as sent to each platform. One inquiry can appear on both.</p>
     <div className="tdNumbers">{([['Meta',metrics.meta_signals],['Google',metrics.google_signals],['Suppressed',metrics.suppressed_count]] as const).map(([label,n])=>
      <div key={label}>{label}<b>{n.toLocaleString()}</b><i><u style={{width:n*100/Math.max(1,metrics.meta_signals,metrics.google_signals,metrics.suppressed_count)+'%'}}/></i></div>)}</div>
     {metrics.match_scored?<div className="tdIssue"><strong>Match score {metrics.match_avg}</strong><span>{metrics.match_scored} scored · {metrics.missing_phone} missing phone · {metrics.missing_email} missing email</span></div>:<p>No match scores for this period.</p>}
    </>}
    {view==='Form exits'&&<FieldReview clientId={account.id}/>}
    {view==='Callback offers'&&<OfferReview clientId={account.id}/>}
    {view==='Summary'&&<><div className="tdHead"><h3>Account summary · {period}</h3></div>
     {!settled?<p>Preparing summary…</p>:notes.lines.length?notes.lines.map(line=><div className="tdIssue" key={line.id}>
      {line.label&&<strong>{line.label}</strong>}<span>{line.runs.map((r,i)=>r.em?<b key={i}>{r.t}</b>:r.t)}</span></div>):<p>No activity to summarize yet.</p>}
     {notes.foot&&<small>{notes.foot.map(r=>r.t).join('')}</small>}</>}
   </div>
  </div></div>
 </section>
}
function ScopePicker({device,choose}:{device:'all'|'mobile'|'desktop';choose:(d:'all'|'mobile'|'desktop')=>void}){
 return <div className="tdScope">{(['all','mobile','desktop'] as const).map(d=><button type="button" key={d} aria-pressed={d===device} onClick={()=>choose(d)}>{d}</button>)}</div>
}
type FieldReviewRow = {
  field_order: string[] | null
  last_field: string | null
  outcome: string | null
  device_type: string | null
}

type FieldStat = {
  name: string
  reached: number
  stoppedHere: number
  dropRate: number
}

function prettify(name: string) {
  return name
    .replace(/[_-]/g, ' ')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/\b\w/g, c => c.toUpperCase())
}

function FieldReview({ clientId }: { clientId: string | null }) {
  const [rows, setRows] = useState<FieldReviewRow[]>([])
  const [loading, setLoading] = useState(true)
  const [device, setDevice] = useState<'all' | 'mobile' | 'desktop'>('all')
  

  const [failed,fail]=useState(false)
  const [attempt,retry]=useState(0)
  useEffect(() => {
    fail(false)
    if (!clientId) return
    let cancelled = false
    setLoading(true)
    ;(async () => {
      const { data,error } = await supabase
        .from('form_events')
        .select('field_order, last_field, outcome, device_type')
        .eq('client_id', clientId)
        .order('created_at', { ascending: false })
        .limit(2000)
      if (!cancelled) {
        if(error)fail(true)
        setRows((data as FieldReviewRow[]) ?? [])
        setLoading(false)
      }
    })().catch(()=>{if(!cancelled){fail(true);setLoading(false)}})
    return () => { cancelled = true }
  }, [clientId,attempt])


  if(failed)return <div className="tdHead"><p>Activity could not be loaded.</p><button onClick={()=>retry(n=>n+1)}>Retry</button></div>
  if(loading)return <p role="status">Loading activity…</p>
  const scoped = rows.filter(r => device === 'all' || r.device_type === device)
  const total = scoped.length

  // Use the most common field order as the canonical shape of the form.

  const counts=new Map<string,{reached:number;stoppedHere:number}>()
  for(const r of scoped){
    const fields=Array.from(new Set(r.field_order||[]))
    const last=r.outcome==='submitted'?fields.length-1:fields.indexOf(r.last_field||'')
    for(const field of fields.slice(0,last+1)){
      const entry=counts.get(field)||{reached:0,stoppedHere:0}
      entry.reached++
      if(r.outcome==='abandoned'&&r.last_field===field)entry.stoppedHere++
      counts.set(field,entry)
    }
  }
  const stats:FieldStat[]=Array.from(counts,([name,v])=>({name,...v,dropRate:Math.round(v.stoppedHere*100/v.reached)}))
  const worst = stats.reduce<FieldStat | null>(
    (acc, s) => (s.stoppedHere >= 3 && (!acc || s.dropRate > acc.dropRate) ? s : acc),
    null
  )

  // A diagnosis nobody acts on is worth nothing. Name the change, and price
  // it against their own numbers rather than an industry figure.
  const advice = adviseOn(stats, worst)


  return <><div className="tdHead"><h3>Where visitors stop</h3><ScopePicker device={device} choose={setDevice}/></div>
   <p>{total} sessions from the latest {rows.length.toLocaleString()} form records across all dates.</p>
   {total<5||!stats.length?<p>Field comparisons need five sessions and recorded field order.</p>:<>
    <table><thead><tr><th>Field</th><th>Reached</th><th>Left</th><th>Exit rate</th></tr></thead><tbody>
    {stats.map(f=><tr key={f.name}><td>{prettify(f.name)}</td><td>{f.reached}</td><td>{f.stoppedHere}</td><td><b>{f.dropRate}%</b></td></tr>)}
    </tbody></table>
    {worst&&advice&&<div className="tdGuide"><b>Review {prettify(worst.name)}</b><p>{advice.action} {advice.because}</p>
      {advice.confident&&advice.recoverable>0&&<small>Estimated gain of {advice.recoverable} completions if exits fall from {advice.thisDrop}% to {advice.typicalDrop}%, the rate on other fields.</small>}</div>}
   </>}</>
}
type OfferReviewRow = {
  event: string
  trigger_reason: string | null
  device_type: string | null
  fields_completed: number | null
  created_at: string
}

function pct(part: number, whole: number) {
  if (!whole) return 0
  return Math.round((part / whole) * 100)
}

function OfferReview({ clientId }: { clientId: string | null }) {
  const [rows, setRows] = useState<OfferReviewRow[]>([])
  const [loading, setLoading] = useState(true)
  const [device, setDevice] = useState<'all' | 'mobile' | 'desktop'>('all')

  const [failed,fail]=useState(false)
  const [attempt,retry]=useState(0)
  useEffect(() => {
    fail(false)
    if (!clientId) return
    let cancelled = false
    setLoading(true)
    ;(async () => {
      const { data,error } = await supabase
        .from('intercept_events')
        .select('event, trigger_reason, device_type, fields_completed, created_at')
        .eq('client_id', clientId)
        .order('created_at', { ascending: false })
        .limit(2000)
      if (!cancelled) {
        if(error)fail(true)
        setRows((data as OfferReviewRow[]) ?? [])
        setLoading(false)
      }
    })().catch(()=>{if(!cancelled){fail(true);setLoading(false)}})
    return () => { cancelled = true }
  }, [clientId,attempt])

  // Still fetching: render nothing rather than flashing an empty state.

  if(failed)return <div className="tdHead"><p>Activity could not be loaded.</p><button onClick={()=>retry(n=>n+1)}>Retry</button></div>
  if(loading)return <p role="status">Loading activity…</p>
  const scoped = rows.filter(r => device === 'all' || r.device_type === device)
  const shown = scoped.filter(r => r.event === 'shown').length
  const engaged = scoped.filter(r => r.event === 'engaged').length
  const dismissed = scoped.filter(r => r.event === 'dismissed').length
  const ignored = Math.max(shown - engaged - dismissed, 0)

  const byTrigger = ['idle', 'exit_intent'].map(t => {
    const s = scoped.filter(r => r.event === 'shown' && r.trigger_reason === t).length
    const e = scoped.filter(r => r.event === 'engaged' && r.trigger_reason === t).length
    return { t, s, e }
  })


  return <><div className="tdHead"><h3>Callback requests</h3><ScopePicker device={device} choose={setDevice}/></div>
   <p>Latest {rows.length.toLocaleString()} offer events across all dates.</p>
   {!shown?<p>No offers shown for this selection. <a href="/settings">Review settings</a></p>:<>
   <div className="tdNumbers"><div>Shown<b>{shown}</b></div><div>Numbers given<b>{engaged}</b></div><div>Response rate<b>{pct(engaged,shown)}%</b></div></div>
   <table><thead><tr><th>Trigger</th><th>Shown</th><th>Numbers</th><th>Rate</th></tr></thead>
    <tbody>{byTrigger.map(({t,s,e})=><tr key={t}><td>{t==='idle'?'Paused typing':'Exit intent'}</td><td>{s}</td><td>{e}</td><td>{s?pct(e,s)+'%':'N/A'}</td></tr>)}</tbody></table>
   <p>{dismissed} dismissed · {ignored} without a recorded response</p></>}
  </>
}

const ownerStyles=`.rcDesk .rcBox.fiStart{display:grid;grid-template-columns:1.05fr 1fr;gap:clamp(20px,4vw,56px);align-items:center;margin:0 0 20px;background-image:radial-gradient(ellipse at top left,rgba(var(--db-brand-rgb),.09),transparent 65%)}
.rcDesk .rcBox.fiStart .fiStatus{display:block;color:var(--accent);font-size:12px;letter-spacing:.09em;text-transform:uppercase;font-weight:680}
.rcDesk .rcBox.fiStart h2{font-size:clamp(26px,2.7vw,38px);line-height:1.1;letter-spacing:-.045em;margin:14px 0}
.rcDesk .rcBox.fiStart .fiCopy p{font-size:15px;line-height:1.55;color:var(--dim);margin:0;text-wrap:pretty}
.rcDesk .rcBox.fiStart .fiActions{display:flex;gap:10px;flex-wrap:wrap;margin-top:22px}
.rcDesk .rcPanel .fiActions :is(a,button){display:inline-flex;align-items:center;justify-content:center;border:1px solid var(--edge);color:var(--db-text-strong);background:var(--db-surface);border-radius:10px;padding:12px 16px;min-height:46px;text-decoration:none;cursor:pointer;font:inherit;font-size:14px;font-weight:650}
.rcDesk .rcPanel .fiActions :first-child{background:var(--db-brand);color:var(--db-on-brand);border-color:transparent}
.rcDesk .rcPanel .fiActions :focus-visible{outline:2px solid var(--accent);outline-offset:3px}
.rcDesk .fiStart .fiSteps>div{display:grid;grid-template-columns:34px 1fr;gap:12px;padding:16px 0}
.rcDesk .fiStart .fiSteps>div+div{border-top:1px solid var(--edge)}
.rcDesk .fiStart .fiSteps>div>span{font-variant-numeric:tabular-nums;color:var(--accent);font-size:16px;font-weight:650}
.rcDesk .fiStart .fiSteps b{font-size:16px}
.rcDesk .fiStart .fiSteps p{font-size:14px;line-height:1.5;margin:4px 0 0;color:var(--dim)}
@media(max-width:800px){
 .rcDesk .rcBox.fiStart{grid-template-columns:1fr;gap:10px}
 .rcDesk .fiCopy{text-align:center}
 .rcDesk .rcPanel .fiActions{justify-content:center}
 .rcDesk .fiStart .fiSteps>div{grid-template-columns:25px 1fr}
}
@media(max-width:470px){.rcDesk .rcPanel .fiActions :is(a,button){width:100%}}

.rcDesk .empty-state .fiActions{display:flex;justify-content:center;flex-wrap:wrap;gap:10px;margin-top:16px}
.dashboard.rcDesk{max-width:1460px;padding:22px clamp(18px,4vw,56px) 52px;margin:auto;color:var(--db-text-strong);font-family:var(--font-geist-sans),sans-serif;--edge:rgba(var(--db-ink),.125);--accent:var(--db-brand-ink);--dim:var(--db-text-muted)}
.rcDesk :is(button,select,input,h1,h2,h3,.table-body,.stat-label,.stat-value,.chip,.mom-range,.cs-selected-name){font-family:var(--font-geist-sans),sans-serif}
.rcDesk :is(.rcContext,.rcLine,.rcHeading,.rcDates,.rcNav,.rcTools){display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap}
.rcDesk .rcContext{border-bottom:1px solid var(--edge);margin:18px 0 0;position:relative;z-index:35}
.rcDesk .rcNav{position:relative;display:grid;grid-template-columns:repeat(5,1fr);gap:0;min-width:min(100%,535px)}
.rcNav:after{content:"";position:absolute;width:17%;height:3px;left:calc(var(--tab) * 20% + 1.5%);bottom:-1px;background:var(--db-brand);border-radius:6px;transition:left .34s cubic-bezier(.22,.76,.3,1)}
.rcDesk .rcNav button{padding:24px 10px;background:none;color:var(--dim);font-weight:550;font-size:11.25px;cursor:pointer;border:0}
.rcDesk .rcNav button:is([aria-current],:hover){color:var(--db-text-strong)}
.rcDesk .client-bar{flex-direction:row;align-items:center;padding:0;margin:0;background:none;box-shadow:none;border:none;gap:18px;flex-wrap:nowrap;width:auto}
.rcDesk .client-bar-label{display:none}
.rcDesk .client-bar-right{width:auto;flex:none}
.rcDesk .cs-btn{width:auto;min-width:210px;max-width:min(340px,63vw);padding:0 18px;gap:16px;min-height:48px;border-radius:12px;border-color:var(--edge);font-weight:550}
.rcDesk .cs-wrap{min-width:0}
.rcDesk .cs-menu{left:auto;right:0;min-width:100%;width:max-content;max-width:min(80vw,385px)}
.rcDesk .cs-item{padding:15px 18px}
.rcDesk .cs-item-name{white-space:normal;overflow-wrap:anywhere}
.rcDesk .rcHeading{margin:38px 0 30px}
.rcDesk .rcHeading h1{margin:0;font-size:clamp(27px,2.7vw,39px);font-weight:670;line-height:1.13;letter-spacing:-.052em;color:var(--db-text-strong)}
.rcDesk .rcHeading small,.rcDesk .rcLegend{font:500 11px/1.5 var(--font-geist-mono),monospace;letter-spacing:.11em;text-transform:uppercase}
.rcDesk .rcHeading small{display:block;color:var(--accent);margin-bottom:9px;overflow-wrap:anywhere}
.rcDesk .rcDates{justify-content:flex-end;gap:20px}
.rcDesk .rcDates .mom-range{color:var(--dim);font-size:11px}
.rcDesk .rcSelect,.rcDesk .rcDates .mom-period{min-height:44px;appearance:none;background:var(--db-surface) url("data:image/svg+xml,%3Csvg width='16' height='16' viewBox='0 0 16 16' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M4 6l4 4 4-4' stroke='gray' stroke-width='1.6' fill='none'/%3E%3C/svg%3E") right 14px center no-repeat;color:var(--db-text-strong);padding:10px 44px 10px 15px;border:1px solid var(--edge);border-radius:11px;cursor:pointer;font-size:11px;line-height:1.4}
.rcDesk .rcViewport{overflow-x:clip;overflow-clip-margin:8px}
.rcDesk .rcPanel{display:flow-root;min-width:0}
.rcDesk :is(.rcBox,.rcMetrics,.mom-band,.table-container,.stat-card,#proof,#rescue){border-radius:20px;border:1px solid var(--edge);background-color:var(--db-surface);min-width:0;box-shadow:inset 0 1px rgba(var(--db-ink),.035)}
.rcDesk :is(#proof,#rescue){margin-top:0;scroll-margin-top:200px}
.rcDesk .rcPanel :is(.rr-row,.rr-brief,.rr-head,.rr-bar){padding-inline:clamp(18px,2.1vw,32px)!important}
.rcDesk #rescue .rr-row{padding-block:22px;font-size:11.25px}
.rcDesk #rescue .rr-tabs button{padding:12px 16px}
.rcDesk .rcBox{padding:clamp(22px,2.2vw,34px)}
.rcDesk .rcBox h2{color:inherit;letter-spacing:-.035em;font-size:16.5px;font-weight:640;margin:0;line-height:1.25}
.rcDesk .rcBox p,.rcDesk .rcNote{font-size:11px;line-height:1.55;color:var(--dim);margin:12px 0 22px}
.rcDesk .rcMetrics{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));overflow:hidden}
.rcDesk :is(.rcMetrics,.rcBox) button{color:inherit;cursor:pointer;background:none;text-align:left;border:0;padding:0;line-height:1.45;font-size:11.25px;min-width:0}
.rcDesk .rcMetrics button{border-left:1px solid var(--edge);padding:clamp(20px,2.15vw,32px);display:flex;flex-direction:column;gap:6px;overflow-wrap:anywhere}
.rcDesk .rcMetrics button:first-child{border:0;background:radial-gradient(ellipse at 0 0,rgba(var(--db-brand-rgb),.11),transparent 80%)}
.rcDesk .rcMetrics button span{display:flex;align-items:center;gap:9px;color:var(--dim);font-weight:500}
.rcDesk .rcMetrics b{font-size:clamp(21.75px,2.1vw,33px);font-weight:640;line-height:1.14;letter-spacing:-.05em;margin-top:7px;max-width:100%}
.rcDesk .rcMetrics button:first-child b,.rcDesk .rcMetrics svg,.rcDesk .rcNote strong,.rcDesk .rcLine button{color:var(--accent)}
.rcDesk :is(.rcMetrics,.rcBox) small{display:block;color:var(--dim);font-size:11px;line-height:1.5}
.rcDesk .rcLine button{font-size:11px;font-weight:600}
.rcDesk .rcLine button:hover{text-decoration:underline}
.rcDesk #rescue .rr-tools{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:12px;padding:0 clamp(18px,2.1vw,32px) 18px}
.rcDesk #rescue .rr-tools .rr-tabs{padding:0}
.rcDesk #rescue .rr-tools .rr-tabs button{font-size:13px;min-height:44px}
.rcDesk #rescue .rr-search{display:flex;align-items:center;gap:9px;min-height:44px;min-width:0;padding:0 12px;border:1px solid var(--line);border-radius:10px;background:var(--db-surface);color:var(--db-text-muted)}
.rcDesk #rescue .rr-search:focus-within{border-color:var(--heat)}
.rcDesk #rescue .rr-search input{min-width:0;width:100%;font:inherit;font-size:14px;color:var(--db-text-strong);background:none;border:0;outline:none}
.rcDesk #rescue .rr-search svg{flex:none}
.rcDesk #rescue .rr-search button{font-size:13px;color:var(--accent);min-height:42px}
.rcDesk #rescue .rr-row{font-size:14px}
.rcDesk #rescue .rr-row[aria-expanded=true],.rcDesk #rescue .rr-brief{box-shadow:inset 3px 0 var(--heat);background:linear-gradient(100deg,rgba(var(--db-brand-rgb),.095),rgba(var(--db-brand-rgb),.02))}
.rcDesk #rescue .rr-row strong{font-size:16px;letter-spacing:-.025em}
.rcDesk #rescue .rr-row small,.rcDesk #rescue .rr-foot small{font-size:12px}
.rcDesk #rescue .rr-brief{font-size:14px;align-items:center;gap:14px}
.rcDesk #rescue .rr-plan{flex:1 1 290px;color:var(--dim)}
.rcDesk #rescue .rr-plan b{display:block;color:var(--db-text-strong);margin-bottom:3px}
.rcDesk #rescue .rr-actions{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.rcDesk #rescue .rr-actions :is(a,button){display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:44px;border:1px solid var(--line);border-radius:10px;color:var(--db-text-strong);font-size:13px;font-weight:600;padding:0 15px;box-sizing:border-box;background:var(--db-surface)}
.rcDesk #rescue .rr-actions svg{color:var(--accent)}
.rcDesk #rescue .rr-actions a:hover{border-color:var(--accent)}
.rcDesk #rescue .rr-actions button{background:var(--heat);color:var(--db-on-brand);border-color:transparent}
.rcDesk #rescue .rr-actions button:focus-visible{outline-color:var(--db-text-strong);outline-offset:2px}
@media(max-width:680px){
.rcDesk #rescue .rr-tools>*{width:100%;box-sizing:border-box}
.rcDesk #rescue .rr-tools .rr-search input{font-size:16px}
.rcDesk #rescue .rr-actions{width:100%;display:grid;grid-template-columns:repeat(2,minmax(0,1fr))}
.rcDesk #rescue .rr-actions button,.rcDesk #rescue .rr-actions a:only-of-type{grid-column:1/-1}
.rcDesk #rescue .rr-row{grid-template-columns:minmax(0,1fr) minmax(0,38%) 14px}
.rcDesk #rescue .rr-actions :is(a,button){padding-inline:6px}
}
.rcDesk .ovCampaign{margin-bottom:17px}
.rcDesk .ovRanks{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(275px,100%),1fr));gap:20px 32px;margin:20px 0}
.rcDesk .ovRank{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px 14px;align-content:start;overflow-wrap:anywhere}
.rcDesk .ovRank strong{font-size:14px;line-height:1.4;font-weight:620}
.rcDesk .ovRank b{font-size:19px;letter-spacing:-.035em;font-variant-numeric:tabular-nums}
.rcDesk .ovRank:first-child b{color:var(--accent)}
.rcDesk .ovRank .ovTrack,.rcDesk .ovRank>small{grid-column:1/-1}
.rcDesk .ovRank .ovTrack{background:var(--edge);height:5px;border-radius:3px;overflow:hidden}
.rcDesk .ovTrack i{display:block;height:100%;background:linear-gradient(90deg,var(--db-brand),var(--accent))}
.rcDesk .ovCampaign .ovRank small{font-size:12px;margin-top:2px}
.rcDesk .ovCoverage{color:var(--dim);font-size:12px;line-height:1.5;border-top:1px solid var(--edge);padding-top:12px;gap:8px}
.rcDesk .rcPriority .ovFirst{display:block;width:100%;overflow-wrap:anywhere;padding:16px;margin:14px 0 8px;border-radius:13px;border:1px solid rgba(var(--db-brand-rgb),.28);background:linear-gradient(110deg,rgba(var(--db-brand-rgb),.11),transparent)}
.rcDesk .rcPriority .ovFirst:hover{border-color:var(--accent)}
.rcDesk .ovFirst .ovKicker{font-size:10px;font-weight:650;text-transform:uppercase;letter-spacing:.12em;color:var(--accent)}
.rcDesk .ovFirst strong{display:block;font-size:20px;letter-spacing:-.035em;line-height:1.25;margin:8px 0}
.rcDesk .rcPriority .ovFirst small{font-size:13px;line-height:1.45}
.rcDesk .ovFirst .ovReview{display:block;font-size:13px;font-weight:650;color:var(--accent);margin-top:12px}
.rcDesk .rcBox .rcCall.ovNext{padding:12px 0}
.rcDesk .rcPriority .ovNext small{font-size:12px}
@media(prefers-reduced-motion:no-preference){.rcDesk .ovTrack i{transition:width .35s ease}}
@media(max-width:600px){.rcDesk .ovCampaign .rcSelect{width:100%}.rcDesk .ovRank b{font-size:17px}}
.rcDesk .rcColumns{display:grid;grid-template-columns:1.46fr minmax(408px,1fr);gap:24px;margin:24px 0}
.rcDesk .rcChart{display:flex;flex-direction:column;justify-content:space-between}
.rcDesk .rcChart svg{width:100%;height:auto;margin:26px 0;overflow:visible}
.rcDesk .rcChart text{fill:var(--dim);font:12px var(--font-geist-mono),monospace}
.rcDesk .rcNote{margin:0;border-top:1px solid var(--edge);padding-top:20px}
.rcDesk .rcNote strong{margin-right:12px}
.rcDesk .rcPriority{background-image:radial-gradient(ellipse 75% 160px at 0 0,rgba(var(--db-brand-rgb),.08),transparent)}
.rcDesk .rcBox :is(.rcCall,.rcEntry){display:grid;align-items:center;gap:16px;border-top:1px solid var(--edge);padding:20px 0;width:100%;overflow-wrap:anywhere}
.rcDesk .rcCall{grid-template-columns:32px minmax(0,1fr) auto}
.rcDesk .rcCall span:first-child{display:grid;place-items:center;font:12px var(--font-geist-mono),monospace;border:1px solid var(--edge);border-radius:10px;height:32px;color:var(--dim)}
.rcDesk .rcCall:first-of-type span:first-child{color:var(--accent);background:rgba(var(--db-brand-rgb),.065)}
.rcDesk .rcCall span:last-child{text-align:right}
.rcDesk .rcBox b{font-weight:580}
.rcDesk .rcBox small{margin-top:4px}
.rcDesk .rcBox .rcPrimary{display:flex;align-items:center;justify-content:space-between;width:100%;padding:14px 20px;margin-top:12px;background:var(--db-brand);color:var(--db-on-brand);font-weight:650;border-radius:12px;overflow-wrap:anywhere}
.rcDesk .rcMetrics button:hover,.rcDesk .rcBox button:is(.rcCall,.rcEntry):hover{background-color:rgba(var(--db-ink),.04)}
.rcDesk .rcEntry{grid-template-columns:1.4fr 1fr 1fr .8fr .8fr 18px}
.rcDesk .rcBox .rcLegend{margin-top:12px;border:0;color:var(--dim)}
.rcDesk .rcBadge{width:fit-content;padding:5px 10px;background:rgba(var(--db-ink),.06);font-size:11px;border-radius:8px}
.rcDesk .rcBadge[data-stage=Paid]{color:var(--db-good-deep)}
.rcDesk .rcBadge[data-stage=Open]{color:var(--accent)}
.rcDesk .rcBox .rcEntry:last-child{padding-bottom:5px}
.rcDesk .iqFilters,.rcDesk .iqTools,.rcDesk .iqSummary{display:flex;align-items:center;gap:9px;flex-wrap:wrap}
.rcDesk .iqFilters{margin:0 0 16px}
.rcDesk .iqFilters button,.rcDesk .iqTools .mom-export,.rcDesk .iqSearch{display:flex;align-items:center;justify-content:center;gap:9px;border:1px solid var(--edge);background:var(--db-surface);color:var(--db-text-strong);border-radius:10px;min-height:44px;padding:0 14px;font:inherit;font-weight:550;font-size:13px;cursor:pointer;box-sizing:border-box}
.rcDesk .iqFilters button b{font-weight:550;color:var(--dim);font-variant-numeric:tabular-nums}
.rcDesk .iqFilters button[aria-pressed=true]{color:var(--accent);border-color:var(--accent);background:rgba(var(--db-brand-rgb),.09)}
.rcDesk .iqFilters button[aria-pressed=true] b{color:inherit}
.rcDesk .iqTools .iqSearch{flex:1 1 235px;min-width:0;justify-content:start;color:var(--dim);cursor:text}
.rcDesk .iqSearch input{flex:1;min-width:0;border:0;outline:none;background:none;color:var(--db-text-strong);font:inherit;font-size:14px;min-height:40px}
.rcDesk .iqTools .rcSelect{font-size:13px}
.rcDesk .iqTools .mom-export{margin:0}
.rcDesk .iqSummary{padding:12px 0;justify-content:space-between;font-size:13px;color:var(--dim)}
.rcDesk .iqSummary button{border:0;background:none;cursor:pointer;color:var(--accent);font:inherit;padding:6px}
.rcDesk .iqHead,.rcDesk .iqRow .iqRecord{display:grid;grid-template-columns:minmax(0,1.5fr) minmax(0,1fr) minmax(0,1.1fr) minmax(0,1.1fr) minmax(0,1fr) 20px;align-items:center;gap:20px;width:100%;padding:17px 22px;box-sizing:border-box;text-align:left;overflow-wrap:anywhere}
.rcDesk .iqHead{font-weight:600;color:var(--dim);font-size:11px;letter-spacing:.08em;text-transform:uppercase}
.rcDesk .iqRow{display:flex;align-items:center;border-top:1px solid var(--edge)}
.rcDesk .iqRow .iqRecord{border:0;font:inherit;font-size:14px;line-height:1.45;cursor:pointer;color:var(--db-text-strong);background:transparent;min-width:0}
.rcDesk .iqRow .iqRecord:hover,.rcDesk .iqRow.chosen{background:rgba(var(--db-brand-rgb),.055)}
.rcDesk .iqRow strong,.rcDesk .iqValue{font-weight:600}
.rcDesk .iqRecord small{display:block;margin-top:3px;font-size:12px;line-height:1.45;color:var(--dim)}
.rcDesk .iqIntent i{display:inline-block;width:7px;height:7px;margin-right:6px;border-radius:50%;vertical-align:2px}
.rcDesk .iqTrack{display:block;height:4px;background:var(--edge);border-radius:3px;overflow:hidden;margin-top:7px;max-width:128px}
.rcDesk .iqTrack span{display:block;height:100%;background:var(--db-brand)}
.rcDesk .iqRecord svg{color:var(--accent)}
.rcDesk .iqRow .row-check{display:grid;place-items:center;flex:0 0 44px;margin:0;height:44px}
.rcDesk .iqHead.has-check{padding-left:66px}
.rcDesk .iqSearch:focus-within,.rcDesk :is(.iqFilters button,.iqRow .iqRecord,.iqSummary button):focus-visible{outline:2px solid var(--accent);outline-offset:-2px}
@media(max-width:900px){
.rcDesk .iqHead{display:none}
.rcDesk .iqRow .iqRecord{grid-template-columns:minmax(0,1.25fr) minmax(0,1fr);gap:14px 12px;padding:18px 16px}
.rcDesk .iqState{text-align:right}
.rcDesk .iqRecord .iqSource{text-align:right}
.rcDesk .iqValue{color:var(--accent)}
.rcDesk .iqRecord svg{justify-self:end}
.rcDesk .iqRow .row-check{align-self:flex-start;margin-top:4px}
.rcDesk .iqRow .row-check+.iqRecord{padding-left:0}
}
@media(max-width:600px){
.rcDesk .iqFilters{display:grid;grid-template-columns:repeat(12,minmax(0,1fr));gap:6px}
.rcDesk .iqFilters button{padding:5px 1px;gap:2px;flex-direction:column;font-size:12px}
.rcDesk .iqFilters button:nth-child(n+5){grid-column:span 4}.rcDesk .iqFilters button{grid-column:span 3}
.rcDesk .iqTools .iqSearch{flex-basis:100%}
.rcDesk .iqSearch input{font-size:16px}
.rcDesk .iqTools :is(.rcSelect,.mom-export){flex:1;min-width:0;width:auto;font-size:12px}
.rcDesk .iqTools .mom-export{padding:0 6px}
.rcDesk .iqRow .iqRecord{font-size:13px}
}
.rcDesk .rcTools{margin:0 0 22px}
.rcDesk .rcTools .controls{margin:0;flex:1}
.rcDesk .rcTools .filters{display:none}
.rcDesk .rcPanel .table-row{padding-block:20px}
.rcDesk .rcPanel .table-body{max-height:none;overflow:visible}
.rcDesk .rcPanel .stats-grid{gap:18px}
.rcDesk .rcPanel .stat-card{padding:22px}
.rcDesk .rcPanel .mom-band{margin-top:22px}
.rcDesk :focus-visible{outline:2px solid var(--db-brand);outline-offset:-2px}
@media(max-width:1070px){
.rcDesk .rcColumns{grid-template-columns:1fr 1fr;gap:18px}
.rcDesk .rcNav{min-width:min(470px,100%)}
.rcDesk .rcNav button{font-size:11px}
.rcDesk .rcChart text{font-size:12px}
.rcDesk .rcCall{grid-template-columns:1fr auto}
.rcDesk .rcCall span:first-child{display:none}
.rcDesk .rcMetrics button{padding:20px}
}
@media(max-width:920px){
.rcDesk .rcColumns{grid-template-columns:1fr}
.rcDesk .rcPriority{order:-1}
.rcDesk .rcMetrics{grid-template-columns:repeat(2,minmax(0,1fr))}
.rcDesk .rcMetrics button:nth-child(3){border-left:0}
.rcDesk .rcMetrics button:nth-child(n+3){border-top:1px solid var(--edge)}
.rcDesk .rcContext{gap:4px}
.rcDesk .rcNav{width:100%;order:2}
.rcDesk .client-bar{width:100%;justify-content:space-between}
.rcDesk .cs-menu{right:auto;left:0}
.rcDesk .rcDates{width:100%;justify-content:space-between}
.rcDesk .rcHeading{margin:26px 0 20px}
.rcDesk .rcBox .rcLegend,.rcDesk .rcEntry span:is(:nth-child(2),:nth-child(4)){display:none}
.rcDesk .rcEntry{grid-template-columns:1fr auto 14px}
.rcDesk .rcEntry span:first-child{grid-row:1/3}
.rcDesk .rcEntry span:nth-child(3){grid-row:1;grid-column:2;justify-self:end}
.rcDesk .rcEntry span:nth-child(5){grid-row:2;grid-column:2;text-align:right;font-size:11px}
.rcDesk .rcEntry span:last-child{grid-row:1/3;grid-column:3}
.rcDesk .rcBox .rcEntry{gap:6px 10px}
.rcDesk .rcRecent .rcLine{margin-bottom:16px}
}
@media(max-width:560px){
.dashboard.rcDesk{padding:14px 4% 42px}
.rcDesk .rcNav{display:flex;flex-wrap:nowrap;gap:4px;min-width:0}
.rcDesk .rcNav button{font-size:clamp(11px,2.4375vw,11px);padding:19px 0}
.rcDesk .rcNav:after{display:none}
.rcDesk .rcNav button[aria-current]{box-shadow:inset 0 -2px var(--db-brand)}
.rcDesk .rcDates,.rcDesk .rcLine{gap:8px}
.rcDesk .rcDates .mom-period,.rcDesk .rcSelect{padding-left:11px;padding-right:30px;background-position:right 8px center;font-size:11px}
.rcDesk .rcDates .mom-range{font-size:11px}
.rcDesk .rcMetrics button{padding:18px 14px}
.rcDesk .rcMetrics button span{font-size:11px;gap:6px}
.rcDesk .rcMetrics b{font-size:clamp(16.5px,5.175vw,23.25px)}
.rcDesk .rcBox{padding:18px}
.rcDesk .rcBox h2{font-size:13.5px}
.rcDesk .rcBox button{font-size:11px}
.rcDesk .rcBox .rcLine button{font-size:11px}
.rcDesk .rcBox small,.rcDesk .rcMetrics small{font-size:11px}
.rcDesk .rcColumns{margin:17px 0;gap:17px}
.rcDesk .rcBox .rcCall{gap:10px}
.rcDesk .rcChart text{font-size:13.5px}
.rcDesk .rcTick{display:none}
.rcDesk .rcTools .controls{flex-basis:100%}
.rcDesk .rcTools .search-box{width:100%}
}
@media(max-width:380px){.rcDesk .rcMetrics svg{display:none}.rcDesk .cs-btn{min-width:0;width:65vw}.rcDesk .rcBox .rcLine{flex-wrap:wrap}}
@media(prefers-reduced-motion:reduce){.rcDesk .rcNav:after{transition:none}}
@media(prefers-reduced-motion:reduce){.rcDesk .rcPanel .table-row{animation:none}}
.rcDesk .rcContext{position:sticky;top:0;z-index:35;background:var(--db-bg);padding-top:6px}
.rcDesk .rcContext{row-gap:0}
.rcDesk .rcTracking{position:relative;display:flex;justify-content:flex-end;flex:1 0 100%;border-top:1px solid var(--edge);--beat:var(--dim)}
.rcDesk :is(.rcTracking,.hbLegend li)[data-tone=live]{--beat:var(--db-good)}
.rcDesk :is(.rcTracking,.hbLegend li)[data-tone=recent]{--beat:var(--accent)}
.rcDesk :is(.rcTracking,.hbLegend li)[data-tone=error]{--beat:var(--db-danger)}
.rcDesk .rcTracking .hbTrigger{display:flex;align-items:center;gap:9px;min-height:44px;cursor:pointer;color:var(--dim);background:none;border:0;padding:5px 3px;font-size:12px;font-weight:550}
.rcDesk .hbTrigger strong{font-weight:600;color:var(--db-text-strong)}
.rcDesk .hbTrigger:focus-visible{outline:2px solid var(--accent);outline-offset:-2px}
.rcDesk .hbIcon{color:var(--beat);flex:none;overflow:visible;transform-origin:center}
.rcDesk .hbTrigger[aria-expanded=true] .hbCue{transform:rotate(180deg)}
.rcDesk .hbTrigger:hover .hbCue{color:var(--accent)}
.rcDesk #hbDetails{box-sizing:border-box;position:absolute;right:0;top:100%;width:min(340px,100%);padding:18px 20px;background:var(--db-surface);border:1px solid var(--edge);border-radius:14px;box-shadow:0 12px 36px rgba(var(--db-ink),.15);color:var(--db-text-strong);font-size:13px;line-height:1.5;overflow-wrap:anywhere;max-height:50vh;overflow:auto}
.rcDesk .hbLegend{border-top:1px solid var(--edge);margin-top:14px;padding-top:12px}
.rcDesk .hbLegend h3{font:inherit;font-weight:650;margin:0 0 8px}
.rcDesk .hbLegend ul{list-style:none;display:grid;gap:7px;margin:0;padding:0}
.rcDesk .hbLegend li{display:grid;grid-template-columns:14px 48px 1fr;gap:7px;align-items:baseline;font-size:12px;line-height:1.45;--beat:var(--dim)}
.rcDesk .hbLegend svg{align-self:start;margin-top:2px;color:var(--beat)}
.rcDesk .hbLegend strong{font-weight:600}
.rcDesk .hbLegend span{color:var(--dim)}
.rcDesk #hbDetails b{font-size:15px}
.rcDesk #hbDetails dl{margin:12px 0}
.rcDesk #hbDetails dl div{display:flex;justify-content:space-between;gap:10px;border-bottom:1px solid var(--edge);padding:8px 0}
.rcDesk #hbDetails dt{color:var(--dim);flex:none}
.rcDesk #hbDetails dd{margin:0;text-align:right;font-weight:550}
.rcDesk #hbDetails p{margin:0;color:var(--dim)}
@media(max-width:800px){.rcDesk .rcTracking{justify-content:center;margin-top:5px}.rcDesk #hbDetails{inset-inline:0;margin:auto}}
@media(max-width:375px){.rcDesk .rcTracking .hbTrigger{gap:6px;font-size:11px}}
@media(prefers-reduced-motion:no-preference){
 .rcDesk [data-tone=live] .hbIcon{animation:rcDoubleBeat 1.16s infinite}
 .rcDesk [data-tone=recent] .hbIcon{animation:rcDoubleBeat 1.85s infinite}
 .rcDesk [data-tone=error] .hbIcon{animation:rcAlertBeat 2.4s ease-in-out infinite}
}
@keyframes rcDoubleBeat{0%,30%,100%{transform:scale(1)}8%{transform:scale(1.16)}14%{transform:scale(.97)}21%{transform:scale(1.09)}}
@keyframes rcAlertBeat{50%{opacity:.62}}
.rcDesk .rcPanel #proof{scroll-margin-block-start:100vh!important;width:100%;max-width:none;font-size:12px}
.rcDesk .rcPanel #proof .amount{font-size:clamp(27px,3vw,43.5px)}
.rcDesk #proof .stages b{font-size:19.5px}
.rcDesk #proof .entry span{font-size:12px}
.rcDesk #proof h3{font-size:18px}
.rcDesk #proof :is(button,p,label,time,small,.context,.overview strong),.rcDesk #rescue :is(.rr-tabs button,.rr-brief,.rr-foot,.rr-act){font-size:11px}
.rcDesk #rescue .rr-count{font-size:clamp(18px,1.8vw,27px)}
.rcDesk #rescue .rr-title{font-size:14.25px}
.rcDesk .rcPanel,.rcDesk .rcHeading,.rcDesk .rcContext{font-size:12px}
.rcDesk .rcContext .cs-selected-name,.rcDesk .rcPanel :is(.lead-name,.stat-label,.filter-btn,.export-btn,.table-row,.table-header,.lead-email,.table-row button){font-size:11px}
.rcDesk .rcBox .rcLegend,.rcDesk .rcHeading small{font-size:10px}
.rcDesk .axHint{margin:14px 0;color:var(--dim);font-size:11px}
.rcDesk .axRates{background-image:radial-gradient(ellipse at 100% 0,rgba(var(--db-brand-rgb),.09),transparent 68%);display:flex;flex-direction:column}
.rcDesk .axRate{margin:10px 0 18px}
.rcDesk .axReport .arSources{margin:18px 0;overflow-wrap:anywhere}
.rcDesk .arControls{display:flex;gap:8px;flex-wrap:wrap}
.rcDesk .arControls .rcSelect{font-size:13px;min-height:44px;cursor:pointer}
.rcDesk .arFocus{display:flex;gap:18px;align-items:center;border-radius:12px;background:linear-gradient(105deg,rgba(var(--db-brand-rgb),.13),rgba(var(--db-brand-rgb),.025));padding:18px 20px;margin:18px 0 12px;border:1px solid rgba(var(--db-brand-rgb),.19);font-size:15px}
.rcDesk .arFocus strong{color:var(--accent);font-size:clamp(26px,3vw,39px);letter-spacing:-.055em;line-height:1.15;flex-shrink:0;max-width:55%}
.rcDesk .axReport .arFocus small,.rcDesk .axReport .arSources p{font-size:13px;line-height:1.55;color:var(--dim);margin-bottom:0}
.rcDesk .axReport .arGrid{display:grid;grid-template-columns:minmax(140px,2.1fr) repeat(5,minmax(0,1fr)) minmax(0,1.4fr) 16px;align-items:center;gap:12px;font-variant-numeric:tabular-nums;text-align:right;padding:17px 8px;width:100%;overflow-wrap:anywhere}
.rcDesk .axReport .arGrid>:first-child{text-align:left}
.rcDesk .axReport .arLabels{color:var(--dim);font-size:12px;padding-block:10px}
.rcDesk .arGroup{border-top:1px solid var(--edge)}
.rcDesk .axReport .arRow{font-size:14px;font-weight:500}
.rcDesk .arRow .arName{font-weight:620}
.rcDesk .arRow .arName i,.rcDesk .arName u{display:block;background:var(--edge);height:4px;border-radius:4px;margin-top:9px;overflow:hidden}
.rcDesk .arName u{margin:0;background:linear-gradient(90deg,var(--db-brand),var(--accent))}
.rcDesk .arActive{color:var(--accent);font-weight:650}
.rcDesk .arRow svg{color:var(--dim)}
.rcDesk .arRow[aria-expanded=true] svg{transform:rotate(180deg);color:var(--accent)}
.rcDesk .arRow:hover,.rcDesk .arRow[aria-expanded=true],.rcDesk .arItems .axLead:hover{background:rgba(var(--db-brand-rgb),.055)}
.rcDesk .axReport .arRow small{display:none}
.rcDesk .arItems{max-height:320px;overflow:auto}
.rcDesk .axReport .arItems .axLead{display:flex;justify-content:space-between;gap:10px;align-items:center;padding:13px 15px;font-size:13px;min-height:44px;width:100%;overflow-wrap:anywhere;background:rgba(var(--db-ink),.025);border-top:1px solid var(--edge)}
.rcDesk .arItems .axLead span:last-child{color:var(--accent);max-width:50%;text-align:right}
.rcDesk .arQueue{border-top:1px solid var(--edge);margin-top:18px;padding:10px 0}
.rcDesk .arQueue div{display:flex;justify-content:space-between;gap:10px;font-size:13px;line-height:2;color:var(--dim)}
.rcDesk .arQueue b{color:var(--db-text-strong)}
.rcDesk .axReport :is(button,select):focus-visible{outline:2px solid var(--accent);outline-offset:-2px}
@media(prefers-reduced-motion:no-preference){
.rcDesk .arRow svg,.rcDesk .arName u{transition:transform .25s ease,width .35s ease}
.rcDesk .arItems{animation:arOpen .24s ease-out}
@keyframes arOpen{from{transform:translateY(-5px);opacity:.3}to{transform:none;opacity:1}}
}
@media(max-width:900px){
.rcDesk .axReport .arLabels{display:none}
.rcDesk .axReport .arRow{position:relative;grid-template-columns:repeat(3,minmax(0,1fr));text-align:left;padding:18px 3px;gap:12px 8px}
.rcDesk .arRow .arName{grid-column:1/-1;padding-right:30px;font-size:16px}
.rcDesk .arRow svg{position:absolute;top:22px;right:4px}
.rcDesk .axReport .arRow small{display:block;margin:0 0 2px;font-size:11px;color:var(--dim);font-weight:450}
}
@media(max-width:600px){
.rcDesk .arControls{width:100%;display:grid;grid-template-columns:repeat(2,minmax(0,1fr))}
.rcDesk .arControls .rcSelect{min-width:0;width:100%;padding-left:8px;font-size:12px}
.rcDesk .arFocus{flex-direction:column;align-items:flex-start;padding:15px;gap:5px}
.rcDesk .arFocus strong{max-width:100%}
.rcDesk .axReport .arSources{padding:15px}
}
.rcDesk .axRate div,.rcDesk .axLead,.rcDesk .axNext{display:flex;align-items:center;justify-content:space-between;gap:10px}
.rcDesk .axRate small{display:inline-block;margin-left:10px;min-width:38px;text-align:right}
.rcDesk .ax i,.rcDesk .ax u{display:block;height:6px;border-radius:6px}
.rcDesk .ax i{background:rgba(var(--db-ink),.08);margin-top:10px}
.rcDesk .ax u,.rcDesk .axHours i{background:linear-gradient(95deg,var(--db-brand),var(--db-brand-light))}
.rcDesk .rcBox .axNext{color:var(--accent);border-top:1px solid var(--edge);margin-top:auto;padding:16px 0 0;width:100%;font-weight:600}
.rcDesk .axNext span{font-size:19px}
.rcDesk .ax .axRow{display:grid;grid-template-columns:minmax(0,2fr) repeat(3,minmax(0,1fr)) minmax(0,1.4fr) 14px;align-items:center;gap:14px;width:100%;text-align:right;padding:20px 0;border-top:1px solid var(--edge);overflow-wrap:anywhere;font-size:12px;font-variant-numeric:tabular-nums}
.rcDesk .axRow span:first-child{text-align:left;font-weight:550}
.rcDesk .ax .axLabels{font-size:11px;color:var(--dim);padding:10px 0}
.rcDesk .axDrop{display:grid;grid-template-rows:1fr;visibility:visible;transition:grid-template-rows .32s,visibility .32s}
.rcDesk .axDrop[aria-hidden=true]{grid-template-rows:0fr;visibility:hidden}
.rcDesk .axDrop>div{overflow:hidden}
.rcDesk .axDrop .axLead{width:100%;padding:13px 16px;background:rgba(var(--db-ink),.035);overflow-wrap:anywhere}
.rcDesk .axLead span:last-child{flex:none;color:var(--dim)}
.rcDesk .rcBox .axHours{width:100%;display:flex;height:100px;gap:1%;margin:10px 0 45px}
.rcDesk .axHours span{flex:1;position:relative;display:flex;align-items:end}
.rcDesk .axHours i{display:block;width:100%;border-radius:4px 4px 0 0}
.rcDesk .axHours small{position:absolute;top:108%;white-space:nowrap}
.rcDesk .axActions{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:16px 24px}
.rcDesk .axActions button{padding:16px 0 4px;border-top:1px solid var(--edge);color:var(--dim)}
.rcDesk .axActions b{display:block;font-size:17px;margin-top:6px;font-weight:550;color:var(--db-text-strong);overflow-wrap:anywhere}
@media(max-width:720px){
.rcDesk .axActions{grid-template-columns:repeat(2,minmax(0,1fr))}
.rcDesk .ax .axRow{grid-template-columns:minmax(0,1.4fr) .85fr .55fr 1fr 10px;gap:5px;font-size:11px}
.rcDesk .ax .axRow>:nth-child(3){display:none}
.rcDesk .ax .axLabels{font-size:10px}
.rcDesk .axSources{padding:18px 13px}
.rcDesk .rcContext{padding-top:10px}
}
.rcDesk .rcBox.rcEmpty{display:flex;align-items:center;gap:16px;padding:22px 24px;background-image:linear-gradient(105deg,rgba(var(--db-brand-rgb),.055),transparent 45%)}
.rcDesk .rcEmpty svg{color:var(--accent);flex:none}
.rcDesk .rcEmpty p{margin:5px 0 0;font-size:12px}
.rcDesk .rcEmpty button,.rcDesk .rcLiveLink{border:1px solid var(--edge);padding:10px 15px;border-radius:9px;color:var(--accent);font-weight:550;cursor:pointer;background:var(--db-bg);font-size:12px}
.rcDesk .rcEmpty button{margin-left:auto;white-space:nowrap}
.rcDesk .rcLiveLink{margin-top:14px;color:var(--dim);border:none;background:none;padding:8px 0}
.rcDesk .rcLiveLink b{color:var(--db-text-strong);margin:0 7px}
.rcDesk .rcEmpty button:hover,.rcDesk .rcLiveLink:hover{color:var(--db-text-strong);border-color:var(--accent)}
@media(min-width:921px){
.dashboard.rcDesk{padding-top:12px}
.rcDesk .rcContext{margin-top:5px;padding-top:0}
.rcDesk .rcNav button{padding-block:17px}
.rcDesk .cs-btn{min-height:36px}
.rcDesk .rcHeading{margin:20px 0 17px}
.rcDesk .rcHeading small{margin-bottom:4px}
.rcDesk .rcHeading h1{font-size:28px}
.rcDesk .rcDates .mom-period,.rcDesk .rcSelect{min-height:34px;padding-block:7px}
.rcDesk :is(.rcBox,.rcMetrics,#proof,#rescue){border-radius:14px}
.rcDesk .rcMetrics button{gap:3px;padding:14px 21px}
.rcDesk .rcMetrics b{font-size:24px;margin-top:2px}
.rcDesk .rcMetrics button span svg{width:15px;height:15px}
.rcDesk .rcBox{padding:18px 21px}
.rcDesk .rcBox h2{font-size:15px}
.rcDesk .rcBox p{margin:6px 0 12px}
.rcDesk .rcBox.rcEmpty p{margin-bottom:0}
.rcDesk .rcColumns{gap:16px;margin:15px 0}
.rcDesk .axHint{margin:8px 0}
.rcDesk .axRate{margin:5px 0 10px}
.rcDesk .ax i{margin-top:6px;height:4px}
.rcDesk .ax u{height:4px}
.rcDesk .rcBox .axNext{padding-top:9px}
.rcDesk .rcChart svg{max-height:222px;margin:10px auto}
.rcDesk .rcChart text{font-size:13px}
.rcDesk .rcNote{padding-top:11px}
.rcDesk .ax .axRow{padding:12px 0}
.rcDesk .ax .axLabels{padding:8px 0}
.rcDesk .axBehavior{margin-top:16px}
.rcDesk .axActions{gap:8px 18px}
.rcDesk .axActions button{padding:10px 0 2px}
.rcDesk .rcBox :is(.rcCall,.rcEntry){padding:11px 0}
.rcDesk .rcBox .rcPrimary{padding:10px 14px;margin-top:6px}
.rcDesk .rcPanel .table-row,.rcDesk #rescue .rr-row{padding-block:14px}
}
@media(max-width:600px){
.rcDesk .rcBox.rcEmpty{display:grid;grid-template-columns:22px 1fr;align-items:start;gap:12px;padding:18px}
.rcDesk .rcEmpty button{grid-column:2;margin-left:0;min-height:44px}
}
.rcDesk .td{margin-top:18px;background:var(--db-surface);border:1px solid var(--edge);border-radius:15px;overflow:hidden;color:var(--db-text-strong);font:12px/1.55 var(--font-geist-sans),sans-serif;overflow-wrap:anywhere}
.td button,.td a,.td summary{cursor:pointer;font:inherit;font-weight:550;color:inherit;background:none;border:0;text-decoration:none}
.td .tdTop{display:grid;grid-template-columns:auto 1fr auto auto;align-items:center;gap:13px;padding:16px 21px;text-align:left;width:100%;font-size:15px;letter-spacing:-.025em}
.tdTop svg:first-child,.td .tdPane b,.td .tdPane a,.td .tdIssue strong,.td .tdPane summary{color:var(--accent)}
.tdTop svg:last-child{transition:transform .3s;color:var(--dim)}
.tdTop[aria-expanded=true] svg:last-child{transform:rotate(180deg)}
.td .tdState{font-size:11px;letter-spacing:0;display:flex;align-items:center;gap:7px;color:var(--dim)}
.tdState:before{content:"";background:currentColor;width:6px;height:6px;border-radius:100%}
.td [data-state=healthy]{color:var(--db-good-deep)}
.td [data-state=broken]{color:var(--db-danger)}
.td [data-state=at_risk]{color:var(--accent)}
.tdDrop{display:grid;grid-template-rows:1fr;visibility:visible;transition:grid-template-rows .34s ease,visibility .34s}
.tdDrop[aria-hidden=true]{grid-template-rows:0fr;visibility:hidden}
.tdDrop>div{min-height:0;overflow:hidden;display:grid;grid-template-columns:188px minmax(0,1fr)}
.tdMenu,.tdPane{border-top:1px solid var(--edge)}
.tdMenu{display:flex;flex-direction:column;gap:4px;background:rgba(var(--db-ink),.018);padding:14px;border-right:1px solid var(--edge)}
.td .tdMenu button{padding:10px 13px;border-radius:8px;text-align:left;color:var(--dim)}
.td .tdMenu button[aria-pressed=true],.tdScope button[aria-pressed=true]{background:rgba(var(--db-brand-rgb),.105);color:var(--accent);box-shadow:inset 2px 0 var(--db-brand)}
.tdPane{padding:19px 25px;min-width:0;animation:tdEnter .24s ease}
@keyframes tdEnter{from{opacity:.2;transform:translateX(8px)}}
.tdHead,.tdScope{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.tdHead{justify-content:space-between;margin-bottom:10px}
.rcDesk .td h3{font-size:15px;letter-spacing:-.025em;line-height:1.35;font-weight:600;margin:0;color:inherit}
.td p,.td small{font:inherit;color:var(--dim);display:block;margin:6px 0}
.td small{font-size:11px}
.td .tdHead button,.td .cs-key-btn{padding:7px 12px;border:1px solid var(--edge);border-radius:8px}
.td .tdHead button:disabled{cursor:wait;opacity:.6}
.td .tdScope button{text-transform:capitalize;font-size:11px}
.td button:hover,.td a:hover,.td summary:hover{color:var(--accent)}
.tdNumbers{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));border-block:1px solid var(--edge);margin:15px 0;gap:18px;padding:14px 0}
.tdNumbers>div{color:var(--dim);font-size:11px}
.rcDesk .tdNumbers b{display:block;font-size:20px;font-weight:600;line-height:1.25;margin-top:6px;letter-spacing:-.035em;color:var(--db-text-strong)}
.tdNumbers i,.tdNumbers u{display:block;background:var(--edge);border-radius:8px;height:4px;margin-top:10px}
.tdNumbers u{background:linear-gradient(90deg,var(--db-brand),var(--db-brand-light))}
.tdIssue{padding:9px 0;display:flex;gap:12px;align-items:baseline}
.tdIssue strong{font-size:11px;font-weight:550;flex:none}
.tdIssue+.tdIssue,.td details{border-top:1px solid var(--edge)}
.td details{margin-top:10px;padding-top:10px}
.td summary{width:fit-content}
.td .cs-key{display:flex;flex-wrap:wrap;max-width:100%;margin:10px 0 0;gap:8px}
.td .cs-key-value{white-space:normal;overflow-wrap:anywhere}
.td table{width:100%;border-collapse:collapse;font:inherit;font-variant-numeric:tabular-nums}
.td :is(td,th){text-align:right;padding:10px 4px;border-bottom:1px solid var(--edge)}
.td :is(td,th):first-child{text-align:left;width:38%;overflow-wrap:anywhere}
.td th{font-weight:500;color:var(--dim);font-size:11px}
.tdGuide{margin-top:15px;padding:12px 16px;border-left:2px solid var(--accent);background:rgba(var(--db-brand-rgb),.05)}
@supports(interpolate-size:allow-keywords){.td details::details-content{interpolate-size:allow-keywords;transition:height .28s,content-visibility .28s allow-discrete;height:0;overflow:clip}.td details[open]::details-content{height:auto}}
@media(max-width:820px){
.tdDrop>div{grid-template-columns:minmax(0,1fr)}
.td .tdTop{padding:15px;grid-template-columns:auto 1fr auto;gap:4px 10px}
.tdTop svg:last-child{grid-column:3;grid-row:1/3}
.tdState{grid-column:2}
.tdMenu{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));padding:8px;border-right:0}
.td .tdMenu button{padding:6px 2px;text-align:center;font-size:11px;min-height:40px}
.tdPane{padding:16px}
.tdNumbers{gap:10px}
.rcDesk .tdNumbers b{font-size:16px}
.tdIssue{display:block}
.tdIssue strong{display:block;margin-bottom:4px}
.td .tdHead button,.td summary{padding-block:10px}
.td table{table-layout:fixed;font-size:11px}
.td :is(td,th){padding:9px 2px}
.td th{font-size:10px}
}
@media(prefers-reduced-motion:reduce){.tdDrop,.tdTop svg,.tdPane,.td details::details-content{transition:none!important;animation:none}}
.td .tdMenu button{display:flex;align-items:center;gap:9px}
.td .tdMenu button svg{flex:none}
.td summary{display:flex;align-items:center;gap:8px;list-style:none}
.td summary::-webkit-details-marker{display:none}
.td summary:before{content:"";width:6px;height:6px;border:solid currentColor;border-width:0 1.5px 1.5px 0;transform:rotate(-45deg);transition:transform .24s}
.td details[open] summary:before{transform:rotate(45deg)}
@media(max-width:820px){.td .tdMenu button{justify-content:center}.td .tdMenu button svg{display:none}}

.rcDesk .ovGuide{display:flex;flex-direction:column;height:100%}
.rcDesk .ovSteps{flex:1;display:grid;gap:0}
.rcDesk .ovSteps>div,.rcDesk .ovInbox{display:flex;align-items:center;gap:14px;border-top:1px solid var(--edge);padding:11px 0}
.rcDesk .ovSteps b{display:grid;place-items:center;flex:none;width:30px;height:30px;background:rgba(var(--db-brand-rgb),.075);border:1px solid rgba(var(--db-brand-rgb),.18);color:var(--accent);font-size:11px;border-radius:9px}
.rcDesk .ovSteps span{font-size:12px;font-weight:600}
.rcDesk .ovSteps small,.rcDesk .ovInbox small{margin-top:2px;font-weight:400}
.rcDesk .ovGuide a.rcPrimary{font-size:12px;text-decoration:none;line-height:1.5}
.rcDesk .ovGuide .rcPrimary:hover{filter:brightness(1.08)}
.rcDesk .ovInbox{padding:16px 0 4px;margin-top:14px}
.rcDesk .ovInbox svg{color:var(--accent);flex:none}
.rcDesk .ovInbox :is(a,button){margin-left:auto;color:var(--accent);font-weight:550;text-decoration:none;font-size:12px}
.rcDesk .ovInbox :is(a,button):hover{text-decoration:underline}
.rcDesk .ovZero g>path{stroke:var(--edge)}
@media(prefers-reduced-motion:no-preference){.rcDesk .ovZero>path[stroke]{stroke-dasharray:530;animation:ovDraw .85s ease-out both}@keyframes ovDraw{from{stroke-dashoffset:530}to{stroke-dashoffset:0}}}
@media(max-width:640px){.rcDesk .ovInbox{display:grid;grid-template-columns:26px 1fr}.rcDesk .ovInbox :is(a,button){grid-column:2;margin-left:0}.rcDesk .ovGuide .rcPrimary{min-height:44px}}
`
