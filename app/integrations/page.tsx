'use client'

import { useState, useEffect } from 'react'
import BlogNav from '../components/BlogNav'
import Footer from '../components/Footer'
import Link from 'next/link'
import '../blog/blog.css'
import '../landing.css'

const integrations = [
  {
    category: 'Alerts & Notifications',
    items: [
      {
        name: 'Slack',
        desc: 'Instant lead alerts in your team channels with one-click actions',
        status: 'live',
        icon: 'slack',
      },
      {
        name: 'SMS Alerts',
        desc: 'Text alerts the moment a high-value lead abandons',
        status: 'live',
        icon: 'sms',
      },
      {
        name: 'Email (Resend)',
        desc: 'Automated branded recovery emails on your behalf',
        status: 'live',
        icon: 'email',
      },
      {
        name: 'AI Voice Callback',
        desc: 'AI calls abandoned leads back within 60 seconds on your behalf. Built and tested, not yet run on live traffic.',
        status: 'beta',
        icon: 'callrail',
      },
      {
        name: 'Microsoft Teams',
        desc: 'Instant lead alerts in your Teams channels',
        status: 'live',
        icon: 'teams',
      },
      {
        name: 'WhatsApp Business',
        desc: 'Recovery messages for international luxury buyers',
        status: 'coming',
        icon: 'whatsapp',
      },
      {
        name: 'Telegram',
        desc: 'Direct alerts for international and high-net-worth client base',
        status: 'coming',
        icon: 'telegram',
      },
    ],
  },
  {
    category: 'CRM & Sales',
    items: [
      {
        name: 'Any CRM via Webhook',
        desc: 'Push leads to any CRM in real time using Zapier, Make, or your own endpoint',
        status: 'live',
        icon: 'webhook',
      },
      {
        name: 'HubSpot',
        desc: 'Push abandoned leads into your HubSpot pipeline',
        status: 'webhook',
        icon: 'hubspot',
      },
      {
        name: 'Salesforce',
        desc: 'Push leads to Salesforce with custom field mapping',
        status: 'webhook',
        icon: 'salesforce',
      },
      {
        name: 'GoHighLevel',
        desc: 'Push abandoned leads directly into GHL workflows',
        status: 'live',
        icon: 'ghl',
      },
      {
        name: 'Follow Up Boss',
        desc: 'Auto-create Follow Up Boss contacts for real estate teams',
        status: 'webhook',
        icon: 'fub',
      },
      {
        name: 'Pipedrive',
        desc: 'Push abandoned leads into your Pipedrive sales pipeline',
        status: 'webhook',
        icon: 'pipedrive',
      },
      {
        name: 'Zoho CRM',
        desc: 'Push leads into Zoho CRM for international sales teams',
        status: 'webhook',
        icon: 'zoho',
      },
    ],
  },
  {
    category: 'Scheduling & Booking',
    items: [
      {
        name: 'Calendly',
        desc: 'Recovery emails link straight to your Calendly booking page',
        status: 'live',
        icon: 'calendly',
      },
      {
        name: 'Cal.com',
        desc: 'Recovery emails link straight to your Cal.com booking page',
        status: 'live',
        icon: 'cal',
      },
    ],
  },
  {
    category: 'Ad Platforms',
    items: [
      {
        name: 'Google Ads',
        desc: 'Feed recovered leads back as offline conversions for smarter bidding',
        status: 'live',
        icon: 'google',
      },
      {
        name: 'Meta Ads',
        desc: 'Conversions API integration for optimized ad spend',
        status: 'live',
        icon: 'meta',
      },
      {
        name: 'CallRail',
        desc: 'Track calls from recovered leads back to campaigns',
        status: 'coming',
        icon: 'callrail',
      },
    ],
  },
  {
    category: 'Practice Management',
    items: [
      {
        name: 'Boulevard',
        desc: 'Push abandoned leads into your Boulevard client database for med spa, plastic surgery, and dermatology practices',
        status: 'webhook',
        icon: 'boulevard',
      },
      {
        name: 'Open Dental',
        desc: 'Push recovered patients into your dental PMS',
        status: 'coming',
        icon: 'dental',
      },
      {
        name: 'Dentrix',
        desc: 'Enterprise dental practice management integration',
        status: 'coming',
        icon: 'dentrix',
      },
      {
        name: 'AppFolio',
        desc: 'Push abandoned leasing inquiries into your AppFolio prospect pipeline for multifamily property managers',
        status: 'webhook',
        icon: 'appfolio',
      },
      {
        name: 'Nextech',
        desc: 'Plastic surgery and LASIK practice management',
        status: 'coming',
        icon: 'nextech',
      },
      {
        name: 'Mindbody',
        desc: 'The standard for med spa, fitness, and wellness booking',
        status: 'coming',
        icon: 'mindbody',
      },
      {
        name: 'Vagaro',
        desc: 'Salon, spa, and beauty booking platform integration',
        status: 'coming',
        icon: 'vagaro',
      },
      {
        name: 'Phreesia',
        desc: 'Patient intake and engagement for healthcare practices',
        status: 'coming',
        icon: 'phreesia',
      },
    ],
  },
  {
    category: 'Automation',
    items: [
      {
        name: 'Zapier',
        desc: 'Connect ReCapture to 6,000+ apps with no code',
        status: 'live',
        icon: 'zapier',
      },
      {
        name: 'Make (Integromat)',
        desc: 'Advanced workflow automation via webhooks: fires in real time',
        status: 'live',
        icon: 'make',
      },
      {
        name: 'Webhooks',
        desc: 'Send lead data to any endpoint in real time',
        status: 'live',
        icon: 'webhook',
      },
      {
        name: 'REST API',
        desc: 'Full API access for custom integrations',
        status: 'live',
        icon: 'api',
      },
      {
        name: 'AI Voice Callback',
        desc: 'Trigger automated AI callbacks via API when leads abandon forms. Built and tested, not yet run on live traffic.',
        status: 'beta',
        icon: 'callrail',
      },
    ],
  },
]

