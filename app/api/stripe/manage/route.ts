import { NextRequest, NextResponse } from 'next/server'
import Stripe from 'stripe'
import { createClient } from '@supabase/supabase-js'

export const dynamic = 'force-dynamic'
const back = 'https://www.userecapture.com/settings#billing'
const fail = (error:string,status:number) => NextResponse.json({error},{status})
const link = (url:string|null) => url ? NextResponse.json({url},{headers:{'Cache-Control':'no-store'}}) : fail('Billing session unavailable.',503)

export async function POST(req:NextRequest) {
  const auth = req.headers.get('authorization')
  if (!auth?.startsWith('Bearer ')) return fail('Sign in to manage billing.',401)
  const action = (await req.json().catch(()=>null))?.action
  if (!['card','billing','plan','cancel','restart'].includes(action)) return fail('Unknown action.',400)
  try {
    const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!,process.env.SUPABASE_SERVICE_ROLE_KEY!,
      {auth:{persistSession:false,autoRefreshToken:false}})
    const {data:{user},error} = await db.auth.getUser(auth.slice(7))
    if (error || !user?.email_confirmed_at || !user.email) return fail('Verify your email first.',401)
    const {data:c,error:readError} = await db.from('clients')
      .select('id,plan,is_admin,stripe_customer_id,stripe_subscription_id,trial_ends_at,active')
      .eq('user_id',user.id).single()
    if (readError || !c || c.is_admin || !['pro','group','essentials'].includes(c.plan)) return fail('Contact support for this plan.',403)
    const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!,{apiVersion:'2026-03-25.dahlia'})
    const pro = process.env.STRIPE_PRICE_ID, group = process.env.STRIPE_PRICE_ID_GROUP
    let customer = c.stripe_customer_id
    const sub = c.stripe_subscription_id ? await stripe.subscriptions.retrieve(c.stripe_subscription_id) : null
    const conflict = () => fail('Billing details changed. Refresh Settings or contact support.',409)
    if (sub && (!customer || sub.customer!==customer || sub.metadata.supabase_user_id!==user.id)) return conflict()
    if (customer) {
      const owner = await stripe.customers.retrieve(customer)
      if (owner.deleted || owner.metadata.supabase_user_id!==user.id) return conflict()
    }
    if (action==='restart') {
      if (sub ? sub.status!=='canceled' : !c.trial_ends_at || Date.parse(c.trial_ends_at)>Date.now()) return conflict()
      const price = c.plan==='group'?group:c.plan==='pro'?pro:process.env.STRIPE_PRICE_ID_ESSENTIALS
      if (!price) return conflict()
      if (!customer) {
        const created=await stripe.customers.create({email:user.email,metadata:{supabase_user_id:user.id}},
          {idempotencyKey:'rc-resume-owner-'+c.id})
        const linked=await db.from('clients').update({stripe_customer_id:created.id})
          .eq('id',c.id).eq('user_id',user.id).is('stripe_customer_id',null).select('id').single()
        if (linked.error || !linked.data) return conflict()
        customer=created.id
      }
      if (customer) {
        const recent = await stripe.subscriptions.list({customer,status:'all',limit:100})
        if (recent.has_more || recent.data.some(s=>!['canceled','incomplete_expired'].includes(s.status))) return conflict()
      }
      const metadata = {supabase_user_id:user.id,rc_restart:c.id,previous:sub?.id||'none'}
      const session = await stripe.checkout.sessions.create({
        mode:'subscription',customer,
        line_items:[{price,quantity:1}],client_reference_id:c.id,
        metadata,subscription_data:{metadata},success_url:back,cancel_url:back,
      },{idempotencyKey:'restart-'+c.id+'-'+metadata.previous})
      return link(session.url)
    }
    if (!customer || !sub || sub.status==='canceled') return conflict()
    const canChange = sub.status==='active' && !sub.cancel_at_period_end && !sub.cancel_at &&
      sub.items.data.length===1 && [pro,group].includes(sub.items.data[0].price.id) && !!pro && !!group
    if (action==='plan' && !canChange) return conflict()
    const canCancel = ['active','trialing','past_due'].includes(sub.status)
    if (action==='cancel' && (!canCancel || sub.cancel_at || sub.cancel_at_period_end)) return conflict()
    const products: {product:string, prices:string[]}[] = []
    if (canChange) {
      for (const id of [pro!,group!]) {
        const price=await stripe.prices.retrieve(id)
        const product=typeof price.product==='string'?price.product:price.product.id
        const prior=products.find(p=>p.product===product)
        if (prior) prior.prices.push(id)
        else products.push({product,prices:[id]})
      }
    }
    const version='rc-v1-'+(canCancel?'cancel':'read')+'-'+(canChange?pro+'-'+group:'fixed')
    const configs=await stripe.billingPortal.configurations.list({active:true,limit:100})
    let config=configs.data.find(x=>x.metadata?.rc_profile===version)
    if (!config) config=await stripe.billingPortal.configurations.create({
      metadata:{rc_profile:version},default_return_url:back,
      features:{
        invoice_history:{enabled:true},payment_method_update:{enabled:true},
        subscription_cancel:{enabled:canCancel,mode:'at_period_end',proration_behavior:'none'},
        subscription_update:canChange?{enabled:true,default_allowed_updates:['price'],products,
          proration_behavior:'always_invoice'}:{enabled:false},
      },
    },{idempotencyKey:version})
    const session=await stripe.billingPortal.sessions.create({
      customer,configuration:config.id,return_url:back,
      ...(action==='card'?{flow_data:{type:'payment_method_update' as const}}:
        action==='cancel'?{flow_data:{type:'subscription_cancel' as const,subscription_cancel:{subscription:sub.id}}}:
        action==='plan'?{flow_data:{type:'subscription_update' as const,subscription_update:{subscription:sub.id}}}:{}),
    })
    return link(session.url)
  } catch { return fail('Billing is temporarily unavailable. Try again or email hello@userecapture.com.',503) }
}
