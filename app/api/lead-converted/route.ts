import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { sendMetaConversion, sendGoogleConversion, addToSuppressionAudience } from '@/lib/ad-conversions'
import { authorizeLead } from '@/lib/lead-auth'

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)

export async function POST(request: Request) {
  try {
    const { lead_id, converted_value, token } = await request.json()

    if (!lead_id) {
      return NextResponse.json({ error: 'lead_id required' }, { status: 400 })
    }

    // This route files a Purchase conversion at a caller-supplied value and
    // adds the person to a suppression audience. It took a lead_id and nothing
    // else. The caller now has to own the lead.
    const auth = await authorizeLead(token, lead_id)
    if (!auth.ok) {
      return NextResponse.json({ error: auth.error }, { status: auth.status })
    }

    const value = Number(converted_value ?? 0)
    if (typeof converted_value !== 'number' || !Number.isFinite(value) || value <= 0) {
      return NextResponse.json({ error: 'converted_value must be greater than zero' }, { status: 400 })
    }

    // Load the lead and its client
    const { data: lead, error: leadErr } = await supabase
      .from('leads')
      .select('id, client_id, session_id, name, email, phone, purchase_conversion_sent')
      .eq('id', lead_id)
      .single()

    if (leadErr || !lead) {
      return NextResponse.json({ error: 'lead not found' }, { status: 404 })
    }

    // Always record the value, even if we cannot dispatch conversions
    const saved = await supabase
      .from('leads')
      .update({ converted_value: value, status: 'converted', guard_cleared_at: new Date().toISOString(), email_send_after: null })
      .eq('id', lead_id).select('id').single()

    if (saved.error) return NextResponse.json({ error: 'Could not save sale' }, { status: 500 })

    if (lead.purchase_conversion_sent) {
      return NextResponse.json({ success: true, already_sent: true })
    }

    const { data: client } = await supabase
      .from('clients')
      .select('meta_capi_enabled, meta_pixel_id, meta_access_token, meta_test_event_code, meta_ad_account_id, meta_suppression_audience_id, google_ads_enabled, google_ads_customer_id, google_ads_conversion_id, google_ads_conversion_label, google_ads_refresh_token')
      .eq('id', lead.client_id)
      .single()

    if (!client) {
      return NextResponse.json({ success: true, dispatched: false, failed: ['account lookup'] })
    }

    const jobs = new Map<string, () => Promise<{success: boolean}>>()
    const failed: string[] = []

    if (client.meta_capi_enabled && client.meta_pixel_id && client.meta_access_token) {
      jobs.set("Meta", () => sendMetaConversion({
          pixelId: client.meta_pixel_id,
          accessToken: client.meta_access_token,
          testEventCode: client.meta_test_event_code,
          leadEmail: lead.email,
          leadPhone: lead.phone,
          leadName: lead.name,
          estimatedValue: value,
          eventName: 'Purchase',
          sessionId: lead.session_id || lead.id,
        }))
    } else if (client.meta_capi_enabled) failed.push('Meta')

    if (
      client.google_ads_enabled &&
      client.google_ads_customer_id &&
      client.google_ads_conversion_id &&
      client.google_ads_refresh_token
    ) {
      jobs.set("Google", () => sendGoogleConversion({
          orderId: "purchase-" + lead.id,
          customerId: client.google_ads_customer_id,
          refreshToken: client.google_ads_refresh_token,
          conversionId: client.google_ads_conversion_id,
          conversionLabel: client.google_ads_conversion_label,
          leadEmail: lead.email,
          leadPhone: lead.phone,
          estimatedValue: value,
        }))
    } else if (client.google_ads_enabled) failed.push('Google')

    // Suppression: stop paying to advertise to someone who already converted.
    if (client.meta_ad_account_id && client.meta_access_token && (lead.email || lead.phone)) {
      try {
        const sup = await addToSuppressionAudience({
          adAccountId: client.meta_ad_account_id,
          accessToken: client.meta_access_token,
          audienceId: client.meta_suppression_audience_id,
          email: lead.email,
          phone: lead.phone,
        })
        if (sup.success) {
          await supabase.from('leads').update({ suppressed_at: new Date().toISOString() }).eq('id', lead_id)
          if (sup.audienceId && sup.audienceId !== client.meta_suppression_audience_id) {
            await supabase.from('clients').update({ meta_suppression_audience_id: sup.audienceId }).eq('id', lead.client_id)
          }
        }
      } catch (e) {
        console.error('suppression failed', lead.id, e)
      }
    }

    // Retry only an unconfirmed upload. Keep provider deduplication IDs stable.
    await Promise.all(Array.from(jobs, async ([platform, send]) => {
      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          if ((await send()).success === true) return
        } catch { /* report below */ }
        if (!attempt) await new Promise(resolve => setTimeout(resolve, 350))
      }
      failed.push(platform)
    }))
    const dispatched = jobs.size > 0 && failed.length === 0
    if (dispatched) {
      const receipt = await supabase.from('leads')
        .update({ purchase_conversion_sent: true })
        .eq('id', lead_id).select('id').single()
      if (receipt.error) failed.push('delivery record')
    }
    if (failed.length) console.error('Unconfirmed purchase', lead.id, failed)
    return NextResponse.json({ success: true, dispatched, failed, value })
  } catch (err) {
    console.error('lead-converted error', err)
    return NextResponse.json({ error: 'internal error' }, { status: 500 })
  }
}
