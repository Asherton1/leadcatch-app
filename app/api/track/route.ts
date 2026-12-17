import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin as supabase } from '@/lib/supabase-admin'
import { sendEmailForLead } from '@/lib/email'
import { sendSmsAlert } from '@/lib/sms'
import { sendFirstLeadCelebration } from '@/lib/onboarding-emails'
import { sendEmailAlert } from '@/lib/email-alert'
import { entitlementFailure } from '@/lib/entitlement'
import { sendMetaConversion, sendGoogleConversion } from '@/lib/ad-conversions'
import { openFinishSession, nextUnanswered } from '@/lib/finish-anywhere'
import { opsAlert } from '@/lib/ops-alert'

// Check do_not_contact list before firing recovery actions
async function isOptedOut(clientId: string, phone: string | null, email: string | null): Promise<boolean> {
  const values: string[] = []
  if (phone) {
    const cleanPhone = phone.replace(/\D/g, '')
    if (cleanPhone) values.push(cleanPhone)
  }
  if (email) {
    const cleanEmail = email.toLowerCase().trim()
    if (cleanEmail) values.push(cleanEmail)
  }
  if (values.length === 0) return false

  // Scoped to the client who owns the lead, and matched with .in() so the
  // values are parameterised rather than interpolated into a filter string.
  const { data, error } = await supabase
    .from('do_not_contact')
    .select('id')
    .eq('client_id', clientId)
    .in('identifier_value', values)
    .limit(1)

  // Fail closed. If we cannot confirm someone has NOT opted out, we treat them
  // as opted out rather than contacting them.
  if (error) {
    console.error('[opt-out] lookup failed, treating as opted out:', error)
    return true
  }

  return !!(data && data.length > 0)
}

// Handle CORS preflight from tracking script on client sites
export async function OPTIONS() {
  return new NextResponse(null, {
    status: 204,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    },
  })
}

// Every response has to carry the CORS header, refusals included. Without it a
// browser reports a 403 as an opaque CORS failure, so "Domain not authorized"
// and "Invalid API key" were invisible on a client site: the install looked
// healthy, captured nothing, and gave nobody a reason why.
const CORS = { 'Access-Control-Allow-Origin': '*' } as const
function fail(body: Record<string, unknown>, status: number) {
  return NextResponse.json(body, { status, headers: CORS })
}


// Check if current time is within quiet hours
function isQuietHours(start: string | null, end: string | null, tz?: string | null): boolean {
  // Unconfigured means we cannot prove the hour is permitted. TCPA restricts
  // calls to 8am-9pm local, so an unset window falls back to that rather than
  // allowing calls around the clock.
  if (!start || !end) { start = '21:00'; end = '08:00' }
  const now = new Date()
  const cst = new Date(now.toLocaleString('en-US', { timeZone: tz || 'America/Chicago' }))
  const currentHour = cst.getHours()
  const startHour = parseInt(start.split(':')[0])
  const endHour = parseInt(end.split(':')[0])
  if (startHour > endHour) {
    return currentHour >= startHour || currentHour < endHour
  }
  return currentHour >= startHour && currentHour < endHour
}

// Check if current time is within call hours
function isWithinCallHours(start: string | null, end: string | null, tz?: string | null): boolean {
  // Unconfigured falls back to the TCPA-safe window rather than allowing
  // calls at any hour.
  if (!start || !end) { start = '08:00'; end = '21:00' }
  const now = new Date()
  const cst = new Date(now.toLocaleString('en-US', { timeZone: tz || 'America/Chicago' }))
  const currentHour = cst.getHours()
  const startHour = parseInt(start.split(':')[0])
  const endHour = parseInt(end.split(':')[0])
  return currentHour >= startHour && currentHour < endHour
}

// EEA + UK + Switzerland. Capture is refused for these origins.
const BLOCKED_COUNTRIES = new Set([
  'AT','BE','BG','HR','CY','CZ','DK','EE','FI','FR','DE','GR','HU','IE','IT',
  'LV','LT','LU','MT','NL','PL','PT','RO','SK','SI','ES','SE',
  'IS','LI','NO',
  'GB','CH',
])

// Domains that exist to be thrown away. A recovery email here reaches nobody.
const DISPOSABLE_DOMAINS = new Set([
  'mailinator.com','guerrillamail.com','10minutemail.com','tempmail.com',
  'throwawaymail.com','yopmail.com','trashmail.com','sharklasers.com',
  'getnada.com','maildrop.cc','dispostable.com','fakeinbox.com',
  'temp-mail.org','mohmal.com','emailondeck.com','spamgourmet.com',
])

/**
 * Heuristics for automated submissions. Deliberately conservative: a false
 * positive means a real inquiry is hidden from the customer, which is worse
 * than a bot slipping through.
 */
