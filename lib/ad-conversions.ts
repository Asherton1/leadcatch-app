import crypto from 'crypto'

// SHA256 hash for PII (Meta + Google both require this for emails/phones/names)
function sha256(value: string | null | undefined): string | null {
  if (!value) return null
  return crypto.createHash('sha256').update(value.trim().toLowerCase()).digest('hex')
}

function hashPhone(phone: string | null | undefined): string | null {
  if (!phone) return null
  const digits = phone.replace(/\D/g, '')
  if (!digits) return null
  const e164 = digits.length === 10 ? '1' + digits : digits
  return crypto.createHash('sha256').update(e164).digest('hex')
}

// ─────────────────────────────────────────────────────────────────
// META (Facebook) Conversions API
// ─────────────────────────────────────────────────────────────────

interface MetaConversionPayload {
  pixelId: string
  accessToken: string
  testEventCode?: string | null
  leadEmail: string | null
  leadPhone: string | null
  leadName: string | null
  estimatedValue: number
  eventName?: 'Lead' | 'Purchase' | 'DisqualifiedLead'
  sessionId?: string | null
  eventSourceUrl?: string
  ipAddress?: string
  userAgent?: string
}

export async function sendMetaConversion(payload: MetaConversionPayload) {
  const {
    pixelId, accessToken, testEventCode,
    leadEmail, leadPhone, leadName, estimatedValue, sessionId,
    eventName = 'Lead',
    eventSourceUrl, ipAddress, userAgent,
  } = payload

  if (!pixelId || !accessToken) {
    console.error('Meta CAPI skipped — missing pixelId or accessToken')
    return { success: false, error: 'missing_credentials' }
  }

  let firstName: string | null = null
  let lastName: string | null = null
  if (leadName) {
    const parts = leadName.trim().split(/\s+/)
    firstName = parts[0] ?? null
    lastName = parts.length > 1 ? parts.slice(1).join(' ') : null
  }

  const userData: Record<string, string | string[]> = {}
  if (leadEmail) userData.em = [sha256(leadEmail) as string]
  if (leadPhone) userData.ph = [hashPhone(leadPhone) as string]
  if (firstName) userData.fn = [sha256(firstName) as string]
  if (lastName) userData.ln = [sha256(lastName) as string]
  if (ipAddress) userData.client_ip_address = ipAddress
  if (userAgent) userData.client_user_agent = userAgent

  // Deterministic event_id so Meta can dedupe against the client's browser
  // pixel and so retries never double-count. Same lead => same id, always.
  const eventId = sessionId
    ? `rc_${eventName === 'Purchase' ? 'p_' : ''}${crypto.createHash('sha256').update(eventName + ':' + sessionId).digest('hex').slice(0, 22)}`
    : `rc_${crypto.randomBytes(12).toString('hex')}`

  const eventData: Record<string, unknown> = {
    event_name: eventName,
    event_id: eventId,
    event_time: Math.floor(Date.now() / 1000),
    action_source: 'website',
    user_data: userData,
    custom_data: {
      currency: 'USD',
      value: estimatedValue,
      lead_event_source: 'ReCapture',
      content_name: eventName === 'Purchase' ? 'Recovered Lead Converted' : 'Pre-Submission Intent',
    },
  }
  if (eventSourceUrl) eventData.event_source_url = eventSourceUrl

  const body: Record<string, unknown> = { data: [eventData] }
  if (testEventCode) body.test_event_code = testEventCode

  const url = `https://graph.facebook.com/v19.0/${pixelId}/events?access_token=${encodeURIComponent(accessToken)}`

  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
    const result = await res.json()
    if (res.ok && Number(result?.events_received) > 0) {
      console.log('Meta CAPI success — events_received:', result.events_received, 'fbtrace_id:', result.fbtrace_id)
      return { success: true, events_received: result.events_received, fbtrace_id: result.fbtrace_id }
    }
    console.error('Meta CAPI failed:', res.status, JSON.stringify(result))
    return { success: false, status: res.status, error: result }
  } catch (err) {
    console.error('Meta CAPI error:', err)
    return { success: false, error: String(err) }
  }
}

