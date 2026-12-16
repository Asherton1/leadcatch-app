'use client'

import BlogNav from '../components/BlogNav'
import Footer from '../components/Footer'
import { useState } from 'react'
import {
  FEATURE_INFO,
  PRO_FEATURES,
  GROUP_FEATURES,
} from '../components/plan-data'

import Link from 'next/link'
import '../blog/blog.css'
import '../landing.css'

const PROMISES = [
  [
    '7-day free trial',
    'A card is required. Cancel before the trial ends to avoid a charge.',
  ],
  ['No setup fees', 'Nothing to pay before the trial ends.'],
  ['Cancel anytime', 'No long-term contract on any plan.'],
  [
    'HIPAA-ready data handling',
    'Contact fields only. Sensitive fields excluded at the code level.',
  ],
  ['BAA on request', 'Available on any plan, included on Enterprise.'],
  ['US-based support', 'Talk to our team when you need help getting set up.'],
]

const PRO_MONTHLY = 397
const GROUP_MONTHLY = 897

/* No annual option here on purpose.
 *
 * The page used to offer one at 15% off, but nothing downstream could
 * honour it: /signup reads only `plan` and hardcodes 897/397, and
 * /api/stripe/setup subscribes to STRIPE_PRICE_ID or
 * STRIPE_PRICE_ID_GROUP, the only two price IDs in the codebase, both
 * monthly. A customer picked annual, was shown $337, and was charged
 * $397.
 *
 * To turn it back on, in this order:
 *   1. create yearly prices in Stripe for Pro and Group
 *   2. add STRIPE_PRICE_ID_ANNUAL and STRIPE_PRICE_ID_GROUP_ANNUAL
 *   3. have /api/stripe/setup choose by billing period
 *   4. pass billing=annual from the CTA and read it in /signup
 *   5. then, and only then, restore the control here
 */

type Resolved = {
  kind: 'plan' | 'handoff'
  name: string
  scope: string
  price: string
  period: string
  note: string
  desc: string
  features: string[]
  cta: { label: string; href: string }
}

function resolve(locations: number): Resolved {
  if (locations === 1) {
    return {
      kind: 'plan',
      name: 'Pro',
      scope: 'One website',
      price: '$' + PRO_MONTHLY,
      period: '/ mo',
      note: 'Billed monthly. Cancel anytime.',
      desc: 'Everything you need on one website. Partial inquiries captured the moment someone abandons your form, scored by intent, with recovery running automatically and every lead attributed back to the campaign that produced it.',
      features: PRO_FEATURES,
      cta: { label: 'Start your 7-day free trial', href: '/signup?plan=pro' },
    }
  }
  if (locations <= 4) {
    return {
      kind: 'plan',
      name: 'Group',
      scope: locations + ' locations',
      price: '$' + GROUP_MONTHLY,
      period: '/ mo',
      note: 'Billed monthly. Cancel anytime. Covers two to four locations.',
      desc: 'Every location on one account, with a rolled-up dashboard across all of them and reporting broken out per site. Recovery emails send under each location’s own name.',
      features: GROUP_FEATURES,
      cta: { label: 'Start your 7-day free trial', href: '/signup?plan=group' },
    }
  }
  return {
    kind: 'handoff',
    name: 'Enterprise',
    scope: 'Five or more locations',
    price: 'from $1,997',
    period: '/ mo',
    note: 'Priced by footprint, from five locations up to franchise systems.',
    desc: 'We install ReCapture across your sites. Your team gets a dedicated contact and a BAA up front.',
    features: [],
    cta: { label: 'Explore multi-location plans', href: '/enterprise' },
  }
}

const CHOICES = [1, 2, 3, 4, 5]

