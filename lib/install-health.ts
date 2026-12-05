import { supabaseAdmin as supabase } from '@/lib/supabase-admin'

/**
 * INSTALL HEALTH
 *
 * The checks behind the internal install audit and the client-facing
 * Measurement Integrity panel. Both read from here so the two can never
 * disagree about whether an account is working.
 *
 * It exists because a reference account captured nothing for an unknown
 * length of time and nobody found out. The snippet was in the page source,
 * the account reported visitors, and no error surfaced anywhere. Every check
 * below produces exactly that symptom.
 */

const UA = 'ReCapture Install Audit/1.0 (+https://www.userecapture.com)'
export const WINDOW_DAYS = 30
const FETCH_TIMEOUT_MS = 8000

export type Severity = 'broken' | 'at_risk' | 'healthy' | 'unknown'

export interface Finding {
  code: string
  severity: Severity
  /** Plain words. A non-technical owner reads this and knows what to do. */
  says: string
}

export interface HealthRow {
  client_id: string
  name: string
  site: string | null
  checked_pages: string[]
  severity: Severity
  headline: string
  findings: Finding[]
  visitors_30d: number
  leads_30d: number
  real_leads_30d: number
  last_capture_at: string | null
}

export const SEV_ORDER: Record<Severity, number> = { broken: 0, at_risk: 1, unknown: 2, healthy: 3 }

export function hostnameOf(raw: string | null | undefined): string {
  if (!raw) return ''
  const s = String(raw).trim()
  if (!s) return ''
  try {
    return new URL(s.startsWith('http') ? s : 'https://' + s).hostname.toLowerCase()
  } catch {
    return ''
  }
}

