'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'

type Progress = {
  id: string
  eligible: boolean
  enabled: boolean
  trial: string | null
  inquiry: string | null
  lastVisit: string | null
  firstWin: string | null
  won: number
}

const hour = 3600000

export default function Activation({ account, fallback }: { account: string, fallback?: React.ReactNode }) {
  const [info, setInfo] = useState<Progress | null>(null)
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  const [hidden, setHidden] = useState('')
  useEffect(() => {
    let alive = true, pending = false
    async function update() {
      if (busy || document.hidden || pending) return
      pending = true
      try {
        const {data,error} = await supabase.rpc('rc_my_activation')
        if (alive) setInfo(!error && data?.id===account ? data : null)
      } catch { if (alive) setInfo(null) }
      finally { pending = false }
    }
    update()
    const id = window.setInterval(update, 60000)
    document.addEventListener('visibilitychange', update)
    return () => { alive=false; window.clearInterval(id); document.removeEventListener('visibilitychange',update) }
  }, [account,busy])

  async function toggle() {
    if (!info || busy) return
    setBusy(true)
    setFailed(false)
    try {
      const { data,error } = await supabase.rpc('rc_my_activation',{opt_in:!info.enabled})
      if (error || data?.id!==account || data.enabled===info.enabled) throw Error('Preference unavailable')
      setInfo(data)
    } catch { setFailed(true) }
    finally { setBusy(false) }
  }

  if (!info) return fallback ?? null
  const now = Date.now()
  const date = (v:string) => new Date(v).toLocaleString(undefined,{month:'short',day:'numeric',hour:'numeric',minute:'2-digit',timeZoneName:'short'})
  const trial = info.trial && Date.parse(info.trial)>now ? info.trial : null
  const urgent = trial && Date.parse(trial)-now <= 48*hour
  const win = !!info.firstWin && info.won>0 && now-Date.parse(info.firstWin)<72*hour
  const quiet = !!info.lastVisit && now-Date.parse(info.lastVisit)>=48*hour
  const message = win
    ? ['First recovery','You won your first inquiry back.','Your team marked a captured inquiry as converted. Review the outcome in Inquiries.','#inquiries','View inquiries']
    : quiet
    ? ['Check tracking','Your website has gone quiet.','Last visit recorded '+date(info.lastVisit!)+'. Traffic may simply be low. Open a published form page and check the heartbeat.','/get-started','Check heartbeat']
    : !info.inquiry && !info.lastVisit
    ? ['Website setup','Connect your website.','Add the script to your site, then open a published form page to confirm the first visit.','/get-started','Get your script']
    : !info.inquiry
    ? ['First inquiry','Your site is connected.','We’ve seen a visit. The next step is an unfinished form with a valid email or phone number. Check which pages have tracking.','#analytics','Review tracking']
    : null
  const show = message && hidden!==message[0]
  if (!show && !trial && !info.eligible) return fallback ?? null
  return <aside className="rcBox rcActivation" aria-label="Account progress">
    {show && message && <div className="actMain">
      <svg width="40" height="40" viewBox="0 0 40 40" fill="none" aria-hidden="true">
        <circle cx="20" cy="20" r="18" stroke="currentColor" opacity=".25"/>
        <path stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" d={win?'M10 20l7 7 14-15':'M4 21h9l4-9 6 16 4-7h9'}/>
      </svg>
      <div><small>{message[0]}</small><h2>{message[1]}</h2><p>{message[2]}</p></div>
      <a href={message[3]}>{message[4]}</a>
      <button onClick={()=>setHidden(message[0])} aria-label="Dismiss for this visit">Dismiss</button>
    </div>}
    {trial && <div className="actLine"><strong>{urgent?'Trial ending soon':'Trial ends'} · {date(trial)}</strong><a href="/settings">Review billing</a></div>}
    {info.eligible && <div className="actLine">
      <span>Setup, recovery and trial emails {info.enabled?'on':'off'}. At most one per day.</span>
      <button disabled={busy} onClick={toggle}>{busy?'Saving…':info.enabled?'Turn off emails':'Turn on emails'}</button>
    </div>}
    {failed && <p role="alert">Couldn’t save that change. Try again.</p>}
    <style>{`
      .rcDesk .rcActivation{margin:0 0 18px;border:1px solid #ff813441;border-radius:15px;background:linear-gradient(110deg,#ff782215,transparent 67%);text-align:left}
      .rcActivation .actMain,.rcActivation .actLine{display:flex;align-items:center;gap:16px;flex-wrap:wrap}
      .rcActivation .actMain>div{flex:1 1 240px}
      .rcActivation .actLine{justify-content:space-between;gap:8px;font-size:14px}
      .rcActivation div+.actLine{border-top:1px solid #9993;margin-top:16px;padding-top:12px}
      .rcActivation small{font-size:12px;letter-spacing:.12em;font-weight:700;text-transform:uppercase}
      .rcActivation svg,.rcActivation small{color:#ff874d}
      .rcActivation h2{font-size:clamp(21px,2.2vw,28px);line-height:1.15;letter-spacing:-.04em;margin:6px 0}
      .rcActivation p{font-size:15px;line-height:1.55;margin:0;max-width:64ch}
      .rcActivation a,.rcActivation button{font:inherit;font-weight:600;color:inherit;display:inline-flex;align-items:center;justify-content:center;min-height:44px;text-decoration:underline;text-underline-offset:4px;background:none;border:none;cursor:pointer}
      .rcActivation .actMain a{background:#ff793e;color:#150b06;padding:0 16px;border-radius:8px;text-decoration:none}
      [data-theme=light] .rcActivation :is(svg,small){color:#a5380a}
      @media(max-width:560px){.rcActivation :is(.actMain,.actLine){justify-content:center;text-align:center;gap:8px}.rcActivation .actMain>div,.rcActivation .actMain a{flex-basis:100%}}
    `}</style>
  </aside>
}
