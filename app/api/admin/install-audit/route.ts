import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin as supabase } from '@/lib/supabase-admin'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'
export const maxDuration = 60

/**
 * INSTALL AUDIT
 *
 * Answers one question across the whole book: which installs are silently
 * capturing nothing, and why.
 *
 * It exists because a flagship reference account was dead for an unknown
 * length of time and nobody found out. The tracker was gated behind an
 * advertising-consent cookie on a banner nobody accepts, so track.js never
 * loaded. Everything looked healthy: the snippet was in the page source, the
 * account reported visitors, and no error was raised anywhere.
 *
 * Every check here is something that produces exactly that symptom.
 *
 * Internal only. Auth is the cron secret, so this can be curled by hand now
 * and scheduled later without changing anything.
 *
 *   curl -H "Authorization: Bearer $CRON_SECRET" \
 *        https://www.userecapture.com/api/admin/install-audit
 *
 * Add ?format=text for a table you can read in a terminal.
 */

const UA = 'ReCapture Install Audit/1.0 (+https://www.userecapture.com)'
const WINDOW_DAYS = 30
const FETCH_TIMEOUT_MS = 8000
const CONCURRENCY = 6

type Severity = 'broken' | 'at_risk' | 'healthy' | 'unknown'

interface Finding {
  code: string
  severity: Severity
  // Plain words. This gets read by a person deciding who to call.
  says: string
}

interface Row {
  client_id: string
  name: string
  site: string | null
  severity: Severity
  headline: string
  findings: Finding[]
  visitors_30d: number
  leads_30d: number
  real_leads_30d: number
}

const SEV_ORDER: Record<Severity, number> = { broken: 0, at_risk: 1, unknown: 2, healthy: 3 }

function hostnameOf(raw: string | null | undefined): string {
  if (!raw) return ''
  const s = String(raw).trim()
  if (!s) return ''
  try {
    return new URL(s.startsWith('http') ? s : 'https://' + s).hostname.toLowerCase()
  } catch {
    return ''
  }
}

async function fetchPage(url: string): Promise<{ ok: boolean; html: string; status: number; finalUrl: string; error?: string }> {
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), FETCH_TIMEOUT_MS)
  try {
    const res = await fetch(url, {
      headers: { 'User-Agent': UA, Accept: 'text/html,*/*' },
      redirect: 'follow',
      signal: ctrl.signal,
      cache: 'no-store',
    })
    const html = await res.text()
    return { ok: res.ok, html, status: res.status, finalUrl: res.url || url }
  } catch (e) {
    return { ok: false, html: '', status: 0, finalUrl: url, error: e instanceof Error ? e.message : String(e) }
  } finally {
    clearTimeout(timer)
  }
}

/** Pages most likely to hold the lead form, so "installed on the homepage only" is caught. */
function candidateFormPages(html: string, origin: string): string[] {
  const wanted = /(get[-_]?started|contact|book|schedule|appointment|consult|request|quote|inquir|enquir|apply|patients?)/i
  const out: string[] = []
  const seen = new Set<string>()
  const re = /href=["']([^"'#?]+)["']/gi
  let m: RegExpExecArray | null
  while ((m = re.exec(html)) !== null) {
    const href = m[1]
    if (!wanted.test(href)) continue
    let abs: string
    try {
      abs = new URL(href, origin).toString()
    } catch {
      continue
    }
    if (!abs.startsWith(origin)) continue   // same site only
    if (seen.has(abs)) continue
    seen.add(abs)
    out.push(abs)
    if (out.length >= 2) break
  }
  return out
}

interface PageVerdict {
  url: string
  reachable: boolean
  mentionsTracker: boolean
  directScriptTag: boolean
  nonWww: boolean
  keyFound: string | null
  hasForm: boolean
  consentPlatform: string | null
}

