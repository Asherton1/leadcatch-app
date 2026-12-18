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
        @media(max-width:540px) {
          .connectSite { padding-top:26px; }
          .connectSite button,.connectSite footer a { width:100%; }
          .connectSite textarea { height:148px; }
        }
      `}</style>
      <div>
        <header>
          <div><Logo /></div>
          <h1>{status === 'seen' ? 'Visit detected.' : 'Connect your website.'}</h1>
          <p>Install the tracker, then check that a visit reaches your account.</p>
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
          <section>
            <h2><b>01</b>Copy your script</h2>
            <textarea aria-label="Tracking script" ref={snippet} readOnly value={script} spellCheck={false} onFocus={e => e.target.select()} />
            <button onClick={copyScript}>{copy === 'copied' ? 'Script copied' : 'Copy script'}</button>
            {copy === 'manual' && <p role="status">Clipboard access is blocked. Select the script above and copy it manually.</p>}
          </section>
          <section>
            <h2><b>02</b>Publish it on your site</h2>
            <p>Paste the script once in your site’s footer, just before <code>&lt;/body&gt;</code>. Save and publish the change.</p>
            <details>
              <summary>Someone else manages your site?</summary>
              <p>Send your web developer the script and ask them to add it to the shared footer on every page with a form. You can return here after they publish.</p>
            </details>
          </section>
          <section>
            <h2><b>03</b>Check for a visit</h2>
            <p>Open a published form page in another tab. Keep it open and check here within 30 seconds. No form submission needed.</p>
            <label htmlFor="setupHost">Website to check</label>
            <input id="setupHost" type="text" inputMode="url" autoCapitalize="none" placeholder="example.com" value={site} disabled={status === 'checking'} onChange={e => {setSite(e.target.value); setStatus('idle')}} />
            <button className={status === 'seen' ? '' : 'go'} disabled={status === 'checking'} onClick={checkSite}>
              {status === 'checking' ? 'Checking…' : status === 'idle' ? 'Check connection' : 'Check again'}
            </button>
            <div aria-live="polite">
              {status === 'invalid' && <p role="status">Enter the domain where you published the script.</p>}
              {status === 'waiting' && <p role="status">No matching live visit yet. Confirm the published domain, reload the form page and check again. Consent settings or a blocker may prevent tracking.</p>}
              {status === 'error' && <p role="status">The check is unavailable. Try again in a moment.</p>}
              {status === 'seen' && <p role="status">ReCapture received a live visit from {siteHost(site)}. This confirms page activity. Form capture is still untested.</p>}
            </div>
          </section>
          <footer>
            <Link className={status === 'seen' ? 'go' : ''} href="/dashboard">{status === 'seen' ? 'Open dashboard' : 'Finish later in dashboard'}</Link>
            <p>Your script is also available in dashboard settings.</p>
          </footer>
        </>}
      </div>
    </main>
  )
}
