'use client'
import { useState, useEffect } from 'react'
import Logo from '../../components/Logo'
import { supabase } from '@/lib/supabase'

type Entry = {
  account: string
  at: string
  amount: number
  basis: number
  status: 'Approved' | 'Paid' | 'Pending'
  payout: string | null
}
type Data = {
  name: string
  code: string
  enabled: boolean
  accounts: { name: string; id: string; joined: string; status: string }[]
  entries: Entry[]
  payouts: { id: string; at: string; method: string }[]
}
const money = (n: number) => (n / 100).toLocaleString('en-US', { style: 'currency', currency: 'USD' })
const sum = (rows: Entry[]) => rows.reduce((s, e) => s + e.amount, 0)
const date = (s: string) =>
  new Date(s).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  })
function history(rows: Entry[], now: Date) {
  return Array.from({ length: 6 }, (_, i) => {
    const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 5 + i, 1))
    const key = start.toISOString().slice(0, 7)
    const entries = rows.filter(
      (e) => new Date(e.at).toISOString().startsWith(key) && e.status !== 'Pending',
    )
    return {
      key,
      label: start.toLocaleString('en-US', { month: 'short', timeZone: 'UTC' }),
      entries,
      value: sum(entries),
    }
  })
}
const css = `
.ph{min-height:100vh;background:radial-gradient(ellipse at 80% 0%,#29170f,transparent 32rem),#09090b;color:#fafafa;font:15px/1.5 var(--font-geist-sans),sans-serif;font-variant-numeric:tabular-nums;overflow-wrap:anywhere;color-scheme:dark}
.ph *{box-sizing:border-box}.ph>div{width:min(1080px,92%);margin:auto;padding-bottom:60px}
.ph header,.ph .line,.ph summary,.ph .copy{display:flex;align-items:center;justify-content:space-between;gap:12px}
.ph header{padding:22px 0;border-bottom:1px solid #ffffff20}
.ph h1,.ph h2,.ph p{margin:0}.ph h1{font-size:clamp(32px,5vw,54px);letter-spacing:-.058em;line-height:1.1;margin:8px 0 15px}
.ph h2{font-size:21px;letter-spacing:-.035em}
.ph small,.ph .muted{color:#bcbcc6;font-size:13px}.ph small{display:block}
.ph .tag{font-size:11px;letter-spacing:.15em;font-weight:650;text-transform:uppercase;color:#ff995f}
.ph .intro{display:grid;grid-template-columns:1fr 1fr;gap:24px;align-items:center;padding:42px 0}
.ph button,.ph input,.ph a{font:inherit;color:inherit;min-height:44px;border-radius:8px;border:1px solid #39393e;background:#111114;padding:10px 14px;min-width:0}
.ph a,.ph button{cursor:pointer;text-decoration:none;font-weight:600;font-size:14px}
.ph a{display:inline-flex;align-items:center}
.ph button:hover,.ph a:hover{border-color:#ff944f}
.ph :focus-visible{outline:2px solid #ffac7a;outline-offset:2px}
.ph .primary{background:linear-gradient(#ff995d,#ff7233);border-color:#ffa370;color:#180c05;white-space:nowrap}
.ph .copy{margin:9px 0;gap:6px}.ph input{width:100%;font-size:16px}
.ph .grid{display:grid;grid-template-columns:1.07fr 1fr;gap:16px}
.ph section{min-width:0;padding:clamp(16px,2.4vw,28px);background:linear-gradient(130deg,#1a1a1e,#101012 80%);border:1px solid #ffffff21;border-radius:18px;margin-bottom:16px}
.ph .balance{position:relative;isolation:isolate;overflow:hidden;background:linear-gradient(135deg,#2f1d15,#141214 78%);display:flex;flex-direction:column;justify-content:center}
.ph .art{position:absolute;width:70%;right:-14%;top:-16%;z-index:-1;opacity:.58;mask-image:linear-gradient(90deg,transparent,#000)}
.ph .amount{font-size:clamp(36px,5vw,62px);letter-spacing:-.055em;font-weight:680;line-height:1.2;margin:9px 0 24px}
.ph .split{display:grid;grid-template-columns:1fr 1fr;gap:12px;border-top:1px solid #ffffff22;padding-top:20px}
.ph .split b{font-size:clamp(19px,2.3vw,26px);letter-spacing:-.04em}
.ph .orange{color:#ff9968}
.ph .bars{display:flex;gap:5px;margin:18px 0 12px}
.ph .bars button{flex:1;background:none;border:0;padding:0;font-size:12px;color:#c2c2ca}
.ph .bars i{display:flex;align-items:end;height:92px;margin:0 auto 7px;width:71%;background:#ffffff08;border-radius:5px;overflow:hidden}
.ph .bars span{display:block;width:100%;background:linear-gradient(#998579,#493429);border-radius:5px 5px 0 0;transition:height .35s}
.ph .bars button[aria-pressed=true] span,.ph .bars button:hover span{background:linear-gradient(#ffbf84,#ff6827);box-shadow:0 0 18px #ff763747}
.ph button[aria-pressed=true]{color:#ffa06b;border-color:#b76339;background:#351f17}
.ph .tools{display:flex;flex-wrap:wrap;gap:7px;margin:18px 0}
.ph .tools input{flex:1 1 220px}.ph .tools button{flex:auto;padding:8px}
.ph details{border-top:1px solid #ffffff19}
.ph summary{list-style:none;cursor:pointer;padding:16px 0;min-height:54px}
.ph summary::-webkit-details-marker{display:none}
.ph summary:after{content:'+';color:#ff9359;font-size:21px;font-weight:400}
.ph details[open]>summary:after{content:'−'}
.ph summary>span:first-child{flex:1}
.ph .right{text-align:right}
.ph .item{padding:12px;border-radius:8px;background:#09090b8c;margin-bottom:8px;font-size:14px}
.ph .note{padding:12px 0}.ph .empty{padding:48px 0}
@media(max-width:740px){.ph .grid,.ph .intro{grid-template-columns:100%}.ph .intro,.ph .balance{text-align:center}.ph .intro{padding:30px 0}.ph .grid{gap:0}.ph .tag{font-size:10px}.ph .tools input{flex-basis:100%}.ph header{padding:18px 0}.ph .copy button{padding:8px}.ph .line{flex-wrap:wrap}.ph summary{gap:8px}.ph .art{opacity:.27}}
@media(prefers-reduced-motion:reduce){.ph .bars span{transition:none}}
`
function PartnerBoard({
  data,
  now,
  origin,
  sample = false,
}: {
  data: Data
  now: Date
  origin: string
  sample?: boolean
}) {
  const [month, setMonth] = useState(5)
  const [filter, setFilter] = useState('All')
  const [query, setQuery] = useState('')
  const [message, setMessage] = useState('')
  const { accounts, entries, payouts } = data
  const months = history(entries, now),
    selected = months[month]
  const peak = Math.max(1, ...months.map((m) => m.value))
  const total = (status: string) => money(sum(entries.filter((e) => e.status === status)))
  const url = origin + '/signup?ref=' + data.code
  const visible = accounts.filter(
    (a) =>
      (filter === 'All' || a.status === filter) &&
      a.name.toLowerCase().includes(query.trim().toLowerCase()),
  )
  const rows = (list: Entry[]) =>
    list.map((e, i) => (
      <div key={i} className="item line">
        <span>
          {accounts.find((a) => a.id === e.account)?.name}
          <small>
            {date(e.at)} · {money(e.basis)} payment
          </small>
        </span>
        <span className="right">
          {money(e.amount)}
          <small>{e.status}</small>
        </span>
      </div>
    ))
  return (
    <main className="ph">
      <style>{css}</style>
      <div>
        <header>
          <Logo size="md" />
          <span className="tag">{sample ? 'Sample partner' : 'Partner portal'}</span>
        </header>
        <div className="intro">
          <div>
            <p className="tag">{data.name}</p>
            <h1>Partner dashboard</h1>
            <p className="muted">
              {accounts.filter((a) => a.status === 'Active').length} active ·{' '}
              {accounts.filter((a) => a.status === 'Trial').length} in trial · {accounts.length} total
              referrals
            </p>
          </div>
          <div>
            {data.enabled ? (
              <>
                <label htmlFor="referral">Your referral link</label>
                <div className="copy">
                  <input id="referral" readOnly onFocus={(e) => e.target.select()} value={url} />
                  <button
                    className="primary"
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(url)
                        setMessage('Link copied')
                      } catch {
                        ;(document.getElementById('referral') as HTMLInputElement)?.select()
                        setMessage('Link selected. Copy it from the field.')
                      }
                    }}
                  >
                    Copy link
                  </button>
                </div>
                <small role="status">
                  {message ||
                    (sample
                      ? 'Fictional data · Example link only'
                      : 'You earn 20% on eligible subscription payments.')}
                </small>
              </>
            ) : (
              <p>Referrals paused</p>
            )}
          </div>
        </div>
        <div className="grid">
          <section className="balance">
            <svg className="art" viewBox="0 0 340 240" aria-hidden="true">
              {Array.from({ length: 38 }, (_, i) => (
                <path
                  key={i}
                  d={`M0 ${90 + i * 4} C135 ${290 - i * 7} 180 ${-100 + i * 7} 340 ${56 + i * 4}`}
                  stroke={i % 7 ? '#ff782e' : '#ffd0a3'}
                  strokeWidth={i % 7 ? 0.65 : 1.4}
                  fill="none"
                />
              ))}
            </svg>
            <p className="tag">Approved for payout</p>
            <div className="amount">{total('Approved')}</div>
            <div className="split">
              <div>
                <small>Pending review</small>
                <b className="orange">{total('Pending')}</b>
              </div>
              <div>
                <small>Paid to date</small>
                <b>{total('Paid')}</b>
              </div>
            </div>
          </section>
          <section>
            <div className="line">
              <h2>Commissions</h2>
              <b className="orange" aria-live="polite">
                {money(selected.value)}
              </b>
            </div>
            <small>Approved and paid by invoice month · UTC</small>
            <div className="bars">
              {months.map((m, i) => (
                <button
                  key={m.key}
                  onClick={() => setMonth(i)}
                  aria-pressed={month === i}
                  aria-label={m.label + ' ' + m.key.slice(0, 4) + ' ' + money(m.value)}
                >
                  <i>
                    <span style={{ height: (100 * m.value) / peak + '%' }} />
                  </i>
                  {m.label}
                </button>
              ))}
            </div>
            {selected.entries.length ? (
              <details key={selected.key}>
                <summary>
                  {selected.label} {selected.key.slice(0, 4)} · {selected.entries.length}{' '}
                  {selected.entries.length === 1 ? 'payment' : 'payments'}
                </summary>
                {rows(selected.entries)}
              </details>
            ) : (
              <small>No approved commissions for {selected.label}.</small>
            )}
          </section>
        </div>
        <section>
          <div className="line">
            <h2>Referred accounts</h2>
            <small>All-time commissions including pending</small>
          </div>
          <div className="tools">
            <input
              type="search"
              placeholder="Search accounts"
              aria-label="Search accounts"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            {['All', 'Active', 'Trial', 'Inactive'].map((f) => (
              <button key={f} aria-pressed={filter === f} onClick={() => setFilter(f)}>
                {f}
              </button>
            ))}
          </div>
          {visible.map((a) => {
            const list = entries.filter((e) => e.account === a.id)
            return (
              <details key={a.id}>
                <summary>
                  <span>
                    <b>{a.name}</b>
                    <small>Joined {date(a.joined)}</small>
                  </span>
                  <span className="right">
                    {money(sum(list))}
                    <small className={a.status === 'Active' ? 'orange' : ''}>{a.status}</small>
                  </span>
                </summary>
                {list.length ? rows(list) : <small className="note">No eligible payments yet.</small>}
              </details>
            )
          })}
          {!visible.length && (
            <p className="muted">
              {accounts.length ? 'No matching accounts.' : 'New signups from your link will appear here.'}
            </p>
          )}
        </section>
        <section>
          <h2>Payout history</h2>
          <small className="note">Recorded settlements · USD</small>
          {payouts.map((p) => {
            const list = entries.filter((e) => e.payout === p.id)
            return (
              <details key={p.id}>
                <summary>
                  <span>
                    {date(p.at)}
                    <small>{p.method}</small>
                  </span>
                  <b>{money(sum(list))}</b>
                </summary>
                {rows(list)}
              </details>
            )
          })}
          {!payouts.length && <p>No payouts recorded yet.</p>}
        </section>
      </div>
    </main>
  )
}
function PartnerAccess() {
  const [email,setEmail] = useState('')
  const [code,setCode] = useState('')
  const [sent,setSent] = useState(false)
  const [busy,setBusy] = useState(false)
  const [notice,setNotice] = useState('')
  return <form style={{maxWidth:460}} onSubmit={async e=>{
    e.preventDefault()
    if(busy)return
    setBusy(true)
    const address=email.trim().toLowerCase()
    try {
      if(sent){
        const {error}=await supabase.auth.verifyOtp({email:address,token:code.trim(),type:'email'})
        if(error)throw error
        window.location.reload()
        return
      }
      const response=await fetch('/api/partners/access',{
        method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:address})
      })
      if(!response.ok)throw new Error('unavailable')
      setSent(true)
      setNotice('If your application is approved, check your inbox. Wait a minute before requesting another code.')
    } catch {
      setNotice(sent?'That code could not be verified. Check the latest email or request another code.':'Code delivery is unavailable. Try later or sign in with a password.')
    } finally {setBusy(false)}
  }}>
    <label htmlFor="partner-email">Use the email from your partner application.</label>
    <input id="partner-email" type="email" autoComplete="email" required maxLength={254} disabled={sent||busy}
      style={{margin:'12px 0'}} value={email} onChange={e=>setEmail(e.target.value)} />
    {sent&&<><label htmlFor="partner-code">One-time code</label>
      <input id="partner-code" autoComplete="one-time-code" inputMode="numeric" required minLength={6} maxLength={10}
        style={{margin:'12px 0'}} value={code} onChange={e=>setCode(e.target.value.replace(/\D/g,''))} /></>}
    <button disabled={busy} className="primary">{busy?'Please wait…':sent?'Verify code':'Email me a code'}</button>
    {sent&&<button type="button" disabled={busy} onClick={()=>{setSent(false);setCode('');setNotice('')}}>Start over</button>}
    <p role="status" className="note">{notice}</p>
    <a href="/login?portal=partner">Sign in with a password</a>
  </form>
}