const routes = [
  ['Slack', 'Sales alert', 'A new inquiry reaches your team’s Slack channel.'],
  [
    'HubSpot',
    'CRM via webhook',
    'Send the contact into your sales pipeline through a webhook.',
  ],
  [
    'Calendly',
    'Booking link',
    'Give the visitor a direct path back to your calendar in the recovery email.',
  ],
  [
    'Google Ads',
    'Ad feedback',
    'Return a conversion signal to the campaign that brought the visitor in.',
  ],
]
const states: Record<string, string> = {
  live: 'Available',
  webhook: 'Via webhook',
  beta: 'Beta',
  coming: 'Planned',
}
function Network() {
  const [step, set] = useState(0),
    [rev, restart] = useState(0)
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const interval = setInterval(
      () => set((k) => (k + 1) % routes.length),
      4100,
    )
    return () => clearInterval(interval)
  }, [rev])
  return (
    <div className="network9">
      <div className="mesh9">
        <svg aria-hidden="true" viewBox="0 0 600 380">
          <defs>
            <radialGradient id="hot9">
              <stop stopColor="#ff6c20" stopOpacity=".44" />
              <stop offset="1" stopColor="#ff5500" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="metal9" x2=".8" y2="1">
              <stop stopColor="#ffddaf" />
              <stop offset=".38" stopColor="#ff7b35" />
              <stop offset=".8" stopColor="#db4208" />
              <stop offset="1" stopColor="#ffb15c" />
            </linearGradient>
          </defs>
          <ellipse cx="298" cy="190" rx="260" ry="186" fill="url(#hot9)" />
          {Array.from({ length: 58 }, (_, i) => (
            <circle
              key={i}
              cx={16 + ((i * 127) % 560)}
              cy={20 + ((i * 73) % 333)}
              fill="#ffbf87"
              r={i % 4 === 0 ? 1.5 : 0.8}
              opacity=".52"
            />
          ))}
          {routes.map((r, k) => (
            <g
              key={r[0]}
              transform={
                'translate(' +
                (k % 2 ? 600 : 0) +
                ' ' +
                (k >= 2 ? 380 : 0) +
                ') scale(' +
                (k % 2 ? -1 : 1) +
                ' ' +
                (k >= 2 ? -1 : 1) +
                ')'
              }
              style={{
                opacity: step === k ? 1 : 0.28,
                transition: 'opacity 1s',
              }}
            >
              {Array.from({ length: 12 }, (_, i) => (
                <g key={i}>
                  <path
                    id={'wire9-' + k + '-' + i}
                    d={
                      'M300 190 C ' +
                      (172 - i * 6) +
                      ' ' +
                      (84 + i * 16) +
                      ' ' +
                      (274 - i * 11) +
                      ' ' +
                      (10 + i * 8) +
                      ' 91 68'
                    }
                    pathLength="100"
                    stroke="#ff8840"
                    strokeOpacity=".64"
                    strokeWidth="1"
                    fill="none"
                  />
                  {i % 3 === 0 && (
                    <use
                      className="trav9"
                      href={'#wire9-' + k + '-' + i}
                      strokeDasharray="6 94"
                      style={{ animationDelay: -i * 0.28 + 's' }}
                      stroke="#fff4d6"
                      strokeWidth="2.4"
                      fill="none"
                    />
                  )}
                </g>
              ))}
            </g>
          ))}
          <g transform="translate(300 190)">
            {[0, 1, 2].map((i) => (
              <ellipse
                key={i}
                rx="94"
                ry="94"
                stroke="#ff9452"
                strokeWidth="1.2"
                fill="none"
                className="pulse9"
                style={{ animationDelay: -i * 1.25 + 's' }}
              />
            ))}
            <g className="core9">
              {[9, 6, 3, 0].map((y) => (
                <rect
                  key={y}
                  x="-57"
                  y={-57 + y}
                  width="114"
                  height="114"
                  rx="30"
                  stroke={y === 0 ? '#ffddb2' : '#ff9853'}
                  strokeWidth="1.6"
                  fill={y === 0 ? 'url(#metal9)' : '#892805'}
                />
              ))}
              <path
                d="M-26 0H26M0 -26V26"
                stroke="white"
                strokeLinecap="round"
                strokeWidth="11"
              />
            </g>
          </g>
        </svg>
        {routes.map((r, i) => (
          <button
            type="button"
            key={r[0]}
            aria-pressed={i === step}
            onClick={() => {
              set(i)
              restart((v) => v + 1)
            }}
          >
            {r[0]}
          </button>
        ))}
      </div>
      <div key={step} className="caption9">
        <b>{routes[step][1]}</b>
        <p>{routes[step][2]}</p>
      </div>
    </div>
  )
}
export default function IntegrationsPage() {
  const [term, search] = useState(''),
    [filter, change] = useState('all'),
    [opened, toggle] = useState<string[]>([])
  const q = term.toLowerCase().trim()
  const shown = integrations
    .map((g) => ({
      ...g,
      items: g.items.filter(
        (t) =>
          (filter === 'all' || filter === t.status) &&
          [g.category, t.name, t.desc, states[t.status]]
            .join(' ')
            .toLowerCase()
            .includes(q),
      ),
    }))
    .filter((g) => g.items.length)
  const filtering = !!q || filter !== 'all'
  const total = new Set(shown.flatMap((g) => g.items.map((i) => i.name))).size
  return (
    <>
      <BlogNav />
      <main className="r5 connect9">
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
.connect9 .r5-hero{grid-template-columns:.96fr 1.04fr;gap:4%}
.connect9 h1{font-size:clamp(53px,5.45vw,80px)!important}
.connect9 h1 span{background:linear-gradient(103deg,#ff763e,#ffbc83);color:transparent;background-clip:text}
.network9{width:100%;min-width:0;container-type:inline-size}
.mesh9{position:relative;width:100%;aspect-ratio:600/380}
.mesh9 svg{display:block;width:100%;overflow:visible}
.mesh9 button{position:absolute;transform:translate(-50%,-50%);background:linear-gradient(140deg,#25252a,#111113);box-shadow:0 14px 24px #0008,inset 0 1px #ffffff14;border:1px solid #ffffff30;border-radius:2cqw;width:29%;height:17%;font-size:clamp(13px,3.35cqw,20px);font-weight:580;letter-spacing:-.035em;transition:color .6s,border-color .6s,box-shadow .6s}
.mesh9 button:nth-of-type(odd){left:16%}.mesh9 button:nth-of-type(even){left:84%}
.mesh9 button:nth-of-type(-n+2){top:18%}.mesh9 button:nth-of-type(n+3){top:82%}
.mesh9 button[aria-pressed=true],.mesh9 button:hover{border-color:#ff9d66;color:#ffb386;box-shadow:0 0 42px #ff620033,inset 0 0 30px #ff7b291e}
.pulse9{animation:halo9 3.75s ease-out infinite}
.trav9{animation:wire9 2.2s linear infinite}
.core9{animation:turn9 7s ease-in-out infinite alternate;filter:drop-shadow(0 0 20px #ff6714a1)}
@keyframes halo9{from{transform:scale(.62);opacity:.83}to{transform:scale(1.9);opacity:0}}
@keyframes wire9{to{stroke-dashoffset:-100}}
@keyframes turn9{from{transform:translateY(-7px) rotate(-9deg)}to{transform:translateY(6px) rotate(8deg)}}
.caption9{text-align:center;animation:r5-rise .8s both;padding-top:22px;min-height:146px}
.caption9 b{font-size:clamp(22px,2.2vw,30px);font-weight:600;letter-spacing:-.045em}
.connect9 .caption9 p{font-size:16px;margin:10px auto 0;max-width:39ch}
.search9{display:flex;align-items:center;gap:15px;margin:40px 0 20px;border:1px solid #ffffff33;background:#141416;border-radius:10px;padding:0 20px}
.search9:focus-within{border-color:#ff914c}
.connect9 .search9 input{width:100%;min-width:0;background:none;border:0;outline:none;font-size:17px;padding:20px 0}
.search9 span{white-space:nowrap;color:#c6c5cc;font-size:14px}
.filters9{display:grid;grid-template-columns:repeat(5,1fr);position:relative;border-bottom:1px solid #ffffff22;margin-bottom:26px}
.filters9 i{position:absolute;inset:0 auto 0 0;width:20%;background:linear-gradient(transparent,#ff69281c);border-bottom:2px solid #ff793d;transition:transform .55s cubic-bezier(.22,.8,.26,1)}
.connect9 button:is(.head9,.filters9 button,.empty9 button){border:0;background:none}
.filters9 button{position:relative;color:#ccc!important;padding:19px 0;font-size:16px;letter-spacing:-.024em}
.filters9 button[aria-pressed=true]{color:#ffa06b!important}
.category9{border-bottom:1px solid #ffffff20}
.connect9 .head9{display:flex;align-items:center;gap:19px;width:100%;text-align:left;padding:32px 0;letter-spacing:-.045em;font-size:clamp(23px,3.2vw,42px);font-weight:555}
.head9 small{font-size:15px;color:#aaa9b2;letter-spacing:0}
.head9 i{margin-left:auto;color:#ff874d;font-size:32px;font-style:normal;font-weight:320;transition:transform .55s}
.head9[aria-expanded=true] i{transform:rotate(45deg)}
.body9{display:grid;grid-template-rows:0fr;opacity:0;transition:grid-template-rows .6s cubic-bezier(.2,.8,.2,1),opacity .58s}
.body9>div{overflow:hidden}
.body9.full9{grid-template-rows:1fr;opacity:1}
.entry9{display:grid;grid-template-columns:1fr 2fr 120px;gap:4%;border-top:1px solid #ffffff13;padding:26px 0;align-items:center}
.entry9 strong{font-weight:560;font-size:20px;letter-spacing:-.03em}
.entry9 small{font-size:14px;text-align:right;color:#ffab78}
.entry9 small[data-state=coming]{color:#bdbdc7}.entry9 small[data-state=live]{color:#9adfbd}
.connect9 .entry9 p{font-size:16px}
.connect9 p.hint9{max-width:76ch;font-size:14px;margin-top:32px}
.empty9{padding:32px 0}
.empty9 button,.connect9 .trial9{color:#ff995f;display:inline-block;padding:17px}
@media(max-width:800px){.connect9 .r5-hero{display:flex;flex-direction:column-reverse;gap:23px;text-align:center;padding:108px 0 60px}.network9{max-width:490px}.connect9 .r5-hero p{margin-inline:auto}.connect9 h1{font-size:clamp(43px,9vw,60px)!important}.connect9 .filters9 button{font-size:clamp(12px,2.9vw,15px);padding:14px 0}.entry9{grid-template-columns:1fr auto;gap:9px}.entry9 p{grid-area:2/1/3/3}.connect9 .head9{gap:11px;padding:20px 0}.connect9 .trial9{display:block;margin:12px auto}.caption9{min-height:138px}.mesh9 button{min-height:42px}}
@media(prefers-reduced-motion:reduce){.network9 *,.body9,.filters9 i{animation:none!important;transition:none!important}}
`}</style>
        <section className="r5-wrap r5-hero">
          <div>
            <p className="r5-k">Integrations</p>
            <h1>
              One inquiry.
              <br />
              <span>Right where you work.</span>
            </h1>
            <p>
              Alert your team, send a lead to your CRM, or put a booking link in
              a recovery email. Choose the tools you already use.
            </p>
            <a
              className="r5-btn"
              href="#directory9"
              onClick={(e) => {
                e.preventDefault()
                document
                  .getElementById('directory9')
                  ?.scrollIntoView({
                    behavior: matchMedia('(prefers-reduced-motion: reduce)')
                      .matches
                      ? 'instant'
                      : 'smooth',
                  })
              }}
            >
              Find your tools ↓
            </a>
          </div>
          <Network />
        </section>
        <section className="r5-wrap r5-part" id="directory9">
          <p className="r5-k">Directory</p>
          <h2>What do you use?</h2>
          <div className="search9">
            <input
              type="search"
              aria-label="Search integrations"
              value={term}
              onChange={(e) => {
                search(e.target.value)
                toggle([])
              }}
              placeholder="Search by tool or task"
            />
            <span role="status">
              {total} {total === 1 ? 'tool' : 'tools'}
            </span>
          </div>
          <div className="filters9" role="group" aria-label="Connection type">
            <i
              style={{
                transform:
                  'translateX(' +
                  ['all', ...Object.keys(states)].indexOf(filter) * 100 +
                  '%)',
              }}
            />
            {['all', ...Object.keys(states)].map((k) => (
              <button
                key={k}
                aria-pressed={filter === k}
                onClick={() => {
                  change(k)
                  toggle([])
                }}
              >
                {k === 'all' ? 'All' : states[k]}
              </button>
            ))}
          </div>
          {!total && (
            <div className="empty9">
              <p>
                No matching tools. Try a different name or check all connection
                types.
              </p>
              <button
                onClick={() => {
                  search('')
                  change('all')
                  toggle([])
                }}
              >
                Clear filters ↗
              </button>
            </div>
          )}
          {shown.map((g) => {
            const full = filtering
              ? !opened.includes(g.category)
              : opened.includes(g.category)
            const id =
              'section9-' +
              integrations.findIndex((a) => a.category === g.category)
            return (
              <div key={g.category} className="category9">
                <button
                  className="head9"
                  aria-expanded={full}
                  aria-controls={id}
                  onClick={() =>
                    toggle(
                      full !== filtering
                        ? opened.filter((k) => k !== g.category)
                        : [...opened, g.category],
                    )
                  }
                >
                  <span>{g.category}</span>
                  <small>{g.items.length}</small>
                  <i aria-hidden="true">+</i>
                </button>
                <div
                  className={'body9' + (full ? ' full9' : '')}
                  id={id}
                  aria-hidden={!full}
                >
                  <div>
                    {g.items.map((t) => (
                      <div className="entry9" key={t.name}>
                        <strong>{t.name}</strong>
                        <p>{t.desc}</p>
                        <small data-state={t.status}>{states[t.status]}</small>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )
          })}
          <p className="hint9">
            Webhook connections need a receiving endpoint or an automation tool.
            Beta features are still being tested. Planned integrations aren’t
            available yet.
          </p>
        </section>
        <section className="r5-final">
          <p className="r5-k">Custom integrations</p>
          <h2>
            Missing a connection?
            <br />
            <span>Tell us how you work.</span>
          </h2>
          <p>
            Share the tool you use and where you want inquiries to go. We’ll
            help you figure out the setup.
          </p>
          <a href="mailto:hello@userecapture.com" className="r5-btn">
            Email our team →
          </a>
          <Link href="/start-trial" className="trial9">
            Start your 7-day free trial
          </Link>
        </section>
      </main>
      <Footer />
    </>
  )
}