function detectBot(input: {
  email: string | null
  name: string | null
  timeOnForm: number
  fieldsCompleted: number
  honeypot?: unknown
}): { isBot: boolean; reason: string | null } {
  // A hidden field only a script would fill.
  if (typeof input.honeypot === 'string' && input.honeypot.trim().length > 0) {
    return { isBot: true, reason: 'honeypot' }
  }

  // Timing is the weakest signal here: browser autofill can populate several
  // fields almost instantly, and flagging a real person is worse than missing
  // a bot. Only a very large burst with effectively no elapsed time counts.
  if (input.fieldsCompleted >= 5 && input.timeOnForm > 0 && input.timeOnForm < 1) {
    return { isBot: true, reason: 'submitted_too_fast' }
  }

  if (input.email) {
    const domain = input.email.split('@')[1]?.toLowerCase()
    if (domain && DISPOSABLE_DOMAINS.has(domain)) {
      return { isBot: true, reason: 'disposable_email' }
    }
    // Long runs of consonants with no vowels are keyboard mashing.
    const local = input.email.split('@')[0] ?? ''
    // Long, vowel-free and not separated by dots or dashes. Initials and
    // abbreviations usually contain separators, so require none.
    if (local.length >= 12 && !/[aeiou]/i.test(local) && !/[._-]/.test(local)) {
      return { isBot: true, reason: 'nonsense_email' }
    }
  }

  if (input.name && /^([a-z])\1{3,}$/i.test(input.name.trim())) {
    return { isBot: true, reason: 'repeated_character_name' }
  }

  return { isBot: false, reason: null }
}

