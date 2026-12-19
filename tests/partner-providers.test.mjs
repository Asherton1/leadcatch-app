import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import ts from 'typescript'

// Only injected fakes are available. Never use project credentials or network requests.
function handler(path,env,db,providers={}){
  const modules={
    'next/server':{NextResponse:{json:(body,o)=>({body,status:o?.status??200})},after:providers.after},
    '@/lib/rate-limit':{clientIp:()=> 'test',isRateLimited:()=>false},
    '@supabase/supabase-js':{createClient:()=>db},
    resend:{Resend:class{emails={send:providers.send}}},
    stripe:{default:class{webhooks={constructEvent:providers.event};subscriptions={retrieve:async id=>({id,customer:"cus",status:"active",items:{data:[{price:{id:"mock"}}]}})}}}
  }
  const code=ts.transpileModule(readFileSync('app/api/'+path+'/route.ts','utf8'),
    {compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS,esModuleInterop:false}}).outputText
  const exports={}
  runInNewContext(code,{exports,process:{env},require:n=>modules[n],console:{log(){},warn(){},error(){}}})
  return exports.POST
}

test('Partner codes only go to approved addresses and never enter the HTTP response',async()=>{
  let applicant=null,job
  const sent=[]
  const query={select(){return this},eq(){return this},in(key,states){
    assert.equal(key,'state');assert.deepEqual([...states],['approved','active']);return this
  },maybeSingle(){return {data:applicant}}}
  const email='demo@example.com'
  const db={from:()=>query,auth:{admin:{
    getUserById:()=>({data:{user:{email:'different@example.com'}}}),
    generateLink:()=>({data:{properties:{email_otp:'123456'},user:{email}}})
  }}}
  const env={RESEND_API_KEY:'mock',NEXT_PUBLIC_SUPABASE_URL:'mock',SUPABASE_SERVICE_ROLE_KEY:'mock',PARTNER_ONBOARDING_ENABLED:'true'}
  const post=handler('partners/access',env,db,{after:fn=>{job=fn},send:msg=>{sent.push(msg);return {data:{id:'mock'}}}})
  const req={json:async()=>({email})}
  for(const row of [null,{state:'active',owner_id:'old'},{state:'approved'}]){
    applicant=row
    const r=await post(req)
    assert.equal(r.status,202)
    assert.equal(JSON.stringify(r.body),'{"ok":true}')
    await job()
  }
  assert.equal(sent.length,1)
  assert.equal(sent[0].to,email)
  assert.match(sent[0].text,/123456/)
  env.PARTNER_ONBOARDING_ENABLED='false'
  assert.equal((await post(req)).status,503)
})

test('Stripe partner capture requires a verified live USD subscription payment and retries ledger errors',async()=>{
  const calls=[]
  let invalid=false,failed=false
  const invoice={id:'inv',customer:'cus',currency:'usd',amount_paid:39700,status:'paid',
    billing_reason:'subscription_cycle',parent:{subscription_details:{subscription:'sub'}},status_transitions:{paid_at:1700000000}}
  const event={type:'invoice.payment_succeeded',livemode:true,data:{object:invoice}}
  const db={from:()=>({update:()=>({eq(){return this}})}),rpc:(key,args)=>{calls.push({key,args});return {error:failed}}}
  const env={PARTNER_LEDGER_ENABLED:'true'}
  const post=handler('stripe/webhook',env,db,{event:()=>{if(invalid)throw Error('invalid');return event}})
  const req={text:async()=>'',headers:{get:()=> 'mock'}}
  invalid=true;assert.equal((await post(req)).status,400);invalid=false
  event.livemode=false;await post(req);event.livemode=true
  env.PARTNER_LEDGER_ENABLED='false';await post(req);env.PARTNER_LEDGER_ENABLED='true'
  for(const override of [{amount_paid:0},{currency:'eur'},{status:'open'},{billing_reason:'manual'},{parent:null}]){
    event.data.object={...invoice,...override};await post(req)
  }
  assert.equal(calls.length,0)
  event.data.object=invoice
  assert.equal((await post(req)).status,200)
  assert.equal(calls.length,1)
  assert.equal(calls[0].key,'rc_note_invoice')
  assert.equal(calls[0].args.cents,39700)
  assert.equal(calls[0].args.subscription_key,'sub')
  failed=true;assert.equal((await post(req)).status,503)
})
