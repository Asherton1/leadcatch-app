'use client'

import { useState, useEffect, Suspense } from 'react'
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
  const [verified, setVerified] = useState(false)
  const [sent, setSent] = useState(false)
  const [code, setCode] = useState('')
  const [ready, setReady] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [baaAccepted, setBaaAccepted] = useState(false)
  const searchParams = useSearchParams()
  const partnerRef = /^[a-z0-9]{32}$/.test(searchParams.get('ref') || '') ? searchParams.get('ref') : null
  const [plan, setPlan] = useState<'pro' | 'group'>('pro')

  useEffect(() => {
    const p = searchParams.get('plan')
    if (p === 'pro' || p === 'group') setPlan(p)
    supabase.auth.getSession().then(({ data }) => {
      const user = data.session?.user
      if (user?.email && user.email_confirmed_at) {
        const meta = user.user_metadata
        setEmail(user.email)
        setVerified(true)
        setFirstName(meta.first_name || '')
        setLastName(meta.last_name || '')
        setCompanyName(meta.company_name || '')
        setWebsiteDomain(meta.onboarding_host || '')
        if (meta.checkout_plan === 'group' || meta.checkout_plan === 'pro') setPlan(meta.checkout_plan)
      }
      setReady(true)
    })
  }, [searchParams])

  const isGroup = plan === 'group'
  const planPrice = isGroup ? 897 : 397
  const planName = isGroup ? 'Group' : 'Pro'
  const planBlurb = isGroup
    ? 'Two to four locations, one rolled-up dashboard'
    : 'Automated recovery, campaign attribution, HIPAA-ready'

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
    if (!verified) {
      setError('')
      setLoading(true)
      try {
        if (!sent) {
          const response = await fetch('/api/trial-account', {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ firstName, lastName, companyName, website, partnerRef, email, password, plan }),
          })
          if (!response.ok) { setError((await response.json()).error); return }
          setSent(true)
        } else {
          const result = await supabase.auth.verifyOtp({ email: email.trim().toLowerCase(), token: code.trim(), type: 'email' })
          if (result.error || !result.data.session) { setError('Check your code or request a new one.'); return }
          setVerified(true)
          setPassword('')
          setCode('')
        }
      } catch { setError('Could not verify your email. Please try again.') }
      finally { setLoading(false) }
      return
    }
    if (!stripe || !elements) {
      setError('The secure card form is still loading. Try again in a moment.')
      return
    }
    // BAA acknowledgment removed from Pro signup flow, BAAs are activated only on Enterprise contracts
    setError(''); setCardError(''); setLoading(true)

    try {
    const cardElement = elements.getElement(CardElement)
    if (!cardElement) { setError('Card element not found, please refresh and try again.'); setLoading(false); return }
    const { paymentMethod, error: pmErr } = await stripe.createPaymentMethod({
      type: 'card', card: cardElement,
      billing_details: { name: `${firstName} ${lastName}`.trim(), email },
    })
    if (pmErr) { setCardError(pmErr.message ?? 'Invalid card details.'); setLoading(false); return }

    const { data: { session } } = await supabase.auth.getSession()
    if (!session?.access_token || session.user.email?.toLowerCase() !== email.trim().toLowerCase()) {
      setError('Please sign in again to continue checkout.')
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
    <div style={s.page}>
      <div style={s.logoWrap}>
        <span style={{ fontSize: '1.5rem', fontWeight: 700, letterSpacing: '-0.03em' }}>
          
            <span style={{ display: 'flex', alignItems: 'center', gap: '10px' }}><Logo /></span>
        </span>
      </div>
      <div style={s.card}>
        <button aria-label="Back" style={s.closeBtn} onClick={() => { if (typeof window !== 'undefined' && window.history.length > 1) router.back(); else router.push('/pricing') }}>✕</button>
        <div style={s.cardHeader}>
          <h1 style={s.title}>Start your {planName} trial</h1>
          {partnerRef && <p>A referring partner may earn a commission on your subscription.</p>}
          <p style={s.subtitle}>7 days free, then ${planPrice}/month. Next, connect your website.</p>
        </div>
        <form onSubmit={handleSubmit} style={s.form}>
          <p style={s.sectionLabel}>Your Info</p>
          <div style={s.row} className="signup-name-row">
            <div style={s.field}>
              <label htmlFor="first" style={s.label}>First Name <span style={s.req}>*</span></label>
              <input id="first" style={s.input} type="text" placeholder="Jane" value={firstName} onChange={e => setFirstName(e.target.value)} required autoComplete="given-name" />
            </div>
            <div style={s.field}>
              <label htmlFor="last" style={s.label}>Last Name <span style={s.req}>*</span></label>
              <input id="last" style={s.input} type="text" autoComplete="family-name" placeholder="Smith" value={lastName} onChange={e => setLastName(e.target.value)} required />
            </div>
          </div>
          <div style={s.field}>
            <label htmlFor="company" style={s.label}>Company Name <span style={s.optional}>(optional)</span></label>
            <input id="company" style={s.input} type="text" autoComplete="organization" placeholder="Acme Med Spa" value={companyName} onChange={e => setCompanyName(e.target.value)} />
          </div>
          <div style={s.field}>
            <label htmlFor="website" style={s.label}>Website domain *</label>
            <input id="website"
              style={s.input}
              type="text" inputMode="url" autoCapitalize="none"
              placeholder="acmemedspa.com"
              value={websiteDomain}
              onChange={e => { e.target.setCustomValidity(''); setWebsiteDomain(e.target.value) }}
              required
              autoComplete="url"
            />
            <p style={{ fontSize: '0.75rem', color: '#91919a', margin: '0.4rem 0 0' }}>
              We’ll use the hostname to check your installation. You can paste a full website address.
            </p>
          </div>
          <div style={s.divider} />
          <p style={s.sectionLabel}>Login</p>
          <div style={s.field}>
            <label htmlFor="email" style={s.label}>Email Address <span style={s.req}>*</span></label>
            <input id="email" readOnly={sent || verified} style={s.input} type="email" placeholder="jane@company.com" value={email} onChange={e => setEmail(e.target.value)} required autoComplete="email" />
          </div>
          {!verified && !sent && <div style={s.field}>
            <label htmlFor="password" style={s.label}>Password <span style={s.req}>*</span></label>
            <input id="password" style={s.input} type="password" minLength={8} placeholder="Min. 8 characters" value={password} onChange={e => setPassword(e.target.value)} required autoComplete="new-password" />
          </div>}
          {sent && !verified && <div style={s.field}>
            <label htmlFor="code" style={s.label}>Enter the code sent to {email}</label>
            <input id="code" style={s.input} inputMode="numeric" autoComplete="one-time-code" required autoFocus
              value={code} onChange={e => setCode(e.target.value)} />
            <button type="button" style={{ ...s.input, cursor: 'pointer' }} disabled={loading}
              onClick={() => { setSent(false); setCode(''); setError('') }}>Change email or request another code</button>
          </div>}
          <div style={s.divider} />
          <p style={s.sectionLabel}>Your Plan</p>
          <div style={{ padding: '1.25rem', background: '#0d0d0d', border: '2px solid #ff6b35', borderRadius: '10px', textAlign: 'center' as const, marginBottom: '0.25rem', position: 'relative' as const }}>
            <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#ff6b35', textTransform: 'uppercase' as const, letterSpacing: '0.08em', marginBottom: '0.4rem' }}>{planName} Plan</div>
            <div style={{ fontSize: '1.75rem', fontWeight: 700, color: '#fff', lineHeight: 1 }}>${planPrice}<span style={{ fontSize: '0.875rem', color: '#91919a', fontWeight: 400 }}>/mo</span></div>
            <div style={{ fontSize: '0.8125rem', color: '#888', marginTop: '0.5rem' }}>{planBlurb}</div>
            <div style={{ fontSize: '0.6875rem', color: '#91919a', marginTop: '0.5rem' }}>{isGroup ? 'More than four locations? ' : 'More than one location? '}<a href="/enterprise" style={{ color: '#ff6b35', textDecoration: 'none' }}>See all plans →</a></div>
          </div>
          {verified && <>
          <div style={s.divider} />
          <p style={s.sectionLabel}>Payment Method</p>
          <div style={s.field}>
            <label style={s.label}>Card Details <span style={s.req}>*</span></label>
            <div style={s.cardWrap}>
              <CardElement options={CARD_OPTIONS} onChange={e => setCardError(e.error?.message ?? '')} />
            </div>
            {cardError && <span style={s.fieldErr}>{cardError}</span>}
          </div>
          <div style={s.trialBox}>
            <div style={s.trialBoxTop}>
              <span style={s.trialIcon}>Secure</span>
              <span style={s.trialTitle}>Free Trial, No Charge Today</span>
            </div>
            <p style={s.trialSub}>
              Plan: <strong style={s.trialAmount}>{planName}</strong> · Your card will be charged <strong style={s.trialAmount}>${planPrice}/month</strong> on <strong style={s.trialAmount}>{trialEndDate()}</strong>. Cancel anytime before then and you won&apos;t be billed.
            </p>
          </div>

          </>}
          {error && <p role="alert" style={s.errorMsg}>{error}</p>}
          <button type="submit" style={{ ...s.submitBtn, opacity: loading ? 0.65 : 1 }} disabled={loading || !ready}>
            {loading ? 'Please wait…' : !verified ? sent ? 'Verify and continue' : 'Email me a verification code' : 'Start my 7-day free trial'}
          </button>
        </form>
        <p style={s.footerText}>
          Already have an account?{' '}
          <Link href="/login" style={s.footerLink}>Sign in</Link>
        </p>
      </div>
      <Footer />
    </div>
  )
}