function PlanResolver() {
  const [locations, setLocations] = useState(1)
  const [openFeature, setOpenFeature] = useState<string | null>(null)

  const plan = resolve(locations)
  const isHandoff = plan.kind === 'handoff'

  return (
    <div className="pr">
      {/* ---- the one question ---- */}
      <div className="pr-ask">
        <p className="pr-ask-label" id="pr-ask-label">
          How many locations do you run?
        </p>
        <div
          className="pr-choices"
          role="radiogroup"
          aria-labelledby="pr-ask-label"
          style={
            {
              '--n': CHOICES.length,
              '--i': locations - 1,
            } as React.CSSProperties
          }
        >
          <span className="pr-thumb" aria-hidden="true" />
          {CHOICES.map((n) => (
            <button
              key={n}
              type="button"
              role="radio"
              aria-checked={locations === n}
              className={'pr-choice' + (locations === n ? ' is-on' : '')}
              onClick={() => {
                setLocations(n)
                setOpenFeature(null)
              }}
            >
              {n === 5 ? '5+' : n}
            </button>
          ))}
        </div>
      </div>

      {/* ---- the answer ---- */}
      <div className={'pr-plan' + (isHandoff ? ' is-handoff' : '')}>
        <div className="pr-plan-head" key={locations}>
          <div className="pr-plan-id">
            <span className="pr-plan-name">{plan.name}</span>
            <span className="pr-plan-scope">{plan.scope}</span>
          </div>
        </div>

        <div className="pr-price" key={plan.name}>
          <span className="pr-price-num">{plan.price}</span>
          <span className="pr-price-period">{plan.period}</span>
        </div>
        <p className="pr-note">{plan.note}</p>

        <p className="pr-desc">{plan.desc}</p>

        <Link
          href={plan.cta.href}
          className={'pr-cta' + (isHandoff ? ' pr-cta-quiet' : '')}
        >
          {plan.cta.label} <span aria-hidden="true">&rarr;</span>
        </Link>
      </div>

      {isHandoff && (
        <aside className="pr-included">
          <h3>Each location keeps its identity.</h3>
          <p>
            Give each team its own branded follow-up while you track results
            across the group.
          </p>
          <p style={{ marginTop: 20 }}>
            Compare installation, reporting and account support by location
            count.
          </p>
        </aside>
      )}
      {!isHandoff && (
        <div className="pr-included">
          <div className="pr-included-head">
            <span className="pr-included-label">What is included</span>
            <span className="pr-included-count">{plan.features.length}</span>
          </div>

          <ul className="pr-feats">
            {plan.features.map((f) => {
              const info = FEATURE_INFO[f]
              const open = openFeature === f
              return (
                <li
                  key={f}
                  className={
                    'pr-feat' +
                    (info ? ' has-info' : '') +
                    (open ? ' is-open' : '')
                  }
                >
                  {info ? (
                    <button
                      type="button"
                      className="pr-feat-btn"
                      aria-expanded={open}
                      onClick={() => setOpenFeature(open ? null : f)}
                    >
                      <span className="pr-feat-name">{f}</span>
                      <span className="pr-feat-mark" aria-hidden="true" />
                    </button>
                  ) : (
                    <span className="pr-feat-name">{f}</span>
                  )}
                  {info && (
                    <div className="r5-fold" aria-hidden={!open}>
                      <div>
                        <p className="pr-feat-info">{info}</p>
                      </div>
                    </div>
                  )}
                </li>
              )
            })}
          </ul>
        </div>
      )}
    </div>
  )
}

const faqs = [
  {
    q: 'What does ReCapture actually do?',
    a: 'ReCapture watches every form on your site and detects when a visitor starts filling it out but leaves without submitting. We capture the email and partial info they entered, score the lead, and (on Pro) automatically reach out via SMS, email, or AI voice callback within 60 seconds (beta), recovering revenue that would otherwise vanish.',
  },
  {
    q: 'How does the AI voice callback work?',
    a: 'This feature is in beta: built and tested, but not yet run on live traffic. When a high-value lead abandons your form, our AI agent calls them within 60 seconds using the phone number they entered. The voice is natural, the script is custom to your business, and the goal is to either book the appointment on the call or warm them up for your team. We are not going to quote you a conversion figure we cannot stand behind, so there is not one here.',
  },
  {
    q: 'Does it work with my existing forms?',
    a: 'Yes. ReCapture works with any HTML form: Webflow, WordPress, Squarespace, custom-built sites, marketing landing pages, anything. Setup is a single line of JavaScript. No form rebuilds, no plugins, no API integration required.',
  },
  {
    q: 'What happens during the 7-day trial?',
    a: 'You get full access to every feature on the Pro plan for 7 days. A card is required to start (so there\u2019s no friction when you decide to continue), but you can cancel anytime in your dashboard before day 7 and you won\u2019t be charged. After day 7, billing starts automatically at $397/mo.',
  },
  {
    q: 'Can we use ReCapture if we handle PHI?',
    a: 'ReCapture is HIPAA-ready by design across all plans. Our subprocessor stack and architecture support healthcare deployments. Business Associate Agreements (BAAs) are executed for Enterprise customers upon signed contract. If you handle Protected Health Information, contact hello@userecapture.com to discuss Enterprise deployment.',
  },
  {
    q: 'What if I have multiple websites?',
    a: 'Pro covers one website, including every form, page and subdomain on it. Two to four sites is Group at $897/mo, which adds one rolled-up dashboard across every site and per-site reporting. Five or more sites is Enterprise from $1,997/mo, priced by site count, with custom-branded recovery emails per site and a dedicated account manager.',
  },
  {
    q: 'How long does setup take?',
    a: 'About 5 minutes. You drop one line of JavaScript on your website (or paste it into Google Tag Manager). We send a welcome email with the exact code and a setup video. Most clients are seeing live abandonment data within an hour of signing up.',
  },
  {
    q: 'Can I cancel anytime?',
    a: 'Yes. One click in your account dashboard. No retention call, no "are you sure" gauntlet, no surprise charges. If you cancel mid-cycle, your access continues through the end of the paid period.',
  },
]

