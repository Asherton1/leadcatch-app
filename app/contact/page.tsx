'use client'

import { useEffect, useState } from 'react'
import BlogNav from '../components/BlogNav'
import '../blog/blog.css'
import '../landing.css'
import Footer from '../components/Footer'

const INQUIRY_TYPES = [
  {
    value: 'sales',
    placeholder: 'Which forms do you use and what would you like to recover?',
  },
  {
    value: 'demo',
    placeholder: 'Tell us which form or workflow to walk through.',
  },
  {
    value: 'partnership',
    placeholder: 'Describe your agency or integration idea.',
  },
  {
    value: 'support',
    placeholder: 'Include the page URL and what you expected to happen.',
  },
  {
    value: 'other',
    placeholder: 'How can we help?',
  },
]

function LocalTime() {
  const [time, setTime] = useState('')
  useEffect(() => {
    const clock = new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/Chicago',
      hour: 'numeric',
      minute: '2-digit',
    })
    function update() {
      setTime(clock.format(new Date()))
    }
    update()
    const timer = setInterval(update, 10000)
    return () => clearInterval(timer)
  }, [])
  return <span>{time} CT</span>
}
function Dallas() {
  const times = (n: number) => Array.from({ length: n }, (_, i) => i)
  const buildings = [
    [28, 237, 46, 22],
    [83, 210, 41, 21],
    [136, 268, 32, 20],
    [195, 206, 48, 18],
    [243, 152, 46, 23],
    [288, 112, 48, 24],
    [363, 55, 56, 28],
    [420, 182, 51, 19],
    [475, 128, 48, 23],
    [534, 175, 39, 15],
    [610, 205, 51, 23],
    [682, 230, 62, 26],
  ]
  function tower(x: number, y: number, w: number, d: number, i: number) {
    const h = 342 - y,
      crown = i === 6
    return (
      <g key={x} transform={'translate(' + x + ' ' + y + ')'}>
        <path
          d={`M${-w} 8L0 0L${d} 6L${d - w} 14Z`}
          transform={`translate(0 8) scale(1 -1)`}
          fill="url(#df-roof)"
          stroke="#ffaf7877"
          strokeWidth=".8"
        />
        <g transform={'matrix(1 ' + -8 / w + ' 0 1 0 8)'}>
          <rect x={-w} y="-8" width={w} height={h} fill="url(#df-face)" />
          <rect
            x={-w}
            y="-8"
            width={w}
            height={h}
            fill={i % 2 ? 'url(#df-glass)' : 'url(#df-grid)'}
          />
          <path
            d={`M${-w} ${h - 12}V-8H0V${h - 12}`}
            fill="none"
            stroke={crown ? '#ffb475' : '#ffd6a555'}
            strokeWidth={crown ? 2 : 0.8}
          />
          {crown && (
            <path
              d={'M-51 249V-3H-5V249'}
              fill="none"
              stroke="#ff6c2c"
              strokeWidth="1.5"
            />
          )}
        </g>
        <g transform={'skewY(' + (Math.atan(6 / d) * 180) / Math.PI + ')'}>
          <rect width={d} height={h} fill="#100f18" />
          <rect width={d} height={h} fill="url(#df-grid)" opacity=".42" />
          <path
            d={`M0 0H${d}V${h}`}
            fill="none"
            stroke={crown ? '#ff8d48' : '#b4907777'}
            strokeWidth={crown ? 2 : 0.8}
          />
        </g>
        {crown && (
          <g>
            <path
              d="M-47 6V-10L-6 -16L18 -12V4L-6 -1Z"
              fill="#2b2021"
              stroke="#ff9354"
              strokeWidth="2"
            />
            <path d="M-6 -16V0M7 -14V2M-37 -11V4" stroke="#ffa463" />
            <circle
              className="df-spark"
              cx="-6"
              cy="-17"
              r="2.6"
              fill="#fff3cd"
            />
          </g>
        )}
      </g>
    )
  }
  return (
    <figure className="dfw">
      <style>{`
.dfw{position:relative;margin:20px -4% 0;isolation:isolate;mask-image:linear-gradient(90deg,transparent,#000 8% 92%,transparent);perspective:950px}
.dfw svg{display:block;width:100%;mask-image:linear-gradient(transparent,#000 12% 87%,transparent);transition:transform 1.2s cubic-bezier(.2,.8,.25,1)}
.dfw:hover svg{transform:rotateY(-5deg) rotateX(3deg) scale(1.045)}
.dfw .df-far{animation:df-pan 19s ease-in-out infinite alternate}
.dfw .df-near{animation:df-pan 14s ease-in-out infinite alternate-reverse}
.df-spark{animation:df-pulse 2.8s ease-in-out infinite alternate;filter:drop-shadow(0 0 4px #ff6622)}
.df-drive{stroke-dasharray:5 95;animation:df-run 4.5s linear infinite;filter:drop-shadow(0 0 3px #ff8233)}
.df-flight{animation:df-flight 24s linear infinite}
@keyframes df-run{to{stroke-dashoffset:-100}}
@keyframes df-pulse{to{opacity:.22}}
@keyframes df-pan{from{transform:translateX(-7px)}to{transform:translateX(7px)}}
@keyframes df-flight{from{transform:translate(-70px,155px)}to{transform:translate(810px,12px)}}
@media(prefers-reduced-motion:reduce){.dfw *{animation:none!important;transition:none!important;transform:none!important}}
`}</style>
      <svg
        viewBox="0 0 740 430"
        role="img"
        aria-label="Dallas at dusk with Reunion Tower, downtown glass towers and the Margaret Hunt Hill Bridge"
      >
        <defs>
          <radialGradient id="df-sky" cx=".41" cy=".72" r=".69">
            <stop stopColor="#ff984a" />
            <stop offset=".38" stopColor="#a23e1a" />
            <stop offset=".74" stopColor="#31202a" />
            <stop offset="1" stopColor="#101014" />
          </radialGradient>
          <linearGradient id="df-roof">
            <stop stopColor="#ffc48a" />
            <stop offset="1" stopColor="#513734" />
          </linearGradient>
          <linearGradient id="df-face" x2="1" y2=".25">
            <stop stopColor="#a95733" />
            <stop offset=".11" stopColor="#4e3230" />
            <stop offset=".7" stopColor="#241e27" />
            <stop offset="1" stopColor="#443035" />
          </linearGradient>
          <linearGradient id="df-rail" x2=".9" y2=".1">
            <stop stopColor="#fc8850" />
            <stop offset=".28" stopColor="#fff3cc" />
            <stop offset=".63" stopColor="#b25d37" />
            <stop offset="1" stopColor="#44251e" />
          </linearGradient>
          <linearGradient id="df-haze" x2="0" y2="1">
            <stop stopColor="#120f15" stopOpacity="0" />
            <stop offset=".66" stopColor="#110f14" />
            <stop offset="1" stopColor="#0b0a0d" />
          </linearGradient>
          <radialGradient id="df-ball" cx=".28" cy=".24" r=".74">
            <stop stopColor="#ffcc88" />
            <stop offset=".26" stopColor="#a7461f" />
            <stop offset=".63" stopColor="#412127" />
            <stop offset="1" stopColor="#171320" />
          </radialGradient>
          <pattern
            id="df-grid"
            width="24"
            height="42"
            patternUnits="userSpaceOnUse"
          >
            {times(28).map((n) => (
              <rect
                key={n}
                x={(n % 4) * 6}
                y={Math.floor(n / 4) * 6}
                width="3.6"
                height="3"
                fill={
                  n % 7 === 1 ? '#ffbc72' : n % 5 === 4 ? '#ffe5c2' : '#0c0c15'
                }
                opacity={n % 5 === 4 ? 0.85 : 0.62}
              />
            ))}
          </pattern>
          <pattern
            id="df-glass"
            width="35"
            height="32"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M0 0H35M0 8H35M0 16H35M0 24H35"
              stroke="#100e17"
              strokeWidth="3"
            />
            <path
              d="M0 8H12M20 24H32M12 16H18"
              stroke="#ffa35d"
              strokeWidth="1.6"
            />
          </pattern>
          <path
            id="df-road"
            d="M-40 361C186 320 424 339 775 363"
            pathLength="100"
          />
        </defs>
        <rect width="740" height="430" fill="url(#df-sky)" />
        {times(55).map((i) => (
          <circle
            key={i}
            cx={(i * 131) % 740}
            cy={(i * i * 17) % 182}
            r={i % 4 === 1 ? 1 : 0.6}
            opacity=".55"
            fill="#ffdebc"
          />
        ))}
        <g className="df-flight">
          <path d="M-56 9L0 0" stroke="#ffb889" strokeOpacity=".35" />
          <circle className="df-spark" r="2" fill="white" />
        </g>
        <g className="df-far">
          {times(35).map((n) => (
            <rect
              key={n}
              x={24 * n - 20}
              y={194 + ((n * n * 27) % 86)}
              width="32"
              height="140"
              fill="#391e24"
              opacity=".65"
            />
          ))}
        </g>
        {buildings.map(([x, y, w, d], i) => tower(x, y, w, d, i))}
        <path
          d="M530 304V152L563 80L592 154V303Z"
          fill="url(#df-face)"
          stroke="#f29b68"
        />
        <path d="M530 152L563 80L549 206Z" fill="#ffa964" />
        <path d="M563 80L592 154V305L549 206Z" fill="#191824" />
        <path
          d="M530 152L563 80L592 154V305H530Z"
          fill="url(#df-glass)"
          opacity=".48"
        />
        <g transform="translate(133 139)">
          <path d="M-14 198L-8 17H8L13 198Z" fill="url(#df-rail)" />
          <path d="M-3 23V198M6 23V198" stroke="#432124" strokeWidth="4" />
          <ellipse
            cy="23"
            rx="26"
            ry="8"
            fill="#2a1718"
            stroke="#ffac68"
            strokeWidth="3"
          />
          <circle
            r="38"
            fill="url(#df-ball)"
            stroke="#ffb873"
            strokeWidth="1.8"
          />
          {times(6).map((i) => (
            <ellipse
              key={i}
              rx="38"
              ry="15"
              transform={'rotate(' + i * 30 + ')'}
              fill="none"
              stroke="#ffb878"
              strokeWidth=".85"
            />
          ))}
          {times(7).map((j) => (
            <g
              key={j}
              className="df-spark"
              style={{ animationDelay: -j * 0.42 + 's' }}
            >
              {times(9).map((i) => (
                <circle
                  key={i}
                  cy={j * 10 - 30}
                  cx={((i - 4) * Math.sqrt(38 ** 2 - (j * 10 - 30) ** 2)) / 4}
                  r="1.8"
                  fill="#fff0be"
                />
              ))}
            </g>
          ))}
        </g>
        <rect y="258" width="740" height="172" fill="url(#df-haze)" />
        <g className="df-near">
          <path
            d="M-10 371Q400 327 790 375"
            stroke="#050507"
            fill="none"
            strokeWidth="29"
          />
          {times(24).map((i) => (
            <path
              key={i}
              d={`M${198 + i * 3.4} ${307 - 116 * Math.sin((Math.PI * i) / 23)}L${-80 + i * 29} ${352 - 14 * Math.sin((Math.PI * i) / 23)}`}
              stroke="#ffbe85"
              strokeWidth="1.1"
              opacity=".7"
            />
          ))}
          <path
            d="M192 349C192 146 286 122 286 340"
            fill="none"
            stroke="#341f20"
            strokeWidth="13"
          />
          <path
            d="M189 349C189 146 283 122 283 340"
            fill="none"
            stroke="url(#df-rail)"
            strokeWidth="8"
          />
          <use href="#df-road" fill="none" stroke="#392126" strokeWidth="13" />
          <use href="#df-road" fill="none" stroke="#f97a39" strokeWidth="2" />
          {times(5).map((i) => (
            <use
              key={i}
              href="#df-road"
              fill="none"
              stroke={i % 2 ? '#ff5620' : '#ffeebf'}
              strokeWidth="3"
              className="df-drive"
              y={i % 2 ? 4 : -3}
              style={{
                animationDelay: -i * 1.78 + 's',
                animationDirection: i % 2 ? 'reverse' : 'normal',
              }}
            />
          ))}
        </g>
        {times(52).map((i) => (
          <rect
            key={i}
            x={i * 14}
            y={378 + ((i * i) % 39)}
            width={(i % 4) * 7 + 2}
            height="1.8"
            fill="#ff8d4b"
            opacity={0.12 + 0.12 * (i % 3)}
          />
        ))}
      </svg>
    </figure>
  )
}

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

