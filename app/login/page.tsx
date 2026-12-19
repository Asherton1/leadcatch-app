'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import { ensureClient } from '@/lib/provision'
import Footer from '../components/Footer'
import '../landing.css'
import Logo from '../components/Logo'

export default function LoginPage() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setLoading(true)
    const { data, error: err } = await supabase.auth.signInWithPassword({ email, password })
    if (err) { setLoading(false); setError(err.message); return }
    if (data.session) {
      const meta = data.session.user.user_metadata ?? {}
      if (new URLSearchParams(window.location.search).get('portal') === 'partner') {
        router.replace('/agency/partner')
        return
      }
      if (meta.checkout_plan === 'group' || meta.checkout_plan === 'pro') {
        const result = await supabase.from('clients').select('stripe_subscription_id').eq('user_id', data.session.user.id).maybeSingle()
        if (result.error) { setError('Could not check your subscription. Please try again.'); setLoading(false); return }
        if (!result.data?.stripe_subscription_id) {
          router.replace('/signup?plan=' + meta.checkout_plan)
          return
        }
      }
      await ensureClient(data.session.user.id, data.session.user.email ?? email, meta.first_name as string | undefined, meta.last_name as string | undefined, meta.company_name as string | undefined)
    }
    router.replace(new URLSearchParams(window.location.search).get('portal') === 'partner' ? '/agency/partner' : '/dashboard')
  }

  const [visible, setVisible] = useState(false)
  return (
    <>
      <main className="rcSign">
        <style>{`
.rcSign{min-height:100vh;min-height:100svh;isolation:isolate;position:relative;display:flex;flex-direction:column;overflow:clip;background:#080809;color:#fafafa;font-family:var(--font-geist-sans),sans-serif;letter-spacing:-.018em;-webkit-font-smoothing:antialiased}
.rcSign *{box-sizing:border-box}
.rcSign a{text-decoration:none;color:inherit;transition:color .25s}
.rcSign a:focus-visible,.rcSign button:focus-visible{outline:2px solid #ffa577;outline-offset:4px}
.rcSign header{display:flex;align-items:center;justify-content:space-between;width:100%;padding:clamp(23px,3.5vh,46px) 5%;font-size:24px;letter-spacing:-.055em;line-height:1}
.rcSign header a{display:inline-flex;align-items:center;min-height:32px}
.rcSign .home12{color:#bdbdc3;font-size:14px;letter-spacing:-.015em;font-weight:490;gap:9px}
.rcSign .home12 svg{transition:transform .45s}
.rcSign .home12:hover svg{transform:translateX(-4px)}
.rcSign .stage12{flex:1;display:grid;place-items:center;padding:32px 0 clamp(82px,13vh,160px)}
.rcSign .inner12{position:relative;width:min(406px,88%);text-align:center}
.rcSign{
  background:
    radial-gradient(ellipse 65% 74% at 39% -26%,#ae4b2147,transparent 78%),
    radial-gradient(ellipse 47% 45% at 100% 112%,#ff733012,transparent 86%),
    #080809;
}
.rcSign .ambience{
  pointer-events:none;position:absolute;z-index:-1;
  width:min(940px,124vw);height:clamp(310px,50svh,520px);
  top:-8%;left:50%;transform:translateX(-50%);
  background:radial-gradient(ellipse 50% 55% at 50% 37%,#ff762031 0%,#ff622015 45%,transparent 100%);
}
@media(prefers-reduced-motion:no-preference){
  .rcSign .ambience{animation:loginLight 19s ease-in-out infinite alternate}
}
@keyframes loginLight{
  from{transform:translate3d(-66%,-8%,0)}
  to{transform:translate3d(-33%,6%,0)}
}
.rcSign h1{margin:0;letter-spacing:-.065em;line-height:1.05;font-weight:650;font-size:clamp(41px,4.6vw,58px)}
.rcSign h1 span{color:#ff773b}
.rcSign .sub12{font-size:16px;color:#b9b7bd;line-height:1.5;margin:13px 0 0}
.rcSign form{display:grid;gap:22px;text-align:left;margin-top:36px}
.rcSign .row12{display:flex;align-items:center;justify-content:space-between}
.rcSign label{font-size:14px;font-weight:540;color:#f1eff2;display:block}
.rcSign .box12{display:flex;align-items:center;position:relative;margin-top:9px}
.rcSign input{min-width:0;width:100%;border:1px solid #ffffff32;font:inherit;font-size:16px;letter-spacing:-.02em;background:linear-gradient(125deg,#181819,#101012);color:white;caret-color:#ff8543;padding:0 48px 0 16px;border-radius:9px;height:54px;outline:none;transition:box-shadow .3s,border-color .3s;color-scheme:dark}
.rcSign input[type=email]{padding-right:16px}
.rcSign input::placeholder{color:#8e8d95}
.rcSign input:hover{border-color:#ffffff55}
.rcSign input:focus{border-color:#ff8548;box-shadow:0 0 0 3px #ff742515}
.rcSign .row12 a{font-size:13px;font-weight:500;color:#ff9965}
.rcSign button{font:inherit;cursor:pointer;border:none}
.rcSign .eye12{position:absolute;right:3px;width:44px;height:44px;display:grid;place-items:center;color:#aaaab2;background:transparent}
.rcSign .eye12:hover,.rcSign .row12 a:hover,.rcSign .join12 a:hover,.rcSign .home12:hover{color:#fff}
.rcSign .submit12{background:linear-gradient(107deg,#ff6c32,#ff8b46);box-shadow:inset 0 1px #ffc8999e,0 8px 32px #ff611020;display:flex;justify-content:space-between;align-items:center;padding:0 19px 0 21px;color:#160c07;border-radius:9px;width:100%;font-weight:640;height:54px;letter-spacing:-.025em;margin-top:6px;transition:filter .3s,box-shadow .3s}
.rcSign .submit12 svg{transition:transform .45s cubic-bezier(.2,.85,.25,1)}
.rcSign .submit12:enabled:hover{filter:brightness(1.09);box-shadow:0 8px 32px #ff6a2338}
.rcSign .submit12:enabled:hover svg{transform:translateX(4px)}
.rcSign .submit12:disabled{opacity:.75;cursor:wait}
.rcSign .join12{font-size:14px;color:#b5b3bb;margin:26px 0 0}
.rcSign .join12 a{color:#ff9863;font-weight:560;margin-left:3px}
.rcSign [role=alert]{color:#ffab96;font-size:14px;line-height:1.4;margin:0}
@media(max-width:760px){.rcSign header{font-size:21px;padding:18px 6%}.rcSign .home12{font-size:13px}.rcSign .stage12{padding:18px 0 74px}.rcSign .sub12{font-size:15px}.rcSign form{margin-top:30px;gap:20px}}
@media(max-height:740px){.rcSign header{padding-block:13px}.rcSign .stage12{padding:8px 0 38px}.rcSign h1{font-size:40px}.rcSign form{margin-top:22px;gap:14px}.rcSign .join12{margin-top:18px}.rcSign .sub12{margin-top:9px}.rcSign .submit12,.rcSign input{height:49px}}
@media(prefers-reduced-motion:reduce){.rcSign *{animation:none!important;transition:none!important}}
`}</style>
        <div className="ambience" aria-hidden="true" />
        <header>
          <Link href="/" aria-label="ReCapture home">
            <Logo />
          </Link>
          <Link href="/" className="home12">
            <svg
              width="17"
              height="17"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              aria-hidden="true"
            >
              <path d="M21 12H3m7-7-7 7 7 7" />
            </svg>
            Back to site
          </Link>
        </header>
        <div className="stage12">
          <div className="inner12">
            <h1>
              Welcome back<span>.</span>
            </h1>
            <p className="sub12">Sign in to your ReCapture dashboard.</p>
            <form onSubmit={handleSubmit} aria-busy={loading}>
              <div>
                <label htmlFor="login-email">Email address</label>
                <div className="box12">
                  <input
                    id="login-email"
                    name="email"
                    type="email"
                    autoComplete="username"
                    placeholder="you@company.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>
              </div>
              <div>
                <div className="row12">
                  <label htmlFor="login-password">Password</label>
                  <Link href="/forgot-password">Forgot password?</Link>
                </div>
                <div className="box12">
                  <input
                    id="login-password"
                    name="password"
                    type={visible ? 'text' : 'password'}
                    autoComplete="current-password"
                    placeholder="Your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                  <button
                    type="button"
                    className="eye12"
                    aria-label={visible ? 'Hide password' : 'Show password'}
                    onClick={() => setVisible((v) => !v)}
                  >
                    <svg
                      width="20"
                      height="20"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.6"
                      strokeLinecap="round"
                      aria-hidden="true"
                    >
                      <path d="M2 12Q6 5 12 5T22 12Q18 19 12 19T2 12Z" />
                      <circle cx="12" cy="12" r="3" />
                      {visible && <path d="M3 3L21 21" />}
                    </svg>
                  </button>
                </div>
              </div>
              {error && <p role="alert">{error}</p>}
              <button className="submit12" type="submit" disabled={loading}>
                {loading ? 'Signing in…' : 'Sign in'}
                <svg
                  width="22"
                  height="22"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M3 12h18m-7-7 7 7-7 7" />
                </svg>
              </button>
            </form>
            <p className="join12">
              New to ReCapture? <Link href="/signup">Create an account</Link>
            </p>
          </div>
        </div>
      </main>
      <Footer />
    </>
  )
}