export async function POST(request: NextRequest) {
  // ── Geographic gate ───────────────────────────────────────────────────
  // Authoritative block on EU/UK/Swiss traffic, read from the connection IP.
  // Runs before any parsing or persistence. If the header is absent we treat
  // that as unknown and refuse the capture rather than guessing.
  {
    const country = (request.headers.get('x-vercel-ip-country') || '').toUpperCase()
    if (!country || BLOCKED_COUNTRIES.has(country)) {
      // This returns 200 on purpose: the tracker must not retry a refusal we
      // will always make. But a bare { ok: true } read as success to everyone
      // looking at it, so name the reason. An absent header is NOT an EU
      // visitor, it is us being unable to tell, and that case needs to be
      // visible rather than filed as a block.
      if (!country) {
        void opsAlert({
          key: 'track.country_header_missing',
          level: 'warn',
          message: 'Captures are being refused because the country header is absent. If this is constant, every capture is being dropped.',
        })
      }
      return NextResponse.json(
        {
          ok: true,
          captured: false,
          code: country ? 'geo_blocked' : 'geo_unknown',
        },
        { status: 200, headers: CORS }
      )
    }
  }

  let body: Record<string, unknown>
  try {
    body = await request.json()
  } catch {
    return fail({ error: 'Invalid JSON' }, 400)
  }

  const {
    api_key,
    session_id,
    visitor_session_id,
    name,
    email: rawEmail,
    phone: rawPhone,
    fields_completed,
    total_fields,
    time_on_form,
    device_type,
    form_data,
  } = body as Record<string, unknown>

  // Defense in depth — never trust the client. Cached/stale track.js or
  // tampered embeds could send 'Hi' as phone or 'test' as email. Reject here.
  const isValidEmailSrv = (v: unknown): v is string =>
    typeof v === 'string' && /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(v.trim())
  const isValidPhoneSrv = (v: unknown): v is string =>
    typeof v === 'string' && v.replace(/\D/g, '').length >= 7
  const email: string | null = isValidEmailSrv(rawEmail) ? rawEmail.trim() : null
  const phone: string | null = isValidPhoneSrv(rawPhone) ? rawPhone.trim() : null

  if (!api_key || !session_id) {
    return fail({ error: 'api_key and session_id are required' }, 400)
  }

  // Validate client by api_key
  const { data: client, error: clientError } = await supabase
    .from('clients')
    .select('id, email, avg_lead_value, active, stripe_subscription_id, trial_ends_at, auto_email_enabled, email_delay_minutes, plan, sms_enabled, sms_phone, slack_webhook_url, teams_webhook_url, ghl_webhook_url, retell_agent_id, ai_callback_enabled, webhook_url, company_name, name, quiet_hours_start, quiet_hours_end, min_lead_score, ai_agent_name, ai_services_list, ai_call_hours_start, ai_call_hours_end, email_alert_enabled, email_alert_address, brand_color, reply_to_email, email_footer, company_tagline, contact_phone, contact_email, meta_capi_enabled, meta_pixel_id, meta_access_token, meta_test_event_code, google_ads_enabled, google_ads_customer_id, google_ads_conversion_id, google_ads_conversion_label, google_ads_refresh_token, allowed_domains, website_url, first_lead_email_sent, email, first_name, timezone, breakpoint_enabled, response_guard_enabled, finish_anywhere_enabled, finish_consent_confirmed')
    .eq('api_key', api_key)
    .single()

  if (clientError) {
    if (clientError.code === 'PGRST116') {
      return fail({ error: 'Invalid API key' }, 401)
    }
    console.error('Client lookup error:', clientError)
    return fail({ error: 'Database error during client lookup', detail: clientError.message }, 500)
  }

  // === DOMAIN ALLOWLIST ENFORCEMENT ===
  // Validates that the request's origin hostname is on this client's allowed_domains list.
  // Subdomain matching: 'app.example.com' matches 'example.com' in the allowlist.
  // An empty allowlist used to skip the check, which meant a leaked api_key could
  // post leads from any site on the internet. It now falls back to the client's
  // own website_url so a newly provisioned account is never wide open, and only
  // skips when neither field gives us a hostname to check against.
  let allowedDomains = (((client as any).allowed_domains as string[] | null) ?? []).filter(Boolean)
  if (allowedDomains.length === 0) {
    const site = (((client as any).website_url as string | null) ?? '').trim()
    if (site) {
      try {
        const h = new URL(site.startsWith('http') ? site : 'https://' + site)
          .hostname.toLowerCase().replace(/^www\./, '')
        if (h) allowedDomains = [h]
      } catch { /* website_url is not a usable URL */ }
    }
  }
  if (allowedDomains.length > 0) {
    const originHeader = request.headers.get('origin') || ''
    const refererHeader = request.headers.get('referer') || ''
    let requestHostname = ''
    try {
      if (originHeader) {
        requestHostname = new URL(originHeader).hostname.toLowerCase()
      } else if (refererHeader) {
        requestHostname = new URL(refererHeader).hostname.toLowerCase()
      }
    } catch {
      requestHostname = ''
    }

    if (!requestHostname) {
      console.warn('[track] Domain enforcement: no Origin or Referer header', { clientId: client.id })
      return fail({ error: 'Origin header required', code: 'no_origin' }, 403)
    }

    // Match: exact OR is a subdomain of an allowed domain
    const matches = allowedDomains.some((allowed) => {
      const a = allowed.toLowerCase().trim().replace(/^https?:\/\//, '').replace(/\/$/, '')
      return requestHostname === a || requestHostname.endsWith('.' + a)
    })

    if (!matches) {
      void opsAlert({
        key: 'track.domain_not_allowed:' + requestHostname,
        level: 'warn',
        message: 'An install is posting from a hostname that is not on its allowed list. Every capture from it is being refused.',
        context: { client: client.company_name ?? client.id, requestHostname, allowedDomains: allowedDomains.join(', ') },
      })
      return fail(
        {
          error: 'Domain not authorized for this account',
          code: 'domain_not_allowed',
          requestHostname,
          allowedDomains,
        },
        403
      )
    }
  } else {
    console.warn('[track] domain enforcement skipped: client has neither allowed_domains nor a usable website_url', { clientId: client.id })
  }
  // === END DOMAIN ALLOWLIST ENFORCEMENT ===

  if (!client.active) {
    return fail({ error: 'Account inactive', code: 'account_inactive' }, 403)
  }

  // === SUBSCRIPTION ENTITLEMENT ===
  // See lib/entitlement.ts. Ships in shadow: it logs what it would reject and
  // lets the request through until TRACK_ENTITLEMENT is set to enforce.
  const denied = entitlementFailure(client, 'track')
  if (denied) return fail(denied.body, denied.status)

  // Plan-tier-driven valuation: if the form captured a plan_tier (from /demo),
  // use it as the est_value so the dashboard reflects what the lead is worth
  // to ReCapture, not just the client's generic avg_lead_value.
  const TIER_VALUES: Record<string, number> = {
    essentials: 197,
    pro: 397,
    enterprise: 1997,
  }
  const planTier = (form_data && typeof form_data === 'object' && 'plan_tier' in form_data)
    ? String((form_data as Record<string, unknown>).plan_tier || '').toLowerCase()
    : ''
  const estimated_value = TIER_VALUES[planTier] ?? client.avg_lead_value ?? 0

  // ── Intent-weighted signal value ────────────────────────────────────────
  // The stored estimated_value stays exactly what the client configured.
  // What we send the ad platforms is that value modulated by observed intent,
  // so the algorithm learns hardest from the strongest prospects instead of
  // treating every abandoned form identically. Bounded 0.4x–2.5x so a client's
  // reporting never sees a figure detached from their own number.
  const priorStarts = await (async () => {
    const ident = (email as string) || (phone as string) || ''
    if (!ident) return 0
    const col = email ? 'email' : 'phone'
    const { count } = await supabase
      .from('leads')
      .select('id', { count: 'exact', head: true })
      .eq('client_id', client.id)
      .eq(col, ident)
      .neq('session_id', session_id)
    return count ?? 0
  })()

  const intentFactor = (() => {
    let f = 1
    const fc = Number(fields_completed ?? 0)
    const tf = Number(total_fields ?? 0)
    const pct = tf > 0 ? fc / tf : 0
    if (pct >= 0.8) f += 0.5
    else if (pct >= 0.6) f += 0.25
    else if (pct < 0.3) f -= 0.3

    const t = Number(time_on_form ?? 0)
    if (t >= 90) f += 0.25
    else if (t < 15) f -= 0.2

    if (priorStarts >= 3) f += 0.9
    else if (priorStarts === 2) f += 0.6
    else if (priorStarts === 1) f += 0.35

    if (email && phone) f += 0.15

    return Math.max(0.4, Math.min(2.5, Number(f.toFixed(2))))
  })()

  const signal_value = Math.round(estimated_value * intentFactor)

  // Breakpoint diagnostics, written separately so a failure here can never
  // affect lead capture.
  const bp = (body as Record<string, unknown>).bp as {
    field_order?: string[]
    filled_fields?: string[]
    field_labels?: (string | null)[]
    last_field?: string | null
    last_field_index?: number
    form_id?: string | null
    submitted?: boolean
  } | null | undefined

  const botVerdict = detectBot({
    email,
    name: (name as string) ?? null,
    timeOnForm: Number(time_on_form ?? 0),
    fieldsCompleted: Number(fields_completed ?? 0),
    honeypot: (body as Record<string, unknown>).hp,
  })
  // A completed submission is already sitting in the client's inbox. We still
  // store the row, because it carries the Meta CAPI and Google offline
  // conversion signal, but it is NOT a lead to chase. It must never reach an
  // alert, a recovery email or an AI callback, and it must not be labelled
  // abandoned. 59% of one client's lead list was people who had submitted.
  const wasSubmitted = bp?.submitted === true

  const payload = {
    client_id: client.id,
    session_id,
    visitor_session_id: visitor_session_id ?? null,
    name: name ?? null,
    email: email ?? null,
    phone: phone ?? null,
    suspected_bot: botVerdict.isBot,
    bot_reason: botVerdict.reason,
    fields_completed: Number(fields_completed ?? 0),
    total_fields: Number(total_fields ?? 0),
    time_on_form: Number(time_on_form ?? 0),
    device_type: device_type ?? null,
    estimated_value,
    status: wasSubmitted ? 'submitted' : 'abandoned',
    form_data: form_data ?? null,
  }

  // The alert flags come back with the upserted row. The tracker heartbeats
  // every 15s while a filled-in form sits abandoned, and each beat re-runs this
  // route, so without these the same lead was re-alerted over and over for as
  // long as the visitor's tab stayed open. SMS already re-checked its own flag;
  // Slack, Teams, GHL and the email alert did not.
  const flags = 'id, email_alert_sent, slack_sent, teams_sent, ghl_sent' as const
  let { data: savedLead, error: leadError } = await supabase
    .from('leads')
    .upsert(payload, { onConflict: 'session_id', ignoreDuplicates: true })
    .select(flags)
    .maybeSingle()

  // A heartbeat cannot reopen a lead after a human action or submission.
  if (!savedLead && !leadError) {
    const {status, ...fields} = payload
    const updated = await supabase.from('leads')
      .update(wasSubmitted ? {...fields, status, email_send_after: null} : fields)
      .eq('session_id', session_id)
      .eq('client_id', client.id)
      .in('status', ['abandoned', 'open'])
      .select(flags).maybeSingle()
    savedLead = updated.data
    leadError = updated.error
  }

  if (leadError) {
    // A lead that fails to save is the most expensive thing that can go
    // wrong here, and until now it was a log line nobody read.
    void opsAlert({
      key: 'track.lead_upsert_failed',
      message: 'A captured lead could not be saved. This lead is lost.',
      context: {
        client: client.company_name ?? client.id,
        code: leadError.code,
        error: leadError.message,
        hint: leadError.hint,
      },
    })
    console.error('Lead upsert error:', {
      message: leadError.message,
      code: leadError.code,
      details: leadError.details,
      hint: leadError.hint,
      payload,
    })
    return fail(
      {
        error: 'Failed to store lead',
        detail: leadError.message,
        code: leadError.code,
        hint: leadError.hint,
      },
      500
    )
  }

  const lead = savedLead
  if (!lead) return NextResponse.json({ success: true, ignored: true }, { headers: CORS })

  // The same person often abandons once and then submits seconds later under a
  // new session id, which left the earlier row sitting in the lead list as an
  // abandonment forever. Retire any recent row for the same contact.
  if (wasSubmitted) {
    const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()
    const pairs: [string, string | null][] = [
      ['email', (email as string) ?? null],
      ['phone', (phone as string) ?? null],
    ]
    for (const [col, val] of pairs) {
      if (!val) continue
      try {
        await supabase
          .from('leads')
          .update({ status: 'submitted', email_send_after: null })
          .eq('client_id', client.id)
          .in('status', ['abandoned', 'open'])
          .gte('created_at', since)
          .eq(col, val)
      } catch (e) {
        console.error('[submit-retire] failed on', col, e)
      }
    }
  }

  // --- FIRST-LEAD CELEBRATION (fire-and-forget, never blocks API) ---
  // Triggers when a client captures their very first lead.
  // Uses a flag on clients to prevent duplicate sends across the lifetime of the account.
  if (!(client as any).first_lead_email_sent && (client as any).email) {
    // Quick count to confirm this is actually the first lead
    const { count: leadCount } = await supabase
      .from('leads')
      .select('id', { count: 'exact', head: true })
      .eq('client_id', client.id)

    if ((leadCount ?? 0) === 1) {
      // Mark BEFORE firing the email to prevent race conditions on rapid double-events
      await supabase
        .from('clients')
        .update({
          first_lead_email_sent: true,
          first_lead_email_sent_at: new Date().toISOString(),
        })
        .eq('id', client.id)

      // Fire-and-forget — do not await, do not block API response
      void sendFirstLeadCelebration({
        to: (client as any).email,
        firstName: (client as any).first_name ?? null,
        leadName: (name as string) ?? null,
        leadEmail: (email as string) ?? null,
        leadPhone: (phone as string) ?? null,
        estimatedValue: estimated_value ?? null,
      })
    }
  }

  // --- SMS ALERT (Pro plan only) ---
  // Check DNC before firing any recovery action that touches the lead
  // Write the breakpoint row. Wrapped and awaited-but-ignored so nothing here can
  // break capture, which is the thing clients actually pay for.
  if (bp && client.breakpoint_enabled !== false) {
    try {
      // One row per session. The tracker fires on several triggers, so without
      // this a single person leaving would be counted three or four times.
      const { error: bpError } = await supabase.from('form_events').upsert({
        client_id: client.id,
        session_id: (session_id as string) ?? null,
        lead_id: lead?.id ?? null,
        form_id: bp.form_id ?? null,
        device_type: (device_type as string) ?? null,
        total_fields: Number(total_fields ?? 0) || (bp.field_order?.length ?? null),
        fields_filled: Number(fields_completed ?? 0),
        field_order: bp.field_order ?? null,
        filled_fields: bp.filled_fields ?? null,
        last_field: bp.last_field ?? null,
        last_field_index: typeof bp.last_field_index === 'number' ? bp.last_field_index : null,
        seconds_on_form: Number(time_on_form ?? 0) || null,
        outcome: bp.submitted ? 'submitted' : 'abandoned',
      }, { onConflict: 'session_id' })
      if (bpError) console.error('[breakpoint] insert error:', JSON.stringify(bpError))
    } catch (e) {
      console.error('[breakpoint] write threw:', JSON.stringify(e))
    }
  }

  // Exclusion signals. A bot or a four-second single-field bounce is noise, and
  // the ad platforms will keep chasing that pattern unless something tells them
  // not to. Deliberately conservative: anything less obvious waits for a human
  // to mark it in the dashboard.
  const autoJunk =
    botVerdict.isBot ? 'bot'
    : (Number(time_on_form ?? 0) <= 4 && Number(fields_completed ?? 0) <= 1) ? 'instant_bounce'
    : null

  if (autoJunk && lead?.id) {
    try {
      await supabase
        .from('leads')
        .update({ disqualified_at: new Date().toISOString(), disqualified_reason: autoJunk })
        .eq('id', lead.id)
    } catch (e) {
      console.error('[exclusion] auto-flag failed:', e)
    }
  } else if (lead?.id) {
    // Re-evaluate, do not just stamp once. The heartbeat interval starts at
    // page load, not at first keystroke, so the first send can arrive a second
    // after someone starts typing and carry time_on_form 1 with one field
    // filled. That trips instant_bounce. Every later send updates the same row
    // with the real numbers, so without this the flag outlives the evidence for
    // it and a visitor who filled the whole form stays hidden from the
    // dashboard forever. Scoped to instant_bounce on purpose: a bot verdict
    // stays sticky, and a client's own 'marked_by_client' is never touched.
    try {
      await supabase
        .from('leads')
        .update({ disqualified_at: null, disqualified_reason: null })
        .eq('id', lead.id)
        .eq('disqualified_reason', 'instant_bounce')
    } catch (e) {
      console.error('[exclusion] auto-clear failed:', e)
    }
  }

  // Response Guard. The clock only runs on leads worth chasing, and only while
  // the client is actually open, so nobody is marked overdue at midnight.
  if (lead?.id && client.response_guard_enabled !== false && !autoJunk && !botVerdict.isBot && !wasSubmitted) {
    // intentFactor runs 0.4 to 2.5 and already weighs field completion, time on
    // form, repeat visits and whether we got both email and phone. Above 1.3
    // means they did at least one of those things properly.
    const isHot = intentFactor >= 1.3
    if (isHot) {
      try {
        await supabase
          .from('leads')
          .update({ guard_started_at: new Date().toISOString(), guard_level: 0 })
          .eq('id', lead.id)
          .is('guard_started_at', null)
          .is('guard_cleared_at', null)
          .in('status', ['abandoned', 'open'])
      } catch (e) {
        console.error('[guard] start failed:', e)
      }
    }
  }

  // Finish Anywhere. Only for clients who switched it on AND confirmed the
  // consent line is on their form, because this texts somebody who never
  // pressed submit.
  if (
    lead?.id &&
    phone &&
    client.finish_anywhere_enabled === true &&
    client.finish_consent_confirmed === true &&
    !autoJunk &&
    !botVerdict.isBot &&
    !wasSubmitted &&
    intentFactor >= 1.3
  ) {
    // Ask the question they stalled on, not for a contact detail we already have.
    const question = nextUnanswered(
      bp?.field_order ?? null,
      bp?.field_labels ?? null,
      bp?.filled_fields ?? null
    )
    if (question) {
      try {
        await openFinishSession({
          clientId: client.id,
          leadId: lead.id,
          phone: phone as string,
          businessName: client.company_name || client.name || 'us',
          question,
        })
      } catch (e) {
        console.error('[finish] open failed:', e)
      }
    }
  }

  const optedOut = await isOptedOut(
    client.id,
    (phone as string) ?? null,
    (email as string) ?? null
  )

  if (
    client.sms_enabled &&
    client.sms_phone &&
    client.plan !== 'essentials' &&
    (email || phone) &&
    !optedOut &&
    !wasSubmitted
  ) {
    const { data: existing } = await supabase
      .from('leads')
      .select('sms_sent')
      .eq('id', lead.id)
      .single()

    if (!existing?.sms_sent) {
      try {
        await sendSmsAlert({
          businessPhone: client.sms_phone,
          leadName: (name as string) ?? null,
          leadEmail: (email as string) ?? null,
          leadPhone: (phone as string) ?? null,
          formData: (form_data as Record<string, unknown>) ?? null,
          fieldsCompleted: Number(fields_completed ?? 0),
          totalFields: Number(total_fields ?? 0),
          clientId: client.id,
        })
        await supabase
          .from('leads')
          .update({ sms_sent: true, sms_sent_at: new Date().toISOString() })
          .eq('id', lead.id)
      } catch (err) {
        console.error('SMS alert failed for lead', lead.id, err)
      }
    }
  }


  // --- EMAIL ALERT (any plan, opt-in) ---
  if (
    client.email_alert_enabled &&
    client.email_alert_address &&
    (email || phone) &&
    !wasSubmitted &&
    !lead.email_alert_sent
  ) {
    const { data: existing } = await supabase
      .from('leads')
      .select('email_alert_sent')
      .eq('id', lead.id)
      .single()

    if (!existing?.email_alert_sent) {
      try {
        await sendEmailAlert({
          toEmail: client.email_alert_address,
          leadName: (name as string) ?? null,
          leadEmail: (email as string) ?? null,
          leadPhone: (phone as string) ?? null,
          formData: (form_data as Record<string, unknown>) ?? null,
          fieldsCompleted: Number(fields_completed ?? 0),
          totalFields: Number(total_fields ?? 0),
          clientCompanyName: client.company_name ?? client.name ?? null,
        })
        await supabase
          .from('leads')
          .update({ email_alert_sent: true, email_alert_sent_at: new Date().toISOString() })
          .eq('id', lead.id)
      } catch (err) {
        console.error('Email alert failed for lead', lead.id, err)
      }
    }
  }


  // --- SLACK ALERT --- (also wraps Teams and GHL)
  if ((email || phone) && !wasSubmitted) {
    try {
      if (client.slack_webhook_url && !lead.slack_sent) {
        const score = Number(fields_completed ?? 0) >= 3 ? 'Hot' : Number(fields_completed ?? 0) >= 2 ? 'Warm' : 'Cold'
        const slackMsg = {
          blocks: [
            {
              type: 'header',
              text: { type: 'plain_text', text: `New Abandoned Lead - ${score}`, emoji: true }
            },
            {
              type: 'section',
              fields: [
                { type: 'mrkdwn', text: `*Name:*\n${name || 'N/A'}` },
                { type: 'mrkdwn', text: `*Email:*\n${email || 'N/A'}` },
                { type: 'mrkdwn', text: `*Phone:*\n${phone || 'N/A'}` },
                { type: 'mrkdwn', text: `*Fields:*\n${fields_completed || 0}/${total_fields || 0}` },
              ]
            },
            {
              type: 'context',
              elements: [
                { type: 'mrkdwn', text: `Captured by ReCapture | ${new Date().toLocaleString('en-US', { timeZone: 'America/Chicago' })}` }
              ]
            }
          ]
        }

        const slackRes = await fetch(client.slack_webhook_url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(slackMsg),
        })
        const slackText = await slackRes.text()
        if (!slackRes.ok) {
          console.error('Slack alert failed for lead', lead.id, 'status:', slackRes.status, 'response:', slackText)
        } else {
          console.log('Slack alert sent for lead', lead.id)
          await supabase
            .from('leads')
            .update({ slack_sent: true, slack_sent_at: new Date().toISOString() })
            .eq('id', lead.id)
        }
      }
    } catch (err) {
      console.error('Slack alert failed for lead', lead.id, err)
    }
  }


  // --- TEAMS ALERT ---
  if (email || phone) {
    try {
      if (client.teams_webhook_url && !wasSubmitted && !lead.teams_sent) {
        const score = Number(fields_completed ?? 0) >= 3 ? 'Hot' : Number(fields_completed ?? 0) >= 2 ? 'Warm' : 'Cold'
        const teamsMsg = {
          '@type': 'MessageCard',
          '@context': 'https://schema.org/extensions',
          themeColor: 'FF6B35',
          summary: `New Abandoned Lead - ${score}`,
          sections: [
            {
              activityTitle: `**New Abandoned Lead - ${score}**`,
              activitySubtitle: `Captured ${new Date().toLocaleString('en-US', { timeZone: 'America/Chicago' })}`,
              facts: [
                { name: 'Name', value: name || 'N/A' },
                { name: 'Email', value: email || 'N/A' },
                { name: 'Phone', value: phone || 'N/A' },
                { name: 'Fields Completed', value: `${fields_completed || 0}/${total_fields || 0}` },
              ],
              markdown: true
            }
          ]
        }

        const teamsRes = await fetch(client.teams_webhook_url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(teamsMsg),
        })
        const teamsText = await teamsRes.text()
        if (!teamsRes.ok) {
          console.error('Teams alert failed for lead', lead.id, 'status:', teamsRes.status, 'response:', teamsText)
        } else {
          console.log('Teams alert sent for lead', lead.id)
          await supabase
            .from('leads')
            .update({ teams_sent: true, teams_sent_at: new Date().toISOString() })
            .eq('id', lead.id)
        }
      }
    } catch (err) {
      console.error('Teams alert failed for lead', lead.id, err)
    }
  }


  // --- GOHIGHLEVEL SYNC ---
  if (name || email || phone) {
    try {
      if (client.ghl_webhook_url && !wasSubmitted && !lead.ghl_sent) {
        const score = Number(fields_completed ?? 0) >= 3 ? 'hot' : Number(fields_completed ?? 0) >= 2 ? 'warm' : 'cold'
        const ghlPayload = {
          source: 'ReCapture',
          firstName: name ? String(name).split(' ')[0] : null,
          lastName: name && String(name).split(' ').length > 1 ? String(name).split(' ').slice(1).join(' ') : null,
          email: email || null,
          phone: phone || null,
          tags: ['recapture', 'abandoned-form', 'lead-' + score],
          customField: {
            recapture_score: score,
            recapture_estimated_value: estimated_value,
            recapture_fields_completed: Number(fields_completed ?? 0),
            recapture_total_fields: Number(total_fields ?? 0),
            recapture_lead_id: lead.id,
            recapture_captured_at: new Date().toISOString(),
          }
        }

        const ghlRes = await fetch(client.ghl_webhook_url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(ghlPayload),
        })
        const ghlText = await ghlRes.text()
        if (!ghlRes.ok) {
          console.error('GHL sync failed for lead', lead.id, 'status:', ghlRes.status, 'response:', ghlText)
        } else {
          console.log('GHL sync sent for lead', lead.id)
          await supabase
            .from('leads')
            .update({ ghl_sent: true, ghl_sent_at: new Date().toISOString() })
            .eq('id', lead.id)
        }
      }
    } catch (err) {
      console.error('GHL sync failed for lead', lead.id, err)
    }
  }


  // --- OUTBOUND WEBHOOK ---
  if (name || email || phone) {
    try {
      if (client.webhook_url) {
        const webhookPayload = {
          event: 'lead.abandoned',
          timestamp: new Date().toISOString(),
          lead: {
            name: name || null,
            email: email || null,
            phone: phone || null,
            fields_completed: Number(fields_completed ?? 0),
            total_fields: Number(total_fields ?? 0),
            time_on_form: Number(time_on_form ?? 0),
            device_type: device_type || null,
            score: Number(fields_completed ?? 0) >= 3 ? 'hot' : Number(fields_completed ?? 0) >= 2 ? 'warm' : 'cold',
            estimated_value: estimated_value,
            form_data: form_data || null,
          }
        }

        await fetch(client.webhook_url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(webhookPayload),
        })
      }
    } catch (err) {
      console.error('Outbound webhook failed for lead', lead.id, err)
    }
  }

  // --- AD PLATFORM CONVERSIONS (Meta + Google) ---
  // Non-blocking: failures don't stop the recovery email. Both fire in
  // parallel for speed. Only triggers when lead has email or phone.
  if (email || phone) {
    type ConvResult = { success: boolean } | null
    let metaPromise: Promise<ConvResult> | null = null
    let googlePromise: Promise<ConvResult> | null = null

    // Fire conversions ONCE per lead, not on every heartbeat upsert.
    // track.js re-sends every 15s while the visitor is on the page, so
    // without this guard a single lead generates a stream of duplicate events.
    const { data: convState } = await supabase
      .from('leads')
      .select('meta_conversion_sent, google_conversion_sent')
      .eq('id', lead.id)
      .single()

    const metaAlreadySent = convState?.meta_conversion_sent === true
    const googleAlreadySent = convState?.google_conversion_sent === true

    if (!metaAlreadySent && client.meta_capi_enabled && client.meta_pixel_id && client.meta_access_token) {
      metaPromise = (
        sendMetaConversion({
          pixelId: client.meta_pixel_id,
          accessToken: client.meta_access_token,
          testEventCode: client.meta_test_event_code,
          leadEmail: (email as string) ?? null,
          leadPhone: (phone as string) ?? null,
          leadName: (name as string) ?? null,
          estimatedValue: signal_value,
          sessionId: (session_id as string) ?? null,
          eventSourceUrl: request.headers.get('referer') ?? undefined,
          ipAddress: request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? undefined,
          userAgent: request.headers.get('user-agent') ?? undefined,
        }).catch(err => {
          console.error('Meta CAPI dispatch error for lead', lead.id, err)
          return { success: false }
        })
      )
    }

    // google_ads_conversion_label is NOT required: it is the gtag snippet's
    // label and plays no part in uploadClickConversions. Requiring it here
    // meant a fully configured client who had not pasted a label never
    // dispatched at all.
    if (
      !googleAlreadySent &&
      client.google_ads_enabled &&
      client.google_ads_customer_id &&
      client.google_ads_conversion_id &&
      client.google_ads_refresh_token
    ) {
      googlePromise = (
        sendGoogleConversion({
          orderId: 'lead-' + lead.id,
          customerId: client.google_ads_customer_id,
          refreshToken: client.google_ads_refresh_token,
          conversionId: client.google_ads_conversion_id,
          conversionLabel: client.google_ads_conversion_label,
          leadEmail: (email as string) ?? null,
          leadPhone: (phone as string) ?? null,
          estimatedValue: signal_value,
        }).catch(err => {
          console.error('Google Ads dispatch error for lead', lead.id, err)
          return { success: false }
        })
      )
    }

    // Await both so the platform's own answer is in hand before we record
    // anything. Promise.allSettled "fulfils" a call that returned
    // { success: false }, so the settled state alone says nothing.
    if (metaPromise || googlePromise) {
      const [metaResult, googleResult] = await Promise.all([
        metaPromise ?? Promise.resolve(null),
        googlePromise ?? Promise.resolve(null),
      ])

      // Record which identifiers went with the event. Match quality is a
      // function of how many strong keys the platform had to resolve against,
      // so this is what lets us tell a client why their match rate is what it is.
      const matchKeys: string[] = []
      if (email) matchKeys.push('email')
      if (phone) matchKeys.push('phone')
      if (name) matchKeys.push('name')
      if (request.headers.get('x-forwarded-for')) matchKeys.push('ip')
      if (request.headers.get('user-agent')) matchKeys.push('user_agent')

      // Weighted: email and phone are the keys that actually resolve people.
      let strength = 0
      if (email) strength += 40
      if (phone) strength += 35
      if (name) strength += 10
      if (matchKeys.includes('ip')) strength += 8
      if (matchKeys.includes('user_agent')) strength += 7

      // Mark as sent so subsequent heartbeat upserts for this same lead
      // don't re-fire conversions.
      //
      // This flag records that the PLATFORM ACCEPTED the event, not that we
      // were configured to try. It previously keyed off the client's config
      // alone, so a dead pixel token stamped every lead as sent while Meta
      // received nothing, and the dashboard reported conversions that did not
      // exist. A flag that can lie to a client about their ad data is worse
      // than no flag. A failed send leaves it false and retries next beat.
      const convUpdate: Record<string, boolean | string | string[] | number> = {
        match_keys: matchKeys,
        match_strength: strength,
      }
      if (metaResult?.success === true) {
        convUpdate.meta_conversion_sent = true
      }
      if (googleResult?.success === true) {
        convUpdate.google_conversion_sent = true
        // Needed later if this lead gets disqualified: Google matches an
        // adjustment against the original conversion's timestamp.
        convUpdate.google_conversion_sent_at = new Date().toISOString()
      }
      if (Object.keys(convUpdate).length > 0) {
        await supabase.from('leads').update(convUpdate).eq('id', lead.id)
      }
    }
  }


  // --- ADMIN NOTIFICATION (every lead, every client) ---
  // Founder gets pinged on every captured lead, regardless of client settings.
  // Set ADMIN_NOTIFY_EMAIL in Vercel env to enable.
  if ((email || phone) && process.env.ADMIN_NOTIFY_EMAIL) {
    try {
      const score = Number(fields_completed ?? 0) >= 3 ? 'Hot' : Number(fields_completed ?? 0) >= 2 ? 'Warm' : 'Cold'
      const clientLabel = client.company_name || client.name || 'Unknown client'
      await sendEmailAlert({
        toEmail: process.env.ADMIN_NOTIFY_EMAIL,
        leadName: (name as string) ?? null,
        leadEmail: (email as string) ?? null,
        leadPhone: (phone as string) ?? null,
        formData: (form_data as Record<string, unknown>) ?? null,
        fieldsCompleted: Number(fields_completed ?? 0),
        totalFields: Number(total_fields ?? 0),
        clientCompanyName: '[ADMIN] ' + clientLabel + ' - ' + score + (wasSubmitted ? ' - SUBMITTED, no action' : ''),
      })
    } catch (err) {
      console.error('Admin notify failed for lead', lead.id, err)
    }
  }


  // --- AUTO-RECOVERY EMAIL ---

    // AI Voice Callback (Retell)
    if (client.ai_callback_enabled && phone && process.env.RETELL_API_KEY && !isQuietHours(client.quiet_hours_start, client.quiet_hours_end, client.timezone) && isWithinCallHours(client.ai_call_hours_start, client.ai_call_hours_end, client.timezone) && !optedOut && !botVerdict.isBot && !wasSubmitted) {
      try {
        const agentId = client.retell_agent_id || 'agent_f0c3170df59b32221bfebd7c7f'
        const phoneClean = String(phone).replace(/[^+\d]/g, '')
        const toNumber = phoneClean.startsWith('+') ? phoneClean : '+1' + String(phone).replace(/[^\d]/g, '')
        const retellRes = await fetch('https://api.retellai.com/v2/create-phone-call', {
          method: 'POST',
          headers: {
            'Authorization': 'Bearer ' + process.env.RETELL_API_KEY,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            from_number: '+18886060630',
            to_number: toNumber,
            agent_id: agentId,
            metadata: { recapture_client_id: client.id },
            retell_llm_dynamic_variables: {
              business_name: client.company_name || client.name || 'our office',
              lead_name: (name as string) || 'there',
              agent_name: client.ai_agent_name || 'Sarah',
              services: client.ai_services_list || '',
            },
          }),
        })
        const retellResult = await retellRes.json()
        console.error('Retell call triggered for lead', lead.id, retellResult.call_id || 'no-id')
      } catch (err) {
        console.error('Retell callback failed for lead', lead.id, err)
      }
    }

  if (!autoJunk && client.auto_email_enabled && email && client.plan !== 'essentials' && !optedOut && !botVerdict.isBot && !wasSubmitted) {
    const delayMinutes = client.email_delay_minutes ?? 0

    if (delayMinutes > 0) {
      const sendAfter = new Date(Date.now() + delayMinutes * 60 * 1000).toISOString()
      const scheduled = await supabase
        .from('leads')
        .update({ email_send_after: sendAfter })
        .eq('id', lead.id)
        .eq('email_sent', false)
        .in('status', ['abandoned', 'open'])
        .is('disqualified_at', null)
        .is('email_send_after', null)
      if (scheduled.error) console.error('Failed to schedule email', lead.id, scheduled.error.message)
    } else {
      try {
        const delivery = await sendEmailForLead(lead.id, true)
        if (!delivery.success) console.error('Auto email failed', lead.id)
      } catch { console.error('Auto email unavailable', lead.id) }
    }
  }

  return NextResponse.json(
    { success: true, lead_id: lead.id },
    {
      headers: {
        'Access-Control-Allow-Origin': '*',
      },
    }
  )
}
