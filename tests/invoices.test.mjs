import {readFileSync} from 'node:fs'
import {test} from 'node:test'
import assert from 'node:assert/strict'
import ts from 'typescript'

// Evaluate the production aggregations with no browser or database connected.
function load(path, imports={}, expose=''){
  const src=readFileSync(path,'utf8')+expose
  const code=ts.transpileModule(src,{fileName:path,compilerOptions:{
    target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX
  }}).outputText
  const api={}
  new Function('exports','require',code)(api,key=>imports[key]||{})
  return api
}
const {checkInvoice}=load('lib/proof-stripe.ts')
function sample(){
 const base={livemode:true,currency:'usd'}
 const charge={...base,id:'ch_1',amount_captured:4000,amount_refunded:0,paid:true,status:'succeeded',captured:true,disputed:false}
 const payment={...base,status:'paid',invoice:'in_1',amount_paid:4000,payment:{type:'payment_intent',payment_intent:'pi_1'}}
 const invoice={...base,id:'in_1',status:'open',amount_remaining:6000,amount_paid:4000,total:10000,customer_email:'Test@example.com'}
 const list={has_more:false,data:[payment]}
 const get=async path=>({'invoices/in_1':invoice,'invoice_payments?invoice=in_1&status=paid&limit=100':list,'payment_intents/pi_1?expand[]=latest_charge':{id:'pi_1',status:'succeeded',livemode:true,latest_charge:charge}})[path]
 return {charge,payment,invoice,list,read:()=>checkInvoice(get,'in_1','test@example.com',true)}
}
test('partial charge, partial refund, full refund and repeat reads',async()=>{
 const s=sample()
 assert.equal((await s.read()).net,4000)
 s.charge.amount_refunded=1500
 for(let i=0;i<2;i++)assert.equal((await s.read()).net,2500)
 s.charge.amount_refunded=4000
 assert.equal((await s.read()).net,0)
})
for(const [name,mutate] of Object.entries({
 'paid outside Stripe':s=>{s.invoice.status='paid';s.list.data=[]},
 'missing balance':s=>delete s.invoice.amount_remaining,
 'negative balance':s=>s.invoice.amount_remaining=-100,
 'paid with money still due':s=>s.invoice.status='paid',
 'fractional total':s=>s.invoice.total=10000.5,
 'duplicate charge':s=>s.list.data.push(s.payment),
 'disputed':s=>s.charge.disputed=true,
 'other customer':s=>s.invoice.customer_email='other@example.com',
 'wrong invoice':s=>s.payment.invoice='in_2',
 'wrong currency':s=>s.charge.currency='eur',
 'sandbox charge':s=>s.charge.livemode=false,
 'split allocation':s=>s.charge.amount_captured++,
 'unfinished list':s=>s.list.has_more=true,
 'uncaptured':s=>s.charge.captured=false
}))test('reject '+name,async()=>{const s=sample();mutate(s);await assert.rejects(s.read)})
test('credits and refunds do not get added to the amount outstanding',async()=>{
 const s=sample()
 s.invoice.amount_remaining=4500
 s.charge.amount_refunded=500
 const result=await s.read()
 assert.equal(result.net,3500)
 assert.equal(result.remaining,4500)
 s.invoice.status='paid'
 s.invoice.amount_remaining=0
 assert.equal((await s.read()).remaining,0)
})
