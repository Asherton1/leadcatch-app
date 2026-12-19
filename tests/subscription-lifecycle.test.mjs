import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import ts from 'typescript'

function fake(){
  const env={STRIPE_PRICE_ID:'p',STRIPE_PRICE_ID_GROUP:'g',STRIPE_WEBHOOK_SECRET:'test'}
  const user={id:'u',email:'test@example.invalid',email_confirmed_at:'today'}
  const metadata={supabase_user_id:'u'}
  const account={user_id:'u',id:'a',plan:'pro',active:true,stripe_customer_id:'c',stripe_subscription_id:'s'}
  const sub={metadata,id:'s',customer:'c',status:'active',latest_invoice:'i',items:{data:[{price:{id:'p'},current_period_end:2000000000}]}}
  const calls=[]
  const session=async options=>{calls.push(options);return {url:'https://example.invalid'}}
  let event
  class Stripe {
    customers={retrieve:async()=>({metadata})}
    prices={retrieve:async id=>({id,product:'prod'+id})}
    subscriptions={retrieve:async id=>({...sub,id}),list:async()=>({data:[sub]})}
    billingPortal={configurations:{list:async()=>({data:[]}),create:async o=>{calls.push(o);return {id:'config'}}},sessions:{create:session}}
    checkout={sessions:{create:session}}
    webhooks={constructEvent:()=>event}
  }
  const db={
    auth:{getUser:async token=>({data:{user:token==='ok'?user:null}})},
    from(table){
      assert.equal(table,'clients')
      let values,match=true
      return {select(){return this},update(v){values=v;return this},
        eq(k,v){match=match&&account[k]===v;return this},
        single(){return {data:match?account:null}},
        then(done){if(match&&values)Object.assign(account,values);done({error:null})}}
    }
  }
  const modules={'next/server':{NextResponse:{json:(body,o)=>({body,status:o?.status??200})}},
    stripe:{default:Stripe},'@supabase/supabase-js':{createClient:()=>db},resend:{Resend:class{}}}
  function load(file){
    const code=ts.transpileModule(readFileSync(file,'utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS,esModuleInterop:false}}).outputText
    const exports={}
    runInNewContext(code,{exports,process:{env},require:n=>modules[n],console:{log(){},warn(){},error(){}}})
    return exports
  }
  const manage=load('app/api/stripe/manage/route.ts').POST
  const webhook=load('app/api/stripe/webhook/route.ts').POST
  const act=(action,token='ok')=>manage({headers:{get:()=> 'Bearer '+token},json:async()=>({action,customer:'spoof'})})
  const notify=async(type,object=sub)=>{
    event={type,data:{object},created:1800000000}
    assert.equal((await webhook({headers:{get:()=> 'sig'},text:async()=>''})).status,200)
  }
  return {act,account,sub,calls,notify,load}
}

test('Wrong identity cannot open a session',async()=>{
  const {act,sub,calls}=fake()
  assert.equal((await act('card','wrong')).status,401)
  sub.customer='other'
  assert.equal((await act('plan')).status,409)
  assert.equal(calls.length,0)
})
test('Payment recovery follows the current subscription and ignores old events',async()=>{
  const {act,sub,calls,notify,account}=fake()
  sub.status='past_due'
  await notify('invoice.payment_failed',{id:'i',customer:'c',parent:{subscription_details:{subscription:'s'}}})
  assert.equal(account.active,false)
  assert.equal((await act('plan')).status,409)
  await act('card')
  assert.equal(calls.at(-1).flow_data.type,'payment_method_update')
  assert.equal(calls.at(-1).customer,'c')
  sub.status='active'
  await notify('customer.subscription.updated')
  assert.equal(account.active,true)
  sub.status='canceled'
  await notify('customer.subscription.deleted',{id:'old',customer:'c'})
  assert.equal(account.active,true)
})
test('Pro and Group changes require hosted review and follow confirmed price',async()=>{
  const {act,sub,calls,notify,account}=fake()
  await act('plan')
  assert.equal(calls[0].features.subscription_update.products.length,2)
  assert.equal(calls[1].flow_data.type,'subscription_update')
  sub.items.data[0].price.id='g'
  await notify('customer.subscription.updated')
  assert.equal(account.plan,'group')
  sub.items.data[0].price.id='p'
  await notify('customer.subscription.updated')
  assert.equal(account.plan,'pro')
})
test('Scheduled cancellation keeps access until termination',async()=>{
  const {act,sub,calls,notify,account}=fake()
  await act('cancel')
  assert.equal(calls[0].features.subscription_cancel.mode,'at_period_end')
  sub.cancel_at_period_end=true
  await notify('customer.subscription.updated')
  assert.ok(account.billing_cancel_at)
  assert.ok(account.active)
  assert.equal((await act('cancel')).status,409)
  sub.status='canceled'
  await notify('customer.subscription.deleted')
  assert.equal(account.active,false)
})
test('Expired trial with a subscription ID cannot track',()=>{
  const {load}=fake()
  const {entitlementFailure}=load('lib/entitlement.ts')
  assert.equal(entitlementFailure({stripe_subscription_id:'s',trial_ends_at:'2020-01-01'},'test').status,402)
  assert.equal(entitlementFailure({stripe_subscription_id:'s',trial_ends_at:null},'test'),null)
})
test('Only a paid matching restart can replace an ended subscription',async()=>{
  const {act,sub,calls,notify,account}=fake()
  assert.equal((await act('restart')).status,409)
  sub.status='canceled'
  await notify('customer.subscription.deleted')
  await act('restart')
  const options=calls.at(-1)
  assert.equal(options.subscription_data.trial_period_days,undefined)
  sub.metadata=options.metadata
  sub.status='active'
  const checkout={...options,subscription:'new',payment_status:'unpaid'}
  await notify('checkout.session.completed',checkout)
  assert.equal(account.active,false)
  checkout.payment_status='paid'
  await notify('checkout.session.completed',checkout)
  assert.equal(account.stripe_subscription_id,'new')
  assert.equal(account.id,'a')
  assert.ok(account.active)
})
