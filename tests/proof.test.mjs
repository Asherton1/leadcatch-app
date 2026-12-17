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
const summary=load('lib/dashboard-summary.ts')
const {report,example}=load('app/dashboard/Proof.tsx',{'@/lib/dashboard-summary':summary},'\nexport { report, example }')
const first=example()[0]
test('Proof example reconciles every amount and outcome',()=>{
 const x=report(example())
 assert.deepEqual([x.leads.length,x.reply.length,x.booking.length,x.paid.length],[8,6,4,3])
 assert.deepEqual([x.estimate,x.recorded,x.total],[425000,410000,375000])
})
test('Outgoing email, a sale and an estimate cannot imply a reply, booking or receipt',()=>{
 const x=report([{...first,proof_events:null}])
 assert.deepEqual([x.reply.length,x.booking.length,x.paid.length,x.total,x.recorded],[0,0,0,0,220000])
})
test('Corrections replace the previous amount and withdrawals retain the history',()=>{
 const events=first.proof_events.slice()
 const row={...first,proof_events:events}
 const change={...events.at(-1),cents:6789}
 events.push(change)
 assert.equal(report([row]).total,6789)
 events.push({...change,voided:true})
 assert.equal(report([row]).paid.length,0)
 assert.equal(report([row]).total,0)
 assert.equal(events.length,5)
})
test('Submitted, disqualified and bot inquiries stay out of Proof',()=>{
 const x=report([{...first,suspected_bot:true},{...first,disqualified_at:'today'},{...first,status:'submitted'}])
 assert.deepEqual([x.leads.length,x.total,x.recorded],[0,0,0])
})
test('Payment alone never invents an appointment and bad amounts are ignored',()=>{
 const payment=first.proof_events.at(-1)
 const x=report([{...first,proof_events:[payment,{...payment,cents:-1}]}])
 assert.deepEqual([x.reply.length,x.booking.length,x.total],[0,0,185000])
})

test('an open inquiry with a receipt cannot also carry pipeline value',()=>{
 const payment={...first.proof_events.at(-1),cents:85000}
 const row={...first,status:'open',estimated_value:1450,converted_value:null,proof_events:[payment]}
 const view=()=>{const x=report([row]);return [x.total,x.estimate,x.recorded,summary.pipelineCents(row)]}
 assert.deepEqual(view(),[85000,0,0,0])
 row.proof_events.push({...payment,cents:50025})
 assert.deepEqual(view(),[50025,0,0,0])
 row.proof_events.push({...payment,cents:0,voided:true})
 assert.deepEqual(view(),[0,145000,0,145000])
 row.status='converted'
 row.converted_value=850
 assert.deepEqual(view(),[0,0,85000,0])
})
test('open pipeline excludes closed, suppressed and ineligible records',()=>{
 const l={...first,status:'contacted',estimated_value:38.59,proof_events:[first.proof_events.find(e=>e.kind==='booking')]}
 for(const patch of [{status:'lost'},{status:'converted'},{status:'submitted'},{suppressed_at:'today'},{suspected_bot:true},{disqualified_at:'today'},{estimated_value:-1},{estimated_value:Infinity}]){
  assert.equal(report([{...l,...patch}]).estimate,0)
 }
 assert.equal(report([l]).estimate,3859)
 assert.equal(summary.sumDollars([l,l],summary.pipelineCents),77.18)
})
test('invalid sources cannot override valid evidence or suppress pipeline',()=>{
 const r={...first,status:'open',proof_events:[{...first.proof_events.at(-1),source:'invalid'}]}
 assert.equal(summary.paidCents(r),0)
 assert.equal(summary.pipelineCents(r),85000)
 assert.equal(report([r]).estimate,85000)
})
test('Review amounts compares each inquiry even when opposite differences cancel',()=>{
 const payment=first.proof_events.find(e=>e.kind==='payment')
 const sale={...first,converted_value:100,proof_events:[]}
 const receipt={...first,id:'receipt',converted_value:null,proof_events:[{...payment,cents:10000}]}
 const match={...receipt,id:'match',converted_value:100}
 const x=report([sale,receipt,match,{...sale,suspected_bot:true}])
 assert.equal(x.total,x.recorded)
 assert.deepEqual(x.review,[sale,receipt])
 assert.deepEqual(x.sales,[sale,match])
})
test('Corrections, withdrawals and estimates do not create extra receipts',()=>{
 const payment=first.proof_events.find(e=>e.kind==='payment')
 const matched={...first,converted_value:120,proof_events:[payment,{...payment,cents:12000}]}
 assert.equal(report([matched]).review.length,0)
 const voided={...matched,proof_events:[...matched.proof_events,{...payment,cents:0,voided:true}]}
 const open={...first,id:'open',status:'open',proof_events:[],converted_value:null}
 assert.deepEqual(report([voided,open]).review,[voided])
 assert.equal(report([voided]).total,0)
})