.r5 .direct{display:grid;width:min(1180px,89%);margin:auto;grid-template-columns:40% 53%;column-gap:7%;align-items:start;border-top:1px solid #ffffff1a;padding:clamp(48px,6vw,90px) 0 clamp(68px,7vw,105px)}
.direct header{position:static;padding:0;display:block;background:none;border:none}
.dallasHero h1{font-size:clamp(50px,5.9vw,82px);line-height:.99}
.dallasHero h1 span{background:linear-gradient(110deg,#ff6b30,#ffb476 56%,#ff6c30);color:transparent!important;background-clip:text}
.direct header>p:not(.r5-k){margin:20px 0 25px;max-width:35ch;font-size:17px}
.direct header a{display:flex;gap:13px;align-items:center;padding:9px 0;font-size:clamp(18px,1.64vw,23px);font-weight:535;letter-spacing:-.04em;transition:color .35s}
.direct header a:hover{color:#ff965c}
.direct header a svg{color:#ff894b;width:21px;flex:none}
.direct small{display:block;color:#aaa9ae;font-size:13px;margin:1px 0 0 34px}

.r5 .contactNote{position:relative;text-align:center;padding:0 0 clamp(58px,7vw,112px);background:radial-gradient(ellipse 45% 52% at 50% 9%,#ff6b1915,transparent)}
.contactThreads{width:100%;height:clamp(58px,7vw,106px);display:block;fill:none;stroke:#ff864733;stroke-width:1;mask-image:linear-gradient(90deg,transparent,#000 22% 78%,transparent)}
.contactThreads .contactPulse{stroke:#ffae74;stroke-width:2;stroke-linecap:round;stroke-dasharray:.12 1.12;stroke-dashoffset:-.88}
.contactNote:after{content:'';position:absolute;top:clamp(29px,3.5vw,53px);left:50%;width:8px;height:8px;border-radius:50%;background:#ffce97;box-shadow:0 0 8px #ff701b,0 0 26px 7px #ff641979;transform:translate(-50%,-50%)}
.r5 .contactNote h2{max-width:94%;margin:clamp(24px,3vw,44px) auto 0;font-size:clamp(30px,4.4vw,67px);line-height:1.1;letter-spacing:-.055em;text-wrap:balance}
.contactNote strong{display:block;color:#ff9056;font-weight:inherit;margin-top:.15em}
.contactByline{margin-top:clamp(22px,2.4vw,36px);font-weight:540;font-size:15px;line-height:1.5}
.contactByline span{display:block;color:#aaa9af;font-size:13px;font-weight:400}
.contactByline svg{width:108px;display:block;margin:0 auto 8px}
@media(max-width:700px){.r5 .contactNote h2{max-width:13em;font-size:clamp(28px,8.6vw,44px);padding-inline:5vw}}
@media(prefers-reduced-motion:no-preference){
.contactThreads .contactPulse{animation:contactArrive 5s cubic-bezier(.42,0,.34,1) infinite}
.contactNote:after{animation:contactGlow 5s ease-in-out infinite}
@keyframes contactArrive{0%{stroke-dashoffset:.13}67%,100%{stroke-dashoffset:-1.01}}
@keyframes contactGlow{0%,43%,100%{transform:translate(-50%,-50%) scale(.82);opacity:.74}60%{transform:translate(-50%,-50%) scale(1.36);opacity:1}}
}
.r5 .dallasHero{text-align:center;padding:clamp(120px,9vw,152px) 0 52px}
.dallasHero h1{position:relative;z-index:1}
.dallasHero .office{width:min(90%,840px);margin:-8px auto 0}
.dallasHero .office .dfw{margin:0}
.dallasHero .city-caption{margin:auto;width:89%;white-space:nowrap}
@media(min-width:801px){.dallasHero br{display:none}}
@media(max-width:800px){
.r5 .dallasHero{padding:104px 0 32px}
.dallasHero .office{width:100%;margin:4px auto 0}
.dallasHero .office .city-caption{font-size:clamp(12px,3.45vw,15px)}
.direct header{text-align:center}
.r5 .direct header>p{margin-inline:auto}
.direct header a{justify-content:center}
.r5 .direct header small{margin-left:0}
}
.office .dfw{margin:0 -6% -2%;mask-image:linear-gradient(90deg,transparent,#000 17% 83%,transparent)}
.office .dfw svg{mask-image:linear-gradient(transparent,#000 30% 76%,transparent)}
.office .city-caption{display:flex;align-items:center;justify-content:space-between;font-size:14px;color:#d5d4d9;font-weight:520}
.office .city-caption span{font-variant-numeric:tabular-nums;color:#ffac75}
.letter{grid-column:2;min-width:0;position:relative;padding:clamp(22px,3vw,43px);border-radius:24px;background:linear-gradient(140deg,#201f21,#111113 52%,#0f0f10) padding-box,linear-gradient(135deg,#666367,#28272b 55%,#424043) border-box;border:1px solid transparent;box-shadow:0 26px 60px #0008}
.letter:before{content:'';position:absolute;top:-1px;left:8%;width:54%;height:1px;background:linear-gradient(90deg,transparent,#ffac68,transparent);box-shadow:0 0 17px #ff701588;animation:drift7 6s ease-in-out infinite alternate}
@keyframes drift7{to{transform:translateX(52%)}}
.letter h2{font-size:clamp(26px,2.1vw,34px);letter-spacing:-.046em}
.route7{position:relative;display:grid;grid-template-columns:repeat(5,1fr);margin:19px 0 25px;border-bottom:1px solid #ffffff25}
.route7 button{background:none;padding:14px 0;border:none;font-size:clamp(13px,1vw,15px);font-weight:550;color:#bcbcc3;letter-spacing:-.02em;transition:color .4s}
.route7 button[aria-pressed=true],.route7 button:hover{color:#ffac74}
.route7 i{pointer-events:none;position:absolute;width:20%;bottom:-1px;height:100%;background:linear-gradient(transparent,#ff72201c);border-bottom:2px solid #ff823c;transition:transform .65s cubic-bezier(.2,.8,.15,1)}
.letter .audit-form-inputs{grid-template-columns:1fr 1fr;gap:17px}
.letter .audit-form-inputs>:nth-child(n+5){grid-column:1/-1}
.r5 .letter :is(input:not([type=range]):not([type=checkbox]),textarea){background:#09090b;min-height:46px;padding:12px;font-size:16px;line-height:1.45;transition:border-color .3s,box-shadow .3s}
.r5 .letter textarea{height:113px}
.r5 .letter :is(input,textarea)::placeholder{color:#919197}
.letter .t5-consent{font-size:12px;line-height:1.55}
.letter .t5-consent a,.t5-success-action{color:#ffac77}
.t5-success{overflow-wrap:anywhere}.t5-success h2{margin:24px 0}.t5-success-actions{display:grid;gap:14px;margin-top:24px}
.t5-success-label{margin-top:18px!important}
.letter .audit-form-submit{display:flex;align-items:center;justify-content:space-between;padding:15px 19px}
.letter .audit-form-submit:after{content:'→';font-size:21px;transition:transform .45s}
.letter .audit-form-submit:hover:after{transform:translateX(4px)}

@media(min-width:961px){
.r5 .direct{width:min(90%,1410px);grid-template-columns:42% 49%;column-gap:9%;padding-bottom:clamp(94px,9vw,150px)}
.direct header>p:not(.r5-k){margin:0 0 30px;max-width:38ch;font-size:clamp(17px,1.24vw,19px)}
.direct header a{padding:11px 0}
.direct header small{margin-top:4px}
.direct .letter{padding:clamp(30px,3.5vw,56px);align-self:center}
.r5 .direct .letter h2{font-size:clamp(33px,3.3vw,50px);line-height:1.08}
.direct .route7{margin:28px 0 36px}
.direct .route7 button{padding:17px 0}
.direct .letter .audit-form-inputs{gap:clamp(20px,1.8vw,30px) 22px}
.direct .letter label{margin-bottom:11px}
.r5 .direct .letter textarea{height:clamp(140px,11.6vw,182px)}
.r5 .direct .letter .t5-consent{line-height:1.7;font-size:13px}
.direct .letter .audit-form-submit{padding:18px 22px}
}
@media(max-width:960px){.r5 .direct{width:92%;grid-template-columns:38% 58%;column-gap:4%}.letter{padding:22px}.route7 button{font-size:13px}}
@media(max-width:800px){.r5 .direct{display:flex;flex-direction:column;align-items:stretch;gap:30px;width:min(89%,560px);padding:22px 0 50px}.dallasHero h1{font-size:clamp(48px,12vw,66px)}.direct header>p:not(.r5-k){font-size:16px;margin:14px 0}.letter{margin:0 -3%;border-radius:18px;padding:25px 4.5%}.letter .audit-form-inputs{gap:16px 12px}.route7{margin:12px 0 22px}.direct header a{padding:7px 0;font-size:20px}.route7 button{font-size:clamp(12px,3.3vw,15px)}.letter .audit-form-inputs>:nth-child(2){grid-column:1/-1}.letter .audit-form-inputs>:first-child{grid-column:1/-1}}
@media(max-width:350px){.route7 button{font-size:11px}.letter .audit-form-inputs{grid-template-columns:1fr}}
@media(prefers-reduced-motion:reduce){.letter:before{animation:none}.route7 i{transition:none}}
`}</style>
        <div className="dallasHero">
            <p className="r5-k">Contact ReCapture</p>
            <h1>
              Talk to{" "}
              <br />
              <span>our team.</span>
            </h1>
          <div className="office">
            <Dallas />
            <div className="city-caption">
              Harwood District · Dallas, TX <LocalTime />
            </div>
          </div>
        </div>
        <div className="direct">
          <header>
            <p>
              Tell us what you’re working on. A person on our Dallas team will
              reply, usually within 24 hours.
            </p>
            <a href="mailto:hello@userecapture.com">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.65"
                aria-hidden="true"
              >
                <rect x="2" y="4" width="20" height="16" rx="3" />
                <path d="m3 6 9 7 9-7" />
              </svg>
              hello@userecapture.com
            </a>
            <a href="tel:+18886060630">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.65"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M4 3h4l2 5-3 2q2 5 7 7l2-3 5 2v4q0 2-3 2Q3 19 2 5Q2 3 4 3Z" />
              </svg>
              (888) 606-0630
            </a>
            <small>Marissa, our AI concierge, answers calls.</small>
          </header>
          <section className="letter" id="write" aria-label="Message ReCapture">
            {!submitted && (
              <>
                <h2>How can we help?</h2>
                <div
                  role="group"
                  aria-label="Choose a topic"
                  className="route7"
                >
                  <i
                    style={{
                      transform:
                        'translateX(' +
                        INQUIRY_TYPES.indexOf(currentType) * 100 +
                        '%)',
                    }}
                  />
                  {INQUIRY_TYPES.map((t, i) => (
                    <button
                      type="button"
                      key={t.value}
                      aria-pressed={t.value === inquiryType}
                      onClick={() => setInquiryType(t.value)}
                    >
                      {['Sales', 'Demo', 'Partners', 'Support', 'Other'][i]}
                    </button>
                  ))}
                </div>
              </>
            )}
            {submitted ? (
              <div className="t5-success" role="status">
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
                  We’ll reply to <strong>{submittedEmail}</strong>. We usually
                  respond within 24 hours. Weekends may take a little longer.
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
                <form
                  noValidate
                  onSubmit={(e) => {
                    e.preventDefault()
                    if (!submitting) void handleSubmit()
                  }}
                  className="audit-form-inputs"
                >
                  <div className="audit-form-field">
                    <label className="audit-form-label" htmlFor="contact-name">
                      Name *
                    </label>
                    <input
                      id="contact-name"
                      required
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
                    <label className="audit-form-label" htmlFor="contact-email">
                      Email *
                    </label>
                    <input
                      id="contact-email"
                      required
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
                    <label className="audit-form-label" htmlFor="contact-phone">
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
                      <span
                        key={inquiryType}
                        style={{
                          display: 'inline-block',
                          animation: 'r5-rise .5s both',
                        }}
                      >
                        {
                          [
                            'Tell us about your business',
                            'What would you like to see?',
                            'What partnership do you have in mind?',
                            'What happened?',
                            'Your message',
                          ][INQUIRY_TYPES.indexOf(currentType)]
                        }{' '}
                        *
                      </span>
                    </label>
                    <textarea
                      id="contact-message"
                      required
                      className="audit-form-input"
                      rows={5}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder={currentType.placeholder}
                      disabled={submitting}
                    />
                  </div>

                  <p className="t5-consent">
                    By giving your phone number you agree ReCapture may text you
                    about your inquiry. Message and data rates may apply. Reply
                    STOP to opt out, HELP for help. See our{' '}
                    <a href="/terms">Terms</a> and{' '}
                    <a href="/privacy">Privacy Policy</a>.
                  </p>

                  {error && (
                    <div role="alert" className="audit-form-error">
                      {error}
                    </div>
                  )}

                  <button
                    type="submit"
                    className="audit-form-submit"
                    disabled={submitting}
                  >
                    {submitting ? 'Sending...' : 'Send message'}
                  </button>
                </form>
              </div>
            )}
          </section>
        </div>
        <section className="contactNote" aria-labelledby="contact-note-title">
          <svg className="contactThreads" viewBox="0 0 1200 100" preserveAspectRatio="none" aria-hidden="true">
            {[0, 1].map(side => (
              <g key={side} transform={side ? 'translate(1200 0) scale(-1 1)' : undefined}>
                {Array.from({length: 13}, (_, i) => (
                  <path key={i} d={`M-4 ${14+i*6} C210 ${106-i*9} 350 ${-42+i*15} 600 50`} />
                ))}
                <path className="contactPulse" pathLength="1" d="M-4 50 C210 124 350 2 600 50" />
              </g>
            ))}
          </svg>
          <h2 id="contact-note-title">Behind every form is a person. <strong>On both sides of this one.</strong></h2>
          <div className="contactByline">
            <svg
          
          viewBox="0 0 170 74"
          fill="none"
          aria-hidden="true"
        >
          <path
            stroke="#ff975f"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            pathLength="1"
            d="M10 66Q47 26 65 12C75 3 66 30 60 56C58 66 54 59 56 53M12 48Q35 39 88 35C101 33 87 28 78 37C67 47 98 44 79 52C60 61 99 43 112 22C135 -13 106 11 95 50Q115 25 113 41T158 33M33 67Q77 54 150 54"
          />
        </svg>
            Asherton Chraibi<span>Founder, ReCapture</span>
          </div>
        </section>
      </main>
      <Footer />
    </>
  )
}
