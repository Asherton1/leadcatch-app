import { NextRequest, NextResponse } from 'next/server'
import Stripe from 'stripe'
import { createClient } from '@supabase/supabase-js'
import { Resend } from 'resend'

export const dynamic = 'force-dynamic'

// Enterprise price ID → plan tier mapping
const ENTERPRISE_PRICE_MAP: Record<string, { tier: string; name: string; price: number }> = {
  'price_1TSN1bQlw53EpkIRAhTlUQaA': { tier: 'enterprise_starter', name: 'Enterprise Starter', price: 1997 },
  'price_1TSN2QQlw53EpkIRpPdPfQrz': { tier: 'enterprise_growth',  name: 'Enterprise Growth',  price: 3997 },
  'price_1TSN39Qlw53EpkIRaxpQYNqS': { tier: 'enterprise_scale',   name: 'Enterprise Scale',   price: 6997 },
  'price_1TSN3lQlw53EpkIRoWL8F2aj': { tier: 'enterprise_custom',  name: 'Enterprise Custom',  price: 15000 },
}

export async function POST(req: NextRequest) {
  const stripe = new Stripe(process.env.STRIPE_SECRET_KEY ?? '', {
    apiVersion: '2026-03-25.dahlia',
  })

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL ?? '',
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
  )

  const body = await req.text()
  const sig = req.headers.get('stripe-signature')

  if (!sig) {
    return NextResponse.json({ error: 'Missing signature' }, { status: 400 })
  }

  let event: Stripe.Event
  try {
    event = stripe.webhooks.constructEvent(body, sig, process.env.STRIPE_WEBHOOK_SECRET!)
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Webhook verification failed'
    console.error('[webhook] Signature verification failed:', msg)
    return NextResponse.json({ error: msg }, { status: 400 })
  }

  // Re-read Stripe so delayed, duplicate and out-of-order events converge.
  async function sync(id:string, customer:string, paidAt?:string, restart?:Stripe.Checkout.Session, failedInvoice?:string) {
    const sub=await stripe.subscriptions.retrieve(id)
    const owner=typeof sub.customer==='string'?sub.customer:sub.customer.id
    if (owner!==customer || !sub.items.data.length) throw Error('Subscription mismatch')
    const price=sub.items.data[0].price.id
    const plan=price===process.env.STRIPE_PRICE_ID_GROUP?'group':
      price===process.env.STRIPE_PRICE_ID?'pro':price===process.env.STRIPE_PRICE_ID_ESSENTIALS?'essentials':
      ENTERPRISE_PRICE_MAP[price]?.tier
    const iso=(value:number|null|undefined)=>value?new Date(value*1000).toISOString():null
    const end=iso(sub.items.data[0].current_period_end)
    const latest=typeof sub.latest_invoice==='string'?sub.latest_invoice:sub.latest_invoice?.id
    const failed=failedInvoice && failedInvoice===latest && sub.status==='past_due'
    const values={
      active:!failed && (sub.status==='active'||sub.status==='trialing'),
      billing_status:sub.status,
      billing_cancel_at:iso(sub.cancel_at) || (sub.cancel_at_period_end?end:null),
      billing_period_end:end,
      trial_ends_at:sub.status==='trialing'?iso(sub.trial_end):null,
      ...(plan?{plan}:{}),
      ...(paidAt && sub.status==='active'?{last_payment_at:paidAt}:{}),
    }
    let update=supabase.from('clients').update({...values,stripe_subscription_id:id})
      .eq('stripe_customer_id',customer)
    if (restart) {
      const meta=restart.metadata
      if (!meta?.rc_restart || !meta.previous || !meta.supabase_user_id ||
          restart.client_reference_id!==meta.rc_restart || sub.metadata.rc_restart!==meta.rc_restart ||
          sub.metadata.supabase_user_id!==meta.supabase_user_id || sub.metadata.previous!==meta.previous ||
          !plan || sub.status!=='active' || restart.payment_status!=='paid') return
      update=update.eq('id',meta.rc_restart).eq('user_id',meta.supabase_user_id)
      update=meta.previous==='none'?update.is('stripe_subscription_id',null):update.eq('stripe_subscription_id',meta.previous)
    } else {
      update=update.eq('stripe_subscription_id',id)
    }
    const result=await update
    if (result.error) throw Error('Subscription write failed')
  }

  try {
  switch (event.type) {
    case 'invoice.payment_succeeded': {
      const invoice = event.data.object as Stripe.Invoice
      const customerId = typeof invoice.customer === 'string' ? invoice.customer : invoice.customer?.id
      if (customerId) {
        const ref=invoice.parent?.subscription_details?.subscription
        const id=typeof ref==='string'?ref:ref?.id
        if (id) await sync(id,customerId,invoice.amount_paid>0 && invoice.status==='paid'
          ?new Date((invoice.status_transitions.paid_at ?? event.created)*1000).toISOString():undefined)
        if (
          process.env.PARTNER_LEDGER_ENABLED === 'true' && event.livemode &&
          invoice.currency === 'usd' && invoice.amount_paid > 0 && invoice.status === 'paid' &&
          ['subscription_create', 'subscription_cycle'].includes(invoice.billing_reason || '')
        ) {
          const sub = invoice.parent?.subscription_details?.subscription
          const subscriptionKey = typeof sub === 'string' ? sub : sub?.id
          if (subscriptionKey) {
            const { error: ledgerError } = await supabase.rpc('rc_note_invoice', {
              inv: invoice.id,
              customer_key: customerId,
              subscription_key: subscriptionKey,
              cents: invoice.amount_paid,
              paid_time: new Date((invoice.status_transitions.paid_at ?? event.created) * 1000).toISOString(),
            })
            if (ledgerError) return NextResponse.json({ error: 'Partner ledger unavailable' }, { status: 503 })
          }
        }
      }
      break
    }

    case 'invoice.payment_failed': {
      const invoice=event.data.object as Stripe.Invoice
      const customer=typeof invoice.customer==='string'?invoice.customer:invoice.customer?.id
      const ref=invoice.parent?.subscription_details?.subscription
      const id=typeof ref==='string'?ref:ref?.id
      if (customer && id) await sync(id,customer,undefined,undefined,invoice.id)
      break
    }
    case 'customer.subscription.deleted':
    case 'customer.subscription.updated': {
      const sub=event.data.object as Stripe.Subscription
      await sync(sub.id,typeof sub.customer==='string'?sub.customer:sub.customer.id)
      break
    }

    case 'checkout.session.async_payment_succeeded':
    case 'checkout.session.completed': {
      const session = event.data.object as Stripe.Checkout.Session

      // Only handle subscription checkouts with a price match in our enterprise map
      if (session.mode !== 'subscription' || !session.subscription) {
        console.log('[webhook] Skipping non-subscription checkout:', session.id)
        break
      }

      if (session.metadata?.rc_restart) {
        const owner=typeof session.customer==='string'?session.customer:session.customer?.id
        const id=typeof session.subscription==='string'?session.subscription:session.subscription.id
        if (owner && session.payment_status==='paid') await sync(id,owner,new Date(event.created*1000).toISOString(),session)
        break
      }
      if (event.type==='checkout.session.async_payment_succeeded') break
      const subscription = await stripe.subscriptions.retrieve(session.subscription as string)
      const priceId = subscription.items.data[0]?.price.id
      const tierInfo = priceId ? ENTERPRISE_PRICE_MAP[priceId] : null

      if (!tierInfo) {
        console.log('[webhook] Checkout completed but price not in enterprise map:', priceId)
        break
      }

      const customerId = typeof session.customer === 'string' ? session.customer : session.customer?.id
      const customerEmail = session.customer_details?.email || session.customer_email
      const customerName = session.customer_details?.name || ''
      const locationsField = session.custom_fields?.find(f => f.key === 'numberoflocations')
      const numLocations = locationsField?.numeric?.value || 'unspecified'

      if (!customerId || !customerEmail) {
        console.error('[webhook] Enterprise checkout missing customer info')
        break
      }

      // Generate a random API key for this enterprise client
      const apiKey = 'ent_' + Math.random().toString(36).slice(2, 18) + Math.random().toString(36).slice(2, 18)

      // Insert into clients table
      const { data: newClient, error: insertErr } = await supabase
        .from('clients')
        .insert({
          stripe_customer_id: customerId,
          stripe_subscription_id: subscription.id,
          email: customerEmail,
          name: customerName || customerEmail,
          company_name: customerName || customerEmail,
          plan: tierInfo.tier,
          active: true,
          api_key: apiKey,
          last_payment_at: new Date().toISOString(),
        })
        .select('id')
        .single()

      if (insertErr) {
        console.error('[webhook] Failed to insert enterprise client:', insertErr)
        break
      }

      console.log('[webhook] Enterprise client created:', newClient?.id, tierInfo.tier)

      // Send branded welcome email + internal notification (non-blocking)
      const resend = new Resend(process.env.RESEND_API_KEY)

      // Customer welcome
      try {
        await resend.emails.send({
          from: 'Ash from ReCapture <hello@userecapture.com>',
          to: customerEmail,
          replyTo: 'hello@userecapture.com',
          subject: 'Welcome to ReCapture ' + tierInfo.name,
          html: `<!DOCTYPE html><html><body style="margin:0;padding:0;background:#0a0a0a;font-family:-apple-system,'Inter',sans-serif;color:#fff;">
<table width="100%" cellpadding="0" cellspacing="0" style="background:#0a0a0a;padding:40px 20px;"><tr><td align="center">
<table width="560" cellpadding="0" cellspacing="0" style="max-width:560px;">
<tr><td style="padding:0 0 24px;"><span style="font-size:18px;font-weight:700;color:#fff;"><span style="color:#ff6b35;font-weight:800;padding-right:4px;">+</span>Re<span style="color:#ff6b35;">Capture</span></span></td></tr>
<tr><td style="padding:0 0 8px;"><p style="margin:0;font-size:11px;font-weight:600;letter-spacing:0.2em;color:#ff6b35;text-transform:uppercase;">Welcome to Enterprise</p></td></tr>
<tr><td style="padding:0 0 24px;"><h1 style="margin:0;font-size:26px;font-weight:700;color:#fff;line-height:1.3;letter-spacing:-0.02em;">Thanks for joining ReCapture, ${customerName || 'partner'}.</h1></td></tr>
<tr><td style="padding:0 0 24px;"><p style="margin:0;font-size:15px;color:#aaa;line-height:1.7;">Your ${tierInfo.name} subscription is active. I'll personally be in touch within one business day to begin your white-glove onboarding.</p></td></tr>
<tr><td style="padding:0 0 24px;"><p style="margin:0 0 12px;font-size:14px;color:#888;font-weight:600;letter-spacing:0.05em;text-transform:uppercase;">What happens next</p>
<table width="100%" cellpadding="0" cellspacing="0" style="background:#141414;border:1px solid #222;border-radius:8px;padding:16px 20px;"><tr><td>
<p style="margin:0 0 8px;font-size:14px;color:#fff;"><strong>Day 1.</strong> I send you a kickoff call invite.</p>
<p style="margin:0 0 8px;font-size:14px;color:#fff;"><strong>Day 2-3.</strong> We map your locations, integrations, and reporting needs.</p>
<p style="margin:0 0 8px;font-size:14px;color:#fff;"><strong>Day 4-7.</strong> Install your tracking script across all locations.</p>
<p style="margin:0;font-size:14px;color:#fff;"><strong>Day 8.</strong> First leads start flowing into your dashboard.</p>
</td></tr></table></td></tr>
<tr><td style="padding:0 0 16px;"><p style="margin:0;font-size:14px;color:#aaa;">Questions before we kick off? Just reply to this email: I read every message personally.</p></td></tr>
<tr><td style="padding:28px 0 0 0;border-top:1px solid #1a1a1a;"><p style="margin:0 0 18px 0;font-size:14px;font-weight:700;letter-spacing:-0.01em;color:#ffffff;line-height:1;"><span style="color:#ff6b35;font-weight:800;padding-right:3px;">+</span>Re<span style="color:#ff6b35;">Capture</span></p>
<p style="margin:0 0 2px 0;font-size:15px;font-weight:700;color:#ffffff;letter-spacing:-0.01em;line-height:1.4;">Asherton Chraibi</p>
<p style="margin:0 0 2px 0;font-size:13px;color:#888888;line-height:1.5;">Founder, ReCapture</p>
<p style="margin:0 0 14px 0;font-size:13px;color:#888888;line-height:1.5;">Lost revenue recovery for high-ticket service businesses</p>
<p style="margin:0;font-size:12px;color:#666666;line-height:1.6;"><a href="tel:+18886060630" style="color:#666666;text-decoration:none;">(888) 606-0630</a> <span style="color:#444444;">&middot;</span> <a href="mailto:hello@userecapture.com" style="color:#666666;text-decoration:none;">hello@userecapture.com</a> <span style="color:#444444;">&middot;</span> <a href="https://www.userecapture.com" style="color:#ff6b35;text-decoration:none;">userecapture.com</a></p></td></tr>
</table></td></tr></table></body></html>`,
        })
        console.log('[webhook] Welcome email sent to:', customerEmail)
      } catch (emailErr) {
        console.error('[webhook] Welcome email failed:', emailErr)
      }

      // Internal notification to Ash
      try {
        await resend.emails.send({
          from: 'ReCapture Alerts <hello@userecapture.com>',
          to: 'hello@userecapture.com',
          replyTo: customerEmail,
          subject: '🎉 NEW ENTERPRISE CUSTOMER: ' + (customerName || customerEmail) + ' (' + tierInfo.name + ')',
          html: `<div style="font-family:Inter,sans-serif;max-width:600px;background:#0a0a0a;color:#fff;padding:32px;">
<h2 style="color:#ff6b35;margin:0 0 24px;">New Enterprise Customer</h2>
<table style="width:100%;border-collapse:collapse;">
<tr><td style="padding:12px 0;color:#888;width:140px;">Tier</td><td style="padding:12px 0;color:#fff;font-weight:600;">${tierInfo.name}</td></tr>
<tr><td style="padding:12px 0;color:#888;">MRR</td><td style="padding:12px 0;color:#ff6b35;font-weight:600;">$${tierInfo.price.toLocaleString()}/mo</td></tr>
<tr><td style="padding:12px 0;color:#888;">Customer</td><td style="padding:12px 0;color:#fff;">${customerName || '(no name)'}</td></tr>
<tr><td style="padding:12px 0;color:#888;">Email</td><td style="padding:12px 0;color:#fff;">${customerEmail}</td></tr>
<tr><td style="padding:12px 0;color:#888;">Locations</td><td style="padding:12px 0;color:#fff;">${numLocations}</td></tr>
<tr><td style="padding:12px 0;color:#888;">Stripe ID</td><td style="padding:12px 0;color:#aaa;font-family:monospace;font-size:12px;">${customerId}</td></tr>
<tr><td style="padding:12px 0;color:#888;">Client ID</td><td style="padding:12px 0;color:#aaa;font-family:monospace;font-size:12px;">${newClient?.id || 'failed'}</td></tr>
</table>
<p style="margin:24px 0 0;color:#ccc;">Reply to this email to reach the customer directly.</p>
<p style="margin:8px 0 0;color:#888;font-size:13px;">White-glove onboarding starts now. Send the kickoff call invite within 24 hours.</p>
</div>`,
        })
        console.log('[webhook] Internal notification sent')
      } catch (notifyErr) {
        console.error('[webhook] Internal notification failed:', notifyErr)
      }

      break
    }

    default:
      console.log('[webhook] Unhandled event type:', event.type)
  }

  } catch { return NextResponse.json({error:"Billing update unavailable"},{status:503}) }
  return NextResponse.json({ received: true })
}
