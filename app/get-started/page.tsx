'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import { ensureClient } from '@/lib/provision'
import Logo from '../components/Logo'

function siteHost(value: string) {
  const raw = value.trim()
  if (!raw || /[\s\\]/.test(raw)) return ''
  try {
    const url = new URL(/^https?:\/\//i.test(raw) ? raw : 'https://' + raw)
    if (url.username || url.password || url.port) return ''
    const host = url.hostname.replace(/\.$/, '')
    return host.length <= 253 && /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z][a-z0-9-]+$/i.test(host) ? host : ''
  } catch { return '' }
}

type Status = 'idle' | 'checking' | 'waiting' | 'seen' | 'error' | 'invalid'

export default function GetStartedPage() {
  const router = useRouter()
  const [key, setKey] = useState('')
  const [site, setSite] = useState('')
  const [failed, setFailed] = useState(false)
  const [attempt, retry] = useState(0)
  const [copy, setCopy] = useState<'ready' | 'copied' | 'manual'>('ready')
  const [status, setStatus] = useState<Status>('idle')
  const snippet = useRef<HTMLTextAreaElement>(null)
  const request = useRef<AbortController | null>(null)

  useEffect(() => {
    let live = true
    async function load() {
      const { data: { session }, error } = await supabase.auth.getSession()
      if (!live) return
      if (error) throw error
      if (!session) { router.replace('/login'); return }
      const user = session.user
      const record = await ensureClient(user.id, user.email ?? '')
      if (!live) return
      if (!record?.api_key) throw Error('No installation key')
      const host = user.user_metadata?.onboarding_host
      if (typeof host === 'string') setSite(siteHost(host))
      setKey(record.api_key)
    }
    load().catch(() => { if (live) setFailed(true) })
    return () => { live = false; request.current?.abort() }
  }, [attempt, router])

  const script = key ? `<script src="https://www.userecapture.com/track.js?key=${key}"></script>` : ''
  async function copyScript() {
    if (!script) return
    try {
      await navigator.clipboard.writeText(script)
      setCopy('copied')
    } catch {
      snippet.current?.select()
      setCopy('manual')
    }
  }

  async function checkSite() {
    const host = siteHost(site)
    if (!host) { setStatus('invalid'); return }
    const controller = new AbortController()
    request.current?.abort()
    request.current = controller
    setStatus('checking')
    const timer = window.setTimeout(() => controller.abort(), 15000)
    try {
      const res = await fetch('/api/live-visitors-list', {
        cache: 'no-store', signal: controller.signal, headers: { 'x-recapture-key': key },
      })
      if (!res.ok) throw Error('Unavailable')
      const data = await res.json()
      if (!Array.isArray(data.visitors)) throw Error('Invalid response')
      const expected = host.replace(/^www\./, '')
      const matched = data.visitors.some((v: { page_url?: string }) =>
        typeof v.page_url === 'string' && siteHost(v.page_url).replace(/^www\./, '') === expected
      )
      if (request.current === controller) setStatus(matched ? 'seen' : 'waiting')
    } catch {
      if (request.current === controller) setStatus('error')
    } finally {
      window.clearTimeout(timer)
      if (request.current === controller) request.current = null
    }
  }

  const [step,go]=useState(0)
  const [note,setNote]=useState<'ready'|'copied'|'manual'>('ready')
  const brief=useRef<HTMLTextAreaElement>(null)
  const instructions='Please add this ReCapture script once to the shared footer, immediately before </body>, on every page with a form. If the script is already installed, please avoid adding a second copy. Publish the change and send me a link to a live form page so I can check for a visit.\n\n'+script
  async function copyNote(){
    try {await navigator.clipboard.writeText(instructions);setNote('copied')}
    catch {brief.current?.select();setNote('manual')}
  }
  const stages=['Script','Publish','Verify']
  const seen=status==='seen'
  return (
   <main className="connectSite">
    <style>{setupStyles}</style>
    <div className="gsFrame">
     <div className="gsTop"><Logo/><Link href="/dashboard">Dashboard</Link></div>
     <header><small>Website setup</small><h1>{seen?'Visit detected.':<>Connect your <span>website.</span></>}</h1>
     <p>{seen?'ReCapture received page activity from '+siteHost(site)+'.':'Add one script to your site, then check for a live visit.'}</p></header>
     {!key?<section className="gsBox gsWait">{failed?<><p role="alert">We couldn’t load your tracking script.</p><button onClick={()=>{setFailed(false);retry(n=>n+1)}}>Try again</button></>:<p role="status">Loading your tracking script…</p>}</section>:
     <>
     <section className="gsBox">
      <nav aria-label="Website setup steps">{stages.map((label,i)=><button key={label} type="button" aria-current={step===i?'step':undefined} onClick={()=>go(i)}><small>0{i+1}</small>{label}</button>)}</nav>
      <div className="gsPane" key={step}>
       {step===0?<><div className="gsArt">
         <div className="gsCode"><div><b>HTML</b><span>Tracking script</span></div>
         <textarea aria-label="Tracking script" ref={snippet} readOnly value={script} spellCheck={false} onFocus={e=>e.target.select()}/>
         <button className="gsPrimary" onClick={copyScript}>{copy==='copied'?'Script copied':'Copy script'}</button></div>
        </div>
        <div className="gsCopy"><small>01 / 03</small><h2>Get your script</h2>
         <p>This script connects your site to your ReCapture account. Copy it exactly as shown.</p>
         <p role="status">{copy==='manual'?'Select the script and copy it manually.':copy==='copied'?'Copied. It’s ready to paste into your site.':''}</p>
         <details><summary>Working with a developer?</summary>
         <p>Share this note with the person who publishes your website.</p>
         <textarea ref={brief} aria-label="Installation note" value={instructions} onFocus={e=>e.target.select()} readOnly/>
         <button onClick={copyNote}>{note==='copied'?'Note copied':'Copy installation note'}</button>
         {note==='manual'&&<p role="status">Select the note and copy it manually.</p>}</details>
         <button className="gsNext" onClick={()=>go(1)}>Where to paste it</button>
        </div></>:step===1?<><div className="gsArt" aria-hidden="true">
          <div className="gsEditor"><div><i/><i/><i/><span>Site footer</span></div>
          <code>&lt;footer&gt;</code><code>　…</code><code>&lt;/footer&gt;</code><strong>&lt;script&gt; ReCapture &lt;/script&gt;</strong><code>&lt;/body&gt;</code><code>&lt;/html&gt;</code></div></div>
         <div className="gsCopy"><small>02 / 03</small><h2>Publish the change</h2>
         <p>Paste the script once in your site’s shared footer, just before <code>&lt;/body&gt;</code>. Include every page with a form.</p>
         <p>Save and publish your changes. Open a live form page in another tab.</p>
         <button className="gsPrimary" onClick={()=>go(2)}>Go to verification</button></div></>:
        <><div className="gsArt"><div className="gsMonitor" data-state={status}>
        <svg viewBox="0 0 320 125" aria-hidden="true"><path d="M0 70H93L109 48L127 86L150 14L170 108L191 56L205 70H320"/><path d="M0 70H93L109 48L127 86L150 14L170 108L191 56L205 70H320"/></svg>
        <b>{seen?'Visit detected':status==='checking'?'Checking for a visit':status==='waiting'?'No match yet':status==='error'?'Check unavailable':'Ready to check'}</b>
        <span>{siteHost(site)||'Your website'}</span></div></div>
        <div className="gsCopy"><small>03 / 03</small><h2>Check for a visit</h2>
        <p>Reload your published form page in another tab. Keep it open and check here within 30 seconds. No form submission needed.</p>
        <form onSubmit={e=>{e.preventDefault();if(status!=='checking')void checkSite()}}>
        <label htmlFor="setupHost">Website to check</label>
        <input id="setupHost" type="text" inputMode="url" autoCapitalize="none" placeholder="example.com" value={site} disabled={status==='checking'} aria-invalid={status==='invalid'} onChange={e=>{setSite(e.target.value);setStatus('idle')}}/>
        <button type="submit" className={seen?'':'gsPrimary'} disabled={status==='checking'}>{status==='checking'?'Checking…':status==='idle'?'Check connection':'Check again'}</button>
        </form>
        <div aria-live="polite">
        {status==='invalid'&&<p>Enter a valid domain, such as example.com.</p>}
        {status==='waiting'&&<p>No matching live visit yet. Check your published domain and allowed domains in Settings. Consent settings or a blocker may prevent tracking.</p>}
        {status==='error'&&<p>The check is unavailable. Try again in a moment.</p>}
        {seen&&<><p>Page activity confirmed. Form capture is still untested. Check Inquiries after your first unfinished form.</p><Link className="gsPrimary" href="/dashboard">Open dashboard</Link></>}
        </div></div></>}
      </div>
     </section>
     <footer><button onClick={()=>go(step===0?2:step-1)}>{step===0?'Already installed? Check connection':'Back to '+stages[step-1]}</button>
     <Link href="/settings">Tracking settings</Link></footer>
     </>}
    </div>
   </main>
  )
}

