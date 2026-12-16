'use client'

import { useState } from 'react'
import BlogNav from '../components/BlogNav'
import Footer from '../components/Footer'
import '../blog/blog.css'
import '../landing.css'

import Link from 'next/link'
import { TIERS, INQUIRY } from './tier-data'

type TierFlags = [boolean, boolean, boolean, boolean]
interface FeatureGroup {
  name: string
  features: Array<{ feature: string; tiers: TierFlags }>
}

const FEATURE_GROUPS: FeatureGroup[] = [
  {
    name: 'Foundation',
    features: [
      { feature: 'Multi-location dashboard', tiers: [true, true, true, true] },
      { feature: 'BAA & HIPAA compliance', tiers: [true, true, true, true] },
      { feature: 'White-glove onboarding', tiers: [true, true, true, true] },
      { feature: 'Dedicated account manager', tiers: [true, true, true, true] },
      {
        feature: 'Unlimited websites & locations',
        tiers: [true, true, true, true],
      },
    ],
  },
  {
    name: 'Reporting & Analytics',
    features: [
      { feature: 'Per-location reporting', tiers: [true, true, true, true] },
      {
        feature: 'Quarterly executive reviews',
        tiers: [false, false, true, true],
      },
      {
        feature: 'Executive roll-up reports',
        tiers: [false, false, true, true],
      },
    ],
  },
  {
    name: 'AI & Automation',
    features: [
      { feature: 'AI voice callback (beta)', tiers: [true, true, true, true] },
      {
        feature: 'Custom AI agent per location',
        tiers: [false, false, true, true],
      },
      {
        feature: 'Custom-branded recovery emails',
        tiers: [true, true, true, true],
      },
      { feature: 'Priority API access', tiers: [false, false, true, true] },
      {
        feature: 'Custom integration builds',
        tiers: [false, false, true, true],
      },
    ],
  },
  {
    name: 'White-Glove Service',
    features: [
      {
        feature: 'Dedicated success engineer',
        tiers: [false, false, true, true],
      },
      {
        feature: 'Slack Connect with our team',
        tiers: [false, false, true, true],
      },
      { feature: 'Monthly strategy calls', tiers: [false, false, true, true] },
      { feature: 'White-label dashboard', tiers: [false, false, false, true] },
      {
        feature: 'Executive SLA with named contacts',
        tiers: [false, false, false, true],
      },
    ],
  },
]

