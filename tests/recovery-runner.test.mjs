import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import crypto from 'node:crypto'
import ts from 'typescript'

test('Recovery requires valid authorization and never processes the queue on a failed check', async () => {
  const code = ts.transpileModule(readFileSync('app/api/cron/send-emails/route.ts','utf8'),
    {compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS}}).outputText
  const env = {CRON_SECRET:'mock-global'}
  let calls = 0, unavailable = false
  const key = crypto.randomBytes(32).toString('hex')
  const modules = {
    'node:crypto': crypto,
    'next/server': {NextResponse:{json:(_,opts)=>opts.status}},
    '@/lib/email': {processDueEmails: async()=>{ calls++; return {failed:0} }},
    '@/lib/supabase-admin': {supabaseAdmin:{rpc:async name=>{
      assert.equal(name,'rc_recovery_digest')
      return unavailable ? {error:true} : {data:crypto.createHash('sha256').update(key).digest('hex')}
    }}}
  }
  const exports = {}
  runInNewContext(code,{exports,process:{env},require:name=>modules[name],Buffer})
  const request = token=>exports.GET({headers:{get:()=>token}})
  for (const token of [null,'Bearer undefined','Bearer bad','Bearer '+'0'.repeat(64)]) {
    assert.equal(await request(token),401)
  }
  unavailable = true
  assert.equal(await request('Bearer '+key),401)
  assert.equal(calls,0)
  unavailable = false
  assert.equal(await request('Bearer '+key),200)
  assert.equal(await request('Bearer mock-global'),200)
  delete env.CRON_SECRET
  assert.equal(await request('Bearer '+key),401)
  assert.equal(calls,2)
})
