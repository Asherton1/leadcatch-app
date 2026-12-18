'use client'

import { useState, useEffect, useRef, Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { loadStripe } from '@stripe/stripe-js'
import { Elements, CardElement, useStripe, useElements } from '@stripe/react-stripe-js'
import { supabase } from '@/lib/supabase'
import Footer from '../components/Footer'
import '../landing.css'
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

const stripePromise = loadStripe(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY ?? '')

const CARD_OPTIONS = {
  style: {
    base: { fontSize: '16px', color: '#ffffff', fontFamily: "var(--font-geist-sans), -apple-system, BlinkMacSystemFont, sans-serif", fontSmoothing: 'antialiased', '::placeholder': { color: '#85858d' } },
    invalid: { color: '#ff6b35' },
  },
  hidePostalCode: true,
}

const trialEndDate = () => new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })

export default function SignupPage() {
  return <Suspense><Elements stripe={stripePromise}><SignupForm /></Elements></Suspense>
}

function SignupForm() {
  const router = useRouter()
  const stripe = useStripe()
  const elements = useElements()
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [companyName, setCompanyName] = useState('')
  const [websiteDomain, setWebsiteDomain] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [cardError, setCardError] = useState('')
  // Holds the account made on a first attempt. A retry after a failed
  // subscription must not call signUp again: the email is already taken by
  // then, and the resulting error strands the person on this screen.
  const sessionRef = useRef<{ access_token: string } | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const searchParams = useSearchParams()
  const [plan, setPlan] = useState<'pro' | 'group'>('pro')

  useEffect(() => {
    const p = searchParams.get('plan')
    if (p === 'pro' || p === 'group') setPlan(p)
  }, [searchParams])

  const isGroup = plan === 'group'
  const planPrice = isGroup ? 897 : 397
  const planName = isGroup ? 'Group' : 'Pro'
  const [visible,reveal]=useState(false)
  const [created,markCreated]=useState(false)
  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (loading) return
    const website = siteHost(websiteDomain)
    if (!website) {
      const field = e.currentTarget.querySelector<HTMLInputElement>('#website')
      field?.setCustomValidity('Enter your website, for example yourcompany.com.')
      field?.reportValidity()
      return
    }
    if (!stripe || !elements) {
      setError('The secure card form is still loading. Try again in a moment.')
      return
    }
    // BAA acknowledgment removed from Pro signup flow, BAAs are activated only on Enterprise contracts
    setError(''); setCardError(''); setLoading(true)

    // The card is validated before the account is created. A declined card is
    // the common failure here, and taking it first means a decline no longer
    // leaves an auth user behind with no subscription attached to it.
    try {
    const cardElement = elements.getElement(CardElement)
    if (!cardElement) { setError('Card element not found, please refresh and try again.'); setLoading(false); return }
    const { paymentMethod, error: pmErr } = await stripe.createPaymentMethod({
      type: 'card', card: cardElement,
      billing_details: { name: `${firstName} ${lastName}`.trim(), email },
    })
    if (pmErr) { setCardError(pmErr.message ?? 'Invalid card details.'); setLoading(false); return }

    let session = sessionRef.current
    if (!session) {
      const { data, error: authErr } = await supabase.auth.signUp({
        email, password,
        options: { data: { first_name: firstName.trim(), last_name: lastName.trim(), company_name: companyName.trim() || null, onboarding_host: website } },
      })
      if (authErr) { setError(authErr.message); setLoading(false); return }
      session = data.session
      sessionRef.current = session
      if(session?.access_token)markCreated(true)
    }

    if (!session?.access_token) {
      setError('Check your email to confirm your account, then sign in to continue.')
      setLoading(false)
      return
    }
    const setupRes = await fetch('/api/stripe/setup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token: session?.access_token, paymentMethodId: paymentMethod.id, firstName: firstName.trim(), lastName: lastName.trim(), companyName: companyName.trim() || null, plan }),
    })
    // This used to log to the console and continue to /get-started regardless,
    // which handed over a working tracking key with no subscription behind it.
    if (!setupRes.ok) {
      const json = await setupRes.json().catch(() => ({}))
      console.error('[signup] setup failed:', json.error)
      setError(typeof json.error === 'string' && json.error
        ? json.error
        : 'We could not start your subscription. Your card has not been charged. Check the details and try again.')
      setLoading(false)
      return
    }
    router.replace('/get-started')
    } catch {
      setError('We couldn’t confirm your trial. Check your account or contact support before trying again.')
      setLoading(false)
    }
  }
  return (
    <>
    <main className="rcJoin">
      <style>{joinStyles}</style>
      <div className="joinShell">
        <div className="joinTop"><Logo/><div>Already registered? <Link href="/login">Sign in</Link></div></div>
        <header><small>ReCapture · 7-day free trial</small>
          <h1>Set up your <span>workspace.</span></h1>
          <p>Choose a plan and create your account. Next, you’ll connect your website.</p>
        </header>
        <form onSubmit={handleSubmit} aria-busy={loading}>
          <aside>
            <fieldset disabled={loading} className="joinPlans">
              <legend>Your plan</legend>
              {(['pro','group'] as const).map(p=>
                <label key={p} className={plan===p?'selected':''}>
                  <input type="radio" name="plan" value={p} checked={plan===p} onChange={()=>setPlan(p)}/>
                  <span><b>{p==='pro'?'Pro':'Group'}</b>{p==='pro'?'One website':'2 to 4 locations'}</span>
                  <span><b>{p==='pro'?'$397':'$897'}</b>per month</span>
                </label>)}
            </fieldset>
            <div className="joinReceipt" aria-live="polite">
              <div><small>{planName} trial</small><span>7 days</span></div>
              <div><b>Due today</b><strong>$0</strong></div>
              <div className="joinDays" aria-hidden="true">{Array.from({length:7},(_,i)=><i key={i}/>)}</div>
              <div><span>{trialEndDate()}</span><b key={plan} className="joinPrice">${planPrice}/month</b></div>
              <p>Cancel before your trial ends to avoid the first charge.</p>
            </div>
            <Link href="/enterprise">More than four locations?</Link>
          </aside>
          <section>
          <fieldset disabled={loading || created}>
          <legend>Business details</legend>
          <div className="joinrow signup-name-row">
            <div className="joinfield">
              <label htmlFor="first" className="joinlabel">First Name <span className="joinreq">*</span></label>
              <input id="first" className="joininput" type="text" placeholder="Jane" value={firstName} onChange={e => setFirstName(e.target.value)} required autoComplete="given-name" />
            </div>
            <div className="joinfield">
              <label htmlFor="last" className="joinlabel">Last Name <span className="joinreq">*</span></label>
              <input id="last" className="joininput" type="text" autoComplete="family-name" placeholder="Smith" value={lastName} onChange={e => setLastName(e.target.value)} required />
            </div>
          </div>
          <div className="joinfield">
            <label htmlFor="company" className="joinlabel">Company Name <span className="joinoptional">(optional)</span></label>
            <input id="company" className="joininput" type="text" autoComplete="organization" placeholder="Northgate Studio" value={companyName} onChange={e => setCompanyName(e.target.value)} />
          </div>
          <div className="joinfield">
            <label htmlFor="website" className="joinlabel">Website domain *</label>
            <input id="website"
              className="joininput"
              type="text" inputMode="url" autoCapitalize="none"
              placeholder="northgate.example.com"
              value={websiteDomain}
              onChange={e => { e.target.setCustomValidity(''); setWebsiteDomain(e.target.value) }}
              required
              autoComplete="url"
            />
            <p style={{ fontSize: '0.75rem', color: '#91919a', margin: '0.4rem 0 0' }}>
              {siteHost(websiteDomain)?'You’ll connect '+siteHost(websiteDomain)+' after signup.':'Paste your website address or just the domain.'}
            </p>
          </div>

          <h2>Sign-in details</h2>
          <div className="joinfield">
            <label htmlFor="email" className="joinlabel">Email Address <span className="joinreq">*</span></label>
            <input id="email" className="joininput" type="email" placeholder="jane@company.com" value={email} onChange={e => setEmail(e.target.value)} required autoComplete="email" />
          </div>
          <div className="joinfield">
            <label htmlFor="password" className="joinlabel">Password <span className="joinreq">*</span></label>
            <button type="button" className="joinReveal" aria-controls="password" onClick={()=>reveal(v=>!v)}>{visible?'Hide':'Show'} password</button>
            <input id="password" className="joininput" type={visible?'text':'password'} minLength={8} placeholder="Min. 8 characters" value={password} onChange={e => setPassword(e.target.value)} required autoComplete="new-password" />
          </div>
          </fieldset>
          <h2>Payment method</h2>
          <div className="joinfield">
            <span className="joinlabel">Card details *</span>
            <div className="joinCard">
              <CardElement options={CARD_OPTIONS} onChange={e => setCardError(e.error?.message ?? '')} />
            </div>
            {cardError && <p className="joinError" role="alert">{cardError}</p>}
          </div>
          <p className="joinTerms">Your {planName} trial is free for 7 days. You’ll be charged <b>${planPrice}/month</b> starting <b>{trialEndDate()}</b> unless you cancel before then.</p>
          {error && <p role="alert" className="joinError">{error}</p>}
          <button className="joinSubmit" type="submit" disabled={loading}>
            {loading?'Creating account…':'Start my 7-day free trial'}
          </button>
          </section>
        </form>
      </div>
    </main>
    <Footer />
    </>
  )
}

