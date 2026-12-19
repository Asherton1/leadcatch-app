import { createHash, timingSafeEqual } from 'node:crypto'
import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase-admin'

async function authorized(request: NextRequest) {
  const auth = request.headers.get('authorization')
  if (!process.env.CRON_SECRET || !auth) return false

  // Supabase's activation runner has no access to any other scheduled task.
  if (!/^Bearer [0-9a-f]{64}$/.test(auth)) return false
  const { data, error } = await supabaseAdmin.rpc('rc_activation_digest')
  if (error || typeof data !== 'string' || !/^[0-9a-f]{64}$/.test(data)) return false
  const digest = createHash('sha256').update(auth.slice(7)).digest()
  return timingSafeEqual(digest, Buffer.from(data, 'hex'))
}

export const dynamic = 'force-dynamic'

const messages = {
  install: ['Connect your website to ReCapture','We haven’t seen a visit yet. Publish your tracking script, then open a page with a form to check the connection.','/get-started','Open website setup'],
  quiet: ['Check your website heartbeat','We haven’t recorded a visit in at least 48 hours. Traffic may simply be low. Open your published form page and check whether its heartbeat returns.','/get-started','Check tracking'],
  inquiry: ['Your site is connected','Visits are coming through. We haven’t seen an unfinished inquiry with usable contact details yet. Check that tracking covers your form pages.','/dashboard#analytics','Review tracking'],
  win: ['Your first recovery is in','Your team marked a captured inquiry as converted. Open Inquiries to review the outcome and see where it came from.','/dashboard#inquiries','View inquiries'],
  trial: ['Your ReCapture trial is ending soon','Review your plan and billing details before your trial ends.','/settings','Review billing'],
} as const

type Ticket = {ticket:string; recipient:string; kind:keyof typeof messages; ends:string}

async function deliver(row:Ticket, apiKey:string) {
  const [subject,body,path,cta] = messages[row.kind]
  const date = row.kind==='trial' ? ' Your trial ends on '+new Date(row.ends).toLocaleString('en-US',{
    month:'long',day:'numeric',year:'numeric',hour:'numeric',minute:'2-digit',timeZone:'America/Chicago',timeZoneName:'short'
  })+'.' : ''
  const home = 'https://www.userecapture.com'
  const response = await fetch('https://api.resend.com/emails',{
    method:'POST', signal:AbortSignal.timeout(4500),
    headers:{Authorization:'Bearer '+apiKey,'Content-Type':'application/json','Idempotency-Key':'activation-'+row.ticket},
    body:JSON.stringify({from:'ReCapture <hello@userecapture.com>',to:[row.recipient],subject,
      text:subject+'\n\n'+body+date+'\n\n'+cta+' '+home+path+'\n\nManage these emails in Overview '+home+'/dashboard',
      html:`<div style="background:#0c0c0e;color:white;padding:32px;font:16px/1.55 Arial,sans-serif">
        <div style="max-width:520px;margin:auto">
          <strong style="font-size:22px"><span style="color:#ff793e">+ </span>Re<span style="color:#ff793e">Capture</span></strong>
          <h1 style="font-size:28px;line-height:1.13;letter-spacing:-1px">${subject}</h1>
          <p style="color:#ddd">${body}${date}</p>
          <a style="display:inline-block;background:#ff793e;color:#130904;text-decoration:none;padding:13px 20px;border-radius:8px;font-weight:bold" href="${home}${path}">${cta}</a>
          <p style="font-size:14px"><a style="color:#ccc" href="${home}/dashboard">Manage these emails in Overview</a></p>
        </div></div>`})
  })
  if (!response.ok || !(await response.json())?.id) return false
  const saved = await supabaseAdmin.from('rc_activation_log').update({accepted_at:new Date().toISOString()})
    .eq('id',row.ticket).select('id').single()
  return !saved.error && !!saved.data
}

export async function GET(request:NextRequest) {
  if (!await authorized(request).catch(()=>false)) return NextResponse.json({error:'Unauthorized'},{status:401})
  const key = process.env.RESEND_API_KEY
  if (!key) return NextResponse.json({error:'Delivery unavailable'},{status:503})
  const {data,error} = await supabaseAdmin.rpc('rc_activation_batch')
  if (error || !Array.isArray(data)) return NextResponse.json({error:'Check failed'},{status:503})
  let sent=0
  for(const row of data as Ticket[]) {
    if (await deliver(row,key).catch(()=>false)) sent++
    else break
  }
  const failed=data.length-sent
  return NextResponse.json({reserved:data.length,sent,failed},{status:failed?503:200})
}
