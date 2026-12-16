import { signUnsubscribeToken } from './unsubscribe-token'
// MUST be the service-role client. This module runs only in API routes
// (track, send-recovery, cron/send-emails). It previously imported the ANON
// client, so row-level security blocked the lead lookup below: every call
// logged "Lead data: undefined" and returned "Lead not found" before reaching
// Resend. That is why no recovery email has ever been sent, for any client.
import { supabaseAdmin as supabase } from './supabase-admin'

// Signing lives in lib/unsubscribe-token.ts so that the half that mints a
// token and the half that checks it cannot drift apart, and so neither can
// fall back to a secret committed to this repository.

const DEFAULT_SUBJECT = 'Still interested in {service} at {business_name}?'

// Default body content — plain paragraphs, inserted into the HTML wrapper below.
// Clients can override this via message_template in the DB (also plain text / light HTML).
const DEFAULT_BODY_CONTENT = `<p>Hi {name},</p>

<p>We noticed you started a request for <strong>{service}</strong> but didn't complete it: no worries, life gets busy.</p>

<p>If you're still interested or have any questions, we'd be happy to help you get scheduled at your convenience.</p>`

function fill(template: string, vars: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (_, key) => vars[key] ?? '')
}

// Wraps any body content in a clean, professional HTML email shell.
// Always called — message_template is content *inside* this, never a replacement for it.
function buildHtml(bodyContent: string, vars: Record<string, string>): string {
  const { business_name, booking_url, brand_color } = vars

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Message from ${business_name}</title>
</head>
<body style="margin:0;padding:0;background:#f5f5f5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI','Helvetica Neue',Arial,sans-serif;">

  <div style="max-width:580px;margin:40px auto 60px;background:#ffffff;border-radius:8px;overflow:hidden;border:1px solid #e4e4e7;">

    <!-- Top accent bar -->
    <div style="height:4px;background:${brand_color || '#ff6b35'};"></div>

    <!-- Header -->
    <div style="padding:32px 40px 24px;border-bottom:1px solid #f0f0f0;">
      <p style="margin:0;font-size:13px;font-weight:600;color:#71717a;letter-spacing:0.02em;">${business_name}</p>
    </div>

    <!-- Body -->
    <div style="padding:32px 40px;font-size:15px;line-height:1.75;color:#3f3f46;">
      ${bodyContent}
    </div>

    <!-- CTA -->
    ${booking_url && booking_url !== '#' ? `
    <div style="padding:0 40px 36px;">
      <a href="${booking_url}"
         style="display:inline-block;background:${brand_color || '#ff6b35'};color:#ffffff;text-decoration:none;padding:12px 28px;border-radius:6px;font-size:14px;font-weight:600;">
        Book Your Appointment
      </a>
    </div>
    ` : ''}

    <!-- Divider -->
    <div style="margin:0 40px;border-top:1px solid #f0f0f0;"></div>

    <!-- Footer (CAN-SPAM compliant) -->
    <div style="padding:24px 40px;font-size:12px;color:#a1a1aa;line-height:1.6;">
      ${(vars.contact_phone || vars.contact_email) ? `<p style="margin:0 0 8px;">Questions? ${vars.contact_phone ? `Call us at <a href="tel:${vars.contact_phone}" style="color:#71717a;text-decoration:none;">${vars.contact_phone}</a>` : ''}${vars.contact_phone && vars.contact_email ? ' or email ' : ''}${vars.contact_email ? `<a href="mailto:${vars.contact_email}" style="color:#ff6b35;text-decoration:none;">${vars.contact_email}</a>` : ''}</p>` : ''}
      <p style="margin:0 0 4px;">You're receiving this email because you started filling out a form on <strong style="color:#71717a;">${business_name}</strong> and didn't complete it. If you'd prefer not to receive these recovery messages, you can <a href="${vars.unsubscribe_url}" style="color:#71717a;text-decoration:underline;">unsubscribe here</a>.</p>
      ${vars.business_address ? `<p style="margin:0 0 4px;">${business_name}, ${vars.business_address}</p>` : ''}
      ${vars.email_footer ? `<p style="margin:0 0 4px;">${vars.email_footer}</p>` : ''}
      ${vars.company_tagline ? `<p style="margin:0 0 4px;font-style:italic;">${vars.company_tagline}</p>` : ''}
      <p style="margin:0;">Powered by <a href="https://userecapture.com" style="color:${brand_color || '#ff6b35'};text-decoration:none;">ReCapture</a></p>
    </div>

  </div>

</body>
</html>`
}

export type EmailResult =
  | { success: true; skipped?: true; id?: string }
  | { success: false; error: string }

export async function sendEmailForLead(leadId: string, automatic = false): Promise<EmailResult> {
  console.log('sendEmailForLead called:', leadId)

  // ── 1. Fetch lead ──────────────────────────────────────────────────────────
  const { data: lead, error: leadError } = await supabase
    .from('leads')
    .select('id, name, email, phone, status, suspected_bot, disqualified_at, email_sent, form_data, client_id')
    .eq('id', leadId)
    .single()



  if (leadError || !lead) return { success: false, error: 'Lead not found' }
  if (!lead.email)      return { success: false, error: 'Lead has no email address' }
  if (lead.disqualified_at || lead.suspected_bot ||
      !['abandoned', 'open'].includes(lead.status)) return { success: true, skipped: true }
  if (lead.email_sent)  return { success: true, skipped: true }

  // ── 1b. Do-not-contact gate ────────────────────────────────────────────────
  // One list, enforced across channels: an SMS STOP or a voice opt-out
  // suppresses email for the same person, and vice versa. Checked on every
  // identifier we hold for the lead, scoped to the client who owns it.
  {
    const identifiers = [lead.email, (lead as { phone?: string | null }).phone]
      .filter((v): v is string => typeof v === 'string' && v.trim().length > 0)
      .map(v => v.trim().toLowerCase())

    if (identifiers.length > 0) {
      const { data: dnc, error: dncError } = await supabase
        .from('do_not_contact')
        .select('identifier_value')
        .eq('client_id', lead.client_id)
        .in('identifier_value', identifiers)
        .limit(1)

      // If the lookup itself fails we do not send. Failing open here would mean
      // contacting someone who asked us not to.
      if (dncError) {
        console.error('[dnc] lookup failed, refusing send:', dncError)
        return { success: false, error: 'Suppression check unavailable' }
      }
      if (dnc && dnc.length > 0) {
        console.log('[dnc] suppressed:', leadId)
        return { success: true, skipped: true }
      }
    }
  }

  // ── 2. Fetch client ────────────────────────────────────────────────────────
  const { data: client, error: clientError } = await supabase
    .from('clients')
    .select('id, name, message_template, booking_url, from_email, email_header, sender_name, contact_phone, contact_email, reply_to_email, email_footer, brand_color, company_tagline, active, plan, auto_email_enabled, business_address')
    .eq('id', lead.client_id)
    .single()

  if (clientError || !client) return { success: false, error: 'Client not found' }

  if (!client.active || (automatic && (!client.auto_email_enabled || client.plan === 'essentials'))) {
    return { success: true, skipped: true }
  }

  // ── 3. Build template variables ────────────────────────────────────────────
  const formData = (lead.form_data as Record<string, string>) ?? {}
  const service =
    formData.service ||
    formData.service_interest ||
    formData.service_type ||
    formData.interested_in ||
    'your inquiry'

  const firstName = (lead.name ?? 'there').split(' ')[0]

  // sender_name: shown in the email "from" field. Falls back to the part of
  // client.name before " - " (e.g. "ESD Health - Sleep Diagnostics" → "ESD Health").
  const senderName: string =
    client.sender_name ??
    (client.name.includes(' - ') ? client.name.split(' - ')[0].trim() : client.name)

  // email_header: shown inside the email body. Separate from the sender name so
  // it can be a tagline (e.g. "Effortless Sleep Diagnostics") rather than a legal name.
  const emailHeader: string = client.email_header ?? client.name

  // Build signed unsubscribe URL -- token is HMAC-signed so it can't be forged.
  // No secret means no honourable unsubscribe link, and a marketing email whose
  // opt-out does not work is worse than one that never goes out, so this stops
  // rather than sending something the recipient cannot get away from.
  const unsubToken = signUnsubscribeToken(lead.id)
  if (!unsubToken) {
    return { success: false, error: 'Unsubscribe secret not configured; refusing to send' }
  }
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'https://www.userecapture.com'
  const unsubscribeUrl = `${baseUrl}/api/unsubscribe?token=${encodeURIComponent(unsubToken)}`

  const vars: Record<string, string> = {
    name:           firstName,
    business_name:  emailHeader,
    service,
    booking_url:    client.booking_url    ?? '#',
    contact_phone:  (client as any).contact_phone  ?? '',
    contact_email:  (client as any).contact_email  ?? '',
    brand_color:    (client as any).brand_color     ?? '#ff6b35',
    email_footer:   (client as any).email_footer    ?? '',
    company_tagline:(client as any).company_tagline ?? '',
    business_address:(client as any).business_address ?? '',
    unsubscribe_url: unsubscribeUrl,
  }

  const subject = fill(DEFAULT_SUBJECT, vars)

  // message_template is body *content* (paragraphs), not a full HTML document.
  // Always wrap it in the HTML shell so it renders properly in every email client.
  const bodyContent = fill(client.message_template ?? DEFAULT_BODY_CONTENT, vars)
  const html        = buildHtml(bodyContent, vars)

  // ── 4. Send via Resend ─────────────────────────────────────────────────────
  // Sender address. onboarding@resend.dev is NOT usable here: Resend only
  // delivers from it to the account owner's own address, so every real lead
  // was rejected. Default to our own verified domain and carry the client's
  // business name as the display name. A client only needs from_email set
  // once their own domain is verified in Resend.
  const DEFAULT_FROM = 'recovery@userecapture.com'
  const from = client.from_email
    ? `${senderName} <${client.from_email}>`
    : `${senderName} <${DEFAULT_FROM}>`

  let emailId: string
  try {
    const key = process.env.RESEND_API_KEY
    if (!key) return { success: false, error: 'Email unavailable' }
    const replyTo = client.reply_to_email
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: 'Bearer ' + key,
        'Content-Type': 'application/json',
        'Idempotency-Key': 'recovery-' + lead.id,
      },
      body: JSON.stringify({ from, to: [lead.email], subject, html,
        ...(replyTo ? { reply_to: replyTo } : {}) }),
      signal: AbortSignal.timeout(8000),
    })
    const data = await response.json()
    if (!response.ok || !data?.id) return { success: false, error: 'Delivery unconfirmed' }
    emailId = data.id
  } catch (err) {
    const detail = err instanceof Error ? err.message : String(err)
    console.log('Resend error:', detail)
    return { success: false, error: detail }
  }

  // ── 5. Mark lead as emailed ────────────────────────────────────────────────
  const updateFields = { email_sent: true, email_sent_at: new Date().toISOString(), email_send_after: null }
  const { error: updateError } = await supabase
    .from('leads')
    .update(updateFields)
    .eq('id', leadId)

  if (updateError) {
    console.error('Failed to update email_sent flag:', updateError.message)
    return { success: false, error: 'Delivery receipt could not be saved' }
  }

  return { success: true, id: emailId }
}

// Shared by the 15-minute guard and the dedicated cron endpoint.
// Never replay an old backlog. The retry window stays inside provider deduplication.
export async function processDueEmails() {
  const now = Date.now()
  const { data, error } = await supabase.from('leads')
    .select('id, email_send_after')
    .eq('email_sent', false)
    .in('status', ['abandoned', 'open'])
    .is('disqualified_at', null)
    .or('suspected_bot.is.null,suspected_bot.eq.false')
    .not('email', 'is', null)
    .gte('email_send_after', new Date(now - 2 * 60 * 60 * 1000).toISOString())
    .lte('email_send_after', new Date(now).toISOString())
    .order('email_send_after')
    .limit(40)
  if (error || !data) throw new Error('Could not read scheduled email')
  let sent = 0, failed = 0, skipped = 0
  for (const row of data) {
    try {
      const result = await sendEmailForLead(row.id, true)
      if (!result.success) failed++
      else if (!result.skipped) sent++
      else {
        skipped++
        const cleared = await supabase.from('leads').update({ email_send_after: null })
          .eq('id', row.id).eq('email_send_after', row.email_send_after)
        if (cleared.error) failed++
      }
    } catch { failed++ }
  }
  return {processed: data.length, sent, failed, skipped}
}