const joinStyles=`.rcJoin{--accent:#ff874f;--edge:#343437;--muted:#b6b6bf;color:#fafafa;background:radial-gradient(ellipse at 40% 0,#29170e,transparent 54%),#09090b;min-height:100vh;padding:22px 24px 72px;font:15px/1.5 var(--font-geist-sans,Geist),sans-serif}
.rcJoin *{box-sizing:border-box}
.joinShell{max-width:1000px;margin:auto}
.joinTop,.joinReceipt>div,.joinPlans label{display:flex;align-items:center;justify-content:space-between;gap:12px}
.joinTop{padding-bottom:19px;border-bottom:1px solid #ffffff15;color:var(--muted);font-size:14px}
.rcJoin a,.rcJoin .joinReveal{color:var(--accent);text-decoration:none}
.rcJoin a:hover,.rcJoin .joinReveal:hover{text-decoration:underline;text-underline-offset:4px}
.rcJoin header{text-align:center;padding:42px 0 34px}
.rcJoin small{font-size:11px;letter-spacing:.15em;font-weight:650;text-transform:uppercase;color:var(--accent)}
.rcJoin h1{margin:10px 0;font-size:clamp(35px,5vw,56px);line-height:1.06;letter-spacing:-.055em;text-wrap:balance}
.rcJoin h1 span{color:var(--accent)}
.rcJoin p{color:var(--muted);margin:0;overflow-wrap:anywhere}
.rcJoin form{display:grid;align-items:start;grid-template-columns:minmax(0, .88fr) minmax(0,1.32fr);gap:20px}
.rcJoin aside,.rcJoin section{border:1px solid var(--edge);background:linear-gradient(135deg,#1a1a1d,#101012);border-radius:20px;padding:clamp(20px,3vw,32px);min-width:0}
.rcJoin aside{background:radial-gradient(ellipse at bottom left,#342017,transparent 60%),#151517}
@media(min-width:761px) and (min-height:650px){.rcJoin aside{position:sticky;top:20px}}
.rcJoin fieldset{padding:0;border:0;min-width:0;margin:0}
.rcJoin h2,.rcJoin legend{font-size:21px;line-height:1.2;font-weight:650;letter-spacing:-.035em;margin:0;padding:0;color:#fff}
.rcJoin h2{padding-top:22px;border-top:1px solid var(--edge);margin-top:24px}
.joinPlans label{margin-top:14px;border-radius:12px;border:1px solid var(--edge);background:#111113;padding:15px;cursor:pointer;color:var(--muted);font-size:13px}
.joinPlans label.selected{background:linear-gradient(110deg,#3a261c,#211b1a);border-color:var(--accent)}
.joinPlans span:first-of-type{flex:1}
.joinPlans span:last-child{text-align:right}
.joinPlans input{width:17px;height:17px;accent-color:var(--accent);margin:0}
.joinPlans b{display:block;color:white;font-size:17px;letter-spacing:-.02em}
.joinReceipt{margin:24px 0 16px;border-top:1px dashed #ffffff35;padding-top:20px;font-size:14px}
.joinReceipt span,.joinReceipt p,.rcJoin aside>a{font-size:13px;color:var(--muted)}
.joinReceipt strong{font-size:38px;letter-spacing:-.06em}.joinPrice{animation:joinRise .32s ease-out}
.joinReceipt .joinDays{gap:5px;margin:6px 0 18px}
.joinDays i{flex:1;height:6px;background:linear-gradient(110deg,#ff7336,#ffad70);border-radius:2px}
.joinReceipt p{margin-top:10px}
.rcJoin aside>a{color:var(--accent)}
.joinrow{display:grid;grid-template-columns:1fr 1fr;gap:14px}
.joinfield{position:relative;min-width:0;margin-top:15px}
.joinlabel{font-size:13px;color:#eee;font-weight:550}
.joinoptional{color:var(--muted);font-weight:400}
.joininput,.joinCard{display:block;width:100%;border:1px solid #404044;background:#0d0d0f;color:white;border-radius:9px;padding:12px 14px;font:inherit;font-size:16px;margin-top:6px;min-height:48px}
.joininput::placeholder{color:#94949f}
.rcJoin :focus-visible,.joinCard:focus-within{outline:2px solid var(--accent);outline-offset:2px}
.joinCard{padding:15px 10px}
.joinReveal{position:absolute;right:0;top:-6px;font:inherit;font-size:12px;padding:8px 0;cursor:pointer;background:none;border:0}
.rcJoin .joinTerms{font-size:13px;margin:18px 0}
.joinTerms b{color:#fafafa;font-weight:570}
.rcJoin .joinError{color:#ffac92;margin:12px 0;font-size:14px}
.joinSubmit{width:100%;padding:15px;background:linear-gradient(#ff925e,#ff702f);color:#140c07;border:0;box-shadow:inset 0 1px #ffffff77;border-radius:10px;cursor:pointer;font:inherit;font-weight:680}
.joinSubmit:disabled{opacity:.65;cursor:wait}
@keyframes joinRise{from{opacity:.6;transform:translateY(5px)}}
@media(prefers-reduced-motion:reduce){.joinPrice{animation:none}}
@media(max-width:760px){
.rcJoin{padding:16px 14px 42px}
.rcJoin form{grid-template-columns:100%;gap:14px}
.joinTop{font-size:12px}
.joinTop>div:last-child{text-align:right;max-width:115px}
.rcJoin header{padding:28px 0}
.rcJoin header p{font-size:14px;text-wrap:balance}
.rcJoin aside,.rcJoin section{padding:18px}
.rcJoin aside{text-align:center}
.joinPlans{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.joinPlans legend{width:100%}
.joinPlans label{display:grid;justify-items:center;justify-content:stretch;align-content:start;gap:6px;padding:12px 4px;font-size:12px}
.joinPlans span:last-child{text-align:center}
.joinReceipt{margin:16px 0 8px;padding-top:14px}
.joinReceipt strong{font-size:29px}
.joinReceipt .joinDays{margin-bottom:12px}
.joinReceipt p{font-size:12px}
.joinrow{gap:9px}
}
@media(max-width:360px){.joinrow{grid-template-columns:100%}.joinPlans label{font-size:11px}}
`