// ─────────────────────────────────────────────────────────────────
// GOOGLE ADS — Click Conversions Upload via Google Ads API
// ─────────────────────────────────────────────────────────────────
// Uses uploadClickConversions endpoint with hashed user identifiers
// (enhanced conversions for leads). Requires:
// - Developer Token (you, ReCapture's Google Ads MCC)
// - OAuth refresh token (per customer, granted via /api/auth/google-ads)
// - Customer ID (per customer's Google Ads account)

const GOOGLE_ADS_API_VERSION = 'v17'
const GOOGLE_OAUTH_TOKEN_URL = 'https://oauth2.googleapis.com/token'

async function getGoogleAccessToken(refreshToken: string): Promise<string | null> {
  const clientId = process.env.GOOGLE_OAUTH_CLIENT_ID
  const clientSecret = process.env.GOOGLE_OAUTH_CLIENT_SECRET
  if (!clientId || !clientSecret) {
    console.error('Google OAuth env vars missing')
    return null
  }
  try {
    const res = await fetch(GOOGLE_OAUTH_TOKEN_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: clientId,
        client_secret: clientSecret,
        refresh_token: refreshToken,
        grant_type: 'refresh_token',
      }),
    })
    if (!res.ok) {
      console.error('Google OAuth token refresh failed:', res.status, await res.text())
      return null
    }
    const data = await res.json() as { access_token?: string }
    return data.access_token ?? null
  } catch (err) {
    console.error('Google OAuth token refresh error:', err)
    return null
  }
}

interface GoogleConversionPayload {
  orderId?: string
  customerId: string           // "1234567890" (no dashes)
  refreshToken: string         // OAuth refresh token from /api/auth/google-ads
  conversionId: string         // "AW-12345678"
  conversionLabel: string      // "abc-DEFGhij_kLmN"
  leadEmail: string | null
  leadPhone: string | null
  estimatedValue: number
  gclid?: string | null
}

export async function sendGoogleConversion(payload: GoogleConversionPayload) {
  const {
    customerId, refreshToken, conversionId, conversionLabel,
    leadEmail, leadPhone, estimatedValue, gclid,
  } = payload

  const developerToken = process.env.GOOGLE_ADS_DEVELOPER_TOKEN
  if (!developerToken) {
    console.error('Google Ads skipped — GOOGLE_ADS_DEVELOPER_TOKEN env var missing')
    return { success: false, error: 'missing_developer_token' }
  }

  // conversionLabel is deliberately NOT required here. It is the gtag snippet's
  // label and plays no part in uploadClickConversions, which addresses the
  // conversion action by resource name. Requiring it meant any client who had
  // not pasted a label had every upload silently skipped as "missing
  // credentials" while looking fully configured. The adjustment path below
  // never required it, so the two were inconsistent.
  if (!customerId || !refreshToken || !conversionId) {
    console.error('Google Ads skipped — missing required fields', {
      hasCustomerId: !!customerId, hasRefreshToken: !!refreshToken, hasConversionId: !!conversionId,
    })
    return { success: false, error: 'missing_credentials' }
  }

  const accessToken = await getGoogleAccessToken(refreshToken)
  if (!accessToken) {
    return { success: false, error: 'oauth_token_refresh_failed' }
  }

  // Conversion action resource: customers/{customer}/conversionActions/{conversion}
  // Conversion ID format: "AW-12345678" → numeric portion only
  const conversionIdNumeric = conversionId.replace(/^AW-/, '')
  const conversionActionResource = `customers/${customerId}/conversionActions/${conversionIdNumeric}`
  // Logged so a wrong value is diagnosable: this must be the numeric conversion
  // ACTION id, not the AW-xxxx conversion id from the gtag snippet.
  console.log('Google Ads conversion action:', conversionActionResource)

  const userIdentifiers: Array<Record<string, string>> = []
  if (leadEmail) userIdentifiers.push({ hashedEmail: sha256(leadEmail) as string })
  if (leadPhone) userIdentifiers.push({ hashedPhoneNumber: hashPhone(leadPhone) as string })

  const conversion: Record<string, unknown> = {
    ...(payload.orderId ? { orderId: payload.orderId } : {}),
    conversionAction: conversionActionResource,
    conversionDateTime: new Date().toISOString().replace('T', ' ').replace(/\.\d{3}Z$/, '+00:00'),
    conversionValue: estimatedValue,
    currencyCode: 'USD',
  }
  if (gclid) {
    conversion.gclid = gclid
  } else {
    conversion.userIdentifiers = userIdentifiers
  }

  const url = `https://googleads.googleapis.com/${GOOGLE_ADS_API_VERSION}/customers/${customerId}:uploadClickConversions`

  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'developer-token': developerToken,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        conversions: [conversion],
        partialFailure: true,
        validateOnly: false,
      }),
    })
    const result = await res.json()
    if (res.ok && !result?.partialFailureError && result?.results?.[0]?.conversionAction === conversionActionResource) {
      console.log('Google Ads conversion uploaded for customer', customerId, 'label', conversionLabel)
      return { success: true, result }
    }
    console.error('Google Ads upload failed:', res.status, JSON.stringify(result))
    return { success: false, status: res.status, error: result }
  } catch (err) {
    console.error('Google Ads upload error:', err)
    return { success: false, error: String(err) }
  }
}

