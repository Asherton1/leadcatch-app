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
    'node:crypto':crypto,stripe:{default:providers.stripe}
  }
  const code=ts.transpileModule(readFileSync('app/api/'+path+'/route.ts','utf8'),
    {compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS,esModuleInterop:false}}).outputText
  const exports={}
  runInNewContext(code,{exports,process:{env},require:n=>modules[n],console:{log(){},warn(){},error(){}}})
  return exports.POST
}
import crypto from 'node:crypto'
const env={RESEND_API_KEY:'test',SUPABASE_SERVICE_ROLE_KEY:'fake',STRIPE_PRICE_ID_GROUP:'group',STRIPE_PRICE_ID:'pro'}
const request=body=>({json:async()=>body,headers:{get(){return null}}})

test('Verification preserves the Group and referral metadata without disclosing the code',async()=>{
  let delivered,fields
  const db={auth:{admin:{generateLink:async x=>{
    fields=x.options.data
    return {data:{properties:{email_otp:'123456'}}}
  }}}}
  const body={plan:'group',email:'fiction@example.com',password:'example-only',partnerRef:'a'.repeat(32)}
  const verify=handler('trial-account',env,db,{send:x=>{delivered=x;return {data:{id:'msg'}}}})
  const result=await verify(request(body))
  assert.equal(result.status,200)
  assert.equal(fields.checkout_plan,'group')
  assert.equal(fields.partner_ref,body.partnerRef)
  assert.equal(delivered.to,body.email)
  assert.match(delivered.text,/123456/)
  assert.ok(!JSON.stringify(result).includes('123456'))
  const fail=handler('trial-account',env,db,{send:()=>({error:{}})})
  assert.equal((await fail(request(body))).status,503)
})

test('Failed save, repeated checkout, and concurrent requests produce one Group subscription',async()=>{
  let attempt,client,sub,blocked=true,subscriptions=0,customers=0,confirmed=false
  const db={
    auth:{getUser:async()=>({data:{user:{email:'fiction@example.com',id:'user',email_confirmed_at:confirmed}}})},
    from(table){
      const attempts=table==='checkout_attempts'
      return {
        upsert(x){attempt??={...x,id:'attempt'};return {}},
        update(x){this.patch=x;if(x.lease===null) Object.assign(attempt,x);return this},
        insert(x){this.patch=x;return this},
        eq(){return this},lt(){return this},select(){return this},
        maybeSingle(){
          if(!attempts)return {data:client}
          if(attempt.lease)return {}
          Object.assign(attempt,this.patch)
          return {data:attempt}
        },
        single(){
          if(attempts)return {data:Object.assign(attempt,this.patch)}
          if(blocked)return {error:{message:'write failed'}}
          client=this.patch
          return {data:client}
        }
      }
    }
  }
  class Stripe {
    static errors={StripeCardError:class extends Error{}}
    customers={create:async(_,opts)=>{assert.ok(opts.idempotencyKey);customers++;return {id:'cust'}},update:async()=>{}}
    paymentMethods={attach:async()=>{}}
    subscriptions={
      list:async()=>({data:sub?[sub]:[]}),retrieve:async()=>sub,
      create:async(x,opts)=>{
        assert.ok(opts.idempotencyKey)
        subscriptions++
        sub={...x,id:'sub',trial_end:1900000000,status:'trialing',items:{data:[{price:{id:x.items[0].price}}]}}
        return sub
      }
    }
  }
  const setup=handler('stripe/setup',env,db,{stripe:Stripe,send:async()=>({data:{id:'ok'}})})
  const run=(plan='group')=>setup(request({plan,token:'test',paymentMethodId:'pm'}))
  assert.equal((await run()).status,401)
  assert.equal(customers,0)
  confirmed=true
  assert.deepEqual((await Promise.all([run(),run()])).map(r=>r.status).sort(),[409,503])
  assert.ok(!client)
  blocked=false
  assert.equal((await run()).status,200)
  assert.equal(client.plan,'group')
  assert.equal(client.stripe_subscription_id,sub.id)
  assert.equal((await run()).status,200)
  assert.equal((await run('pro')).status,409)
  assert.equal(customers,1)
  assert.equal(subscriptions,1)
})