function EnterpriseInquirySection() {
  const [submitting, setSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    company: '',
    locations: '',
    industry: '',
    leadVolume: '',
    phone: '',
    bestTime: '',
    message: '',
  })
  const [website, setWebsite] = useState('') // honeypot

  const update =
    (field: keyof typeof formData) =>
    (
      e: React.ChangeEvent<
        HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
      >,
    ) => {
      setFormData((prev) => ({ ...prev, [field]: e.target.value }))
    }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setSubmitting(true)
    try {
      const res = await fetch('/api/enterprise-inquiry', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          message: [
            formData.message,
            formData.industry && 'Industry: ' + formData.industry,
            formData.leadVolume &&
              'Estimated lead volume: ' + formData.leadVolume,
            formData.phone && 'Phone: ' + formData.phone,
            formData.bestTime && 'Best time to talk: ' + formData.bestTime,
          ]
            .filter(Boolean)
            .join('\n\n'),
          website,
        }),
      })
      if (!res.ok) throw new Error('Submission failed')
      setSubmitted(true)
    } catch (err) {
      console.error('Enterprise inquiry error:', err)
      setError(
        'Something went wrong. Please email hello@userecapture.com directly.',
      )
    } finally {
      setSubmitting(false)
    }
  }

  if (submitted) {
    return (
      <section className="enterprise-contact">
        <div className="enterprise-contact-inner enterprise-contact-success">
          <div className="enterprise-contact-success-icon">
            <svg
              width="48"
              height="48"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#ff6b35"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <polyline points="20 6 9 17 4 12" />
            </svg>
          </div>
          <p className="r5-k">Inquiry received</p>
          <h2 className="enterprise-contact-headline">Inquiry received.</h2>
          <p className="enterprise-contact-desc">
            Our enterprise team will respond within 24 hours with a tailored
            proposal and a kickoff call invitation. Keep an eye on your inbox.
          </p>
          <p className="enterprise-contact-fineprint">
            Concierge line: <a href="tel:+18886060630">(888) 606-0630</a>
          </p>
        </div>
      </section>
    )
  }

  return (
    <section className="enterprise-contact">
      <div className="enterprise-contact-inner">
        <p className="r5-k">Start the conversation</p>
        <h2 className="enterprise-contact-headline">Let’s map your rollout.</h2>
        <p className="enterprise-contact-desc">
          Share your operational details, including number of locations, current
          tools, integration needs and timeline, and our enterprise team will
          respond within 24 hours with a tailored proposal.
        </p>

        <form onSubmit={handleSubmit} className="enterprise-form">
          {/* Honeypot: hidden, real users never fill */}
          <input
            type="text"
            name="website"
            value={website}
            onChange={(e) => setWebsite(e.target.value)}
            tabIndex={-1}
            autoComplete="off"
            style={{
              position: 'absolute',
              left: '-9999px',
              opacity: 0,
              pointerEvents: 'none',
            }}
            aria-hidden="true"
          />

          <div className="enterprise-form-row">
            <div className="enterprise-form-field">
              <label className="enterprise-form-label">Your name *</label>
              <input
                type="text"
                required
                className="enterprise-form-input"
                value={formData.name}
                onChange={update('name')}
                placeholder="Jane Smith"
              />
            </div>
            <div className="enterprise-form-field">
              <label className="enterprise-form-label">Work email *</label>
              <input
                type="email"
                required
                className="enterprise-form-input"
                value={formData.email}
                onChange={update('email')}
                placeholder="jane@company.com"
              />
            </div>
          </div>

          <div className="enterprise-form-row">
            <div className="enterprise-form-field">
              <label className="enterprise-form-label">Company *</label>
              <input
                type="text"
                required
                className="enterprise-form-input"
                value={formData.company}
                onChange={update('company')}
                placeholder="Smith Dental Group"
              />
            </div>
            <div className="enterprise-form-field">
              <label className="enterprise-form-label">
                Number of locations *
              </label>
              <input
                type="text"
                required
                className="enterprise-form-input"
                value={formData.locations}
                onChange={update('locations')}
                placeholder="e.g. 25"
              />
            </div>
          </div>

          <div className="enterprise-form-row">
            <div className="enterprise-form-field">
              <label className="enterprise-form-label">Industry</label>
              <select
                className="enterprise-form-select"
                value={formData.industry}
                onChange={update('industry')}
              >
                <option value="">Select an industry</option>
                <option value="Med Spa">Med Spa</option>
                <option value="Dental">Dental</option>
                <option value="Plastic Surgery">Plastic Surgery</option>
                <option value="Luxury Real Estate">Luxury Real Estate</option>
                <option value="Property Management">Property Management</option>
                <option value="Luxury Auto">Luxury Auto</option>
                <option value="Other">Other</option>
              </select>
            </div>
            <div className="enterprise-form-field">
              <label className="enterprise-form-label">
                Estimated abandoned leads / month
              </label>
              <input
                type="text"
                className="enterprise-form-input"
                value={formData.leadVolume}
                onChange={update('leadVolume')}
                placeholder="e.g. 1,500"
              />
            </div>
          </div>

          <div className="enterprise-form-row">
            <div className="enterprise-form-field">
              <label className="enterprise-form-label">Phone</label>
              <input
                type="tel"
                className="enterprise-form-input"
                value={formData.phone}
                onChange={update('phone')}
                placeholder="(214) 555-1234"
              />
              <p
                style={{
                  fontSize: '0.75rem',
                  color: '#9c9ca4',
                  lineHeight: 1.55,
                  marginTop: '0.45rem',
                }}
              >
                By providing your phone number you agree ReCapture may text you
                about your inquiry. Message and data rates may apply. Reply STOP
                to opt out, HELP for help. See our{' '}
                <a href="/terms" style={{ color: '#ff6b35' }}>
                  Terms
                </a>{' '}
                and{' '}
                <a href="/privacy" style={{ color: '#ff6b35' }}>
                  Privacy Policy
                </a>
                .
              </p>
            </div>
            <div className="enterprise-form-field">
              <label className="enterprise-form-label">Best time to talk</label>
              <input
                type="text"
                className="enterprise-form-input"
                value={formData.bestTime}
                onChange={update('bestTime')}
                placeholder="Weekday mornings CST"
              />
            </div>
          </div>

          <div className="enterprise-form-field enterprise-form-field-full">
            <label className="enterprise-form-label">
              Anything else we should know?
            </label>
            <textarea
              className="enterprise-form-textarea"
              rows={4}
              value={formData.message}
              onChange={update('message')}
              placeholder="Current tools, integration needs, timing, etc."
            />
          </div>

          {error && <div className="enterprise-form-error">{error}</div>}

          <button
            type="submit"
            className="enterprise-form-submit"
            disabled={submitting}
          >
            {submitting ? 'Sending...' : 'Submit inquiry'}
          </button>

          <p className="enterprise-form-fineprint">
            Or call our concierge line:{' '}
            <a href="tel:+18886060630">(888) 606-0630</a>
          </p>
        </form>
      </div>
    </section>
  )
}