const s: Record<string, React.CSSProperties> = {
  page: { minHeight: '100vh', background: '#0a0a0a', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '3rem 1rem', fontFamily: "var(--font-geist-sans), -apple-system, BlinkMacSystemFont, sans-serif", WebkitFontSmoothing: 'antialiased' },
  logoWrap: { marginBottom: '2rem' },
  card: { position: 'relative', background: '#141414', border: '1px solid #1e1e1e', borderRadius: '16px', padding: 'clamp(20px,5vw,40px)', width: '100%', maxWidth: '500px' },
  closeBtn: { position: 'absolute', top: '1.25rem', right: '1.25rem', background: 'transparent', border: '1px solid #2a2a2a', borderRadius: '6px', color: '#91919a', fontSize: '1rem', width: '32px', height: '32px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'inherit' },
  cardHeader: { marginBottom: '1.75rem' },
  title: { fontSize: '1.5rem', fontWeight: 700, color: '#fff', marginBottom: '0.375rem', letterSpacing: '-0.02em' },
  subtitle: { fontSize: '0.875rem', color: '#85858d', lineHeight: 1.5 },
  form: { display: 'flex', flexDirection: 'column', gap: '1.125rem' },
  row: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' },
  field: { display: 'flex', flexDirection: 'column', gap: '0.375rem' },
  divider: { height: '1px', background: '#1e1e1e', margin: '0.25rem 0' },
  sectionLabel: { fontSize: '0.6875rem', fontWeight: 700, color: '#85858d', textTransform: 'uppercase', letterSpacing: '0.12em', marginBottom: '-0.25rem' },
  label: { fontSize: '0.75rem', fontWeight: 600, color: '#9c9ca4', textTransform: 'uppercase', letterSpacing: '0.08em' },
  req: { color: '#ff6b35', fontWeight: 700 },
  optional: { color: '#85858d', fontWeight: 400, textTransform: 'none', letterSpacing: 0, fontSize: '0.7rem' },
  input: { minWidth: 0, width: '100%', padding: '0.75rem 1rem', background: '#0d0d0d', border: '1px solid #2a2a2a', borderRadius: '8px', fontSize: '1rem', color: '#fff', outline: 'none', fontFamily: 'inherit', transition: 'border-color 0.15s' },
  cardWrap: { padding: '0.75rem 1rem', background: '#0d0d0d', border: '1px solid #2a2a2a', borderRadius: '8px' },
  fieldErr: { fontSize: '0.75rem', color: '#f87171', marginTop: '0.125rem' },
  trialBox: { background: '#161616', borderLeft: '3px solid #ff6b35', borderRadius: '0 8px 8px 0', padding: '1rem 1.25rem' },
  trialBoxTop: { display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' },
  trialIcon: { fontSize: '0.9375rem', lineHeight: 1, color: '#ff6b35', fontWeight: 600 },
  trialTitle: { fontSize: '0.9375rem', fontWeight: 700, color: '#fff', letterSpacing: '-0.01em' },
  trialSub: { fontSize: '0.8125rem', color: '#91919a', lineHeight: 1.6 },
  trialAmount: { color: '#ccc', fontWeight: 600 },
  errorMsg: { fontSize: '0.8125rem', color: '#f87171', background: 'rgba(248,113,113,0.07)', border: '1px solid rgba(248,113,113,0.2)', borderRadius: '6px', padding: '0.625rem 0.875rem', lineHeight: 1.5 },
  submitBtn: { marginTop: '0.375rem', padding: '0.9375rem', background: '#ff6b35', color: '#000', border: 'none', borderRadius: '8px', fontSize: '0.9375rem', fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', letterSpacing: '-0.01em', boxShadow: '0 4px 16px rgba(255,107,53,0.25)', transition: 'opacity 0.2s' },
  footerText: { marginTop: '1.5rem', fontSize: '0.875rem', color: '#85858d', textAlign: 'center' },
  footerLink: { color: '#ff6b35', textDecoration: 'none', fontWeight: 600 },
}