const setupStyles=`.connectSite{min-height:100vh;background:radial-gradient(ellipse at 50% 20%,#28160e,transparent 60%),#09090b;color:#fafafa;padding:24px;font:15px/1.55 var(--font-geist-sans,Geist),sans-serif;--ac:#ff8451;--line:#343438;--dim:#b8b8c0}
.connectSite *{box-sizing:border-box}
.gsFrame{max-width:950px;margin:auto}
.connectSite :is(a,button,summary){font:inherit;cursor:pointer;color:inherit;text-decoration:none}
.connectSite button{border:0;background:none;padding:0;min-height:44px}
.connectSite :focus-visible{outline:2px solid var(--ac);outline-offset:3px}
.gsTop,.connectSite footer,.gsCode>div{display:flex;align-items:center;justify-content:space-between;gap:12px}
.gsTop{border-bottom:1px solid #ffffff14;padding:0 0 18px}
.gsTop>a:last-child,.connectSite footer{font-size:14px;color:var(--dim)}
.connectSite header{text-align:center;padding:48px 0 32px;overflow-wrap:anywhere}
.connectSite small{font-size:11px;letter-spacing:.16em;text-transform:uppercase;color:var(--ac);font-weight:650}
.connectSite h1,.connectSite h2{letter-spacing:-.05em;line-height:1.08;text-wrap:balance}
.connectSite h1{font-size:clamp(34px,5vw,56px);margin:12px 0}
.connectSite h1 span,.gsCode b,.gsMonitor[data-state=seen] b{color:var(--ac)}
.connectSite h2{font-size:clamp(25px,3vw,32px);margin:12px 0}
.connectSite p{color:var(--dim);margin:10px 0 18px}
.connectSite p:empty{display:none}
.gsBox{background:linear-gradient(125deg,#19191c,#0f0f11);border:1px solid var(--line);border-radius:22px;overflow:hidden;box-shadow:0 24px 70px #0005}
.gsWait{text-align:center;padding:48px}
.gsBox nav{display:grid;grid-template-columns:repeat(3,1fr);border-bottom:1px solid var(--line)}
.gsBox nav button{padding:20px 4px;display:flex;align-items:center;justify-content:center;gap:12px;color:var(--dim);font-weight:570;border-bottom:2px solid transparent}
.gsBox nav button:not([aria-current]) small{color:#adadb6}
.gsBox nav button[aria-current]{border-color:var(--ac);color:white;background:linear-gradient(transparent,#ff733e1f)}
.gsPane{display:grid;grid-template-columns:1fr 1fr;min-height:390px}
.gsPane>*{min-width:0;animation:gsEnter .32s ease-out}
.gsCopy,.gsArt{padding:clamp(23px,4vw,44px);align-self:center}
.gsArt{align-self:stretch;display:grid;grid-template-columns:minmax(0,1fr);place-items:center;background:radial-gradient(#ffffff0c 1px,transparent 1px) center/17px 17px,radial-gradient(ellipse at center,#6c321983,transparent 75%),#101012}
.gsCode,.gsEditor{background:linear-gradient(145deg,#252528,#101012);border:1px solid #ffffff2b;border-radius:15px;padding:20px;width:100%;box-shadow:0 22px 45px #0006,inset 0 1px #ffffff12}
.gsCode>div,.gsEditor>div{font-size:12px;letter-spacing:.02em;color:var(--dim);border-bottom:1px solid var(--line);padding-bottom:14px}
.connectSite textarea,.connectSite input{display:block;width:100%;border:1px solid var(--line);border-radius:9px;color:#efeff1;background:#0b0b0d;padding:12px;font:inherit;margin:8px 0 12px}
.connectSite textarea{resize:vertical;min-height:145px;font:13px/1.65 ui-monospace,monospace;overflow-wrap:anywhere}
.gsCode textarea{background:none;border:0;padding:8px 0;min-height:118px;margin:12px 0}
.connectSite input{font-size:16px}
.connectSite label{font-size:13px;font-weight:600}
.gsBox .gsPrimary,.gsCopy form button,.gsCopy details button,.gsWait button,.gsCopy .gsNext{display:block;text-align:center;width:100%;border-radius:9px;padding:12px 8px;background:#232326;border:1px solid #414144;font-weight:620;font-size:14px}
.gsBox .gsPrimary{background:linear-gradient(#ff905a,#ff6e30);box-shadow:inset 0 1px #ffffff55;border:0;color:#1b0b05}
.gsBox .gsPrimary:hover,.gsCopy .gsNext:hover{filter:brightness(1.12)}
.gsCopy details{padding:12px 0;border-top:1px solid var(--line);margin-bottom:12px;font-size:14px}
.gsCopy summary,.connectSite footer button,.connectSite footer a:hover{color:var(--ac)}
.gsEditor{transform:rotate(-3deg);font:13px/1.7 ui-monospace,monospace;color:var(--dim)}
.gsEditor>div{display:flex;align-items:center;gap:6px;margin-bottom:12px}
.gsEditor i{width:7px;height:7px;background:#757579;border-radius:50%}
.gsEditor span{margin-left:auto}
.gsEditor code,.gsEditor strong{display:block}
.gsEditor strong{margin:6px -8px;background:#41261a;border:1px solid #b86034;color:#ffb383;padding:8px;border-radius:6px;font-size:clamp(11px,1.5vw,13px);animation:gsEnter .5s .1s both}
.gsMonitor{width:100%;text-align:center}
.gsMonitor svg{width:100%;fill:none;stroke:#5d5050;stroke-width:2.4;stroke-linejoin:round}
.gsMonitor path+path{stroke:var(--ac);stroke-dasharray:95 470;filter:drop-shadow(0 0 5px #ff7433)}
.gsMonitor[data-state=checking] path+path{animation:gsTrace 1s linear infinite}
.gsMonitor[data-state=seen] path+path{stroke-dasharray:none;animation:gsEnter .4s}
.gsMonitor b,.gsMonitor span{display:block;overflow-wrap:anywhere}
.gsMonitor b{font-size:22px;letter-spacing:-.035em}
.gsMonitor span{color:var(--dim)}
.connectSite footer{padding:14px 4px;flex-wrap:wrap}
@keyframes gsEnter{from{opacity:0;transform:translateY(9px)}}
@keyframes gsTrace{to{stroke-dashoffset:-565}}
@media(max-width:700px){
.connectSite{padding:16px}
.connectSite header{padding:28px 0 12px}
.gsPane{display:flex;flex-direction:column}
.gsCopy{width:100%;padding:22px;text-align:center}
.gsArt{padding:22px}
.gsBox nav button{flex-direction:column;gap:3px;font-size:14px;padding:10px 3px}
.gsCode,.gsEditor{max-width:370px;padding:14px}
.gsMonitor svg{max-height:80px}
.connectSite footer{flex-direction:column;gap:0}
.gsCopy p{font-size:14px}
.gsCode textarea{font-size:12px;min-height:102px}
}
@media(prefers-reduced-motion:reduce){.connectSite *{animation:none!important}}`