// The feature matrix describes the four tiers above Group, so the
// mobile cards must walk the same four in the same order as the
// columns. Walking all five shifted every card by one.
const MATRIX_TIERS = TIERS.slice(1)

const isExternal = (href: string) => href.startsWith('http')

function EnterpriseLadder() {
  // Opens on Multi, because /pricing sends people here at five.
  const [i, setI] = useState(1)
  const t = TIERS[i]
  const toForm = t.href === INQUIRY

  return (
    <div className="pr el">
      <div className="pr-ask">
        <p className="pr-ask-label" id="el-ask">
          How many locations do you run?
        </p>
        <div
          className="pr-choices"
          role="radiogroup"
          aria-labelledby="el-ask"
          style={{ '--n': TIERS.length, '--i': i } as React.CSSProperties}
        >
          <span className="pr-thumb" aria-hidden="true" />
          {TIERS.map((tier, n) => (
            <button
              key={tier.key}
              type="button"
              role="radio"
              aria-checked={i === n}
              className={'pr-choice el-choice' + (i === n ? ' is-on' : '')}
              onClick={() => setI(n)}
            >
              {tier.locations.replace(' locations', '').replace(' to ', '–')}
            </button>
          ))}
        </div>
      </div>

      <div className="pr-plan" key={t.key}>
        <div className="pr-plan-head">
          <div className="pr-plan-id">
            <span className="pr-plan-name">{t.name}</span>
            <span className="pr-plan-scope">{t.locations}</span>
            {t.featured && <span className="el-tag">Most common</span>}
          </div>
        </div>

        <div className="pr-price">
          <span className="pr-price-num">{t.price}</span>
          {t.price !== 'Custom' && (
            <span className="pr-price-period">/ mo</span>
          )}
        </div>
        <p className="pr-note">
          {t.price === 'Custom'
            ? 'Scoped against your footprint, integrations and rollout timeline.'
            : 'Covers every location in this band. No per-site subscription.'}
        </p>

        <p className="pr-desc">{t.headline}</p>

        {isExternal(t.href) ? (
          <a className="pr-cta" href={t.href}>
            Start your 7-day free trial <span aria-hidden="true">&rarr;</span>
          </a>
        ) : toForm ? (
          <a className="pr-cta" href={INQUIRY}>
            Scope this deployment <span aria-hidden="true">&rarr;</span>
          </a>
        ) : (
          <Link className="pr-cta" href={t.href}>
            Start your 7-day free trial <span aria-hidden="true">&rarr;</span>
          </Link>
        )}

        {t.key === 'group' && (
          <p className="el-aside">
            Group is also on the <Link href="/pricing">main pricing page</Link>,
            where it sits alongside the single-site plan.
          </p>
        )}
      </div>

      <div className="pr-included" key={t.name + '-features'}>
        <div className="pr-included-head">
          <span className="pr-included-label">What {t.name} includes</span>
          <span className="pr-included-count">{t.bullets.length}</span>
        </div>
        <ul className="pr-feats el-feats">
          {t.bullets.map((b) => (
            <li className="pr-feat" key={b}>
              <span className="pr-feat-name">{b}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}

export default function EnterprisePage() {
  const [sites, change] = useState(30)
  const [rate, setRate] = useState(10)
  const [tier, pick] = useState(0)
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
.r5 :is(input:not([type=range]):not([type=checkbox]),select,textarea){width:100%;display:block;border:1px solid #ffffff29;border-radius:7px;background:#101013;color:white;padding:14px;min-height:50px;font:inherit;font-size:16px;color-scheme:dark;transition:border-color .3s,box-shadow .3s}
.r5 :is(input,select,textarea):focus{outline:none;border-color:#ff9359;box-shadow:0 0 0 3px #ff79281f}
.r5 textarea{resize:vertical}
.r5 label{display:block;font-size:14px;color:#dfdee3;margin-bottom:8px;font-weight:510}
.r5 :is(button[type=submit],.calc-btn){font-weight:620;color:#1e0d05;background:#ff793b;padding:17px 25px;border:0;font-size:16px;border-radius:6px;transition:background .35s}
.r5 button:disabled{cursor:default;opacity:.57}
.r5 button[type=submit]:hover:not(:disabled){background:#ffa168}
.r5 form{position:relative}
.r5 :is(.enterprise-form-row,.contact-form-row,.audit-form-row){display:grid;grid-template-columns:1fr 1fr;gap:18px}
.r5 form>div{min-width:0}
.r5 form>p{font-size:14px}
.r5 form a{color:#ff995e}
.r5 form :is(.enterprise-form-error,.contact-error,.audit-error){color:#ff9870}
@media(max-width:640px){.r5 :is(.enterprise-form-row,.contact-form-row,.audit-form-row){grid-template-columns:1fr}}

.e5-planet{width:82%!important;animation:r5-drift 5s ease-in-out infinite alternate;filter:drop-shadow(0 0 7px #ff763557)}
.e5-planet circle{animation:e5-blink 2.7s ease-in-out infinite alternate}
@keyframes e5-blink{from{opacity:.26}to{opacity:1}}
.e5-phone{display:block;margin-top:26px;font-size:clamp(26px,4vw,52px);letter-spacing:-.065em;color:#ff995f!important}
.e5-control{background:linear-gradient(135deg,#201c1b,#121213);padding:clamp(20px,4vw,48px);border:1px solid var(--line5);border-radius:19px}
.e5-control label{margin-top:26px;font-size:16px;display:flex;justify-content:space-between}
.e5-control input{margin:10px 0}
.e5-control small,.e5-tiers small{color:#bcbac0}
.ent2-quotes{display:grid;grid-template-columns:repeat(3,1fr);gap:30px;margin-top:40px}
.ent2-quote{margin:0;padding:26px 0 0;border-top:1px solid var(--line5)}
.ent2-quote p{font-size:16px;color:#e3e1de}
.ent2-quote footer{display:grid;gap:3px;color:#ffa977;font-size:14px;margin-top:22px}
.ent2-quote footer span{color:#afadb5}
.e5-row{display:flex;gap:12px;justify-content:space-between;align-items:center;padding:13px 0;border-top:1px solid var(--line5);font-size:16px}
.e5-row b{font-weight:520;color:#ffad7a}
.e5-tiers{margin-top:34px;display:grid;grid-template-columns:repeat(4,1fr);border-bottom:1px solid var(--line5)}
.e5-tiers button{background:none;border:none;min-height:52px;font-weight:590;font-size:clamp(13px,2.4vw,17px)}
.e5-breakdown{display:grid;grid-template-columns:1fr 1fr;gap:32px 6%;margin-top:36px}
.e5-breakdown h3{font-size:24px;margin-bottom:20px}
.e5-breakdown section{animation:r5-rise .55s both}
#enterprise-inquiry{scroll-margin-top:85px}
.enterprise-contact{border-top:1px solid var(--line5);padding:90px 0;background:radial-gradient(ellipse at 100% 80%,#f95a1015,transparent 60%)}
.enterprise-contact-inner{width:min(830px,89%);margin:auto}
.enterprise-form{margin-top:34px;display:grid;gap:20px}
.enterprise-form-field{min-width:0}
@media(max-width:800px){.ent2-quotes,.e5-breakdown{grid-template-columns:1fr}.e5-row{font-size:14px}.e5-row b,.e5-row small{white-space:nowrap}.e5-tiers button{padding:0 3px}.el .pr-choice{font-size:12px!important}}
`}</style>
        <section className="r5-wrap r5-hero">
          <div>
            <p className="r5-k">Multi-location</p>
            <h1>
              One view across <span>every location.</span>
            </h1>
            <p>
              See where inquiries start, which locations need attention and who
              should follow up. Compare monthly plans by location count.
            </p>
            <a className="r5-btn" href="#coverage">
              Compare coverage ↓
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
            <svg className="e5-planet" viewBox="-200 -200 400 400">
              <defs>
                <radialGradient id="e5shine" cx=".32" cy=".22" r=".76">
                  <stop stopColor="#99421b" />
                  <stop offset=".6" stopColor="#26140e" />
                  <stop offset="1" stopColor="#0b0808" />
                </radialGradient>
              </defs>
              <circle
                r="169"
                fill="url(#e5shine)"
                style={{ animation: 'none' }}
              />
              <g
                transform="rotate(-22)"
                stroke="#ff9051"
                strokeWidth=".8"
                fill="none"
              >
                {Array.from({ length: 19 }, (_, k) => (
                  <g key={k} opacity=".5">
                    <ellipse rx={9 + k * 8.9} ry="169" />
                    <ellipse
                      rx={Math.sqrt(169 ** 2 - ((k - 9) * 17) ** 2)}
                      ry="9"
                      cy={(k - 9) * 17}
                    />
                  </g>
                ))}
                {Array.from({ length: 28 }, (_, k) => (
                  <circle
                    key={k}
                    cx={Math.cos(k * 8) * 138}
                    cy={Math.sin(k * 8) * 110}
                    r={k % 4 ? 2 : 4}
                    fill="#ffcd92"
                    style={{ animationDelay: k * -0.45 + 's' }}
                  />
                ))}
              </g>
              <ellipse
                rx="199"
                ry="46"
                transform="rotate(-22)"
                fill="none"
                stroke="#ffbb81"
                strokeWidth="2"
                pathLength="100"
                strokeDasharray="8 2 49 41"
                style={{ animation: 'r5-fly 7s linear infinite' }}
              />
            </svg>
          </div>
        </section>
        <section className="r5-wrap r5-config" id="coverage">
          <EnterpriseLadder />
        </section>
        <section className="r5-part">
          <div className="r5-wrap r5-sides">
            <div>
              <p className="r5-k">An example at scale</p>
              <h2>
                What adds up <span>across your sites?</span>
              </h2>
              <p>
                Assume each location sees 60 unfinished inquiries a month.
                Adjust the share you recover to see the annual volume. Your
                close rate determines how many become paying clients.
              </p>
            </div>
            <div className="e5-control">
              <small>Recovered inquiries per year · illustration</small>
              <strong className="r5-big">
                {Math.round((sites * 720 * rate) / 100).toLocaleString('en-US')}
              </strong>
              <label htmlFor="e5-sites">
                Locations <b>{sites}</b>
              </label>
              <input
                id="e5-sites"
                className="r5-range"
                type="range"
                min="2"
                max="150"
                value={sites}
                onChange={(e) => change(Number(e.target.value))}
              />
              <label htmlFor="e5-rate">
                Recovery rate <b>{rate}%</b>
              </label>
              <input
                id="e5-rate"
                className="r5-range"
                type="range"
                min="0"
                max="100"
                value={rate}
                onChange={(e) => setRate(Number(e.target.value))}
              />
              <small>
                At $4,000 per case, gross potential if every recovered lead
                converted would be $
                {Math.round(((sites * 720 * rate) / 100) * 4000).toLocaleString(
                  'en-US',
                )}
                . Actual revenue varies.
              </small>
            </div>
          </div>
        </section>
        <section className="r5-part r5-wrap">
          <p className="r5-k">Enterprise features</p>
          <h2>What each tier includes.</h2>
          <div className="e5-tiers">
            {MATRIX_TIERS.map((t, k) => (
              <button
                key={t.key}
                onClick={() => pick(k)}
                aria-pressed={tier === k}
              >
                {t.name}
              </button>
            ))}
          </div>
          <div className="e5-breakdown">
            {FEATURE_GROUPS.map((group) => (
              <section key={group.name}>
                <h3>{group.name}</h3>
                {group.features.map((f) => (
                  <div className="e5-row" key={f.feature}>
                    <span>{f.feature}</span>
                    {f.tiers[tier] ? (
                      <b>✓ Included</b>
                    ) : (
                      <small>Unavailable</small>
                    )}
                  </div>
                ))}
              </section>
            ))}
          </div>
        </section>
        <section className="r5-part r5-wrap">
          <p className="r5-k">Customer stories</p>
          <h2>In their words.</h2>
          <div className="ent2-quotes">
            <blockquote className="ent2-quote">
              <p>
                As a healthcare practice, every qualified lead matters.
                ReCapture showed us exactly who was falling through the cracks
                on our intake forms. The dashboard is clean, the data is
                actionable, and the setup took less than two minutes.
              </p>
              <footer>
                <strong>David M.</strong>
                <span>ESD Health</span>
              </footer>
            </blockquote>
            <blockquote className="ent2-quote">
              <p>
                We were leaving real money on the table every month, high-intent
                prospects starting forms and disappearing before submitting.
                ReCapture gave us visibility we never had, and the recovery
                emails started landing leads back in our pipeline within the
                first week. The ROI math was obvious by week two.
              </p>
              <footer>
                <strong>Sarah K.</strong>
                <span>Practice Director, DFW</span>
              </footer>
            </blockquote>
            <blockquote className="ent2-quote">
              <p>
                We run lead gen across multiple verticals and the drop-off
                between form views and submissions was always a black box.
                ReCapture opened that box. Now we see every lead that touches a
                form, and the ROI data makes reporting to stakeholders
                effortless.
              </p>
              <footer>
                <strong>Michael T.</strong>
                <span>3Con Partners</span>
              </footer>
            </blockquote>
          </div>
        </section>
        <section className="r5-part r5-wrap r5-sides">
          <h2>
            Talk through <span>your rollout.</span>
          </h2>
          <div>
            <p>
              Call Marissa, our AI concierge, for a proposal by text. Have your
              location count, integrations and timeline handy.
            </p>
            <a className="e5-phone" href="tel:+18886060630">
              (888) 606-0630
            </a>
          </div>
        </section>
        <div id="enterprise-inquiry">
          <EnterpriseInquirySection />
        </div>
      </main>
      <Footer />
    </>
  )
}
