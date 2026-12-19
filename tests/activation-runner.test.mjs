import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import crypto from 'node:crypto'
import ts from 'typescript'

function runFixture(path,rows,accepted=true){
  const key=crypto.randomBytes(32).toString('hex')
  const receipts=[],calls=[]
  const db={
    rpc: async n=>({data:n==='rc_activation_digest'?crypto.createHash('sha256').update(key).digest('hex'):rows}),
    from:()=>({update(){return this},eq(_,id){receipts.push(id);return this},select(){return this},single(){return {data:true}}})
  }
  const env={CRON_SECRET:'legacy',RESEND_API_KEY:'mock'}
  const modules={'node:crypto':crypto,'@/lib/supabase-admin':{supabaseAdmin:db},
    'next/server':{NextResponse:{json:(data,opts)=>({...data,status:opts.status})}}}
  const code=ts.transpileModule(readFileSync('app/api/cron/'+path+'/route.ts','utf8'),
    {compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS}}).outputText
  const exports={}
  runInNewContext(code,{exports,process:{env},Buffer,AbortSignal,require:k=>modules[k],
    fetch:async(_,opts)=>{calls.push(opts);return {ok:true,json:async()=>accepted?{id:'mock'}:{}}}})
  return {calls,receipts,run:(token=key)=>exports.GET({headers:{get:()=> 'Bearer '+token}})}
}
const rows=['install','quiet','inquiry','win','trial'].map(kind=>({ticket:kind,recipient:'owner@example.invalid',kind,ends:'2031-05-02T18:00:00Z'}))
test('Only the activation runner can send, with no lead details or estimated billing amounts',async()=>{
  const f=runFixture('install-nudge',rows)
  assert.equal((await f.run('legacy')).status,401)
  assert.equal((await f.run('0'.repeat(64))).status,401)
  assert.equal(f.calls.length,0)
  assert.equal((await f.run()).sent,5)
  assert.equal(f.receipts.length,5)
  for (const [i,req] of f.calls.entries()){
    const payload=JSON.parse(req.body)
    assert.deepEqual(payload.to,['owner@example.invalid'])
    assert.ok(payload.html.includes('/dashboard'))
    assert.equal(req.headers['Idempotency-Key'],'activation-'+rows[i].ticket)
    assert.doesNotMatch(req.body,/397|897|api_key/)
  }
  assert.match(JSON.parse(f.calls[4].body).text,/May 2, 2031/)
})
test('Legacy job sends nothing, empty batches stay empty, a missing receipt fails closed',async()=>{
  const old=runFixture('trial-reminders',rows)
  assert.equal((await old.run('legacy')).status,410)
  assert.equal(old.calls.length,0)
  const empty=runFixture('install-nudge',[])
  assert.equal((await empty.run()).sent,0)
  assert.equal(empty.calls.length,0)
  const failed=runFixture('install-nudge',rows,false)
  assert.equal((await failed.run()).status,503)
  assert.equal(failed.receipts.length,0)
})
