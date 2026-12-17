'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import BlogNav from '../components/BlogNav'
import Footer from '../components/Footer'
import '../blog/blog.css'
import '../landing.css'

const INDUSTRIES: {
  value: string
  label: string
  avgDeal: number
  abandonmentRate: number
  avgCloseRate: number
  mobileTraffic: number
}[] = [
  {
    value: 'medspa',
    label: 'Med Spa',
    avgDeal: 2800,
    abandonmentRate: 67,
    avgCloseRate: 35,
    mobileTraffic: 72,
  },
  {
    value: 'dental',
    label: 'Dental Practice',
    avgDeal: 1900,
    abandonmentRate: 65,
    avgCloseRate: 40,
    mobileTraffic: 68,
  },
  {
    value: 'plastic-surgery',
    label: 'Plastic Surgery',
    avgDeal: 6500,
    abandonmentRate: 72,
    avgCloseRate: 28,
    mobileTraffic: 65,
  },
  {
    value: 'dermatology',
    label: 'Dermatology',
    avgDeal: 2200,
    abandonmentRate: 64,
    avgCloseRate: 38,
    mobileTraffic: 70,
  },
  {
    value: 'wellness',
    label: 'Wellness Clinic',
    avgDeal: 1600,
    abandonmentRate: 60,
    avgCloseRate: 42,
    mobileTraffic: 74,
  },
  {
    value: 'property-mgmt',
    label: 'Property Management',
    avgDeal: 3200,
    abandonmentRate: 70,
    avgCloseRate: 30,
    mobileTraffic: 58,
  },
  {
    value: 'luxury-auto',
    label: 'Luxury Auto',
    avgDeal: 8500,
    abandonmentRate: 74,
    avgCloseRate: 22,
    mobileTraffic: 55,
  },
  {
    value: 'real-estate',
    label: 'Luxury Real Estate',
    avgDeal: 12000,
    abandonmentRate: 71,
    avgCloseRate: 18,
    mobileTraffic: 52,
  },
  {
    value: 'home-services',
    label: 'Home Services',
    avgDeal: 1400,
    abandonmentRate: 62,
    avgCloseRate: 45,
    mobileTraffic: 76,
  },
  {
    value: 'legal',
    label: 'Legal Services',
    avgDeal: 4500,
    abandonmentRate: 68,
    avgCloseRate: 25,
    mobileTraffic: 60,
  },
]

function formatCurrency(n: number) {
  return '$' + Math.round(n).toLocaleString()
}
function formatNum(n: number) {
  return Math.round(n).toLocaleString()
}

function CountUp({
  value,
  run,
  format,
}: {
  value: number
  run: boolean
  format: (n: number) => string
}) {
  const [v, setV] = useState(0)
  useEffect(() => {
    if (!run) {
      setV(0)
      return
    }
    let raf = 0
    const start = performance.now()
    const dur = matchMedia('(prefers-reduced-motion:reduce)').matches ? 1 : 780
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / dur)
      const eased = 1 - Math.pow(1 - p, 3)
      setV(value * eased)
      if (p < 1) raf = requestAnimationFrame(tick)
      else setV(value)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [value, run])
  return <>{format(v)}</>
}

