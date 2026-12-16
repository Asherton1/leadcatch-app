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
      await ensureClient(data.session.user.id, data.session.user.email ?? email, meta.first_name as string | undefined, meta.last_name as string | undefined, meta.company_name as string | undefined)
    }
    router.replace('/dashboard')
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
.rcSign .stage12{flex:1;display:grid;place-items:center;padding:30px 0 clamp(72px,12vh,180px)}
.rcSign .inner12{position:relative;width:min(406px,88%);text-align:center}
.rcSign .art12{position:relative;display:grid;place-items:center;height:clamp(84px,12svh,136px);margin-bottom:clamp(18px,3vh,32px);pointer-events:none}
.rcSign .art12:before{position:absolute;content:'';width:max(105vw,920px);height:clamp(560px,60vw,1140px);background:radial-gradient(ellipse at 50% 47%,#ff6f2319,transparent 38%),radial-gradient(ellipse at 10% 55%,#ff5e0012,transparent 30%),radial-gradient(ellipse at 90% 40%,#ff6c1415,transparent 31%);z-index:-1}
.rcSign .air12{position:absolute;width:100vw;max-width:none;height:clamp(460px,51vw,920px);overflow:visible;z-index:-1;mask-image:linear-gradient(180deg,transparent 0%,black 23%,black 74%,transparent 100%)}
.rcSign .fold12{transform-origin:50% 50%;animation:sweep12 7s cubic-bezier(.45,0,.55,1) infinite alternate}
.rcSign .fold12 use{animation:run12 6s linear infinite}
.rcSign .ember12{animation:glint12 4s ease-in-out infinite alternate}
.rcSign .mark12{width:clamp(136px,18svh,192px);height:auto;position:absolute;overflow:visible;filter:drop-shadow(0 6px 22px #ff5e204a)}
.rcSign .piece12{animation:hover12 5s ease-in-out infinite;transform-origin:center}
.rcSign .ring12{transform-origin:center;animation:orbit12 14s linear infinite}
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
@keyframes sweep12{from{transform:scaleY(.74) rotate(-3deg)}to{transform:scaleY(1.14) rotate(3deg)}}
@keyframes hover12{0%,100%{transform:translateY(2px) rotate(-1deg)}50%{transform:translateY(-4px) rotate(1deg)}}
@keyframes orbit12{to{transform:rotate(360deg)}}
@keyframes glint12{from{opacity:.08}to{opacity:.82}}
@keyframes run12{to{stroke-dashoffset:-104}}
@media(max-width:760px){.rcSign .air12{height:270px;width:118vw}.rcSign .art12:before{width:150vw;height:480px}.rcSign header{font-size:21px;padding:18px 6%}.rcSign .home12{font-size:13px}.rcSign .stage12{padding:18px 0 74px}.rcSign .art12{height:90px;margin-bottom:22px}.rcSign .mark12{width:136px}.rcSign .sub12{font-size:15px}.rcSign form{margin-top:30px;gap:20px}}
@media(max-height:740px){.rcSign header{padding-block:13px}.rcSign .stage12{padding:8px 0 38px}.rcSign .art12{height:68px;margin-bottom:13px}.rcSign .mark12{width:104px}.rcSign .air12{height:210px}.rcSign h1{font-size:40px}.rcSign form{margin-top:22px;gap:14px}.rcSign .join12{margin-top:18px}.rcSign .sub12{margin-top:9px}.rcSign .submit12,.rcSign input{height:49px}}
@media(prefers-reduced-motion:reduce){.rcSign *{animation:none!important;transition:none!important}}
`}</style>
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
            <Artwork />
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

function Artwork() {
  return (
    <div className="art12" aria-hidden="true">
      <svg className="air12" viewBox="0 0 1440 700" preserveAspectRatio="none">
        <defs>
          <linearGradient id="s12">
            <stop stopColor="#fc5e16" stopOpacity=".36" />
            <stop offset=".25" stopColor="#ff904b" />
            <stop offset=".48" stopColor="#ffb477" />
            <stop offset=".5" stopColor="#ff6a1c" stopOpacity=".18" />
            <stop offset=".52" stopColor="#ffbb7e" />
            <stop offset=".8" stopColor="#ff8139" />
            <stop offset="1" stopColor="#ee4900" stopOpacity=".38" />
          </linearGradient>
        </defs>
        {Array.from({ length: 37 }, (_, j) => {
          const u = (j - 18) / 18,
            y = u * 145
          return (
            <g
              key={j}
              className="fold12"
              style={{ animationDelay: -j * 0.095 + 's' }}
              fill="none"
            >
              <path
                id={'silk12' + j}
                d={
                  'M-120 ' +
                  (382 + y * 1.65) +
                  ' C200 ' +
                  (345 - y * 2.1) +
                  ' 357 ' +
                  (275 + y * 0.78) +
                  ' 720 350 C1030 ' +
                  (422 - y * 0.75) +
                  ' 1230 ' +
                  (250 + y * 2.2) +
                  ' 1560 ' +
                  (380 - y * 1.85)
                }
                stroke="url(#s12)"
                opacity={0.28 + 0.18 * u}
                strokeWidth="1"
                pathLength="104"
              />
              {j % 4 === 0 && (
                <use
                  href={'#silk12' + j}
                  stroke="#ffb06c"
                  strokeWidth="1.35"
                  strokeDasharray="2 102"
                  opacity=".86"
                  style={{ animationDelay: -j * 0.71 + 's' }}
                />
              )}
            </g>
          )
        })}
        {Array.from({ length: 66 }, (_, i) => (
          <circle
            key={i}
            className="ember12"
            cx={(i * 371) % 1440}
            cy={225 + ((i * 137) % 250)}
            r={i % 3 === 0 ? 1.4 : 0.7}
            fill="#ff9252"
            style={{ animationDelay: -i * 0.63 + 's' }}
          />
        ))}
      </svg>
      <svg className="mark12" viewBox="0 0 180 180">
        <defs>
          <radialGradient id="aura12">
            <stop stopColor="#ff5f09" stopOpacity=".74" />
            <stop offset="1" stopColor="#f94b08" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="amber12" x1="0" y1="0" x2=".74" y2="1">
            <stop stopColor="#fff4d1" />
            <stop offset=".28" stopColor="#ffb36e" />
            <stop offset=".6" stopColor="#ff792d" />
            <stop offset="1" stopColor="#ff460c" />
          </linearGradient>
          <path
            id="plus12"
            d="M86 47Q81 47 81 52V81H52Q47 81 47 86V94Q47 99 52 99H81V128Q81 133 86 133H94Q99 133 99 128V99H128Q133 99 133 94V86Q133 81 128 81H99V52Q99 47 94 47Z"
          />
        </defs>
        <circle cx="90" cy="90" r="86" fill="url(#aura12)" />
        <g stroke="#ff9c61" fill="none" className="ring12">
          <circle
            cx="90"
            cy="90"
            r="66"
            strokeOpacity=".22"
            strokeDasharray="1 6"
          />
          <circle cx="90" cy="90" r="59" strokeOpacity=".23" />
          <circle cx="90" cy="90" r="59" strokeDasharray="15 162 5 189" />
          <circle cx="90" cy="31" r="2" fill="#ffe4b8" />
        </g>
        <g className="piece12">
          {Array.from({ length: 6 }, (_, i) => (
            <use
              key={i}
              href="#plus12"
              transform={'translate(' + (-3 + i * 0.5) + ' ' + (6 - i) + ')'}
              fill="#9d300e"
              stroke="#ff7228"
              strokeWidth=".65"
            />
          ))}
          <use
            href="#plus12"
            fill="url(#amber12)"
            stroke="#ffd296"
            strokeWidth="1"
          />
        </g>
      </svg>
    </div>
  )
}
