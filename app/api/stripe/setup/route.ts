import { NextRequest, NextResponse } from 'next/server'
import Stripe from 'stripe'
import { createClient } from '@supabase/supabase-js'
import { Resend } from 'resend'
import { randomBytes, randomUUID } from 'node:crypto'

export const dynamic = 'force-dynamic'


export async function POST(req: NextRequest) {
  if (!process.env.RESEND_API_KEY) {
    return NextResponse.json({ error: 'Email service unavailable' }, { status: 503 })
  }
  const resend = new Resend(process.env.RESEND_API_KEY)

  const stripe = new Stripe(process.env.STRIPE_SECRET_KEY ?? '', {
    apiVersion: '2026-03-25.dahlia',
  })

  let token: string
  let paymentMethodId: string
  let firstName: string | undefined
  let lastName: string | undefined
  let companyName: string | undefined
  let plan: string = 'pro'

  try {
    const body = await req.json()
    const authHeader = req.headers.get('authorization')
    token = body.token ?? (authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : null)
    paymentMethodId = body.paymentMethodId
    firstName   = body.firstName   ?? undefined
    lastName    = body.lastName    ?? undefined
    companyName = body.companyName ?? undefined
    plan = body.plan === 'group' ? 'group' : 'pro'
    if (!token)           throw new Error('missing token')
    if (!paymentMethodId) throw new Error('missing paymentMethodId')
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Bad request'
    return NextResponse.json({ error: msg }, { status: 400 })
  }

  const fail = (error: string, status = 503) => NextResponse.json({ error }, { status })
  const price = plan === 'group' ? process.env.STRIPE_PRICE_ID_GROUP : process.env.STRIPE_PRICE_ID
  if (!price || !process.env.SUPABASE_SERVICE_ROLE_KEY) return fail('Checkout is unavailable.')
  const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY,
    { auth: { persistSession: false, autoRefreshToken: false } })
  const { data: { user }, error: authErr } = await supabase.auth.getUser(token)
  if (authErr || !user?.email || !user.email_confirmed_at) return fail('Verify your email first.', 401)

  const clean = (v: unknown) => typeof v === 'string' ? v.trim().slice(0, 150) : ''
  const meta = user.user_metadata ?? {}
  const first = clean(firstName ?? meta.first_name)
  const last = clean(lastName ?? meta.last_name)
  const company = clean(companyName ?? meta.company_name)
  const displayName = company || [first, last].filter(Boolean).join(' ') || user.email
  const retry = 'We could not confirm checkout. Retry with the same account and plan.'
  const attempts = () => supabase.from('checkout_attempts')
  const lease = randomUUID()
  const { error: initError } = await attempts().upsert({ user_id: user.id, plan },
    { onConflict: 'user_id', ignoreDuplicates: true })
  if (initError) return fail(retry)
  const { data: attempt, error: lockError } = await attempts()
    .update({ lease, locked_until: new Date(Date.now() + 180000).toISOString() })
    .eq('user_id', user.id).lt('locked_until', new Date().toISOString()).select('*').maybeSingle()
  if (lockError) return fail(retry)
  if (!attempt) return fail('Checkout is already processing. Please wait a moment.', 409)
  try {
    const { data: current, error: readError } = await supabase.from('clients')
      .select('id,stripe_customer_id,stripe_subscription_id,plan,trial_ends_at,api_key')
      .eq('user_id', user.id).maybeSingle()
    if (readError) return fail(retry)
    const conflict = () => fail('This account already has a checkout or subscription. Review billing in Settings.', 409)
    if (attempt.plan !== plan) return conflict()
    if (current?.stripe_subscription_id) {
      if (current.plan !== plan || !current.api_key || !current.stripe_customer_id) return conflict()
      const prior = await stripe.subscriptions.retrieve(current.stripe_subscription_id)
      if (prior.customer !== current.stripe_customer_id || !['active','trialing'].includes(prior.status) ||
          prior.items.data[0]?.price.id !== price) return conflict()
      return NextResponse.json({ customerId: current.stripe_customer_id, trialEndsAt: current.trial_ends_at })
    }
    if (current?.stripe_customer_id && attempt.customer_id && current.stripe_customer_id !== attempt.customer_id) return conflict()
    const known = current?.stripe_customer_id || attempt.customer_id
    const customer = known ? { id: String(known) } : await stripe.customers.create({
      email: user.email, name: displayName, metadata: { supabase_user_id: user.id },
    }, { idempotencyKey: 'rc-customer-' + attempt.id })
    const persisted = await attempts().update({ customer_id: customer.id })
      .eq('user_id', user.id).eq('lease', lease).select('id').single()
    if (persisted.error || !persisted.data) return fail(retry)

    // Reconcile a successful Stripe call even if its response or our subsequent write was lost.
    const history = await stripe.subscriptions.list({ customer: customer.id, status: 'all', limit: 2 })
    let subscription = history.data[0]
    if (subscription) {
      if (history.data.length !== 1 || subscription.metadata.checkout_id !== attempt.id ||
          subscription.metadata.supabase_user_id !== user.id || subscription.items.data[0]?.price.id !== price ||
          !['trialing','active'].includes(subscription.status)) return conflict()
    } else {
      await stripe.paymentMethods.attach(paymentMethodId, { customer: customer.id })
      await stripe.customers.update(customer.id, { invoice_settings: { default_payment_method: paymentMethodId } })
      subscription = await stripe.subscriptions.create({
        customer: customer.id, items: [{ price }], trial_period_days: 7,
        payment_settings: { payment_method_types: ['card'], save_default_payment_method: 'on_subscription' },
        metadata: { supabase_user_id: user.id, checkout_id: attempt.id },
      }, { idempotencyKey: 'rc-trial-' + attempt.id })
    }
    if (!subscription.trial_end || !['trialing','active'].includes(subscription.status)) return fail(retry)
    const trialEndsAt = new Date(subscription.trial_end * 1000).toISOString()
    const billing = { stripe_customer_id: customer.id, stripe_subscription_id: subscription.id,
      plan, trial_ends_at: trialEndsAt }
    const write = current
      ? supabase.from('clients').update(billing).eq('id', current.id).eq('user_id', user.id).is('stripe_subscription_id', null)
      : supabase.from('clients').insert({
          ...billing, user_id: user.id, email: user.email, name: displayName,
          first_name: first || null, last_name: last || null, company_name: company || null,
          api_key: 'client_' + randomBytes(12).toString('hex'), avg_lead_value: 400,
          auto_email_enabled: true, email_delay_minutes: 0, sender_name: 'ReCapture',
          email_header: 'Revenue Recovery', active: true,
        })
    const saved = await write.select('api_key').single()
    if (saved.error || !saved.data?.api_key) return fail(retry)
    const apiKey = saved.data.api_key
    const escapeHtml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    try {
  const trialEndDate = new Date(trialEndsAt)
    .toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })

  // ── Send onboarding email ──
  await resend.emails.send({
    from: 'ReCapture <hello@userecapture.com>',
    to: user.email!,
    subject: `Welcome to ReCapture: Let's Get You Set Up`,
    html: `
<table width="100%" cellpadding="0" cellspacing="0" style="background:#0a0a0a;font-family:'Helvetica Neue',Arial,sans-serif;">
<tr><td align="center" style="padding:40px 20px;">
<table width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#0a0a0a;color:#fff;">

  <tr><td style="padding:0 0 32px 0;">
    <table cellpadding="0" cellspacing="0"><tr>
      <td style="font-size:22px;font-weight:700;color:#fff;letter-spacing:-0.5px;">
        <span style="color:#ff6b35;font-weight:800;padding-right:4px;">+</span><span style="color:#fff;">Re</span><span style="color:#ff6b35;">Capture</span>
      </td>
    </tr></table>
  </td></tr>

  <tr><td style="padding:0 0 12px 0;">
    <h1 style="font-size:28px;font-weight:700;color:#ff6b35;margin:0;letter-spacing:-0.5px;">Welcome aboard, ${escapeHtml(first) || 'there'}.</h1>
  </td></tr>
  <tr><td style="padding:0 0 32px 0;">
    <p style="font-size:16px;color:#999;line-height:1.75;margin:0;">Your account is live and ready to start capturing the leads your website has been losing. Below is everything you need to get set up.</p>
  </td></tr>

  <tr><td style="padding:0 0 32px 0;"><div style="height:1px;background:#1e1e1e;"></div></td></tr>

  <tr><td style="padding:0 0 32px 0;">
    <table width="100%" cellpadding="0" cellspacing="0" style="background:#111;border:1px solid #1e1e1e;border-radius:12px;">
      <tr><td style="padding:24px;">
        <p style="font-size:11px;font-weight:700;color:#ff6b35;text-transform:uppercase;letter-spacing:1.5px;margin:0 0 12px 0;">Your plan</p>
        <p style="font-size:24px;font-weight:700;color:#fff;margin:0 0 6px 0;">${plan === 'group' ? 'Group' : 'Pro'}, $${plan === 'group' ? '897' : '397'}/mo</p>
        <p style="font-size:14px;color:#666;margin:0;line-height:1.6;">7-day free trial active. Your card will not be charged until <strong style="color:#bbb;">${trialEndDate}</strong>.</p>
      </td></tr>
    </table>
  </td></tr>

  <tr><td style="padding:0 0 12px 0;">
    <table cellpadding="0" cellspacing="0"><tr>
      <td style="background:#ff6b35;color:#fff;font-size:11px;font-weight:700;padding:4px 10px;border-radius:4px;letter-spacing:0.5px;">STEP 1</td>
      <td style="padding-left:12px;font-size:15px;font-weight:700;color:#fff;">Install the tracking script</td>
    </tr></table>
  </td></tr>
  <tr><td style="padding:0 0 16px 0;">
    <p style="font-size:14px;color:#888;line-height:1.7;margin:0;">Copy and paste this single line of code into your website. Works on WordPress, Wix, Webflow, Squarespace, or any custom site.</p>
  </td></tr>
  <tr><td style="padding:0 0 32px 0;">
    <table width="100%" cellpadding="0" cellspacing="0" style="background:#111;border:1px solid #1e1e1e;border-radius:8px;">
      <tr><td style="padding:16px 20px;font-family:'Courier New',monospace;font-size:13px;color:#22c55e;word-break:break-all;line-height:1.6;">
        &lt;script src=&quot;https://www.userecapture.com/track.js?key=${apiKey}&quot;&gt;&lt;/script&gt;
      </td></tr>
    </table>
  </td></tr>

  <tr><td style="padding:0 0 12px 0;">
    <table cellpadding="0" cellspacing="0"><tr>
      <td style="background:#ff6b35;color:#fff;font-size:11px;font-weight:700;padding:4px 10px;border-radius:4px;letter-spacing:0.5px;">STEP 2</td>
      <td style="padding-left:12px;font-size:15px;font-weight:700;color:#fff;">Access your dashboard</td>
    </tr></table>
  </td></tr>
  <tr><td style="padding:0 0 16px 0;">
    <p style="font-size:14px;color:#888;line-height:1.7;margin:0;">Your dashboard shows every abandoned lead, their contact info, revenue at risk, and recovery status.</p>
  </td></tr>
  <tr><td style="padding:0 0 32px 0;">
    <table cellpadding="0" cellspacing="0"><tr>
      <td style="background:#ff6b35;color:#fff;font-size:14px;font-weight:700;padding:14px 32px;border-radius:8px;text-align:center;">
        <a href="https://userecapture.com/dashboard" style="color:#fff;text-decoration:none;">Open Your Dashboard</a>
      </td>
    </tr></table>
  </td></tr>

  <tr><td style="padding:0 0 12px 0;">
    <table cellpadding="0" cellspacing="0"><tr>
      <td style="background:#ff6b35;color:#fff;font-size:11px;font-weight:700;padding:4px 10px;border-radius:4px;letter-spacing:0.5px;">STEP 3</td>
      <td style="padding-left:12px;font-size:15px;font-weight:700;color:#fff;">What to expect</td>
    </tr></table>
  </td></tr>
  <tr><td style="padding:0 0 32px 0;">
    <table width="100%" cellpadding="0" cellspacing="0">
      <tr>
        <td width="48%" style="background:#111;border:1px solid #1e1e1e;border-radius:10px;padding:20px;vertical-align:top;">
          <p style="font-size:13px;font-weight:700;color:#ff6b35;margin:0 0 6px 0;">Within minutes</p>
          <p style="font-size:13px;color:#888;margin:0;line-height:1.6;">The tracker begins capturing partial form submissions the moment it is installed.</p>
        </td>
        <td width="4%"></td>
        <td width="48%" style="background:#111;border:1px solid #1e1e1e;border-radius:10px;padding:20px;vertical-align:top;">
          <p style="font-size:13px;font-weight:700;color:#ff6b35;margin:0 0 6px 0;">Within 48 hours</p>
          <p style="font-size:13px;color:#888;margin:0;line-height:1.6;">You will see real leads in your dashboard with names, emails, phone numbers, and dollar values.</p>
        </td>
      </tr>
    </table>
  </td></tr>

  <tr><td style="padding:0 0 32px 0;">
    <table width="100%" cellpadding="0" cellspacing="0" style="background:#111;border:1px solid #1e1e1e;border-radius:12px;">
      <tr><td style="padding:24px;">
        <p style="font-size:11px;font-weight:700;color:#ff6b35;text-transform:uppercase;letter-spacing:1.5px;margin:0 0 16px 0;">Included in your plan</p>
        <table width="100%" cellpadding="0" cellspacing="0">
          <tr><td style="padding:6px 0;font-size:13px;color:#bbb;"><span style="color:#22c55e;margin-right:8px;">&#10003;</span> Real-time partial form capture</td></tr>
          <tr><td style="padding:6px 0;font-size:13px;color:#bbb;"><span style="color:#22c55e;margin-right:8px;">&#10003;</span> Exit-intent detection</td></tr>
          <tr><td style="padding:6px 0;font-size:13px;color:#bbb;"><span style="color:#22c55e;margin-right:8px;">&#10003;</span> Lead scoring: hot, warm, cold</td></tr>
          <tr><td style="padding:6px 0;font-size:13px;color:#bbb;"><span style="color:#22c55e;margin-right:8px;">&#10003;</span> Automated branded recovery emails</td></tr>
          <tr><td style="padding:6px 0;font-size:13px;color:#bbb;"><span style="color:#22c55e;margin-right:8px;">&#10003;</span> Revenue-at-risk dashboard</td></tr>
          <tr><td style="padding:6px 0;font-size:13px;color:#bbb;"><span style="color:#22c55e;margin-right:8px;">&#10003;</span> Weekly performance reports</td></tr>
          ${true ? '<tr><td style="padding:6px 0;font-size:13px;color:#bbb;"><span style="color:#22c55e;margin-right:8px;">&#10003;</span> Instant SMS alerts</td></tr><tr><td style="padding:6px 0;font-size:13px;color:#bbb;"><span style="color:#22c55e;margin-right:8px;">&#10003;</span> HIPAA-ready with BAA included</td></tr>' : ''}
        </table>
      </td></tr>
    </table>
  </td></tr>

  <tr><td style="padding:0 0 32px 0;">
    <table width="100%" cellpadding="0" cellspacing="0" style="background:#111;border:1px solid #1e1e1e;border-radius:12px;">
      <tr><td style="padding:24px;">
        <p style="font-size:15px;font-weight:700;color:#fff;margin:0 0 8px 0;">Need help getting set up?</p>
        <p style="font-size:14px;color:#888;line-height:1.7;margin:0;">Reply to this email or reach out at <a href="mailto:hello@userecapture.com" style="color:#ff6b35;text-decoration:none;font-weight:600;">hello@userecapture.com</a>. We are based in Dallas and typically respond within a few hours.</p>
      </td></tr>
    </table>
  </td></tr>

  <tr><td style="padding:0 0 24px 0;"><div style="height:1px;background:#1e1e1e;"></div></td></tr>

  <tr><td style="padding:0 0 8px 0;text-align:center;">
    <table cellpadding="0" cellspacing="0" style="margin:0 auto;"><tr>
      <td style="font-size:18px;font-weight:700;color:#fff;letter-spacing:-0.5px;">
        <span style="color:#ff6b35;font-weight:800;padding-right:4px;">+</span><span style="color:#fff;">Re</span><span style="color:#ff6b35;">Capture</span>
      </td>
    </tr></table>
  </td></tr>
  <tr><td style="text-align:center;padding:8px 0;">
    <a href="https://userecapture.com" style="color:#666;text-decoration:none;font-size:12px;margin:0 6px;">Website</a>
    <span style="color:#333;">|</span>
    <a href="https://userecapture.com/pricing" style="color:#666;text-decoration:none;font-size:12px;margin:0 6px;">Pricing</a>
    <span style="color:#333;">|</span>
    <a href="https://userecapture.com/why-us" style="color:#666;text-decoration:none;font-size:12px;margin:0 6px;">Why Us</a>
    <span style="color:#333;">|</span>
    <a href="https://userecapture.com/baa" style="color:#666;text-decoration:none;font-size:12px;margin:0 6px;">BAA</a>
    <span style="color:#333;">|</span>
    <a href="https://userecapture.com/blog" style="color:#666;text-decoration:none;font-size:12px;margin:0 6px;">Insights</a>
  </td></tr>
  <tr><td style="text-align:center;padding:12px 0 4px;">
    <span style="font-size:11px;color:#444;">HIPAA Compliant</span>
    <span style="color:#2a2a2a;font-size:11px;margin:0 4px;">|</span>
    <span style="font-size:11px;color:#444;">SSL Secured</span>
    <span style="color:#2a2a2a;font-size:11px;margin:0 4px;">|</span>
    <span style="font-size:11px;color:#444;">Payments by Stripe</span>
    <span style="color:#2a2a2a;font-size:11px;margin:0 4px;">|</span>
    <span style="font-size:11px;color:#444;">Dallas, TX</span>
  </td></tr>
  <tr><td style="text-align:center;padding:4px 0;">
    <p style="font-size:11px;color:#444;margin:0;">Born and Built in Dallas, Texas</p>
  </td></tr>
  <tr><td style="text-align:center;padding:4px 0 0;">
    <p style="font-size:11px;color:#444;margin:0;">hello@userecapture.com</p>
  </td></tr>

</table>
</td></tr>
</table>
`
  })

  // ── Notify Ash of new signup ──
  await resend.emails.send({
    from: 'ReCapture <hello@userecapture.com>',
    to: 'hello@userecapture.com',
    subject: `New Signup: ${displayName}`,
    html: `
      <h2>New ReCapture Signup</h2>
      <p><strong>Name:</strong> ${escapeHtml(displayName)}</p>
      <p><strong>Email:</strong> ${escapeHtml(user.email)}</p>
      <p><strong>Company:</strong> ${escapeHtml(company) || 'Not provided'}</p>
      <p><strong>Trial ends:</strong> ${trialEndDate}</p>
      <p><strong>Stripe Customer:</strong> ${customer.id}</p>
    `,
  })

    } catch { console.warn('[stripe/setup] onboarding message failed') }
    return NextResponse.json({ customerId: customer.id, trialEndsAt })
  } catch (err) {
    if (err instanceof Stripe.errors.StripeCardError) return fail('Please check your card or use another card.', 402)
    return fail(retry)
  } finally {
    await attempts().update({ lease: null, locked_until: new Date(0).toISOString() })
      .eq('user_id', user.id).eq('lease', lease)
  }
}
