import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import ts from 'typescript'

// In-memory UI harness. No project keys, network, browser storage or actual users.
const render=(file,auth,hash='')=>{
  const slots=[],effects=[],calls=[]
  let cursor=0
  const make=(type,props)=>({type,...props})
  const fake={auth,rpc:async()=>({data:auth.activity})}
  const modules={
    react:{useState(init){
      const i=cursor++
      if(!(i in slots))slots[i]=typeof init==='function'?init():init
      return [slots[i],v=>{slots[i]=v}]
    },useEffect(fn){if(!effects.length)effects.push(fn)},useCallback:f=>f},
    'react/jsx-runtime':{jsx:make,jsxs:make,Fragment:'fragment'},
    'next/navigation':{useRouter:()=>({})},'next/link':{default:'a'},
    '@/lib/supabase':{supabase:fake},'@supabase/supabase-js':{createClient:(url,key,opts)=>{calls.push(opts);return fake}}
  }
  const exports={}
  const window={location:{hash,pathname:'/auth/reset'},history:{replaceState(...args){calls.push(args[2])}},addEventListener(){},removeEventListener(){}}
  const code=ts.transpileModule(readFileSync(file,'utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX,module:ts.ModuleKind.CommonJS,esModuleInterop:false}}).outputText
  runInNewContext(code,{window,URLSearchParams,exports,require:id=>modules[id]||{},process:{env:{}}})
  const tree=()=>{
    cursor=0
    const flat=[]
    function walk(x){
      if(Array.isArray(x))return x.forEach(walk)
      if(x&&typeof x==='object'){flat.push(x);walk(x.children)}
    }
    walk(exports.default())
    return flat
  }
  tree()
  effects[0]()
  return {tree,calls}
}
const tick=()=>new Promise(resolve=>setImmediate(resolve))
const recovery='app/auth/reset/page.tsx'
const link='#type=recovery&access_token=fake&refresh_token=fake'
test('Ordinary login links never present the recovery form',async()=>{
  const ui=render(recovery,{},link.replace('recovery','signup'))
  await tick()
  assert.equal(ui.tree().some(x=>x.type==='form'),false)
  assert.ok(ui.tree().some(x=>x.href==='/forgot-password'))
})
test('Recovery stays in memory and rechecks the account at submit',async()=>{
  let email='fixture@example.invalid',writes=0
  const auth={setSession:async()=>({}),getUser:async()=>({data:{user:{email}}}),updateUser:async()=>{writes++;return {}}}
  const ui=render(recovery,auth,link)
  await tick()
  assert.equal(ui.calls[0].auth.persistSession,false)
  assert.equal(ui.calls[0].auth.detectSessionInUrl,false)
  assert.equal(ui.calls[1],'/auth/reset')
  const inputs=ui.tree().filter(x=>x.type==='password')
  assert.equal(inputs.length,2)
  const fill=value=>inputs.forEach(x=>x.onChange({target:{value}}))
  const submit=()=>ui.tree().find(x=>x.type==='form').onSubmit({preventDefault(){}})
  fill('short')
  await submit()
  assert.equal(writes,0)
  fill('fictional-only-12345')
  email='different@example.invalid'
  await submit()
  assert.equal(writes,0)
})
test('Successful reset clears the form without redirecting another session',async()=>{
  const ui=render(recovery,{setSession:async()=>({}),getUser:async()=>({data:{user:{email:'fixture@example.invalid'}}}),updateUser:async()=>({})},link)
  await tick()
  ui.tree().filter(x=>x.type==='password').forEach(x=>x.onChange({target:{value:'fictional-only-12345'}}))
  await ui.tree().find(x=>x.type==='form').onSubmit({preventDefault(){}})
  assert.ok(ui.tree().some(x=>x.children==='Password updated'))
  assert.ok(!ui.tree().some(x=>x.type==='password'))
})
test('Unusual activity is advisory and only explicit confirmation ends other sessions',async()=>{
  const scopes=[]
  const ui=render('app/settings/AccountSecurity.tsx',{activity:{total:5,recent:5,sessions:[]},signOut:async o=>{scopes.push(o.scope);return {}}})
  await tick()
  const click=label=>ui.tree().find(x=>x.children===label).onClick()
  assert.ok(ui.tree().some(x=>x.children==='Review recent sign-ins'))
  click('Sign out other sessions')
  click('Keep sessions')
  assert.deepEqual(scopes,[])
  click('Sign out other sessions')
  await click('Confirm sign-out elsewhere')
  assert.deepEqual(scopes,['others'])
})