export default function PartnerPage() {
  const [busy,setBusy]=useState(false)
  async function activate(){
    if(busy)return
    setBusy(true)
    try {
      const {data:status,error}=await supabase.rpc('rc_activate_partner')
      if(error)throw error
      if(status==='active'){window.location.reload();return}
      setState(status==='pending'?'Your application is under review.':
        status==='unverified'?'Verify your email to activate your profile.':
        'This email has no approved application.')
    } catch { setState('Partner activation is unavailable. Please try again later.') }
    finally {setBusy(false)}
  }
  const [data, setData] = useState<Data | null>(null)
  const [state, setState] = useState('Loading partner dashboard…')
  useEffect(() => {
    let live = true
    async function load() {
      try {
        const {
          data: { user },
        } = await supabase.auth.getUser()
        if (!live) return
        if (!user) {
          setState('Sign in to view your referrals.')
          return
        }
        const result = await supabase.rpc('rc_partner_summary')
        if (!live) return
        if (result.error) throw result.error
        if (!result.data) setState('Approved partner? Activate your personal referral link with this account.')
        else setData(result.data as Data)
      } catch {
        if (live) setState('Partner data is unavailable. Please try again later.')
      }
    }
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT') {
        live = false
        setData(null)
        setState('Sign in to view your referrals.')
      }
    })
    void load()
    return () => {
      live = false
      subscription.unsubscribe()
    }
  }, [])
  if (data) return <PartnerBoard data={data} now={new Date()} origin={window.location.origin} />
  return (
    <main className="ph">
      <style>{css}</style>
      <div>
        <header>
          <Logo />
          <span className="tag">Partner portal</span>
        </header>
        <div className="empty">
          <h1>Partner dashboard</h1>
          <p className="note" role="status">
            {state}
          </p>
          {state.startsWith('Sign') ? (
            <PartnerAccess />
          ) : state.startsWith('Approved') ? (
            <div>
              <button disabled={busy} className="primary" onClick={activate}>{busy?'Checking…':'Activate partner profile'}</button>
              <p className="note"><a href="/partners#apply">Apply to become a partner</a></p>
            </div>
          ) : state.startsWith('This') ? (
            <a href="/partners#apply">Apply to become a partner</a>
          ) : state.startsWith('Partner') ? (
            <button onClick={() => window.location.reload()}>Retry</button>
          ) : null}
        </div>
      </div>
    </main>
  )
}
