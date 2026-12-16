'use client'

import { useState } from 'react'
import BlogNav from '../components/BlogNav'
import '../blog/blog.css'
import '../landing.css'
import Footer from '../components/Footer'

const INQUIRY_TYPES = [
  {
    value: 'sales',
    label: 'Sales inquiry',
    desc: 'Pricing, fit, and your lead flow',
    icon: 'M3 17l6-6 4 4 7-7M14 8h7v7',
    placeholder:
      'Tell us about your business and what you are hoping ReCapture can help with. Industry, locations, current lead flow: whatever is useful.',
  },
  {
    value: 'demo',
    label: 'Demo request',
    desc: 'See it running on a real form',
    icon: 'M8 5v14l11-7z',
    placeholder:
      'What does your current form flow look like? Any specific scenarios you want to see ReCapture handle?',
  },
  {
    value: 'partnership',
    label: 'Partnership',
    desc: 'Agencies, integrations, co-marketing',
    icon: 'M9 12a3 3 0 100-6 3 3 0 000 6zM15 18a3 3 0 100-6 3 3 0 000 6zM11 10l2 4',
    placeholder:
      'What kind of partnership are you imagining? Agency, integration, co-marketing: give us the picture.',
  },
  {
    value: 'support',
    label: 'Support',
    desc: 'Something broken or behaving oddly',
    icon: 'M12 22a10 10 0 100-20 10 10 0 000 20zM12 17v.01M12 14a2 2 0 011-1.7 2.5 2.5 0 10-3-3.9',
    placeholder:
      'What is the issue? Include error messages, screenshots, or anything else that helps us dig in fast.',
  },
  {
    value: 'other',
    label: 'Other',
    desc: 'Anything that does not fit above',
    icon: 'M5 12h.01M12 12h.01M19 12h.01',
    placeholder: 'What is on your mind?',
  },
]