function inspect(url: string, html: string, reachable: boolean): PageVerdict {
  // A plain <script src="...track.js..."> is an install that runs on page load.
  const directScriptTag = /<script[^>]+src=["'][^"']*\/track\.js[^"']*["']/i.test(html)
  // track.js named anywhere, including inside a JS string a loader builds.
  const mentionsTracker = /track\.js/i.test(html) && /userecapture/i.test(html)
  const keyMatch = html.match(/track\.js\?key=([A-Za-z0-9_\-]+)/i)
  const nonWww = /["']https?:\/\/userecapture\.com\/track\.js/i.test(html)

  let consentPlatform: string | null = null
  if (/cookieyes|getCkyConsent|cky-consent/i.test(html)) consentPlatform = 'CookieYes'
  else if (/cookiebot|Cookiebot/i.test(html)) consentPlatform = 'Cookiebot'
  else if (/onetrust|OptanonConsent/i.test(html)) consentPlatform = 'OneTrust'

  return {
    url,
    reachable,
    mentionsTracker,
    directScriptTag,
    nonWww,
    keyFound: keyMatch ? keyMatch[1] : null,
    hasForm: /<form/i.test(html) || /<input[^>]+type=["']?email/i.test(html),
    consentPlatform,
  }
}

async function auditClient(c: Record<string, any>, since: string): Promise<Row> {
  const findings: Finding[] = []
  const name = String(c.company_name || c.name || c.email || c.id)

  // counts first: they are the ground truth regardless of what the HTML says
  const [{ count: visitors }, { count: leadsAll }, { count: leadsReal }] = await Promise.all([
    supabase.from('visitors').select('id', { count: 'exact', head: true })
      .eq('client_id', c.id).gte('created_at', since),
    supabase.from('leads').select('id', { count: 'exact', head: true })
      .eq('client_id', c.id).gte('created_at', since),
    supabase.from('leads').select('id', { count: 'exact', head: true })
      .eq('client_id', c.id).gte('created_at', since).eq('suspected_bot', false),
  ])
  const v = visitors ?? 0
  const l = leadsAll ?? 0
  const lr = leadsReal ?? 0

  const allowed = (Array.isArray(c.allowed_domains) ? c.allowed_domains : []).filter(Boolean)
  const siteRaw: string | null = (c.website_url && String(c.website_url).trim()) || allowed[0] || null

  if (!siteRaw) {
    findings.push({
      code: 'no_site_url',
      severity: 'unknown',
      says: 'No website on the account, so there is nothing to check. Add their site URL.',
    })
    return finish(c.id, name, null, findings, v, l, lr)
  }

  const start = siteRaw.startsWith('http') ? siteRaw : 'https://' + siteRaw
  const home = await fetchPage(start)

  if (!home.ok || !home.html) {
    findings.push({
      code: 'site_unreachable',
      severity: 'unknown',
      says: `Could not load their site (${home.error ? home.error : 'HTTP ' + home.status}). Check the URL on the account.`,
    })
    return finish(c.id, name, siteRaw, findings, v, l, lr)
  }

  // where the site actually served from, which is not always website_url
  const servedHost = hostnameOf(home.finalUrl)
  const configuredHost = hostnameOf(siteRaw)
  if (servedHost && configuredHost && servedHost.replace(/^www\./, '') !== configuredHost.replace(/^www\./, '')) {
    findings.push({
      code: 'site_redirects_elsewhere',
      severity: 'at_risk',
      says: `The account says ${configuredHost} but the site actually serves from ${servedHost}. Capture is checked against the real hostname, so make sure ${servedHost} is on their allowed domains.`,
    })
  }

  let origin = ''
  try { origin = new URL(home.finalUrl).origin } catch { origin = start }

  const pages: PageVerdict[] = [inspect(home.finalUrl, home.html, true)]
  for (const extra of candidateFormPages(home.html, origin)) {
    const r = await fetchPage(extra)
    pages.push(inspect(extra, r.html, r.ok && !!r.html))
  }

  const reachable = pages.filter(p => p.reachable)
  const withTracker = reachable.filter(p => p.mentionsTracker)
  const withDirectTag = reachable.filter(p => p.directScriptTag)
  const formPages = reachable.filter(p => p.hasForm)

  if (withTracker.length === 0) {
    findings.push({
      code: 'script_missing',
      severity: 'broken',
      says: `The ReCapture snippet is not on any page we checked (${reachable.map(p => p.url).join(', ')}). Nothing can be captured until it is installed.`,
    })
  } else if (withDirectTag.length === 0) {
    // This is the ESD failure exactly: present in the source, never loaded.
    const platform = withTracker.find(p => p.consentPlatform)?.consentPlatform
    findings.push({
      code: 'script_never_loads',
      severity: 'broken',
      says: platform
        ? `The snippet is in the page source but it is wrapped in a loader instead of loading directly, and ${platform} is installed. If that loader waits on cookie consent, the tracker never loads for visitors who ignore the banner, which is nearly all of them. This is the failure that looks completely healthy.`
        : 'The snippet is in the page source but wrapped in a loader rather than loading directly. Check what that loader waits for, because if the condition is not met the tracker never loads at all.',
    })
  } else {
    const missing = formPages.filter(p => !p.directScriptTag)
    if (missing.length > 0) {
      findings.push({
        code: 'missing_on_form_page',
        severity: 'broken',
        says: `The tracker loads on some pages but not on ${missing.map(p => p.url).join(', ')}, which has a form on it. Leads from that page cannot be captured.`,
      })
    }
  }

  const keys = Array.from(new Set(pages.map(p => p.keyFound).filter(Boolean))) as string[]
  if (keys.length > 0 && c.api_key && !keys.includes(String(c.api_key))) {
    findings.push({
      code: 'wrong_api_key',
      severity: 'broken',
      says: 'The key in the installed snippet does not match this account. Leads are being posted to the wrong account or rejected outright.',
    })
  }

  if (pages.some(p => p.nonWww)) {
    findings.push({
      code: 'non_www_install',
      severity: 'at_risk',
      says: 'The snippet uses userecapture.com rather than www.userecapture.com. It works, but the redirect is avoidable. Worth correcting.',
    })
  }

  // domain allowlist, mirroring the enforcement in /api/track exactly
  const effective = allowed.length > 0 ? allowed : (configuredHost ? [configuredHost] : [])
  if (effective.length > 0 && servedHost) {
    const matches = effective.some((a: string) => {
      const d = String(a).toLowerCase().trim().replace(/^https?:\/\//, '').replace(/\/$/, '').replace(/^www\./, '')
      return servedHost === d || servedHost.endsWith('.' + d)
    })
    if (!matches) {
      findings.push({
        code: 'domain_not_allowed',
        severity: 'broken',
        says: `Their site serves from ${servedHost}, which is not on this account's allowed domains (${effective.join(', ')}). Every capture is being refused with a 403.`,
      })
    }
  }

  // the symptom, independent of every cause above
  if (v >= 20 && l === 0) {
    findings.push({
      code: 'traffic_but_no_captures',
      severity: 'broken',
      says: `${v} visitors in the last ${WINDOW_DAYS} days and not one captured lead. Whatever the cause, this install is not working.`,
    })
  } else if (v >= 100 && lr === 0 && l > 0) {
    findings.push({
      code: 'only_bots',
      severity: 'at_risk',
      says: `${v} visitors and ${l} captures, but every one was scored as a bot. Either the scoring is wrong for this site or the traffic is.`,
    })
  }

  if (findings.length === 0) {
    findings.push({
      code: 'healthy',
      severity: 'healthy',
      says: `Installed and loading, ${v} visitors and ${lr} real leads in the last ${WINDOW_DAYS} days.`,
    })
  }

  return finish(c.id, name, siteRaw, findings, v, l, lr)
}

function finish(id: string, name: string, site: string | null, findings: Finding[], v: number, l: number, lr: number): Row {
  findings.sort((a, b) => SEV_ORDER[a.severity] - SEV_ORDER[b.severity])
  const worst = findings[0]
  return {
    client_id: id,
    name,
    site,
    severity: worst.severity,
    headline: worst.says,
    findings,
    visitors_30d: v,
    leads_30d: l,
    real_leads_30d: lr,
  }
}

async function inBatches<T, R>(items: T[], size: number, fn: (t: T) => Promise<R>): Promise<R[]> {
  const out: R[] = []
  for (let i = 0; i < items.length; i += size) {
    out.push(...(await Promise.all(items.slice(i, i + size).map(fn))))
  }
  return out
}

export async function GET(req: NextRequest) {
  if (req.headers.get('authorization') !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { data: clients, error } = await supabase
    .from('clients')
    .select('id, company_name, name, email, website_url, allowed_domains, active, api_key')
    .eq('active', true)

  if (error) {
    return NextResponse.json({ error: 'Client lookup failed', detail: error.message }, { status: 500 })
  }

  const since = new Date(Date.now() - WINDOW_DAYS * 86400000).toISOString()
  const rows = await inBatches(clients ?? [], CONCURRENCY, c => auditClient(c, since))
  rows.sort((a, b) => SEV_ORDER[a.severity] - SEV_ORDER[b.severity] || b.visitors_30d - a.visitors_30d)

  const summary = {
    audited: rows.length,
    broken: rows.filter(r => r.severity === 'broken').length,
    at_risk: rows.filter(r => r.severity === 'at_risk').length,
    healthy: rows.filter(r => r.severity === 'healthy').length,
    unknown: rows.filter(r => r.severity === 'unknown').length,
  }

  if (req.nextUrl.searchParams.get('format') === 'text') {
    const lines: string[] = []
    lines.push(`INSTALL AUDIT  ${new Date().toISOString().slice(0, 10)}`)
    lines.push(`${summary.audited} active accounts: ${summary.broken} broken, ${summary.at_risk} at risk, ${summary.healthy} healthy, ${summary.unknown} could not be checked`)
    lines.push('')
    for (const r of rows) {
      lines.push(`[${r.severity.toUpperCase()}] ${r.name}${r.site ? '  (' + r.site + ')' : ''}`)
      lines.push(`   visitors ${r.visitors_30d} | captures ${r.leads_30d} | real leads ${r.real_leads_30d}`)
      for (const f of r.findings) lines.push(`   - ${f.says}`)
      lines.push('')
    }
    return new NextResponse(lines.join('\n'), {
      status: 200,
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    })
  }

  return NextResponse.json({ generated_at: new Date().toISOString(), window_days: WINDOW_DAYS, summary, rows })
}
