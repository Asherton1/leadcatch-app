'use client'
import { useState } from 'react'
import { supabase } from '@/lib/supabase'

type Account = {
  plan:string|null
  trial_ends_at:string|null
  stripe_subscription_id?:string|null
  billing_status?:string|null
  billing_cancel_at?:string|null
  billing_period_end?:string|null
}

export default function Subscription({account:c}:{account:Account}) {
  const [busy,setBusy]=useState('')
  const [error,setError]=useState('')
  const [review,setReview]=useState(false)
  const status=c.billing_status
  const plan=c.plan || ''
  const price=plan==='group'?897:plan==='pro'?397:plan==='essentials'?197:null
  const expired=!!c.trial_ends_at && Date.parse(c.trial_ends_at)<=Date.now()
  const ended=status==='canceled'||(expired&&!c.stripe_subscription_id)
  const attention=['past_due','incomplete','unpaid','paused'].includes(status||'')||expired
  const date=(d:string)=>new Date(d).toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'})
  const change=['pro','group'].includes(plan)&&!c.billing_cancel_at&&!attention&&!c.trial_ends_at
  async function open(action:string){
    if(busy)return
    setBusy(action)
    setError('')
    try{
      const {data:{session}}=await supabase.auth.getSession()
      if(!session)throw Error('Sign in again to manage billing.')
      const response=await fetch('/api/stripe/manage',{method:'POST',headers:{Authorization:'Bearer '+session.access_token,'Content-Type':'application/json'},body:JSON.stringify({action})})
      const data=await response.json()
      if(!response.ok)throw Error(data.error||'Please try again.')
      const url=new URL(data.url)
      if(!['https://billing.stripe.com','https://checkout.stripe.com'].includes(url.origin))throw Error('Billing link unavailable.')
      window.location.assign(url.href)
    }catch(e){
      setError(e instanceof Error?e.message:'Unable to open billing.')
      setBusy('')
    }
  }
  const button=(action:string,label:string,primary=false)=>(
    <button type="button" disabled={!!busy} onClick={()=>action==='review'?setReview(true):action==='keep'?setReview(false):open(action)}
      style={{background:primary?'#ff7845':'transparent',color:primary?'#110b08':'inherit',border:'1px solid #8886',borderRadius:9,padding:'12px 16px',fontWeight:600,cursor:busy?'wait':'pointer'}}>
      {busy===action?'Opening Stripe…':label}
    </button>)
  return <div id="billing" className="settings-plan-card" style={{display:'grid',gap:14,scrollMarginTop:100}}>
    <div className="settings-plan-name" style={{textTransform:'capitalize'}}>{plan||'Account'} {price&&<span style={{fontSize:15,fontWeight:500,textTransform:'none'}}> · ${price}/month</span>}</div>
    <div style={{lineHeight:1.6}}>
      {ended?'Tracking has stopped. Restart to capture new inquiries with your existing account. Your inquiry history is still here.':
       attention?'Tracking is paused. Check your payment method and outstanding invoices to restore access. Your inquiries are saved.':
       c.billing_cancel_at?'Cancellation scheduled for '+date(c.billing_cancel_at)+'. Manage renewal in Stripe before then to keep tracking.':
       c.trial_ends_at?'Trial ends '+date(c.trial_ends_at):
       c.billing_period_end?'Current period ends '+date(c.billing_period_end):
       c.stripe_subscription_id?'Review invoices and payment details in Stripe.':'Contact support for changes to this account.'}
    </div>
    {price&&ended?<div>{button('restart','Review restart in Stripe',true)}</div>:
    price&&c.stripe_subscription_id?<>
      {review?<><div style={{lineHeight:1.6}}>If you cancel, tracking stops at the end of this period. You can still view past inquiries. {change&&plan==='group'?'You can also switch to Pro if one website is enough.':''}</div>
        <div style={{display:'flex',flexWrap:'wrap',gap:10}}>{button('keep','Keep plan',true)}{button('cancel','Review cancellation in Stripe')}</div></>:
      <><div style={{display:'flex',flexWrap:'wrap',gap:10}}>
        {button('billing',attention?'Review invoices':'Manage billing',!attention)}
        {button('card','Update card',attention)}
        {change&&button('plan',plan==='group'?'Switch to Pro':'Upgrade to Group')}
        {!c.billing_cancel_at&&(!status||['active','trialing','past_due'].includes(status))&&button('review','Cancel subscription')}
      </div>
      {change&&<small>Plan changes can affect today’s bill. Check the amount in Stripe before confirming.</small>}</>}
    </>:<a href="mailto:hello@userecapture.com" style={{color:'inherit'}}>Contact support</a>}
    {error&&<div role="alert">{error}</div>}
  </div>
}