export default function PricingPage() {
  const [open, set] = useState(-1)
  return (
    <>
      <BlogNav />
      <main className="r5">
        <style>{`.r5{background:#080809;color:#fafafa;font-family:var(--font-geist-sans),sans-serif;overflow:clip;--heat:#ff8848;--line5:#ffffff20;--ash:#bdbcc4;letter-spacing:-.015em}
.r5 *{box-sizing:border-box}
.r5 :is(p,h1,h2,h3,h4){margin:0}
.r5 :is(h1,h2,h3,h4){text-wrap:balance;line-height:1.02;letter-spacing:-.059em;font-weight:630}
.r5 h1{font-size:clamp(48px,5.85vw,82px)}
.r5 h2{font-size:clamp(36px,4.2vw,61px)}
.r5 h3{font-size:clamp(23px,2.2vw,33px)}
.r5 :is(h1,h2) span{color:#97979f}
.r5 p{font-size:clamp(16px,1.3vw,19px);line-height:1.56;color:var(--ash);text-wrap:pretty}
.r5 a{text-decoration:none;color:inherit}
.r5 :is(button,input,textarea,select){font:inherit;color:inherit}
.r5 button{cursor:pointer}
.r5 :focus-visible{outline:2px solid var(--heat);outline-offset:4px}
.r5 .r5-wrap{width:min(1160px,89%);margin-inline:auto}
.r5 .r5-k{font-size:11px;text-transform:uppercase;letter-spacing:.16em;color:#ff965c;font-weight:630;margin-bottom:19px}
.r5-hero{display:grid;grid-template-columns:1.1fr 1fr;align-items:center;gap:4%;padding:clamp(120px,10vw,162px) 0 clamp(56px,6vw,94px)}
.r5-hero h1+p,.r5 :is(h2,h3)+p{margin-top:21px;max-width:49ch}
.r5 .r5-btn{display:inline-flex;align-items:center;gap:18px;padding:0 22px;min-height:50px;color:#1b0d04;font-weight:610;font-size:15px;letter-spacing:-.015em;border:0;border-radius:6px;background:#ff7938;box-shadow:inset 0 1px #ffbd92,0 7px 22px #fd511425;transition:background .35s,box-shadow .35s}
.r5 .r5-btn:hover{background:#ff965a;box-shadow:0 7px 30px #ff732c45}
.r5-hero .r5-btn,.r5-final .r5-btn{margin-top:28px}
.r5-part{padding:clamp(68px,7vw,114px) 0;border-top:1px solid var(--line5);scroll-margin-top:78px}
.r5-final{text-align:center;background:radial-gradient(ellipse at 50% 120%,#e9561445,transparent 68%);padding:clamp(90px,10vw,155px) 6%}
.r5-final p{margin-inline:auto}
.r5-final h2 span{background:linear-gradient(100deg,#ffbc87,#ff7035);color:transparent;background-clip:text}
.r5-art{width:100%;position:relative;aspect-ratio:1.31;display:grid;place-items:center;isolation:isolate;container-type:inline-size;perspective:900px}
.r5-art:before{content:'';position:absolute;inset:-24%;background:radial-gradient(ellipse closest-side,#ff701925,transparent);z-index:-2}
.r5-art svg{width:100%;overflow:visible}
.r5-art .r5-trace{position:absolute;width:150%;left:-25%;z-index:-1;mask-image:linear-gradient(90deg,transparent,black 28% 76%,transparent)}
.r5-trace g{transform-origin:center;animation:r5-sway 5s ease-in-out infinite alternate}
.r5-trace use{animation:r5-fly 4.7s linear infinite}
@keyframes r5-fly{to{stroke-dashoffset:-100}}
@keyframes r5-sway{from{transform:scaleY(.6) rotate(-3deg)}to{transform:scaleY(1.13) rotate(4deg)}}
@keyframes r5-drift{to{translate:0 -3%;rotate:3deg}}
@keyframes r5-rise{from{opacity:0;translate:0 12px}}
.r5-hero>div:first-child{animation:r5-rise .75s cubic-bezier(.22,.85,.26,1) both}
@media(max-width:800px){.r5-hero{grid-template-columns:1fr;gap:20px;text-align:center;padding:89px 0 54px}.r5-art{grid-row:1;max-width:398px;margin:auto}.r5-hero h1+p{margin-inline:auto}.r5 h1{font-size:clamp(40px,10.9vw,58px)}.r5-part{padding:52px 0}.r5-hero .r5-k{margin-bottom:12px}}
@media(prefers-reduced-motion:reduce){.r5 *,.r5 *:before,.r5 *:after{animation:none!important;transition:none!important}}
.r5 .r5-config{padding:44px 0 86px;scroll-margin-top:76px;border-top:1px solid var(--line5)}
.r5 .pr{display:grid;grid-template-columns:1fr 1fr;column-gap:7%;align-items:start}
.r5 .pr-ask{grid-column:1/-1;display:flex;align-items:center;justify-content:space-between;gap:24px;margin-bottom:44px}
.r5 .pr-ask-label{font-size:clamp(24px,2.6vw,36px);font-weight:585;line-height:1.12;color:white;letter-spacing:-.05em}
.pr-choices{display:flex;position:relative;flex:none;width:min(48%,505px);border:1px solid #ffffff29;background:#121214;border-radius:8px}
.pr-thumb{position:absolute;inset:4px auto 4px 4px;width:calc((100% - 8px)/var(--n));translate:calc(var(--i)*100%) 0;transition:translate .53s cubic-bezier(.22,1,.36,1);border-radius:5px;background:linear-gradient(135deg,#ff9e5e,#ff6829);box-shadow:0 4px 18px #ff601532}
.pr-choice{position:relative;flex:1;min-height:54px;background:none;border:0;padding:0;font-weight:590!important}
.pr-choice.is-on{color:#170a02}
.pr-choices{padding:0 4px;box-sizing:border-box}
.pr-plan{padding:clamp(24px,3.3vw,48px);border-radius:23px;border:1px solid #ff995349;background:radial-gradient(ellipse 80% 90% at 110% -15%,#ff6d2250,transparent),linear-gradient(145deg,#211d1c,#111113 74%);box-shadow:inset 0 1px #ffffff1a;position:sticky;top:100px}
.pr-plan-id{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
.pr-plan-name{font-size:30px;font-weight:610;letter-spacing:-.055em}
.pr-plan-scope,.el-tag{font-size:14px;color:#ffb183}
.pr-price{margin:22px 0 12px;line-height:1;letter-spacing:-.06em}
.pr-price-num{font-size:clamp(41px,5.25vw,72px);letter-spacing:-.07em;font-weight:630}
.pr-price-period{color:#acaaaf;margin-left:8px;font-size:18px}
.r5 .pr-note,.r5 .el-aside{font-size:14px;color:var(--ash)}
.r5 .pr-desc{margin:24px 0;font-size:17px;line-height:1.53}
.r5 .pr-cta{display:flex;justify-content:space-between;gap:10px;align-items:center;padding:16px 19px;background:#ff793b;color:#1a0a00;font-weight:600;border-radius:6px;transition:background .3s}
.r5 .pr-cta:hover{background:#ffa064}
.r5 .el-aside{margin-top:15px}.el-aside a{color:#ffa068}
.pr-included-head{display:flex;justify-content:space-between;font-size:24px;letter-spacing:-.04em;font-weight:580;margin-bottom:24px}
.pr-included-count{color:#ff9658;font-variant-numeric:tabular-nums}
.pr-feats{list-style:none;padding:0;margin:0}
.pr-feat{border-top:1px solid var(--line5);font-size:16px;color:#ecebee;line-height:1.4}
.pr-feat-btn,.pr-feat>.pr-feat-name{display:flex;align-items:center;gap:12px;justify-content:space-between;padding:17px 0;width:100%;text-align:left;border:none;background:none}
.pr-feat>.pr-feat-name{justify-content:flex-start}.pr-feat>.pr-feat-name:before{content:'✓';color:var(--heat)}
.pr-feat-mark:before{content:'+';color:var(--heat);font-size:21px}.pr-feat-mark{transition:rotate .42s}.is-open .pr-feat-mark{rotate:45deg}
.r5 .pr-feat-info{font-size:15px;padding:0 6% 18px 0}
.r5-fold{display:grid;grid-template-rows:0fr;transition:grid-template-rows .45s cubic-bezier(.22,.8,.22,1)}.r5-fold>div{overflow:hidden}.is-open .r5-fold{grid-template-rows:1fr}
.r5-sides{display:grid;grid-template-columns:1fr 1fr;gap:7%;align-items:center}
.r5-range{width:100%;accent-color:#ff803f;height:26px;margin:28px 0 8px;cursor:pointer}
.r5-big{display:block;font-size:clamp(52px,6vw,84px);letter-spacing:-.065em;font-weight:600;color:#ff9459;line-height:1.08}
.r5-bars>div{padding:20px 0;display:grid;grid-template-columns:1fr auto;align-items:center;gap:13px}
.r5-bars b{font-size:25px;font-weight:580;letter-spacing:-.04em}.r5-bars i{height:5px;background:#fff1;grid-column:1/-1}.r5-bars em{display:block;height:100%;background:linear-gradient(90deg,#d9410b,#ffae63);box-shadow:0 0 18px #ff7c3650;transform-origin:left;animation:r5-length 4s ease-in-out infinite alternate}
@keyframes r5-length{from{filter:brightness(.78)}to{filter:brightness(1.23)}}
.pr-plan,.pr-included,.pr-feat{animation:r5-rise .62s cubic-bezier(.22,.88,.3,1) both}
@media(max-width:800px){.r5 .pr,.r5-sides{grid-template-columns:1fr;gap:34px}.r5 .pr-ask{align-items:stretch;flex-direction:column;gap:20px;margin:0}.pr-choices{width:100%;font-size:14px}.pr-plan{position:relative;top:auto}.r5 .pr-desc{font-size:15px}.pr-price-num{font-size:clamp(37px,10vw,54px)}.pr-price-period{font-size:14px}.pr-plan-name{font-size:26px}.pr-cta{font-size:14px}.r5 .r5-config{padding:35px 0 55px}}

.p5-sculpt{width:71%;height:65%;display:flex;gap:5%;align-items:flex-end;transform:rotateY(-21deg) rotateX(8deg) rotateZ(-6deg);transform-style:preserve-3d;animation:r5-drift 4s ease-in-out infinite alternate}
.p5-sculpt>div{position:relative;flex:1;border-radius:3.2cqw;background:linear-gradient(110deg,#484546,#17171a 75%);border:1px solid #ffffff59;box-shadow:inset 0 2px 3px #ffffff50,4px 3px #555,8px 7px #292729,10px 8px #7a6860,10px 30px 50px #000a;overflow:hidden;transform-origin:bottom;animation:p5-grown 5s ease-in-out infinite alternate}
.p5-sculpt>div:nth-child(2){background:linear-gradient(120deg,#ffaf70,#ff6d23 47%,#a83006);box-shadow:inset 0 2px 4px #fff9,4px 3px #b43904,8px 7px #ff9c60,10px 8px #7b2506,10px 21px 57px #ff642639}
.p5-sculpt b{display:grid;place-items:center;font-size:7cqw;line-height:1.2;padding-top:2cqw;color:#fff9ed}
.p5-sculpt i{position:absolute;inset:15cqw 2cqw 2cqw;background:repeating-linear-gradient(0deg,#fff4 0 1px,transparent 1px 6px);mask-image:linear-gradient(transparent,black)}
@keyframes p5-grown{from{scale:1 .81}to{scale:1 1.02}}
.p5-promise{display:grid;grid-template-columns:repeat(2,1fr);gap:0 6%;margin-top:42px}
.p5-promise>div{padding:26px 0;border-top:1px solid var(--line5)}
.p5-promise h3{font-size:23px}.p5-promise h3:before{content:'✓';margin-right:14px;color:var(--heat);font-size:16px}
.p5-promise h3+p{font-size:16px;margin-top:10px}
@media(max-width:680px){.p5-promise{grid-template-columns:1fr}}
`}</style>
        <section className="r5-wrap r5-hero">
          <div>
            <p className="r5-k">Plans & pricing</p>
            <h1>
              One website.
              <br />
              <span>Or a hundred.</span>
            </h1>
            <p>
              Start with Pro at $397 a month for one website. Choose your
              location count to see what changes as you grow.
            </p>
            <a className="r5-btn" href="#plans">
              Find your plan ↓
            </a>
          </div>
          <div className="r5-art" aria-hidden="true">
            <svg className="r5-trace" viewBox="0 0 800 360">
              {Array.from({ length: 25 }, (_, k) => (
                <g
                  key={k}
                  fill="none"
                  style={{ animationDelay: -k * 0.17 + 's' }}
                >
                  <path
                    id={'s5-' + k}
                    d={
                      'M0 ' +
                      (40 + k * 11) +
                      ' C 210 ' +
                      (380 - k * 14) +
                      ' 290 160 400 180 S 580 ' +
                      (10 + k * 14) +
                      ' 800 ' +
                      (330 - k * 11)
                    }
                    pathLength="100"
                    stroke="#ff914a"
                    opacity=".27"
                    strokeWidth=".8"
                  />
                  {k % 4 === 0 && (
                    <use
                      href={'#s5-' + k}
                      stroke="#ffb97d"
                      strokeDasharray="3 97"
                      style={{ animationDelay: -k * 0.62 + 's' }}
                    />
                  )}
                </g>
              ))}
            </svg>
            <div className="p5-sculpt">
              {[50, 79, 100].map((v, k) => (
                <div
                  key={v}
                  style={{ height: v + '%', animationDelay: -k * 1.75 + 's' }}
                >
                  <b>{['1', '2–4', '5+'][k]}</b>
                  <i />
                </div>
              ))}
            </div>
          </div>
        </section>
        <section className="r5-wrap r5-config" id="plans">
          <PlanResolver />
        </section>
        <section className="r5-part">
          <div className="r5-wrap r5-sides">
            <div>
              <p className="r5-k">The numbers</p>
              <h2>What would one new client be worth?</h2>
              <p>
                Compare the monthly Pro fee with illustrative client values. A
                recovered inquiry still needs to become a paying customer.
              </p>
              <Link
                href="/calculator"
                className="r5-btn"
                style={{ marginTop: 24 }}
              >
                Use your own numbers →
              </Link>
            </div>
            <div className="r5-bars">
              {[
                ['Monthly Pro fee', 397],
                ['Dental patient', 1900],
                ['Med spa client', 2800],
                ['Lease · annual value', 3200],
              ].map(([label, n], k) => (
                <div key={label}>
                  <span>{label}</span>
                  <b>${Number(n).toLocaleString('en-US')}</b>
                  <i>
                    <em
                      style={{
                        width: Number(n) / 32 + '%',
                        animationDelay: -k + 's',
                      }}
                    />
                  </i>
                </div>
              ))}
            </div>
          </div>
        </section>
        <section className="r5-part r5-wrap">
          <p className="r5-k">Included in every plan</p>
          <h2>What you can count on.</h2>
          <div className="p5-promise">
            {PROMISES.map(([title, desc]) => (
              <div key={title}>
                <h3>{title}</h3>
                <p>{desc}</p>
              </div>
            ))}
          </div>
        </section>
        <section className="r5-part">
          <div className="r5-wrap r5-sides">
            <div>
              <p className="r5-k">Before you start</p>
              <h2>
                Questions about <span>your plan?</span>
              </h2>
              <Link
                href="/faq"
                style={{
                  display: 'inline-block',
                  marginTop: 22,
                  color: '#ff965a',
                }}
              >
                Browse all questions →
              </Link>
            </div>
            <div>
              {faqs.map(({ q, a }, i) => (
                <div
                  key={q}
                  className={'pr-feat ' + (open === i ? 'is-open' : '')}
                >
                  <button
                    className="pr-feat-btn"
                    aria-expanded={i === open}
                    onClick={() => set(i === open ? -1 : i)}
                  >
                    {q}
                    <span className="pr-feat-mark" />
                  </button>
                  <div className="r5-fold" aria-hidden={open !== i}>
                    <div>
                      <p className="pr-feat-info">{a}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
        <section className="r5-final">
          <h2>
            See a lead come through.
            <br />
            <span>Before you choose.</span>
          </h2>
          <p>Try a sample inquiry and see what appears in the dashboard.</p>
          <a href="/demo" className="r5-btn">
            Watch the demo →
          </a>
        </section>
      </main>
      <Footer />
    </>
  )
}
