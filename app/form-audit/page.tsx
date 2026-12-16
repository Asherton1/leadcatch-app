'use client'

import { useState } from 'react'
import BlogNav from '../components/BlogNav'
import '../blog/blog.css'
import '../landing.css'
import Footer from '../components/Footer'

export default function FormAuditPage() {
  const [tab, pick] = useState(0)
  const [name, setName] = useState('')
  const [url, setUrl] = useState('')
  const [email, setEmail] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async () => {
    if (!url || !email) {
      setError('Please enter both your website URL and email.')
      return
    }
    setSubmitting(true)
    setError('')
    try {
      const res = await fetch('/api/form-audit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url, email, name }),
      })
      if (!res.ok) {
        throw new Error('Audit request failed')
      }
      setSubmitted(true)
    } catch {
      setError(
        'Something went wrong. Try again or email hello@userecapture.com.',
      )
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

.a5-scan{position:relative;width:61%;padding:6cqw;border:1px solid #ffffff4a;border-radius:5cqw;box-shadow:inset 0 2px #ffffff35,0 6px #565152,0 8px #161617,0 10px #8e6d5d,0 23px 53px #000a;background:linear-gradient(135deg,#353335,#111113 76%);transform:rotateY(-22deg) rotateX(10deg) rotateZ(8deg);animation:r5-drift 4s infinite alternate ease-in-out}
.a5-scan strong{color:#ff9656;font-size:4cqw;letter-spacing:-.04em}
.a5-scan>i{display:block;height:7cqw;margin-top:2.8cqw;border-radius:1.4cqw;border:1px solid #ffffff22;background:#0c0c0e}
.a5-scan>i:after{content:'';display:block;width:55%;height:1cqw;background:#e8ded475;margin:2.8cqw}
.a5-scan>i:nth-child(3):after{width:78%}
.a5-scan:after{content:'';position:absolute;inset:0 -7% auto;height:3px;background:linear-gradient(90deg,transparent,#ff8437 10%,#fff8df,#ff8437 90%,transparent);box-shadow:0 0 25px 5px #ff621899;animation:a5-read 3s ease-in-out alternate infinite}
@keyframes a5-read{from{top:10%}to{top:92%}}
.a5-scan b{display:block;height:5cqw;background:linear-gradient(90deg,#fa6a2b,#ffad68);margin-top:4cqw;border-radius:.8cqw}
.a5-list{counter-reset:step}
.a5-list div{padding:16px 0;display:flex;gap:14px;border-top:1px solid var(--line5);align-items:center;font-size:17px}
.a5-list div:before{counter-increment:step;content:'0' counter(step);font-size:12px;color:#ff9958}
.a5-tabs{display:flex;gap:5px;border-bottom:1px solid var(--line5);margin:30px 0}
.a5-tabs button{flex:1;min-height:48px;background:none;border:none;font-weight:520;font-size:15px}
.a5-page{min-height:220px;animation:r5-rise .55s both}
.a5-page p{font-size:16px}
.a5-data{display:flex;align-items:center;justify-content:space-between;gap:12px;border-bottom:1px solid var(--line5);padding:13px 0}
.a5-data b{color:#ffb37c}
.a5-grade{display:grid;place-items:center;position:relative;margin:0 auto 20px;width:136px;aspect-ratio:1;border-radius:50%;background:conic-gradient(#ff823f 55%,#ffffff14 55%);font-size:55px;font-weight:620}
.a5-grade:before{position:absolute;content:'';inset:6px;background:#151517;border-radius:50%}.a5-grade span{position:relative}
.a5-foot{margin-top:23px!important;font-size:14px!important}
.r5 .audit-success{overflow-wrap:anywhere}
@media(max-width:550px){.a5-data,.a5-tabs button{font-size:13px}.a5-page{min-height:245px}}
`}</style>
        <section className="r5-wrap r5-hero">
          <div>
            <p className="r5-k">Free form audit</p>
            <h1>
              Where do people <span>give up?</span>
            </h1>
            <p>
              Get a report on your form’s fields, mobile experience and
              tracking. See what could cost you inquiries and which fixes to
              make first.
            </p>
            <a className="r5-btn" href="#request">
              Check my form ↓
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
            <div className="a5-scan">
              <strong>+　 Form audit</strong>
              <i />
              <i />
              <i />
              <i />
              <b />
            </div>
          </div>
        </section>
        <section id="request" className="r5-part r5-wrap r5-pair">
          <div>
            <p className="r5-k">Your website</p>
            <h2>
              Which form should <span>we look at?</span>
            </h2>
            <p>
              Paste the public page where a visitor would start an inquiry.
              We’ll email the report to you.
            </p>
          </div>
          <div className="r5-paper">
            {submitted ? (
              <div className="audit-success">
                <svg
                  className="audit-success-icon"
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
                <h2 className="audit-success-headline">Audit requested.</h2>
                <p className="audit-success-body">
                  Look for the report on <strong>{url}</strong> in your email.
                  It usually lands in your inbox within a few minutes.
                </p>
              </div>
            ) : (
              <div className="audit-form-block">
                <div className="audit-form-inputs">
                  <div className="audit-form-field">
                    <label className="audit-form-label" htmlFor="audit-name">
                      Your Name
                    </label>
                    <input
                      className="audit-form-input"
                      id="audit-name"
                      type="text"
                      placeholder="First name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                    />
                  </div>
                  <div className="audit-form-field">
                    <label className="audit-form-label" htmlFor="audit-url">
                      Website URL
                    </label>
                    <input
                      className="audit-form-input"
                      id="audit-url"
                      type="url"
                      placeholder="https://yourwebsite.com"
                      value={url}
                      onChange={(e) => setUrl(e.target.value)}
                    />
                  </div>
                  <div className="audit-form-field">
                    <label className="audit-form-label" htmlFor="audit-email">
                      Email
                    </label>
                    <input
                      className="audit-form-input"
                      id="audit-email"
                      type="email"
                      placeholder="you@yourcompany.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                    />
                  </div>
                  {error && <p className="audit-form-error">{error}</p>}
                  <button
                    onClick={handleSubmit}
                    disabled={submitting}
                    className="audit-form-submit"
                  >
                    {submitting ? 'Starting audit...' : 'Run my audit'}
                  </button>
                </div>
                <p className="audit-form-footnote">
                  Usually delivered within minutes. No spam. One-click
                  unsubscribe.
                </p>
              </div>
            )}
          </div>
        </section>
        <section className="r5-part">
          <div className="r5-wrap r5-pair">
            <div className="r5-paper">
              <p className="r5-k">Sample report · examplemedspa.com</p>
              <div className="a5-tabs">
                {['Score', 'Value', 'Findings'].map((label, k) => (
                  <button
                    key={label}
                    aria-pressed={k === tab}
                    onClick={() => pick(k)}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <div className="a5-page" key={tab}>
                {tab === 0 ? (
                  <div style={{ textAlign: 'center' }}>
                    <div className="a5-grade">
                      <span>D</span>
                    </div>
                    <h3>55 out of 100</h3>
                    <p>
                      Eight fields and a mobile layout issue make this form
                      harder to finish.
                    </p>
                  </div>
                ) : tab === 1 ? (
                  <>
                    {[
                      ['Estimated abandonment', '72%'],
                      ['Unfinished per month', '54'],
                      ['Monthly potential', '$151,200'],
                      ['Annual potential', '$1,814,400'],
                    ].map(([n, v]) => (
                      <div className="a5-data" key={n}>
                        <span>{n}</span>
                        <b>{v}</b>
                      </div>
                    ))}
                    <p className="a5-foot">
                      Example at $2,800 per client, before applying a close
                      rate.
                    </p>
                  </>
                ) : (
                  <>
                    {[
                      'Move nonessential questions out of the first eight fields.',
                      'Set the mobile viewport so the form fits smaller screens.',
                      'Check tracking. The scan found neither Google Analytics nor Tag Manager.',
                    ].map((v, i) => (
                      <div key={v} className="a5-data">
                        <b>0{i + 1}</b>
                        <span>{v}</span>
                      </div>
                    ))}
                  </>
                )}
              </div>
            </div>
            <div>
              <p className="r5-k">Inside the report</p>
              <h2>
                Six checks.
                <br />
                <span>One action plan.</span>
              </h2>
              <p>
                Explore the sample, then use your own report to prioritize
                repairs.
              </p>
              <div className="a5-list" style={{ marginTop: 28 }}>
                {[
                  'Industry identification',
                  'Form health grade',
                  'Estimated revenue at risk',
                  'Tracking coverage',
                  'Industry benchmarks',
                  'Prioritized recommendations',
                ].map((v) => (
                  <div key={v}>{v}</div>
                ))}
              </div>
            </div>
          </div>
        </section>
        <section className="r5-final">
          <p className="r5-k">Asherton Chraibi · Founder</p>
          <h2>
            The same audit I’d send
            <br />
            <span>to a paying client.</span>
          </h2>
          <a href="#request" className="r5-btn">
            Run my free audit ↑
          </a>
        </section>
      </main>
      <Footer />
    </>
  )
}
