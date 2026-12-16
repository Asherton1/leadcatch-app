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
