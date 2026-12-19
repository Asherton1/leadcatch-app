import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { Resend } from 'resend'
import { clientIp, isRateLimited } from '@/lib/rate-limit'

const fail = (error: string, status: number) => NextResponse.json({ error }, { status })

export async function POST(req: NextRequest) {
  if (isRateLimited('trial', clientIp(req), { max: 8, windowMs: 600000 })) {
    return fail('Please wait before requesting another code.', 429)
  }
  const body = await req.json().catch(() => null)
  const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : ''
  if (!/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(email) || email.length > 254 ||
      typeof body?.password !== 'string' || body.password.length < 8 ||
      !['group', 'pro'].includes(body.plan)) return fail('Check your account details.', 400)
  if (!process.env.RESEND_API_KEY || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return fail('Verification is temporarily unavailable.', 503)
  }
  try {
    const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY,
      { auth: { persistSession: false, autoRefreshToken: false } })
    const field = (v: unknown) => typeof v === 'string' ? v.trim().slice(0, 253) : ''
    const { data, error } = await db.auth.admin.generateLink({
      type: 'signup', email, password: body.password,
      options: { data: {
        first_name: field(body.firstName), last_name: field(body.lastName),
        company_name: field(body.companyName) || null, onboarding_host: field(body.website),
        partner_ref: /^[a-z0-9]{32}$/.test(body.partnerRef) ? body.partnerRef : null,
        checkout_plan: body.plan,
      } },
    })
    if (error || !data.properties?.email_otp) {
      return fail('Could not start verification. If you already have an account, sign in to continue.', 400)
    }
    const sent = await new Resend(process.env.RESEND_API_KEY).emails.send({
      from: 'ReCapture <hello@userecapture.com>', to: email,
      subject: 'Verify your ReCapture email',
      text: 'Your ReCapture verification code is ' + data.properties.email_otp +
        '. Enter it on the signup page to continue. If you did not request this, ignore this email.',
    })
    if (sent.error || !sent.data?.id) throw new Error('Delivery failed')
    return NextResponse.json({ sent: true })
  } catch {
    return fail('Could not send your code. Please try again.', 503)
  }
}
