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
      const storageKey = 'rc.setup.' + user.id
      setStorage(storageKey)
      let previous = ''
      try { previous = localStorage.getItem(storageKey) || '' } catch {}
      setSite(siteHost(previous) || (typeof host === 'string' ? siteHost(host) : ''))
      setKey(record.api_key)
    }
    load().catch(() => { if (live) setFailed(true) })
    return () => { live = false }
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

  const [progress, setProgress] = useState<{visit: string | null, capture: string | null}>({visit:null,capture:null})
  const [refresh, setRefresh] = useState(0)
  const [storage, setStorage] = useState('')
  const host = siteHost(site)
  const complete = !!progress.capture
  const connected = complete || !!progress.visit
  const stamp = (iso: string) => new Date(iso).toLocaleString(undefined, {month:'short', day:'numeric',hour:'numeric',minute:'2-digit'})

  useEffect(() => {
    if (!host || !key || !storage) return
    let stopped = false
    let busy = false
    let next: number | undefined
    let current: AbortController | undefined
    const check = async () => {
      if (stopped || busy || document.hidden) return
      busy = true
      window.clearTimeout(next)
      const controller = new AbortController()
      current = controller
      const timeout = window.setTimeout(() => controller.abort(), 12000)
      let again = true
      try {
        const {data:{session}} = await supabase.auth.getSession()
        if (stopped) return
        if (!session || storage !== 'rc.setup.' + session.user.id) {
          stopped = true
          setKey('')
          router.replace('/login')
          return
        }
        const {data,error} = await supabase.rpc('rc_setup_progress', {target_host:host}).abortSignal(controller.signal)
        if (stopped) return
        if (error || !data || !('visit' in data) || !('capture' in data)) throw Error('Check unavailable')
        setProgress(data)
        setStatus(data.visit || data.capture ? 'seen' : 'waiting')
        if (data.visit || data.capture) {
          try { localStorage.setItem(storage,host) } catch {}
        }
        if (data.capture) again = false
      } catch {
        if (!stopped) setStatus('error')
      } finally {
        window.clearTimeout(timeout)
        busy = false
        if (!stopped && again && !document.hidden) next = window.setTimeout(check, 15000)
      }
    }
    const resume = () => { if (!document.hidden) void check() }
    if (!complete) {
      next = window.setTimeout(check,450)
      document.addEventListener('visibilitychange',resume)
    }
    return () => {
      stopped = true
      current?.abort()
      window.clearTimeout(next)
      document.removeEventListener('visibilitychange',resume)
    }
  },[host,key,storage,refresh,complete,router])

  function editSite(value:string) {
    setSite(value)
    setProgress({visit:null,capture:null})
    setStatus('idle')
    setRefresh(n=>n+1)
  }
  return (
    <main className="connectSite">
      <style>{`
        .connectSite { min-height:100vh; background:radial-gradient(ellipse at 50% 0,#251711,transparent 460px),#0b0b0d; color:#fff; padding:40px 18px 68px; }
        .connectSite > div { max-width:660px; margin:auto; }
        .connectSite header { text-align:center; margin-bottom:28px; }
        .connectSite header > div { display:flex; justify-content:center; margin-bottom:32px; }
        .connectSite h1 { font-size:clamp(32px,5vw,48px); letter-spacing:-.055em; line-height:1.1; margin:0 auto 14px; text-wrap:balance; }
        .connectSite p { font-size:16px; line-height:1.55; color:#c3c2ca; margin:8px 0 16px; text-wrap:pretty; }
        .connectSite section { padding:clamp(18px,4vw,28px); border:1px solid #383338; border-radius:16px; background:#161618; }
        .connectSite section + section { margin-top:14px; }
        .connectSite h2 { font-size:21px; letter-spacing:-.035em; margin:0; }
        .connectSite b { color:#ff8e54; font-size:14px; margin-right:10px; }
        .connectSite textarea, .connectSite input { display:block; box-sizing:border-box; width:100%; border:1px solid #45454b; background:#0d0d0e; border-radius:9px; padding:12px; color:#ffcca3; font-size:16px; line-height:1.45; margin:8px 0 12px; }
        .connectSite textarea { height:108px; resize:vertical; overflow-wrap:anywhere; }
        .connectSite button, .connectSite a { display:inline-block; font:inherit; font-weight:620; border-radius:9px; text-align:center; min-height:46px; padding:13px 18px; cursor:pointer; }
        .connectSite button { background:#313135; color:#fff; border:1px solid #514d4c; }
        .connectSite .go { background:linear-gradient(#ff9356,#ff7032); color:#1c0c04; border:0; text-decoration:none; }
        .connectSite button:disabled { opacity:.65; cursor:wait; }
        .connectSite footer { text-align:center; padding-top:16px; }
        .connectSite a { color:#ffab7b; text-underline-offset:4px; }
        .connectSite :focus-visible { outline:2px solid #ffa36d; outline-offset:3px; }
        .connectSite [role=status] { color:#ffd2ad; overflow-wrap:anywhere; margin-bottom:0; }
        .connectSite nav {display:grid;grid-template-columns:repeat(3,1fr);margin-bottom:20px;gap:5px}
        .connectSite nav span {padding:12px 0;text-align:center;border-bottom:2px solid #414145;color:#b4b4ba;font-size:14px;font-weight:600}
        .connectSite nav small {display:block;margin-bottom:6px;font-variant-numeric:tabular-nums}
        .connectSite nav [aria-current],.connectSite nav .done {color:#ff9a69;border-color:#ff733b;background:linear-gradient(transparent,#ff733b12)}
        .connectSite summary {cursor:pointer;font-weight:650;font-size:20px;letter-spacing:-.03em;line-height:1.35}
        .connectSite details details,.connectSite p + details,.connectSite button + details {margin-top:20px}
        .connectSite details details summary,.connectSite p + details summary,.connectSite button + details summary {font-size:16px;color:#ffad83;letter-spacing:0}
        .connectSite .pulse {display:flex;align-items:center;gap:12px;color:#ddd;min-height:50px;margin-bottom:10px}
        .connectSite svg {flex:none}
        .connectSite .pulse svg {color:#b7b7bf}
        .connectSite .pulse .alive {color:#ff793f}
        .connectSite .success {border-color:#b15b31;background:linear-gradient(130deg,#301e16,#161618 80%);overflow-wrap:anywhere}
        .connectSite .hint,.connectSite footer p {font-size:14px;color:#b7b7bf}
        .connectSite a {box-sizing:border-box}
        .connectSite p a {display:inline;padding:0;overflow-wrap:anywhere}
        @media(prefers-reduced-motion:no-preference) {
          .connectSite .alive {animation:setupPulse 1.9s ease-in-out infinite}
          @keyframes setupPulse {0%,28%,100%{transform:scale(1)} 10%,21%{transform:scale(1.12)} 16%{transform:scale(1.02)}}
        }
        @media(max-width:540px){.connectSite h2,.connectSite summary,.connectSite section p{text-align:center}.connectSite nav span{font-size:13px}.connectSite .success a{width:100%}}
        @media(max-width:540px) {
          .connectSite { padding-top:26px; }
          .connectSite button,.connectSite footer a { width:100%; }
          .connectSite textarea { height:148px; }
        }
      `}</style>
      <div>
        <header>
          <div><Logo /></div>
          <h1>{complete ? 'Your first inquiry is in.' : connected ? 'Heartbeat detected.' : 'Connect your website.'}</h1>
          <p>{complete ? 'Open Inquiries to review the details and follow up.' : 'Follow your first visit through to a captured inquiry.'}</p>
        </header>
        {!key ? (
          <section>
            {failed ? <>
              <p role="alert">We couldn’t load your tracking script. Try again or open your dashboard for help.</p>
              <button onClick={() => { setFailed(false); retry(n => n + 1) }}>Try again</button>
              <Link href="/dashboard">Dashboard</Link>
            </> : <p role="status">Loading your tracking script…</p>}
          </section>
        ) : <>
          <nav aria-label="Installation progress">
            {['Install','Heartbeat','Inquiry'].map((label,i) => {
              const current = complete ? 3 : connected ? 2 : copy==='copied' ? 1 : 0
              return <span key={label} aria-current={i===current?'step':undefined} className={i<current?'done':''}>
                <small>0{i+1}</small>{label}</span>
            })}
          </nav>
          <section>
            <details open={!connected}>
              <summary>Install your tracking script</summary>
              <p>Copy this script into the shared footer of your website, just before <code>&lt;/body&gt;</code>. Publish it once on every page with a form.</p>
            <textarea aria-label="Tracking script" ref={snippet} readOnly value={script} spellCheck={false} onFocus={e => e.target.select()} />
            <button className="go" onClick={copyScript}>{copy === 'copied' ? 'Script copied' : 'Copy script'}</button>
            {copy === 'manual' && <p role="status">Select the script above and copy it manually.</p>}
              <details>
                <summary>Using a website builder?</summary>
                <p>Look for a site-wide custom code setting. Choose the footer, paste your script, then publish the site. If you use a tag manager, make sure the tag fires on all form pages.</p>
                <p>If a developer manages your site, share the script with them. You can return here after they publish.</p>
              </details>
            </details>
          </section>
          <section>
            <h2>Check your heartbeat</h2>
            <p>Open a published page with your form in another tab, then come back here. No need to fill it out.</p>
            <label htmlFor="setupHost">Website to check</label>
            <input id="setupHost" type="text" inputMode="url" autoCapitalize="none" placeholder="example.com" value={site} onChange={e=>editSite(e.target.value)} />
            <div className="pulse" aria-live="polite">
              <svg viewBox="0 0 32 32" width="30" height="30" aria-hidden="true" className={progress.visit?'alive':''}>
                <path fill="currentColor" d="M16 28C12 24 2 17 2 10a7 7 0 0 1 14-1 7 7 0 0 1 14 1c0 7-10 14-14 18Z"/>
                <path d="M3 15h7l3-5 4 10 3-6 2 1h7" fill="none" stroke="#181417" strokeWidth="2"/>
              </svg>
              <div>{status==='error'?'Connection check unavailable. Try again.':progress.visit?'Visit detected · '+stamp(progress.visit):complete?'Earlier capture verified':status==='invalid'?'Enter a valid website domain.':!host?'Enter your website to begin.':status==='waiting'?'Waiting for a visit in the last 24 hours.':'Checking your website…'}</div>
            </div>
            {!complete && <button disabled={status==='checking'} onClick={()=>{setStatus(host?'checking':'invalid');setRefresh(n=>n+1)}}>Check now</button>}
            {status==='waiting' && <details><summary>No heartbeat yet?</summary>
              <p>Check the published page, including its subdomain. Confirm that the script is installed once and that your consent settings allow tracking. A blocked script or a form inside another site’s iframe can require extra setup.</p>
            </details>}
          </section>
          <section className={complete?'success':''} aria-live="polite">
            <h2>{complete?'First inquiry captured':'Watch for your first inquiry'}</h2>
            {progress.capture ? <>
              <p>ReCapture saved an unfinished form from <strong>{host}</strong> on {stamp(progress.capture)}.</p>
              <Link className="go" href="/dashboard#inquiries">View inquiries</Link>
            </> : <>
              <p>{connected?'Your tracker is active. ':''}When a visitor leaves a form unfinished after entering an email or phone number, look here for confirmation.</p>
              <p className="hint">A page visit or a completed submission won’t count. Recovery messages may go out automatically, so avoid entering test contact details on a live form.</p>
              <details><summary>Visits but no inquiries?</summary><p>The tracker skips email addresses that match the page’s domain. A staff email alone won’t create an inquiry. Check that the form is on this domain. If it’s embedded, check whether the script can run on the page hosting the form. For help, email <a href="mailto:hello@userecapture.com">hello@userecapture.com</a> with the page URL only.</p></details>
            </>}
          </section>
          <footer>
            {!complete && host && <p>Checks run every 15 seconds while this page is visible. Return anytime from Website setup in your dashboard.</p>}
            <Link href="/dashboard">Open dashboard</Link>
          </footer>
        </>}
      </div>
    </main>
  )
}