async function fetchPage(url: string) {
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
    return { ok: res.ok, html, status: res.status, finalUrl: res.url || url, error: undefined as string | undefined }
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
    if (!wanted.test(m[1])) continue
    let abs: string
    try { abs = new URL(m[1], origin).toString() } catch { continue }
    if (!abs.startsWith(origin) || seen.has(abs)) continue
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
  const keyMatch = html.match(/track\.js\?key=([A-Za-z0-9_\-]+)/i)
  let consentPlatform: string | null = null
  if (/cookieyes|getCkyConsent|cky-consent/i.test(html)) consentPlatform = 'CookieYes'
  else if (/cookiebot/i.test(html)) consentPlatform = 'Cookiebot'
  else if (/onetrust|OptanonConsent/i.test(html)) consentPlatform = 'OneTrust'

  return {
    url,
    reachable,
    // track.js named anywhere, including inside a string a loader builds
    mentionsTracker: /track\.js/i.test(html) && /userecapture/i.test(html),
    // a plain <script src> is an install that actually runs on page load
    directScriptTag: /<script[^>]+src=["'][^"']*\/track\.js[^"']*["']/i.test(html),
    nonWww: /["']https?:\/\/userecapture\.com\/track\.js/i.test(html),
    keyFound: keyMatch ? keyMatch[1] : null,
    hasForm: /<form/i.test(html) || /<input[^>]+type=["']?email/i.test(html),
    consentPlatform,
  }
}

function finish(
  id: string, name: string, site: string | null, pages: string[],
  findings: Finding[], v: number, l: number, lr: number, last: string | null,
): HealthRow {
  findings.sort((a, b) => SEV_ORDER[a.severity] - SEV_ORDER[b.severity])
  return {
    client_id: id, name, site, checked_pages: pages,
    severity: findings[0].severity, headline: findings[0].says, findings,
    visitors_30d: v, leads_30d: l, real_leads_30d: lr, last_capture_at: last,
  }
}

export async function checkInstall(c: Record<string, any>, since: string): Promise<HealthRow> {
  const findings: Finding[] = []
  const name = String(c.company_name || c.name || c.email || c.id)

  const [visitorsRes, leadsRes, realRes, lastRes] = await Promise.all([
    supabase.from('visitors').select('id', { count: 'exact', head: true })
      .eq('client_id', c.id).gte('created_at', since),
    supabase.from('leads').select('id', { count: 'exact', head: true })
      .eq('client_id', c.id).gte('created_at', since),
    supabase.from('leads').select('id', { count: 'exact', head: true })
      .eq('client_id', c.id).gte('created_at', since).eq('suspected_bot', false),
    supabase.from('leads').select('created_at')
      .eq('client_id', c.id).order('created_at', { ascending: false }).limit(1).maybeSingle(),
  ])
  const v = visitorsRes.count ?? 0
  const l = leadsRes.count ?? 0
  const lr = realRes.count ?? 0
  const last = (lastRes.data as { created_at?: string } | null)?.created_at ?? null

  const allowed = (Array.isArray(c.allowed_domains) ? c.allowed_domains : []).filter(Boolean)
  const siteRaw: string | null = (c.website_url && String(c.website_url).trim()) || allowed[0] || null

  if (!siteRaw) {
    findings.push({ code: 'no_site_url', severity: 'unknown',
      says: 'There is no website on this account, so there is nothing to check. Add the site address.' })
    return finish(c.id, name, null, [], findings, v, l, lr, last)
  }

  const home = await fetchPage(siteRaw.startsWith('http') ? siteRaw : 'https://' + siteRaw)
  if (!home.ok || !home.html) {
    findings.push({ code: 'site_unreachable', severity: 'unknown',
      says: `We could not load the site (${home.error ?? 'HTTP ' + home.status}). Check the address on the account.` })
    return finish(c.id, name, siteRaw, [], findings, v, l, lr, last)
  }

  const servedHost = hostnameOf(home.finalUrl)
  const configuredHost = hostnameOf(siteRaw)
  if (servedHost && configuredHost &&
      servedHost.replace(/^www\./, '') !== configuredHost.replace(/^www\./, '')) {
    findings.push({ code: 'site_redirects_elsewhere', severity: 'at_risk',
      says: `The account says ${configuredHost} but the site serves from ${servedHost}. Captures are checked against the real address, so ${servedHost} needs to be on the allowed list.` })
  }

  let origin = ''
  try { origin = new URL(home.finalUrl).origin } catch { origin = siteRaw }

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
    findings.push({ code: 'script_missing', severity: 'broken',
      says: 'The ReCapture snippet is not on any page we checked. Nothing can be captured until it is installed.' })
  } else if (withDirectTag.length === 0) {
    const platform = withTracker.find(p => p.consentPlatform)?.consentPlatform
    findings.push({ code: 'script_never_loads', severity: 'broken',
      says: platform
        ? `The snippet is in the page but wrapped in a loader, and ${platform} is installed. If that loader waits for cookie consent, ReCapture never loads for the visitors who ignore the banner, which is nearly all of them. This is the fault that looks completely healthy.`
        : 'The snippet is in the page but wrapped in a loader rather than loading directly. If the loader’s condition is never met, ReCapture never loads at all.' })
  } else {
    const missing = formPages.filter(p => !p.directScriptTag)
    if (missing.length > 0) {
      findings.push({ code: 'missing_on_form_page', severity: 'broken',
        says: `ReCapture loads on some pages but not on ${missing.map(p => p.url).join(', ')}, which has a form on it. Leads from that page cannot be captured.` })
    }
  }

  const keys = Array.from(new Set(pages.map(p => p.keyFound).filter(Boolean))) as string[]
  if (keys.length > 0 && c.api_key && !keys.includes(String(c.api_key))) {
    findings.push({ code: 'wrong_api_key', severity: 'broken',
      says: 'The key in the installed snippet does not belong to this account, so captures are going somewhere else or being refused.' })
  }

  if (pages.some(p => p.nonWww)) {
    findings.push({ code: 'non_www_install', severity: 'at_risk',
      says: 'The snippet uses userecapture.com instead of www.userecapture.com. It works, but the redirect is worth removing.' })
  }

  const effective = allowed.length > 0 ? allowed : (configuredHost ? [configuredHost] : [])
  if (effective.length > 0 && servedHost) {
    const matches = effective.some((a: string) => {
      const d = String(a).toLowerCase().trim().replace(/^https?:\/\//, '').replace(/\/$/, '').replace(/^www\./, '')
      return servedHost === d || servedHost.endsWith('.' + d)
    })
    if (!matches) {
      findings.push({ code: 'domain_not_allowed', severity: 'broken',
        says: `The site serves from ${servedHost}, which is not on this account's allowed list (${effective.join(', ')}). Every capture is being refused.` })
    }
  }

  if (v >= 20 && l === 0) {
    findings.push({ code: 'traffic_but_no_captures', severity: 'broken',
      says: `${v} visitors in the last ${WINDOW_DAYS} days and not one captured lead. Whatever the cause, this is not working.` })
  } else if (v >= 100 && lr === 0 && l > 0) {
    findings.push({ code: 'only_bots', severity: 'at_risk',
      says: `${v} visitors and ${l} captures, but every one scored as a bot. Either the scoring is wrong for this site or the traffic is.` })
  }

  if (findings.length === 0) {
    findings.push({ code: 'healthy', severity: 'healthy',
      says: `Installed and running. ${v} visitors and ${lr} real leads in the last ${WINDOW_DAYS} days.` })
  }

  return finish(c.id, name, siteRaw, reachable.map(p => p.url), findings, v, l, lr, last)
}

export const CLIENT_FIELDS =
  'id, company_name, name, email, website_url, allowed_domains, active, api_key'