export default function CalculatorPage() {
  const [industry, setIndustry] = useState('')
  const [dealValue, setDealValue] = useState('')
  const [monthlySubmissions, setMonthlySubmissions] = useState('')
  const [monthlyAdSpend, setMonthlyAdSpend] = useState('')
  const [showResults, setShowResults] = useState(false)

  const selected = INDUSTRIES.find((i) => i.value === industry)
  const deal = dealValue
    ? parseInt(dealValue.replace(/[^0-9]/g, '') || '0')
    : selected?.avgDeal || 0
  const submissions = monthlySubmissions
    ? parseInt(monthlySubmissions.replace(/[^0-9]/g, '') || '0')
    : 0
  const adSpend = monthlyAdSpend
    ? parseInt(monthlyAdSpend.replace(/[^0-9]/g, '') || '0')
    : 0
  const abandonmentRate = selected?.abandonmentRate || 66
  const closeRate = selected?.avgCloseRate || 30
  const mobileTraffic = selected?.mobileTraffic || 65

  const abandonedLeads = Math.round(
    submissions * (abandonmentRate / (100 - abandonmentRate)),
  )
  const totalFormStarts = submissions + abandonedLeads
  const revenueAtRisk = abandonedLeads * deal
  const annualRevenueAtRisk = revenueAtRisk * 12
  const mobileAbandoned = Math.round(abandonedLeads * (mobileTraffic / 100))

  const [recoveryRate, setRate] = useState(15)
  const recoveredLeads = Math.round(abandonedLeads * (recoveryRate / 100))
  const closedFromRecovery = Math.round(recoveredLeads * (closeRate / 100))
  const recoveredRevenue = closedFromRecovery * deal
  const annualRecovered = recoveredRevenue * 12
  // Pro. Matches /pricing, /demo, settings, the SMS upgrade prompt and
  // the vertical pages. This was 200, which inflated every figure below
  // it and contradicted the price a click away.
  const recaptureCost = 397
  const monthlyROI = Math.round(
    ((recoveredRevenue - recaptureCost) / recaptureCost) * 100,
  )
  const costPerRecoveredLead =
    recoveredLeads > 0 ? Math.round(recaptureCost / recoveredLeads) : 0
  const costPerAcquisitionNow =
    adSpend > 0 && submissions > 0 ? Math.round(adSpend / submissions) : 0
  const costPerAcquisitionWith =
    adSpend > 0 && submissions + recoveredLeads > 0
      ? Math.round(adSpend / (submissions + recoveredLeads))
      : 0
  const paybackDays =
    recoveredRevenue > 0
      ? Math.max(1, Math.round((recaptureCost / recoveredRevenue) * 30))
      : 0

  function handleIndustryChange(val: string) {
    setIndustry(val)
    const ind = INDUSTRIES.find((i) => i.value === val)
    if (ind && (!dealValue || Number(dealValue) === selected?.avgDeal))
      setDealValue(ind.avgDeal.toString())
    setShowResults(false)
  }

  const metrics = [
    ['Form starts', totalFormStarts, false],
    ['Unfinished forms', abandonedLeads, false],
    ['On mobile', mobileAbandoned, false],
    ['Monthly potential at risk', revenueAtRisk, true],
    ['Annual potential at risk', annualRevenueAtRisk, true],
    ['Recovered leads', recoveredLeads, false],
    ['New customers', closedFromRecovery, false],
    ['Estimated monthly revenue', recoveredRevenue, true],
    ['Estimated annual revenue', annualRecovered, true],
  ] as const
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

.c5-ring{display:grid;place-items:center;position:absolute;width:76%;aspect-ratio:1;border-radius:50%;background:radial-gradient(#151317 38%,#362016 65%,#09090b 71%);box-shadow:0 0 50px #ff581523,inset 0 0 23px #000;transform:rotateY(-18deg) rotateX(9deg);animation:r5-drift 4s ease-in-out infinite alternate}
.c5-ring svg{position:absolute;filter:drop-shadow(0 0 3px #ff803466)}
.c5-ring path{animation:c5-track 5.5s ease-in-out infinite alternate}
@keyframes c5-track{from{stroke-dasharray:14 86}to{stroke-dasharray:74 26}}
.c5-ring strong{font-size:17cqw;font-weight:590;letter-spacing:-.065em;color:#ff995b}
.c5-suite{display:grid;grid-template-columns:1fr 1fr;gap:6%;align-items:start}
.c5-suite label{margin-bottom:20px}
.c5-suite :is(input,select){margin-top:9px}
.c5-suite button{width:100%;margin-top:6px}
.c5-side{background:linear-gradient(135deg,#2c1b14,#131315);border:1px solid #ffffff21;border-radius:20px;padding:clamp(22px,3.3vw,45px);min-width:0;overflow-wrap:anywhere}
.c5-side strong{display:block;font-size:clamp(35px,4.25vw,60px);line-height:1.1;font-weight:600;color:#ff9454;letter-spacing:-.058em}
.c5-side p:not(.r5-k),.c5-row{font-size:16px}
.c5-side label{display:flex;justify-content:space-between;margin:26px 0 0}
.c5-side input{accent-color:#ff8448;width:100%;margin-bottom:25px;height:26px}
.c5-row{display:flex;align-items:baseline;gap:18px;justify-content:space-between;padding:17px 0;border-top:1px solid var(--line5)}
.c5-row b{font-weight:560;font-size:20px;overflow-wrap:anywhere;text-align:right}
.c5-results{animation:r5-rise .55s both;display:grid;grid-template-columns:1fr 1fr;gap:6%;padding:50px 0 12px}
.c5-results h3{margin-bottom:22px}.c5-results>div{min-width:0}
.c5-results>div+div b{color:#ffab75}
.r5 .c5-explain{margin-top:24px;font-size:15px;max-width:82ch}
@media(max-width:800px){.c5-suite,.c5-results{grid-template-columns:1fr;gap:30px}.c5-row{font-size:14px}.c5-row b{font-size:17px}}

.roi-story{display:none}
@media(max-width:640px){
  .roi-story{display:flex;align-items:center;justify-content:center;height:114px;background:radial-gradient(ellipse at center,#ff610e1f,transparent 68%)}
  .roi-story + .r5-final{padding-top:20px}
  .roi-wire{width:calc(50% - 51px);height:84px;mask-image:linear-gradient(90deg,transparent,#000 52%)}
  .roi-wire.right{order:1;transform:scaleX(-1)}
  .roi-coin{width:102px;filter:drop-shadow(0 0 11px #ff64154d)}
  .roi-cash{opacity:0}
}
@media(max-width:640px) and (prefers-reduced-motion:no-preference){
  .roi-light{animation:roiTravel linear infinite}
  .roi-growth,.roi-cash,.roi-growth path{transform-box:fill-box;transform-origin:center;animation:roiBars 5s ease-in-out infinite}
  .roi-growth path{transform-origin:bottom;animation-name:roiRise}
  .roi-cash{animation-name:roiMoney}
  @keyframes roiTravel{to{stroke-dashoffset:-110}}
  @keyframes roiRise{0%,100%{transform:scaleY(.23)}20%,84%{transform:scaleY(1)}}
  @keyframes roiBars{0%,40%,100%{opacity:1;transform:scale(1)}50%,90%{opacity:0;transform:scale(.68)}}
  @keyframes roiMoney{0%,40%,100%{opacity:0;transform:scale(.68)}50%,90%{opacity:1;transform:scale(1)}}
}
`}</style>
        <section className="r5-wrap r5-hero">
          <div>
            <p className="r5-k">ROI estimator</p>
            <h1>
              What could you <span>win back?</span>
            </h1>
            <p>
              Model the value of unfinished inquiries using your monthly
              submissions, client value and ad spend. Adjust the recovery rate
              to see what changes.
            </p>
            <a className="r5-btn" href="#estimate">
              Run the numbers ↓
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
            <div className="c5-ring">
              <svg viewBox="0 0 200 200">
                {Array.from({ length: 72 }, (_, k) => (
                  <line
                    key={k}
                    x1="100"
                    x2="100"
                    y1="13"
                    y2={k % 6 ? 21 : 27}
                    stroke="#ffae71"
                    strokeWidth={k % 6 ? 1 : 2.5}
                    transform={'rotate(' + k * 5 + ' 100 100)'}
                  />
                ))}
                <path
                  d="M100 34a66 66 0 1 1 0 132a66 66 0 1 1 0-132"
                  stroke="#ff7f3b"
                  strokeWidth="5"
                  pathLength="100"
                  strokeDasharray="50 50"
                  strokeLinecap="round"
                  fill="none"
                />
              </svg>
              <strong>%</strong>
            </div>
          </div>
        </section>
        <section id="estimate" className="r5-wrap r5-part">
          <div className="c5-suite">
            <form
              onSubmit={(e) => {
                e.preventDefault()
                if (industry && submissions) {
                  setShowResults(true)
                  requestAnimationFrame(() =>
                    document
                      .getElementById('projection')
                      ?.scrollIntoView({
                        behavior: matchMedia('(prefers-reduced-motion:reduce)')
                          .matches
                          ? 'auto'
                          : 'smooth',
                        block: 'start',
                      }),
                  )
                }
              }}
            >
              <p className="r5-k">Your monthly numbers</p>
              <label>
                Industry
                <select
                  value={industry}
                  onChange={(e) => handleIndustryChange(e.target.value)}
                  required
                >
                  <option value="">Select your industry</option>
                  {INDUSTRIES.map((ind) => (
                    <option key={ind.value} value={ind.value}>
                      {ind.label}
                    </option>
                  ))}
                </select>
              </label>
              {[dealValue, monthlySubmissions, monthlyAdSpend].map((v, k) => (
                <label key={k}>
                  {
                    [
                      'Average client value ($)',
                      'Completed form submissions',
                      'Ad spend ($) · optional',
                    ][k]
                  }
                  <input
                    inputMode="numeric"
                    required={k === 1}
                    maxLength={12}
                    placeholder={['2,500', '30', '5,000'][k]}
                    value={v ? Number(v).toLocaleString('en-US') : ''}
                    onChange={(e) => {
                      ;[setDealValue, setMonthlySubmissions, setMonthlyAdSpend][
                        k
                      ](e.target.value.replace(/[^0-9]/g, ''))
                      setShowResults(false)
                    }}
                  />
                </label>
              ))}
              <button type="submit" disabled={!industry || !submissions}>
                Calculate my estimate →
              </button>
            </form>
            <div
              className="c5-side"
              id="projection"
              style={{ scrollMarginTop: 100 }}
            >
              <p className="r5-k">
                {showResults
                  ? 'Estimated monthly revenue'
                  : 'Recovery assumptions'}
              </p>
              {showResults ? (
                <>
                  <strong>
                    <CountUp
                      key={recoveredRevenue}
                      run={true}
                      value={recoveredRevenue}
                      format={formatCurrency}
                    />
                  </strong>
                  <p>
                    {closedFromRecovery} new customers at {formatCurrency(deal)}{' '}
                    each
                  </p>
                </>
              ) : (
                <h3>How many people might come back?</h3>
              )}
              <label htmlFor="recover-rate">
                Recovery rate <b>{recoveryRate}%</b>
              </label>
              <input
                type="range"
                id="recover-rate"
                min="0"
                max="100"
                value={recoveryRate}
                onChange={(e) => setRate(Number(e.target.value))}
              />
              {selected ? (
                <>
                  <div className="c5-row">
                    Abandonment rate<b>{abandonmentRate}%</b>
                  </div>
                  <div className="c5-row">
                    Close rate<b>{closeRate}%</b>
                  </div>
                  <div className="c5-row">
                    Mobile traffic<b>{mobileTraffic}%</b>
                  </div>
                </>
              ) : (
                <p>
                  Choose an industry to load sample abandonment, close and
                  mobile traffic rates. Replace the suggested client value with
                  your own.
                </p>
              )}
              {showResults && (
                <div className="c5-row">
                  Return on $397 monthly fee<b>{formatNum(monthlyROI)}%</b>
                </div>
              )}
            </div>
          </div>
          {showResults && (
            <>
              <div className="c5-results">
                {['Where visitors leave', 'If you follow up'].map(
                  (label, k) => (
                    <div key={label}>
                      <h3>{label}</h3>
                      {metrics
                        .slice(k ? 5 : 0, k ? 9 : 5)
                        .map(([name, v, money]) => (
                          <div key={name} className="c5-row">
                            {name}
                            <b>
                              <CountUp
                                run={true}
                                value={v}
                                format={money ? formatCurrency : formatNum}
                              />
                            </b>
                          </div>
                        ))}
                    </div>
                  ),
                )}
              </div>
              <div className="c5-row">
                Monthly Pro cost<b>{formatCurrency(recaptureCost)}</b>
              </div>
              <div className="c5-row">
                Cost per recovered lead
                <b>
                  {recoveredLeads
                    ? formatCurrency(costPerRecoveredLead)
                    : 'N/A'}
                </b>
              </div>
              <div className="c5-row">
                Estimated payback
                <b>{paybackDays ? paybackDays + ' days' : 'N/A'}</b>
              </div>
              {adSpend > 0 && (
                <div className="c5-row">
                  Ad spend per lead · before and after
                  <b>
                    {formatCurrency(costPerAcquisitionNow)} →{' '}
                    {formatCurrency(costPerAcquisitionWith)}
                  </b>
                </div>
              )}
              <p className="c5-explain">
                These estimates use illustrative industry assumptions and round
                to whole leads. Potential at risk counts every unfinished form
                at full client value. Estimated revenue applies both recovery
                and close rates. Return compares gross revenue with the monthly
                fee and excludes other costs.
              </p>
              <Link
                className="r5-btn"
                style={{ marginTop: 24 }}
                href="/start-trial"
              >
                Start your 7-day free trial →
              </Link>
            </>
          )}
        </section>
        <div className="roi-story" aria-hidden="true">
          {['left','right'].map((side,j)=>(
            <svg key={side} className={'roi-wire '+side} viewBox="0 0 600 140" preserveAspectRatio="none" fill="none">
              {[-2,-1,0,1,2].map(i=>{
                const d = 'M0 '+(70+13*i)+' C170 '+(70+50*i)+' 195 '+(70-34*i)+' 345 '+(70-9*i)+' S497 '+(70+19*i)+' 600 '+(70+4*i)
                return <g key={i} strokeLinecap="round">
                  <path d={d} stroke="#ff874c" strokeOpacity=".32" strokeWidth="1.6"/>
                  <path className="roi-light" d={d} pathLength="100" stroke="#ffb378" strokeWidth="3.3" strokeDasharray="5 105" style={{animationDelay: -((i+2)*1.31+j*.87)+'s',animationDuration: (3.9+i*.4)+'s'}}/>
                </g>
              })}
            </svg>
          ))}
          <svg className="roi-coin" viewBox="0 0 140 140" fill="none">
            <defs>
              <linearGradient id="roi-rim" x2=".4" y2="1"><stop stopColor="#fff3da"/><stop offset=".32" stopColor="#ffb174"/><stop offset=".8" stopColor="#ff6422"/><stop offset="1" stopColor="#ffba79"/></linearGradient>
              <linearGradient id="roi-glass" x2=".28" y2="1"><stop stopColor="#a14b22"/><stop offset=".42" stopColor="#401c11"/><stop offset="1" stopColor="#1d100c"/></linearGradient>
            </defs>
            <circle cx="70" cy="70" r="63" stroke="#ff9858" strokeOpacity=".5" strokeDasharray="1 5.6" strokeWidth="4"/>
            <circle cx="70" cy="70" r="54" stroke="#ff985843"/>
            <circle cx="70" cy="70" r="42" fill="url(#roi-glass)" stroke="url(#roi-rim)" strokeWidth="2.4"/>
            <g strokeLinecap="round" strokeLinejoin="round">
              <g className="roi-growth" strokeWidth="8">
                {[12,23,37].map((height,i)=><path key={height} style={{animationDelay:i*.13+'s'}} d={'M'+(51+i*19)+' 88v-'+height} stroke={['#ff7938','#ffa569','#ffe2b3'][i]}/>)}
              </g>
              <g className="roi-cash" stroke="#ffe2b3" strokeWidth="6">
                <path d="M84 56C78 46 55 48 55 60C55 73 85 66 85 80C85 92 62 94 55 84M70 43V97"/>
              </g>
            </g>
          </svg>
        </div>
        <section className="r5-final">
          <h2>
            See what happens
            <br />
            <span>before Submit.</span>
          </h2>
          <p>
            Follow one visitor from an unfinished form to a lead your team can
            act on.
          </p>
          <a href="/demo" className="r5-btn">
            Try the live demo →
          </a>
        </section>
      </main>
      <Footer />
    </>
  )
}