// ─────────────────────────────────────────────────────────────────
// META — Suppression audience for closed-won customers
// ─────────────────────────────────────────────────────────────────
// When a recovered lead converts, the client is still paying to show
// ads to that person. Pushing them into a Custom Audience the client
// excludes from their campaigns stops that spend. Requires an ad
// account id and a token with ads_management scope.

interface SuppressionPayload {
  adAccountId: string
  accessToken: string
  audienceId?: string | null
  audienceName?: string
  email: string | null
  phone: string | null
}

export async function addToSuppressionAudience(payload: SuppressionPayload) {
  const { adAccountId, accessToken, audienceName = 'ReCapture | Converted (Exclude)' } = payload
  let { audienceId } = payload

  if (!adAccountId || !accessToken) {
    return { success: false, error: 'missing_credentials' }
  }
  if (!payload.email && !payload.phone) {
    return { success: false, error: 'no_identifier' }
  }

  const acct = adAccountId.startsWith('act_') ? adAccountId : `act_${adAccountId}`

  try {
    // Create the audience once, then reuse its id on every future convert.
    if (!audienceId) {
      const createRes = await fetch(
        `https://graph.facebook.com/v19.0/${acct}/customaudiences?access_token=${encodeURIComponent(accessToken)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: audienceName,
            subtype: 'CUSTOM',
            description: 'Leads recovered by ReCapture that went on to convert. Exclude from prospecting campaigns.',
            customer_file_source: 'BOTH_USER_AND_PARTNER_PROVIDED',
          }),
        }
      )
      const created = await createRes.json()
      if (!createRes.ok || !created.id) {
        console.error('Suppression audience create failed:', createRes.status, JSON.stringify(created))
        return { success: false, status: createRes.status, error: created }
      }
      audienceId = created.id as string
    }

    const schema: string[] = []
    const row: string[] = []
    if (payload.email) { schema.push('EMAIL'); row.push(sha256(payload.email) as string) }
    if (payload.phone) { schema.push('PHONE'); row.push(hashPhone(payload.phone) as string) }

    const addRes = await fetch(
      `https://graph.facebook.com/v19.0/${audienceId}/users?access_token=${encodeURIComponent(accessToken)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ payload: { schema, data: [row] } }),
      }
    )
    const added = await addRes.json()
    if (!addRes.ok) {
      console.error('Suppression add failed:', addRes.status, JSON.stringify(added))
      return { success: false, status: addRes.status, error: added, audienceId }
    }

    return { success: true, audienceId, received: added.num_received ?? 1 }
  } catch (err) {
    console.error('Suppression audience error:', err)
    return { success: false, error: String(err) }
  }
}

