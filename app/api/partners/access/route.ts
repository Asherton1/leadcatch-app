import { after, NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { Resend } from 'resend'
import { clientIp, isRateLimited } from '@/lib/rate-limit'

export const runtime = 'nodejs'

export async function POST(req: NextRequest) {
  const key = process.env.RESEND_API_KEY
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const service = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (process.env.PARTNER_ONBOARDING_ENABLED !== 'true' || !key || !url || !service) {
    return NextResponse.json({ok:false}, {status:503})
  }
  if (isRateLimited('partner-login', clientIp(req), {max:5, windowMs:600000})) {
    return NextResponse.json({ok:false}, {status:429})
  }
  const input = await req.json().catch(()=>null)
  const email = typeof input?.email === 'string' ? input.email.trim().toLowerCase() : ''
  if (email.length > 254 || !/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(email)) {
    return NextResponse.json({ok:false}, {status:400})
  }
  // Respond independently of eligibility. No token, link or provider error goes to the browser.
  if (!isRateLimited('partner-code',email,{max:1,windowMs:60000})) {
    after(async () => {
      try {
        const db = createClient(url,service,{auth:{persistSession:false,autoRefreshToken:false}})
        const result = await db.from('rc_partner_applications').select('id,owner_id,state')
          .eq('email',email).in('state',['approved','active']).maybeSingle()
        if (result.error) throw new Error('lookup')
        if (!result.data) return
        if (result.data.state === 'active') {
          if (!result.data.owner_id) return
          const owner = await db.auth.admin.getUserById(result.data.owner_id)
          if (owner.error || owner.data.user?.email?.toLowerCase() !== email) return
        }
        const {data,error} = await db.auth.admin.generateLink({type:'magiclink',email})
        const code = data?.properties?.email_otp
        if (error || !code || !/^\d{6,10}$/.test(code) || data.user?.email?.toLowerCase() !== email) {
          throw new Error('generation')
        }
        const sent = await new Resend(key).emails.send({
          from:'ReCapture Partners <hello@userecapture.com>',
          to:email,
          subject:'Your ReCapture partner sign-in code',
          text:'Enter '+code+' in the ReCapture partner portal to sign in. Never share this code. If you did not request it, ignore this email.',
        })
        if(sent.error || !sent.data?.id) throw new Error('delivery')
      } catch {
        console.warn('[partners/access] Sign-in code delivery unavailable')
      }
    })
  }
  return NextResponse.json({ok:true},{status:202})
}
