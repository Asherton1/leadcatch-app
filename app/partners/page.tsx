'use client'

import { useState, useRef } from 'react'
import Link from 'next/link'
import '../landing.css'
import MobileNav from '../components/MobileNav'
import Footer from '../components/Footer'
import Logo from '../components/Logo'
import { useAutoplay } from '../components/useSectionPlayback'

const price = 39700
function commission(clients: number) {
  const monthly = (clients * price) / 5
  return { monthly, annual: monthly * 12 }
}
function usd(cents: number) {
  return (cents / 100).toLocaleString('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: cents % 100 ? 2 : 0,
  })
}
function CommissionSlip() {
  const ref = useRef<HTMLDivElement>(null)
  const playing = useAutoplay(ref)
  return (
    <div className="prArt" ref={ref} data-playing={playing}>
      <div className="prReceipt">
        <div className="prFace">
          <svg viewBox="0 0 500 300" preserveAspectRatio="none" aria-hidden="true">
            <defs>
              <linearGradient id="prFoil">
                <stop stopColor="#ffae75" />
                <stop offset=".38" stopColor="#ffe7c4" />
                <stop offset=".68" stopColor="#f6793e" />
                <stop offset="1" stopColor="#ffcc9c" />
              </linearGradient>
            </defs>
            {Array.from({ length: 35 }, (_, i) => (
              <path
                key={i}
                d={`M-10 ${80 + i * 6} C 105 ${-120 + i * 13} 138 ${360 - i * 8} 249 155 S 413 ${-40 + i * 11} 520 ${102 + i * 6}`}
                fill="none"
                stroke="url(#prFoil)"
                strokeWidth=".85"
                opacity=".39"
              />
            ))}
          </svg>
          <div className="prRail">
            <span>Partner share</span>
            <span>Pro plan</span>
          </div>
          <b>
            20<span>%</span>
          </b>
          <div className="prLabel">Recurring commission</div>
        </div>
        <div className="prStub">
          <div>
            <span>Pro subscription</span>
            <strong>{usd(price)}</strong>
          </div>
          <div>
            <span>Your monthly share</span>
            <strong>{usd(commission(1).monthly)}</strong>
          </div>
        </div>
      </div>
      <p className="prFine">Example for one paying Pro client</p>
    </div>
  )
}
function Estimator() {
  const [count, set] = useState(5)
  const [month, inspect] = useState(12)
  const { monthly, annual } = commission(count)
  const ref = useRef<HTMLDivElement>(null)
  const playing = useAutoplay(ref)
  return (
    <div id="earnings" className="prCalc" ref={ref} data-playing={playing}>
      <div className="prTop">
        <label htmlFor="client-count">Paying Pro clients</label>
        <div className="prStepper">
          <button
            type="button"
            aria-label="Remove one client"
            disabled={count === 1}
            onClick={() => set(count - 1)}
          >
            −
          </button>
          <b>{count}</b>
          <button
            type="button"
            aria-label="Add one client"
            disabled={count === 100}
            onClick={() => set(count + 1)}
          >
            +
          </button>
        </div>
      </div>
      <input
        id="client-count"
        type="range"
        min={1}
        max={100}
        step={1}
        value={count}
        onChange={(e) => set(Number(e.target.value))}
        style={{
          backgroundImage: `linear-gradient(to right,#ff7b40 ${((count - 1) / 99) * 100}%, #414145 0)`,
        }}
      />
      <div className="prOptions" role="group" aria-label="Client count presets">
        {[1, 5, 15, 30, 50, 100].map((n) => (
          <button type="button" key={n} aria-pressed={count === n} onClick={() => set(n)}>
            {n}
          </button>
        ))}
      </div>
      <div className="prAmounts" aria-live="polite" aria-atomic="true">
        <div>
          Per month<b>{usd(monthly)}</b>
        </div>
        <div>
          Over 12 months<b>{usd(annual)}</b>
        </div>
      </div>
      <div className="prBars" role="group" aria-label="Cumulative commission by month">
        {Array.from({ length: 12 }, (_, i) => (
          <button
            key={i}
            type="button"
            aria-pressed={month === i + 1}
            aria-label={'Month ' + (i + 1) + ', ' + usd(monthly * (i + 1))}
            onClick={() => inspect(i + 1)}
          >
            <i style={{ height: ((i + 1) / 12) * 100 + '%', animationDelay: i * 0.055 + 's' }} />
          </button>
        ))}
      </div>
      <div className="prAxis">
        <span>Through month {month}</span>
        <b>{usd(monthly * month)}</b>
      </div>
      <p className="prFine">
        {count} × {usd(commission(1).monthly)} per month. Assumes every client pays the same rate for 12
        months. Actual commissions depend on subscriptions paid.
      </p>
    </div>
  )
}
function PartnerForm() {
  const [form, set] = useState({ name: '', agency: '', email: '', message: '' })
  const [state, update] = useState('idle')
  const [error, fail] = useState('')
  const sending = useRef(false)
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (sending.current) return
    const data = {
      name: form.name.trim(),
      agency: form.agency.trim(),
      email: form.email.trim(),
      message: form.message.trim(),
    }
    if (!data.name || !data.agency || !data.email) {
      fail('Enter your name, agency and email.')
      return
    }
    sending.current = true
    update('sending')
    fail('')
    try {
      const result = await fetch('/api/partners/inquiry', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })
      const body = await result.json()
      if (!result.ok || body?.ok !== true) {
        fail(
          result.status === 429
            ? 'Please wait a few minutes before trying again.'
            : 'We couldn’t confirm your application. Check your details and try again.',
        )
        update('idle')
        return
      }
      update('done')
    } catch {
      fail('We couldn’t confirm your application. Check your connection and try again.')
      update('idle')
    } finally {
      sending.current = false
    }
  }
  if (state === 'done')
    return (
      <div className="prForm" role="status">
        <h3>Application received.</h3>
        <p>We’ll review your application within 24 hours and follow up with times for a 15-minute call.</p>
      </div>
    )
  return (
    <form method="post" action="/api/partners/inquiry" className="prForm" onSubmit={submit}>
      <fieldset disabled={state === 'sending'}>
        {(['name', 'agency', 'email'] as const).map((k, i) => (
          <label key={k}>
            {['Name', 'Agency', 'Email'][i]}
            <input
              required
              autoComplete={['name', 'organization', 'email'][i]}
              type={k === 'email' ? 'email' : 'text'}
              name={k}
              value={form[k]}
              onChange={(e) => set({ ...form, [k]: e.target.value })}
            />
          </label>
        ))}
        <label>
          What kind of clients do you work with? <span>(optional)</span>
          <textarea
            name="message"
            rows={3}
            value={form.message}
            onChange={(e) => set({ ...form, message: e.target.value })}
          />
        </label>
        {error && <p role="alert">{error}</p>}
        <button type="submit" className="prPrimary">
          {state === 'sending' ? 'Sending…' : 'Submit application'}
        </button>
      </fieldset>
    </form>
  )
}
export default function PartnersPage() {
  return (
    <div className="landing">
      <nav className="lc-nav">
        <Link href="/" style={{ display: 'flex', textDecoration: 'none' }}>
          <Logo />
        </Link>
        <MobileNav />
      </nav>
      <main className="prSite">
        <style>{`.prSite{--hot:#ff8248;--border:#ffffff21;--copy:#bebec6;color:#fcfcfc;background:#0a0a0c;font:16px/1.5 var(--font-geist-sans,Geist),sans-serif;overflow:clip;letter-spacing:-.015em}
.prSite *{box-sizing:border-box}
.prSite :is(h1,h2,h3,p){margin:0;text-wrap:balance}
.prSite :is(h1,h2,h3){color:#fff;letter-spacing:-.06em;line-height:1.04;font-weight:655}
.prSite h1{font-size:clamp(48px,5.6vw,80px)}
.prSite h2{font-size:clamp(36px,4.25vw,60px)}
.prSite h3{font-size:24px;letter-spacing:-.035em}
.prSite em{color:var(--hot);font-style:normal}
.prSite p{margin-top:20px;color:var(--copy);line-height:1.6;font-size:clamp(16px,1.32vw,19px)}
.prSite .prK{color:var(--hot);font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.18em;margin:0 0 22px}
.prSite .prFine{font-size:13px;line-height:1.5;margin-top:17px}
.prSite section{border-bottom:1px solid var(--border)}
.prSite :is(#earnings,#apply){scroll-margin-top:105px}
.prGrid,.prWrap{width:min(90%,1160px);margin:auto;padding:clamp(66px,8vw,120px) 0}
.prGrid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));align-items:center;gap:clamp(38px,7vw,104px)}
.prHero{background:radial-gradient(ellipse at 77% 46%,#62270761,transparent 48%),#0a0a0c}
.prActions{display:flex;gap:12px 24px;align-items:center;flex-wrap:wrap;margin-top:30px}
.prSite a,.prSite button{font:inherit;cursor:pointer;font-weight:610;min-height:44px;font-size:15px}
.prSite a{display:inline-flex;align-items:center;color:#eee;text-decoration:underline;text-decoration-color:#ffffff70;text-underline-offset:5px}
.prSite .prPrimary{border:none;display:inline-flex;align-items:center;justify-content:center;background:linear-gradient(#ff965b,#ff6a2e);border-radius:10px;color:#180b05;padding:15px 23px;text-decoration:none;box-shadow:inset 0 1px #ffbc96,0 9px 25px #ff712012}
.prSite :is(a,button):hover{filter:brightness(1.12)}
.prSite :is(a,button,summary,input,textarea):focus-visible{outline:2px solid var(--hot);outline-offset:3px}
.prArt{position:relative;max-width:495px;width:100%;margin:auto;text-align:center}
.prReceipt{position:relative;isolation:isolate;transform:rotate(-3deg);border-radius:23px;box-shadow:0 28px 60px #0009,0 0 80px #f768121a;background:#171211;border:1px solid #fa9e5b80;overflow:hidden}
.prFace{position:relative;isolation:isolate;overflow:hidden;padding:6% 6% 8%;background:radial-gradient(ellipse at 50% 130%,#b94610,transparent 70%),linear-gradient(115deg,#703417,#271714 49%,#683314)}
.prFace:before{position:absolute;inset:9px;border:1px solid #ffbb7d50;border-radius:15px 15px 0 0;border-bottom:0;content:"";pointer-events:none}
.prFace svg{position:absolute;inset:0;width:100%;height:100%;z-index:-1}
.prFace b{font-size:clamp(100px,11vw,157px);line-height:1.06;letter-spacing:-.08em;font-weight:700;display:block;margin:6% auto 3%;color:#fff3da;text-shadow:0 3px 12px #32100499}
.prFace b span{font-size:.67em;vertical-align:top;line-height:1.35;margin-left:.06em}
.prRail,.prStub,.prTop,.prAxis{display:flex;align-items:center;justify-content:space-between;gap:8px}
.prRail,.prLabel{color:#ffe3bc;text-transform:uppercase;font-size:11px;font-weight:640;letter-spacing:.17em}
.prStub{position:relative;padding:6%;text-align:left;border-top:2px dashed #ffcfa071;background:linear-gradient(125deg,#261f1c,#141314)}
.prStub:before,.prStub:after{position:absolute;top:-12px;content:"";width:22px;height:22px;background:#130e0c;border:1px solid #aa643e;border-radius:50%}
.prStub:before{left:-13px}.prStub:after{right:-13px}
.prStub div:last-child{text-align:right;color:#ff985d}
.prStub span{font-size:13px;color:#dad2cc}
.prStub strong{display:block;font-size:clamp(24px,2.4vw,35px);letter-spacing:-.04em;line-height:1.3}
.prArt .prFine{margin-top:32px}
.prFace:after{content:'';position:absolute;inset:-60%;background:linear-gradient(107deg,transparent 41%,#ffd5a325 50%,transparent 59%);pointer-events:none;transform:translateX(-72%)}
.prCalc,.prForm{background:linear-gradient(135deg,#201e1c,#131315 62%);border:1px solid #ffffff26;border-radius:20px;padding:clamp(20px,2.5vw,34px);text-align:left}
.prTop label{font-weight:600;font-size:16px}
.prStepper{display:flex;align-items:center;text-align:center;border:1px solid #ffffff29;border-radius:10px;background:#0d0d0f}
.prStepper b{min-width:35px}
.prSite .prStepper button{background:none;color:var(--hot);border:none;width:44px;font-size:22px}
.prSite button:disabled{opacity:.55;cursor:default}
.prCalc input[type=range]{appearance:none;display:block;margin:12px 0;width:100%;height:44px;background-color:transparent;background-repeat:no-repeat;background-position:center;background-size:100% 5px;cursor:pointer;border:0;padding:0}
.prCalc input::-webkit-slider-thumb{appearance:none;background:white;border:5px solid var(--hot);width:23px;height:23px;border-radius:50%;box-shadow:0 0 15px #ff76255e}
.prCalc input::-moz-range-thumb{background:white;border:5px solid var(--hot);width:14px;height:14px;border-radius:50%}
.prOptions{display:grid;grid-template-columns:repeat(6,1fr);gap:4px}
.prOptions button{padding:0;color:#bdbdc7;border:none;border-bottom:2px solid #ffffff20;background:none}
.prOptions button[aria-pressed=true]{color:#ff9d69;background:linear-gradient(transparent,#ff75252b);border-color:var(--hot)}
.prAmounts{margin-top:26px;font-size:13px;display:grid;grid-template-columns:1fr 1fr;gap:10px;color:#c9c9d0}
.prAmounts b{font-size:clamp(24px,2.3vw,34px);letter-spacing:-.045em;color:white;display:block;font-weight:650}
.prAmounts div:last-child b{color:var(--hot)}
.prBars{display:flex;gap:0;align-items:stretch;height:92px;margin:15px 0 10px;border-bottom:1px solid #ffffff20}
.prBars button{display:flex;align-items:end;flex:1;padding:0 2px;border:none;background:transparent;min-width:0}
.prBars button[aria-pressed=false] i{opacity:.5}
.prBars button:hover i{opacity:.9}
.prBars i{display:block;background:linear-gradient(#ff9d5e,#a0441c);border-radius:4px 4px 0 0;flex:1;transform-origin:center bottom}
.prAxis{font-size:12px;color:#bebec6}
.prAxis b{font-size:15px;color:#ffb085}.prCalc .prFine{font-size:12px;text-wrap:pretty}
.prProcess,#apply{background:#0f0f12}
.prSteps{display:grid;grid-template-columns:repeat(3,1fr);gap:36px;margin-top:40px}
.prSteps article{padding-top:24px;border-top:1px solid #ffffff29}
.prSteps span{color:var(--hot);display:block;font-size:13px;font-weight:650;letter-spacing:.14em;margin-bottom:18px}
.prSteps p,.prFAQ p{font-size:16px;text-wrap:pretty;margin-top:14px}
.prFAQ details{border-bottom:1px solid var(--border)}
.prFAQ summary{cursor:pointer;list-style:none;display:flex;justify-content:space-between;align-items:center;text-align:left;padding:20px 0;gap:16px;font-size:17px;font-weight:600}
.prFAQ summary::-webkit-details-marker{display:none}
.prFAQ svg{color:var(--hot);flex:none}
.prFAQ details[open] svg{transform:rotate(45deg)}
.prFAQ p{margin:0 0 22px}
.prForm fieldset{border:0;min-width:0;margin:0;padding:0;display:grid;gap:17px}
.prForm label{display:block;font-size:14px;font-weight:550}
.prForm label span{color:var(--copy);font-weight:400}
.prForm :is(input,textarea){display:block;width:100%;color:white;font:inherit;font-size:16px;background:#0d0d0f;border:1px solid #ffffff30;padding:12px 14px;border-radius:9px;margin-top:6px;resize:vertical}
.prForm [role=alert]{color:#ffae92;font-size:14px;margin:0}
@media(prefers-reduced-motion:no-preference){
.prArt[data-playing=true] .prFace:after{animation:prLight 6.5s ease-in-out infinite}
.prCalc[data-playing=true] .prBars i{animation:prGrow .52s ease-out both}
@keyframes prLight{0%,12%{transform:translateX(-72%)}48%,100%{transform:translateX(72%)}}
@keyframes prGrow{from{transform:scaleY(.04)}to{transform:scaleY(1)}}
.prFAQ svg{transition:transform .22s}
}
@media(max-width:800px){
.prGrid,.prWrap{max-width:550px;text-align:center;padding:60px 0}
.prGrid,.prSteps{grid-template-columns:minmax(0,1fr);gap:36px}
.prActions{justify-content:center;gap:8px 16px}
.prSite h1{font-size:clamp(39px,10vw,58px)}
.prSite .prPrimary{width:100%;max-width:380px}
.prForm .prPrimary{max-width:none}
.prReceipt{transform:rotate(-1.5deg)}
.prFace b{font-size:clamp(96px,26vw,138px)}
.prSteps{margin-top:26px;gap:22px}
.prSteps span{margin-bottom:10px}
.prRail,.prLabel{font-size:10px;letter-spacing:.12em}
.prStub span,.prAxis{font-size:11px}
.prCalc .prFine,.prFAQ p{text-align:center}
.prFAQ summary{display:grid;grid-template-columns:1fr 18px;text-align:center;padding-left:26px}
.prAmounts b{font-size:clamp(21px,5.6vw,29px)}
}
@media(max-width:380px){.prCalc{padding:15px}.prTop label{font-size:14px}.prStepper b{min-width:28px}.prAmounts b{font-size:19px}.prRail{font-size:9px}}
`}</style>
        <section className="prHero">
          <div className="prGrid">
            <div>
              <p className="prK">ReCapture partner program</p>
              <h1>
                Refer a client.
                <br />
                <em>Earn 20% every month.</em>
              </h1>
              <p>
                Help your clients follow up on unfinished forms. When they subscribe through your link, you
                earn a share of their subscription for as long as they keep paying.
              </p>
              <div className="prActions">
                <a className="prPrimary" href="#apply">
                  Apply to partner
                </a>
                <a href="#earnings">Estimate your earnings</a>
                <Link href="/agency/partner">Partner sign in</Link>
              </div>
              <p className="prFine">No partner fee, minimum client count or annual contract.</p>
            </div>
            <CommissionSlip />
          </div>
        </section>
        <section>
          <div className="prGrid prMath">
            <div>
              <p className="prK">Commission calculator</p>
              <h2>
                What’s your <em>share?</em>
              </h2>
              <p>
                Each client paying $397 a month on Pro earns you $79.40 a month. Try the numbers for the
                accounts you manage.
              </p>
              <p className="prFine">
                The calculator shows up to 100 clients. The program has no commission cap.
              </p>
            </div>
            <Estimator />
          </div>
        </section>
        <section className="prProcess">
          <div className="prWrap">
            <p className="prK">From referral to payout</p>
            <h2>How it works.</h2>
            <div className="prSteps">
              {[
                [
                  'Share your link',
                  'Once approved, introduce ReCapture to a client. They subscribe through your referral link and pay ReCapture directly.',
                ],
                [
                  'Launch together',
                  'Our founder helps install tracking and configure your first three accounts. ReCapture handles billing, refunds and technical support.',
                ],
                [
                  'Get paid monthly',
                  'Your 20% share is paid the following cycle by ACH or Stripe. Commissions continue while the client pays, with no expiration or clawback.',
                ],
              ].map(([title, body], i) => (
                <article key={title}>
                  <span>0{i + 1}</span>
                  <h3>{title}</h3>
                  <p>{body}</p>
                </article>
              ))}
            </div>
          </div>
        </section>
        <section>
          <div className="prGrid">
            <div>
              <p className="prK">Agency console</p>
              <h2>
                Show clients <em>what came back.</em>
              </h2>
              <p>
                Compare payments across accounts, see which sites went quiet and find the inquiries still
                waiting for a call.
              </p>
              <div className="prActions">
                <Link href="/for-agencies">Explore agency tools</Link>
                <Link href="/dashboard-tour#agency-tour">Tour the console</Link>
              </div>
            </div>
            <div className="prFAQ">
              {[
                [
                  'Who is this for?',
                  'Agencies and independent media buyers running ads for service businesses. A dental practice, a law firm or a real estate team can all have valuable inquiries that never reach the submit button.',
                ],
                [
                  'Can I use my own branding?',
                  'White-label options are available to partners with three or more active accounts. Add your name, colors and logo to client reports. Share a PDF or a passcode-protected snapshot.',
                ],
                [
                  'What happens if a client cancels?',
                  'Future commissions stop when the client stops paying. You keep what you already earned.',
                ],
                [
                  'How do I check client activity?',
                  'The agency dashboard shows recent visits and flags quiet accounts while it’s open. You can compare inquiries, follow-up needs and logged payments for each client.',
                ],
              ].map(([q, a]) => (
                <details key={q}>
                  <summary>
                    {q}
                    <svg aria-hidden="true" width="18" height="18" viewBox="0 0 20 20">
                      <path d="M3 10h14M10 3v14" fill="none" stroke="currentColor" strokeWidth="2" />
                    </svg>
                  </summary>
                  <p>{a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>
        <section id="apply">
          <div className="prGrid">
            <div>
              <p className="prK">Partner application</p>
              <h2>
                Let’s talk about <em>your clients.</em>
              </h2>
              <p>
                Our founder reviews applications within 24 hours. We’ll follow up by email to arrange a
                15-minute introduction.
              </p>
            </div>
            <PartnerForm />
          </div>
        </section>
      </main>
      <Footer />
    </div>
  )
}
