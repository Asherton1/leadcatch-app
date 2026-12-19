'use client'

import { useCallback, useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'

type Device = {here:boolean, device:string, started:string, seen:string}
type Activity = {total:number, recent:number, sessions:Device[]}

export default function AccountSecurity(){
  const [activity,setActivity]=useState<Activity|null>(null)
  const [error,setError]=useState(false)
  const [confirm,setConfirm]=useState(false)
  const [busy,setBusy]=useState(false)
  const [notice,setNotice]=useState('')
  const refresh=useCallback(async()=>{
    const {data,error}=await supabase.rpc('rc_account_sessions')
    setError(!!error||!data)
    setActivity(error?null:data)
  },[])
  useEffect(()=>{
    void refresh()
    const onFocus=()=>{setConfirm(false);void refresh()}
    window.addEventListener('focus',onFocus)
    return ()=>window.removeEventListener('focus',onFocus)
  },[refresh])
  async function endOthers(){
    if(!confirm||busy)return
    setBusy(true)
    try{
      const result=await supabase.auth.signOut({scope:'others'})
      if(result.error)throw result.error
      setNotice('Other sessions can no longer refresh. Existing access may last until their current tokens expire. This browser stays signed in.')
      await refresh()
    }catch{
      setNotice('Could not confirm sign-out. Refresh the list and try again.')
    }finally{setConfirm(false);setBusy(false)}
  }
  const current=activity?.sessions.find(s=>s.here)
  const other=activity?.sessions.find(s=>!s.here&&s.device!==current?.device&&Date.parse(s.started)>Date.now()-86400000)
  const button={border:'1px solid #8886',background:'transparent',color:'inherit',borderRadius:9,fontSize:14,padding:'12px 15px',fontWeight:600,cursor:'pointer'}
  return <section className="settings-section" id="security" style={{scrollMarginTop:96}}>
    <div className="settings-section-header">
      <div className="settings-section-icon">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#ff7845" strokeWidth="1.8" aria-hidden="true"><path d="M12 2 3 6v6q0 6 9 10 9-4 9-10V6Z"/><path d="m8 12 3 3 5-6"/></svg>
      </div>
      <div><h2 className="settings-section-title">Account security</h2>
      <p className="settings-section-desc">Review sign-ins and manage access to your account.</p></div>
    </div>
    <div className="settings-fields" style={{display:'grid',gap:14,lineHeight:1.5,fontSize:14}}>
      {error?<div role="alert">Session history is unavailable. Try refreshing.</div>:!activity?'Checking sessions…':<>
        {(activity.recent>=5||other)&&<div role="status" style={{padding:16,borderLeft:'3px solid #ff7845',background:'#ff784511'}}>
          <strong>Review recent sign-ins</strong>
          <div>{activity.recent>=5?activity.recent+' open sessions started in the past 24 hours.':'Another session started on '+other?.device+' in the past 24 hours.'} If you don’t recognize the activity, sign out other sessions and reset your password.</div>
        </div>}
        <strong>{activity.total} open {activity.total===1?'session':'sessions'}{activity.total>10?' · Showing 10':''}</strong>
        {activity.sessions.map((s,i)=><div key={i} style={{display:'flex',flexWrap:'wrap',justifyContent:'space-between',gap:6,borderTop:'1px solid #8884',paddingTop:12}}>
          <span>{s.device} {s.here&&<strong style={{color:'#ff814c'}}> · This session</strong>}</span>
          <span>Signed in {new Date(s.started).toLocaleString()}</span>
        </div>)}
        <small>Device names are estimates. Multiple browsers can appear separately.</small>
      </>}
      {confirm?<div>
        <p>End all other sessions? You’ll stay signed in here. Other devices may retain access until their current tokens expire.</p>
        <div style={{display:'flex',flexWrap:'wrap',gap:10}}>
          <button type="button" disabled={busy} style={button} onClick={()=>setConfirm(false)}>Keep sessions</button>
          <button type="button" disabled={busy} style={button} onClick={endOthers}>Confirm sign-out elsewhere</button>
        </div>
      </div>:<div style={{display:'flex',gap:10,flexWrap:'wrap',alignItems:'center'}}>
        <button type="button" style={button} onClick={()=>void refresh()}>Refresh</button>
        {activity&&activity.total>1&&<button type="button" style={button} onClick={()=>{setNotice('');setConfirm(true)}}>Sign out other sessions</button>}
        <a style={{color:'inherit',padding:10}} href="/forgot-password">Reset password</a>
      </div>}
      {notice&&<div role="status">{notice}</div>}
    </div>
  </section>
}