/**
 * Retracts the value of a conversion already uploaded to Google Ads.
 *
 * Meta has no true negative, so the best available there is a zero-value event.
 * Google does have one: a RETRACTION adjustment removes the conversion from the
 * account entirely, so Smart Bidding stops treating that person as a win and
 * stops looking for more like them.
 *
 * Needs the original conversion's timestamp to match the row, which is why we
 * record google_conversion_sent_at when the conversion first goes out.
 */
export async function sendGoogleAdjustment(payload: {
  customerId: string
  refreshToken: string
  conversionId: string
  conversionLabel: string
  leadEmail?: string | null
  leadPhone?: string | null
  gclid?: string | null
  originalConversionAt: string
}) {
  const {
    customerId, refreshToken, conversionId,
    leadEmail, leadPhone, gclid, originalConversionAt,
  } = payload

  const developerToken = process.env.GOOGLE_ADS_DEVELOPER_TOKEN
  if (!developerToken) {
    console.error('Google adjustment skipped — GOOGLE_ADS_DEVELOPER_TOKEN missing')
    return { success: false, error: 'missing_developer_token' }
  }
  if (!customerId || !refreshToken || !conversionId) {
    console.error('Google adjustment skipped — missing credentials')
    return { success: false, error: 'missing_credentials' }
  }
  if (!originalConversionAt) {
    return { success: false, error: 'no_original_conversion' }
  }

  const accessToken = await getGoogleAccessToken(refreshToken)
  if (!accessToken) return { success: false, error: 'oauth_token_refresh_failed' }

  const fmt = (iso: string) =>
    new Date(iso).toISOString().replace('T', ' ').replace(/\.\d{3}Z$/, '+00:00')

  const conversionIdNumeric = conversionId.replace(/^AW-/, '')
  const conversionActionResource = `customers/${customerId}/conversionActions/${conversionIdNumeric}`

  const adjustment: Record<string, unknown> = {
    conversionAction: conversionActionResource,
    adjustmentType: 'RETRACTION',
    adjustmentDateTime: fmt(new Date().toISOString()),
    gclidDateTimePair: {
      conversionDateTime: fmt(originalConversionAt),
      ...(gclid ? { gclid } : {}),
    },
  }

  // Without a gclid, Google matches on hashed identifiers instead.
  if (!gclid) {
    const ids: Array<Record<string, string>> = []
    if (leadEmail) ids.push({ hashedEmail: sha256(leadEmail) as string })
    if (leadPhone) ids.push({ hashedPhoneNumber: hashPhone(leadPhone) as string })
    if (ids.length === 0) return { success: false, error: 'no_identifiers' }
    adjustment.userIdentifiers = ids
    delete adjustment.gclidDateTimePair
    adjustment.orderId = undefined
  }

  const url = `https://googleads.googleapis.com/${GOOGLE_ADS_API_VERSION}/customers/${customerId}:uploadConversionAdjustments`

  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'developer-token': developerToken,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        conversionAdjustments: [adjustment],
        partialFailure: true,
      }),
    })

    const body = await res.json()
    if (!res.ok) {
      console.error('Google adjustment failed:', res.status, JSON.stringify(body).slice(0, 400))
      return { success: false, error: `http_${res.status}` }
    }
    if (body.partialFailureError) {
      console.error('Google adjustment partial failure:', JSON.stringify(body.partialFailureError).slice(0, 400))
      return { success: false, error: 'partial_failure' }
    }
    return { success: true }
  } catch (e) {
    console.error('Google adjustment exception:', e)
    return { success: false, error: 'exception' }
  }
}