export default function ContactPage() {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [company, setCompany] = useState('')
  const [phone, setPhone] = useState('')
  const [inquiryType, setInquiryType] = useState('sales')
  const [message, setMessage] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const [submittedName, setSubmittedName] = useState('')
  const [submittedEmail, setSubmittedEmail] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  const currentType =
    INQUIRY_TYPES.find((t) => t.value === inquiryType) || INQUIRY_TYPES[0]

  const handleSubmit = async () => {
    // Browser autofill writes directly to the DOM without firing React's
    // onChange, so controlled state can be stale. Pull live values from
    // the DOM with state as fallback.
    const getDomValue = (id: string, fallback: string): string => {
      if (typeof document === 'undefined') return fallback
      const el = document.getElementById(id) as
        HTMLInputElement | HTMLTextAreaElement | null
      return (el?.value || fallback).trim()
    }

    const nameVal = getDomValue('contact-name', name)
    const emailVal = getDomValue('contact-email', email)
    const companyVal = getDomValue('contact-company', company)
    const phoneVal = getDomValue('contact-phone', phone)
    const messageVal = getDomValue('contact-message', message)

    // Sync React state so the form visually reflects what was submitted
    if (nameVal !== name) setName(nameVal)
    if (emailVal !== email) setEmail(emailVal)
    if (companyVal !== company) setCompany(companyVal)
    if (phoneVal !== phone) setPhone(phoneVal)
    if (messageVal !== message) setMessage(messageVal)

    if (!nameVal || !emailVal || !messageVal) {
      setError('Name, email, and message are required.')
      return
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailVal)) {
      setError('Please enter a valid email address.')
      return
    }
    if (messageVal.length < 10) {
      setError('Please add a bit more detail to your message.')
      return
    }
    setSubmitting(true)
    setError('')
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: nameVal,
          email: emailVal,
          company: companyVal,
          phone: phoneVal,
          inquiryType,
          message: messageVal,
        }),
      })
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        throw new Error(data.error || 'Submission failed')
      }
      setSubmittedName(nameVal)
      setSubmittedEmail(emailVal)
      setSubmitted(true)
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'Something went wrong'
      setError(msg + '. Try again or email hello@userecapture.com.')
    } finally {
      setSubmitting(false)
    }
  }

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
.r5 .audit-form-inputs{display:grid;gap:19px}
.r5 .audit-form-block{margin:0;max-width:none;padding:0;background:transparent;border:0;box-shadow:none}
.r5 .audit-form-field{min-width:0;display:block;text-align:left}
.r5 .audit-form-label{text-transform:none;font-size:14px;letter-spacing:0;line-height:1.4}
.r5 .audit-form-submit{display:block;background:#ff7738;border-radius:6px;border:0;color:#1c0c04;font-weight:610;padding:17px 25px;transition:background .35s;width:100%;text-align:center}
.r5 .audit-form-submit:hover{background:#ffa168}
.r5 .audit-form-error{font-size:14px;color:#ff996b}
.r5 .audit-form-footnote{color:#bdbbc5;font-size:13px;margin-top:15px}
.r5 .r5-paper{border-radius:20px;padding:clamp(22px,4vw,50px);border:1px solid var(--line5);background:linear-gradient(145deg,#201f21,#101012);box-shadow:inset 0 1px #fff1}
.r5-pair{display:grid;grid-template-columns:1fr 1fr;gap:7%;align-items:center}
.r5-pair>*{min-width:0}
@media(max-width:800px){.r5-pair{grid-template-columns:1fr;gap:30px}}

.t5-wave{width:94%;height:76%;display:flex;gap:1.2%;align-items:center;justify-content:center;transform:rotateY(-13deg) rotateZ(-9deg);animation:r5-drift 4.3s ease-in-out infinite alternate}
.t5-wave i{flex:1;background:linear-gradient(100deg,#ffca87,#ff702e 43%,#ad320a 78%,#ffad6a);border-radius:1cqw;box-shadow:inset 0 1px 1px #fff8,1px 4px #7a2708,0 0 18px #ff732c59;animation:t5-talk 2.1s ease-in-out infinite}
@keyframes t5-talk{0%,100%{scale:1 .36}24%{scale:1 .83}44%{scale:1 .54}68%{scale:1 .98}83%{scale:1 .63}}
.t5-reach{display:grid;grid-template-columns:1fr 1fr;gap:6%;padding:39px 0;border-top:1px solid var(--line5)}
.t5-reach-cell{display:grid;gap:8px}
.t5-reach-key,.r5 .t5-section-label{font-weight:600;letter-spacing:.11em;text-transform:uppercase;font-size:12px;color:#ff9e67}
.t5-reach-value{font-size:clamp(24px,3.15vw,42px);font-weight:590;letter-spacing:-.05em;transition:color .35s}
.t5-reach-value:hover{color:#ff995e}
.t5-reach-meta{color:#bdbdc3;font-size:15px}
.t5-flex{display:grid;grid-template-columns:34% 1fr;gap:7%;align-items:start}
.t5-intent-grid{display:grid;gap:4px;margin-top:24px}
.t5-intent-card{display:grid;grid-template-columns:29px 1fr;align-items:center;text-align:left;gap:4px 8px;background:none;border:none;padding:18px;color:#eae9ed!important}
.t5-intent-card.is-on,.t5-intent-icon{color:#ffa871!important}
.t5-intent-name{font-size:19px;letter-spacing:-.025em;font-weight:570}
.t5-intent-desc{grid-column:2;color:#bdbdc4;font-size:14px}
.t5-form-wrap .t5-section-label{margin-bottom:24px}
.t5-form-wrap .audit-form-inputs{grid-template-columns:1fr 1fr}
.t5-form-wrap .audit-form-inputs>:nth-child(n+5){grid-column:1/-1}
.r5 .t5-consent{font-size:13px;line-height:1.6}
.t5-consent a,.t5-success-action{color:#ff9c62!important}
.t5-success{overflow-wrap:anywhere}.t5-success h2{margin:20px 0}.t5-success-actions{display:grid;gap:14px;margin-top:24px}
.t5-success-label{margin-top:18px!important}
@media(max-width:800px){.t5-flex,.t5-reach{grid-template-columns:1fr;gap:28px}.t5-intent-grid{grid-template-columns:1fr 1fr}.t5-intent-card{padding:11px 8px;grid-template-columns:20px 1fr}.t5-intent-desc{display:none}.t5-intent-name{font-size:14px}.t5-form-wrap .audit-form-inputs{grid-template-columns:1fr}.t5-intent-icon{width:17px}}
`}</style>
        <section className="r5-wrap r5-hero">
          <div>
            <p className="r5-k">Contact</p>
            <h1>
              Let’s talk about <span>your forms.</span>
            </h1>
            <p>
              Need help with a setup, a plan or a missing inquiry? Send a
              message directly to the people who work on ReCapture.
            </p>
            <a className="r5-btn" href="#write">
              Write to us ↓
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
            <div className="t5-wave">
              {Array.from({ length: 31 }, (_, k) => (
                <i
                  key={k}
                  style={{
                    height:
                      10 +
                      Math.sin((k * Math.PI) / 30) *
                        (38 + Math.cos(k * 0.78) * 36) +
                      '%',
                    animationDelay: -k * 0.135 + 's',
                  }}
                />
              ))}
            </div>
          </div>
        </section>
        <section className="r5-wrap t5-reach">
          <div className="t5-reach-cell">
            <span className="t5-reach-key">Call</span>
            <a href="tel:+18886060630" className="t5-reach-value">
              (888) 606-0630
            </a>
            <div className="t5-reach-meta">
              <span className="t5-availability-dot" />
              <span>Marissa, our AI concierge, answers this line</span>
            </div>
          </div>
          <div className="t5-reach-cell">
            <span className="t5-reach-key">Email</span>
            <a href="mailto:hello@userecapture.com" className="t5-reach-value">
              hello@userecapture.com
            </a>
            <div className="t5-reach-meta">
              <span>Reply within 24 hours</span>
            </div>
          </div>
        </section>

        <section id="write" className="r5-wrap r5-part t5-flex">
          {!submitted && (
            <section className="t5-intent">
              <p className="t5-section-label">What can we help with?</p>
              <div
                className="t5-intent-grid"
                role="group"
                aria-label="What can we help with?"
              >
                {INQUIRY_TYPES.map((t) => (
                  <button
                    key={t.value}
                    type="button"
                    className={`t5-intent-card${inquiryType === t.value ? ' is-on' : ''}`}
                    aria-pressed={inquiryType === t.value}
                    onClick={() => setInquiryType(t.value)}
                  >
                    <svg
                      className="t5-intent-icon"
                      width="20"
                      height="20"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.6"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d={t.icon} />
                    </svg>
                    <span className="t5-intent-name">{t.label}</span>
                    <span className="t5-intent-desc">{t.desc}</span>
                  </button>
                ))}
              </div>
            </section>
          )}

          {/* MAIN: the form, on its own */}
          <section
            className="t5-main r5-paper"
            style={submitted ? { gridColumn: '1/-1' } : undefined}
          >
            <div className="t5-form-wrap">
              <p
                key={inquiryType}
                style={{ animation: 'r5-rise .5s both' }}
                className="t5-section-label"
              >
                {submitted ? 'Send a message' : currentType.label}
              </p>

              {submitted ? (
                <div className="t5-success">
                  <svg
                    className="t5-success-icon"
                    width="48"
                    height="48"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="#ff6b35"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M20 6L9 17l-5-5" />
                  </svg>
                  <h2 className="t5-success-headline">Message received.</h2>
                  <p className="t5-success-body">
                    Thanks <strong>{submittedName}</strong>, we got it.
                  </p>
                  <p className="t5-success-body t5-success-body-secondary">
                    Confirmation email on its way to{' '}
                    <strong>{submittedEmail}</strong>. We&rsquo;ll review your
                    inquiry today and respond within 24 hours: from a real
                    human, not an SDR.
                  </p>

                  <div className="t5-success-divider" />

                  <p className="t5-success-label">While you wait</p>
                  <div className="t5-success-actions">
                    <a href="/demo" className="t5-success-action">
                      <span className="t5-success-action-arrow">&rarr;</span>
                      <span>See ReCapture in action</span>
                    </a>
                    <a href="/blog" className="t5-success-action">
                      <span className="t5-success-action-arrow">&rarr;</span>
                      <span>Browse the blog</span>
                    </a>
                    <a href="/form-audit" className="t5-success-action">
                      <span className="t5-success-action-arrow">&rarr;</span>
                      <span>Run a free form audit on your site</span>
                    </a>
                  </div>
                </div>
              ) : (
                <div className="audit-form-block">
                  <div className="audit-form-inputs">
                    <div className="audit-form-field">
                      <label
                        className="audit-form-label"
                        htmlFor="contact-name"
                      >
                        Name *
                      </label>
                      <input
                        id="contact-name"
                        type="text"
                        className="audit-form-input"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Your full name"
                        disabled={submitting}
                        autoComplete="name"
                      />
                    </div>

                    <div className="audit-form-field">
                      <label
                        className="audit-form-label"
                        htmlFor="contact-email"
                      >
                        Email *
                      </label>
                      <input
                        id="contact-email"
                        type="email"
                        className="audit-form-input"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@company.com"
                        disabled={submitting}
                        autoComplete="email"
                      />
                    </div>

                    <div className="audit-form-field">
                      <label
                        className="audit-form-label"
                        htmlFor="contact-company"
                      >
                        Company
                      </label>
                      <input
                        id="contact-company"
                        type="text"
                        className="audit-form-input"
                        value={company}
                        onChange={(e) => setCompany(e.target.value)}
                        placeholder="Optional"
                        disabled={submitting}
                        autoComplete="organization"
                      />
                    </div>

                    <div className="audit-form-field">
                      <label
                        className="audit-form-label"
                        htmlFor="contact-phone"
                      >
                        Phone
                      </label>
                      <input
                        id="contact-phone"
                        type="tel"
                        className="audit-form-input"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="Optional"
                        disabled={submitting}
                        autoComplete="tel"
                      />
                    </div>

                    <div className="audit-form-field">
                      <label
                        className="audit-form-label"
                        htmlFor="contact-message"
                      >
                        Message *
                      </label>
                      <textarea
                        id="contact-message"
                        className="audit-form-input"
                        rows={5}
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                        placeholder={currentType.placeholder}
                        disabled={submitting}
                      />
                    </div>

                    <p className="t5-consent">
                      By giving your phone number you agree ReCapture may text
                      you about your inquiry. Message and data rates may apply.
                      Reply STOP to opt out, HELP for help. See our{' '}
                      <a href="/terms">Terms</a> and{' '}
                      <a href="/privacy">Privacy Policy</a>.
                    </p>

                    {error && <div className="audit-form-error">{error}</div>}

                    <button
                      type="button"
                      className="audit-form-submit"
                      onClick={handleSubmit}
                      disabled={submitting}
                    >
                      {submitting ? 'Sending...' : 'Send message'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </section>
        </section>
        <section className="r5-final">
          <p className="r5-k">Harwood District · Dallas, Texas</p>
          <h2>
            A real person reads
            <br />
            <span>every message.</span>
          </h2>
          <p>
            We aim to reply within 24 hours. Weekends can take a little longer.
          </p>
          <a href="mailto:hello@userecapture.com" className="r5-btn">
            hello@userecapture.com →
          </a>
        </section>
      </main>
      <Footer />
    </>
  )
}
