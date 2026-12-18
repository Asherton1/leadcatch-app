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

function RoiNav(){
 const [index,setIndex]=useState(0)
 useEffect(()=>{
   const nodes=navItems.map(([id])=>document.getElementById(id))
   let raf=0
   function measure(){
     raf=0
     let current=0
     nodes.forEach((e,i)=>{if(e&&e.getBoundingClientRect().top<Math.max(190,innerHeight*.34))current=i})
     setIndex(current)
   }
   function queue(){if(!raf)raf=requestAnimationFrame(measure)}
   measure()
   window.addEventListener('scroll',queue,{passive:true})
   window.addEventListener('resize',queue)
   return ()=>{window.removeEventListener('scroll',queue);window.removeEventListener('resize',queue);cancelAnimationFrame(raf)}
 },[])
 return <nav aria-label="Calculator sections" className="pDock"><div>
   <i aria-hidden="true" style={{transform:'translateX('+index*100+'%)'}}/>
   {navItems.map(([id,label],i)=><a key={id} href={'#'+id} aria-current={index===i?'location':undefined} onClick={e=>{
     if(e.ctrlKey||e.shiftKey||e.metaKey||e.altKey)return
     e.preventDefault()
     history.replaceState(history.state,'','#'+id)
     document.getElementById(id)?.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})
   }}>
   <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={['M3 4h18v16H3zM3 10h18M7 15h3','M3 20h18M5 16v-4m6 4V8m6 8V4','M3 6l2 2 3-4m3 2h10M3 16l2 2 3-4m3 2h10','M4 3h16v18H4zM8 8h8M8 12h2m4 0h2M8 16h2m4 0h2'][i]}/></svg>{label}</a>)}
 </div></nav>
}
const navItems=[['estimate','Inputs'],['rates','Rates'],['breakdown','Results'],['method','Math']]
const plans=['Pro','Group','Multi','Network','Scale','Custom']
const fees=[397,897,1997,3997,6997,0]
const fmt=(v:number,d=2)=>v.toLocaleString('en-US',{maximumFractionDigits:d})
const usd=(v:number)=>(Math.abs(v)<.005?0:v).toLocaleString('en-US',{style:'currency',currency:'USD',minimumFractionDigits:0,maximumFractionDigits:2})
const num=(s:string)=>Number(s)||0

function Range({label,value,onChange,max=100}:{label:string;value:number;onChange:(v:number)=>void;max?:number}){
 return <label className="qRange"><span>{label}<b>{value}%</b></span>
 <input aria-label={label} type="range" min="0" max={max} value={value} aria-valuetext={value+' percent'} onChange={e=>onChange(+e.target.value)} style={{'--pct':value/max*100+'%'} as React.CSSProperties}/></label>
}
function Field({label,value,onChange,whole=false,optional=false}:{label:string;value:string;onChange:(v:string)=>void;whole?:boolean;optional?:boolean}){
 return <label>{label}<input inputMode={whole?'numeric':'decimal'} placeholder={optional?'Optional':'Enter a value'} value={value} onChange={e=>{
 const v=e.target.value.trim().replace(/[$, ]/g,'')
 if((whole?/^\d{0,7}$/:/^\d{0,8}(\.\d{0,2})?$/).test(v))onChange(v)
 }}/></label>
}
function Rows({rows}:{rows:string[][]}){
 return <dl>{rows.map(([k,v])=><div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
}
function Curve({capacity,fee,rate,choose,period,ready}:{period:number;ready:boolean;capacity:number;fee:number;rate:number;choose:(n:number)=>void}){
 // Linear sensitivity, with a zero line and a marker at the selected recovery rate.
 const limit=100
 const ceiling=capacity*limit/100
 const span=Math.max(ceiling,fee,1)
 const y=(n:number)=>162-138*n/span
 const x=12+456*rate/limit
 const z=y(fee),tip=y(capacity*rate/100)
 const line='M12 162L468 '+y(ceiling)
 return <div className="qPlot">
 <svg viewBox="0 0 480 200" aria-hidden="true">
 <defs>
 <linearGradient id="qCopper"><stop stopColor="#fa5924"/><stop offset="1" stopColor="#ffd39e"/></linearGradient>
 <linearGradient id="qWash" x2="0" y2="1"><stop stopColor="#ff792e" stopOpacity=".5"/><stop offset="1" stopColor="#ff6923" stopOpacity=".02"/></linearGradient>
 <pattern id="qDots" width="8" height="8" patternUnits="userSpaceOnUse"><circle cx="4" cy="4" r=".8" fill="#ffd7b9" opacity=".25"/></pattern>
 </defs>
 <rect x="12" y="16" width="456" height="146" fill="url(#qDots)"/>
 {Array.from({length:13},(_,i)=><line key={i} x1={12+i*38} x2={12+i*38} y1="16" y2="162" stroke="#ffffff10"/>)}
 <path d={line+'V162Z'} fill="url(#qWash)" opacity=".52"/>
 <path d={'M12 162L'+x+' '+tip+'V162Z'} fill="url(#qWash)"/>
 <path d={'M'+x+' '+tip+'V'+z} stroke="#ffad68" strokeOpacity=".34" strokeWidth="8"/>
 <path d={'M12 '+z+'H468'} stroke="#e6d4c5" strokeDasharray="4 5" opacity=".8"/>
 <path d={line} stroke="url(#qCopper)" strokeWidth="3.2" fill="none"/>
 <path d={line} stroke="#fff7dc" strokeWidth="3.5" pathLength="100" strokeDasharray="8 110" className="qBeam"/>
 <line x1={x} x2={x} y1={tip} y2="162" stroke="#ffc18b" strokeWidth="1.5"/>
 <g transform={'translate('+Math.max(51,Math.min(x,429))+' '+(tip<52?tip+32:tip-32)+')'}>
 <rect x="-36" y="-16" width="72" height="32" rx="8" stroke="#ff994a" fill="#291d18"/>
 <text y="6" fontSize="18" fontWeight="620" textAnchor="middle" fill="#ffbe8e">{rate}%</text></g>
 <circle cx={x} cy={tip} r="12" fill="#ff8038" opacity=".28"/>
 <circle cx={x} cy={tip} r="5.5" fill="#fff7dc" stroke="#ff7935" strokeWidth="3"/>
 {[0,1,2,3,4].map(i=><text key={i} x={12+i*114} y="189" fill="#d4cfd0" fontSize="16" textAnchor={i===0?'start':i===4?'end':'middle'}>{fmt(i*limit/4,1)}%</text>)}
 </svg>
 <div className="qLegend"><span>Client contribution<b>{ready?usd(capacity*rate/100*period):"N/A"}</b></span><span>Plan fee<b>{fee?usd(fee*period):"N/A"}</b></span></div>
 <Range label="Recovery rate" value={rate} onChange={choose}/>
 </div>
}
export default function CalculatorPage(){
 const [industry,setIndustry]=useState('')
 const [value,setValue]=useState('2000')
 const [count,setCount]=useState('30')
 const [spend,setSpend]=useState('')
 const [abandon,setAbandon]=useState(60)
 const [close,setClose]=useState(30)
 const [margin,setMargin]=useState(50)
 const [rate,setRate]=useState(15)
 const [plan,setPlan]=useState(0)
 const [quote,setQuote]=useState('')
 const [annual,setAnnual]=useState(false)
 const [edited,edit]=useState(false)
 const selected=INDUSTRIES.find(i=>i.value===industry)
 function preset(v:string){
   const p=INDUSTRIES.find(i=>i.value===v)
   setIndustry(v);setAbandon(p?.abandonmentRate??60);setClose(p?.avgCloseRate??30)
   if(!edited)setValue(String(p?.avgDeal??2000))
 }
 const fee=plan===5?num(quote):fees[plan]
 const ready=value!==''&&value!=='.'&&count!==''&&fee>0
 const sub=num(count),deal=num(value),ads=num(spend)
 const lost=sub*abandon/(100-abandon)
 const recovered=lost*rate/100,clients=recovered*close/100
 const revenue=clients*deal,perClient=deal*margin/100
 const capacity=lost*close/100*perClient
 const contribution=capacity*rate/100
 const net=contribution-fee,period=annual?12:1
 const threshold=capacity?fee*100/capacity:Infinity
 const thresholdLabel=threshold>100?'Out of reach':fmt(Math.ceil(threshold*100)/100)+'%'
 const profit=ready?usd(net*period):'N/A'
 const result=ready?fmt(net/fee*100,1)+'%':'N/A'
 const hint=fee<=0?'Enter your monthly quote.':'Enter client revenue and completed forms.'
 return <><BlogNav/><main id="roi">
 <style>{`#roi .pDock{position:sticky;top:96px;z-index:30;width:min(680px,94%);margin:auto;padding:6px;border-radius:20px;border:1px solid #ffffff26;background:linear-gradient(150deg,#242427ed,#111114f5);backdrop-filter:blur(22px);box-shadow:0 12px 34px #0008}
.pDock>div{position:relative;display:grid;grid-template-columns:repeat(4,1fr)}
#roi .pDock a{display:flex;position:relative;align-items:center;justify-content:center;height:48px;color:#bbbcc4;font-size:14px;gap:8px;font-weight:540;border-radius:14px}
#roi .pDock a:is([aria-current],:hover){color:white}
.pDock a[aria-current] svg{color:var(--orange)}
.pDock i{width:25%;position:absolute;inset:0 auto 0 0;background:linear-gradient(110deg,#4f2b1f,#2d201c);border:1px solid #ff804952;border-radius:14px;transition:transform .4s var(--ease)}

#roi{--orange:#ff945b;--ease:cubic-bezier(.2,.8,.25,1);--line:#ffffff21;background:#09090a;color:#fafafa;font-family:var(--font-geist-sans),sans-serif;letter-spacing:-.015em;overflow:clip}
#roi *{box-sizing:border-box;min-width:0}
#roi :is(h1,h2,h3,p,dl,dd){margin:0}
#roi :is(h1,h2,h3){font-weight:630;letter-spacing:-.058em;line-height:1.02;text-wrap:balance}
#roi h1{font-size:clamp(48px,5.2vw,78px)}
#roi h2{font-size:clamp(36px,4.1vw,60px)}
#roi h3{font-size:26px;margin-bottom:20px}
#roi em{color:#a5a4ab;font-style:normal}
#roi p{font-size:clamp(16px,1.23vw,19px);line-height:1.56;color:#bfbfc7;text-wrap:pretty}
#roi :is(h1,h2,p)+p{margin-top:18px;max-width:51ch}
#roi a{color:var(--orange);text-decoration:none}
#roi :focus-visible{outline:2px solid var(--orange);outline-offset:4px}
#roi .qWrap{width:min(1160px,90%);margin:auto}
#roi .qGrid{display:grid;grid-template-columns:1fr 1fr;align-items:center;gap:clamp(38px,6vw,92px)}
#roi .qHero{padding:clamp(120px,9.5vw,156px) 0 52px}
#roi .qK{font-size:11px;text-transform:uppercase;color:var(--orange);font-weight:650;letter-spacing:.15em}
#roi p.qK{margin-bottom:18px}
#roi .qK:before{content:'';display:inline-block;width:7px;height:7px;border-radius:50%;background:#ff7d39;box-shadow:0 0 14px #ff752a;margin-right:9px;vertical-align:1px}
#roi .qFields{display:grid;grid-template-columns:1fr 1fr;gap:18px 14px;margin-top:28px}
#roi label{display:block;font-size:14px;color:#dedde1;font-weight:510;line-height:1.4}
#roi :is(input,button,select){color:inherit;font:inherit}
#roi :is(input:not([type=range]),select){display:block;width:100%;margin-top:8px;background:#151517;border:1px solid #ffffff2b;color:white;border-radius:11px;font-size:16px;padding:0 13px;height:50px;color-scheme:dark;transition:border-color .25s}
#roi :is(button,select,input[type=range],summary){cursor:pointer}
#roi :is(input,select):hover{border-color:#ff945b99}
#roi .qRange{margin-top:23px}
#roi .qRange span,#roi .qTop,#roi dl>div,#roi .qEnd{display:flex;align-items:center;justify-content:space-between;gap:10px}
#roi .qRange b{font-size:18px;color:#ffab77;font-weight:600}
#roi input[type=range]{appearance:none;display:block;width:100%;height:32px;margin:3px 0;background:linear-gradient(90deg,#ff7537,#ffac74 var(--pct),#ffffff26 var(--pct)) center/100% 6px no-repeat}
#roi input[type=range]::-webkit-slider-thumb{appearance:none;background:#ffa66c;width:17px;height:17px;border-radius:50%;border:2px solid #ffe3c8;box-shadow:0 0 15px #ff692aa8}
#roi input[type=range]::-moz-range-thumb{background:#ffa66c;border:2px solid #ffe3c8;border-radius:50%}
#roi small{display:block;font-size:13px;color:#b5b4bd;line-height:1.55;margin-top:9px}
#roi .qCard{border:1px solid #ffffff29;border-radius:24px;padding:clamp(23px,2.7vw,38px);background:linear-gradient(140deg,#1b1b1f,#111113 80%);box-shadow:0 20px 54px #0005;container-type:inline-size;font-variant-numeric:tabular-nums}
#roi .qMain{background:radial-gradient(ellipse 89% 68% at 88% 27%,#ff79221a,transparent),linear-gradient(145deg,#1e1d20,#101012 77%);border-color:#ffae7a4a}
#roi .qTop{padding-bottom:18px;border-bottom:1px solid var(--line)}
#roi .qTabs{display:flex;padding:4px;background:#09090ba6;border:1px solid var(--line);border-radius:13px}
#roi button{border:0;background:transparent;padding:10px 14px;color:#bcbac2;font-size:13px;border-radius:9px;transition:.3s}
#roi button[aria-pressed=true]{color:#ffc093;background:linear-gradient(120deg,#523322,#2a201c);box-shadow:inset 0 0 0 1px #ffab7244}
#roi .qBig{display:block;line-height:1.1;font-weight:640;letter-spacing:-.062em;padding:19px 0 5px;overflow-wrap:anywhere;animation:qIn .42s var(--ease)}
#roi .qMain p{font-size:15px}
#roi .qPlot svg{display:block;width:100%;margin:12px 0 4px}
#roi .qBeam{animation:qTrace 3.8s ease-in-out infinite}
@keyframes qTrace{from{stroke-dashoffset:10}to{stroke-dashoffset:-108}}
@keyframes qIn{from{opacity:0;transform:translateY(8px)}}
#roi .qLegend{display:flex;gap:21px;font-size:12px;color:#cccbd1}
#roi .qLegend span{flex:1;overflow-wrap:anywhere}#roi .qLegend b{display:block;margin-top:4px;color:#f8f7f5;font-size:clamp(15px,4.4cqw,21px);letter-spacing:-.035em;font-weight:580}#roi .qLegend span:before{content:'';display:inline-block;width:17px;margin-right:7px;border-top:2px solid #ff9252;vertical-align:middle}
#roi .qLegend span+span:before{border-top:2px dashed #e6d4c5}
#roi .qStats{display:grid;grid-template-columns:1fr 1.2fr;border-top:1px solid var(--line);margin-top:14px;padding-top:21px;color:#c4c3cc;font-size:14px}
#roi .qStats div+div{border-left:1px solid var(--line);padding-left:20px}
#roi .qStats b{display:block;color:#ffae7b;margin-top:6px;font-size:clamp(19px,6cqw,32px);letter-spacing:-.045em;overflow-wrap:anywhere}
#roi .qInline{display:flex;flex-wrap:wrap;align-items:center;gap:10px;border-top:1px solid var(--line);padding-top:18px}#roi .qInline b{font-size:24px;letter-spacing:-.04em;color:#ffae79;overflow-wrap:anywhere}#roi .qBlock{padding:clamp(58px,7vw,104px) 0;border-top:1px solid var(--line)}
#roi section,#roi #projection{scroll-margin-top:180px}
#roi .qHero{scroll-margin-top:0}
#roi .pDock{margin-bottom:28px}
#roi .qCard>.qRange:first-child{margin-top:0}
#roi .qCard>.qRange+label:last-of-type{margin-top:24px}
#roi .qLedger{margin:38px 0 26px;gap:24px;align-items:stretch}
#roi dl>div{border-top:1px solid var(--line);padding:15px 0;color:#c3c3cb;font-size:15px}
#roi dd{color:white;text-align:right;font-weight:590;overflow-wrap:anywhere;max-width:56%}
#roi dl>div:last-child dd,#roi dl>div:nth-child(5) dd{color:#ffae79}
#roi .qBtn{display:inline-flex;padding:16px 22px;background:linear-gradient(#ff965f,#ff7137);color:#170d08;border-radius:12px;font-weight:620;white-space:nowrap}
#roi .qBtn:hover{filter:brightness(1.1)}
#roi .qEnd p{max-width:55ch}
#roi .qNotes details{border-bottom:1px solid var(--line);padding:20px 0}
#roi summary{font-weight:560;font-size:17px;line-height:1.4}
#roi summary::marker{color:var(--orange)}
#roi details p{font-size:15px;margin-top:14px;animation:qIn .4s var(--ease)}
#roi #method a{display:inline-block;margin-top:26px}
@media(max-width:900px){#roi .qWrap{width:min(610px,91%)}#roi .qGrid{grid-template-columns:1fr;gap:28px}#roi .qHero{padding:110px 0 36px}#roi .qEnd{align-items:start;flex-direction:column;gap:20px}#roi .pDock{top:82px}#roi .pDock a{flex-direction:column;font-size:12px;gap:5px;height:50px}}
@media(max-width:520px){#roi .qCard{padding:18px;border-radius:19px}#roi .qFields{gap:14px 8px}#roi label{font-size:13px}#roi .qFields :is(input,select){padding:0 7px}#roi .qStats{font-size:12px}#roi .qStats div+div{padding-left:11px}#roi .qLegend{gap:12px;font-size:11px}#roi button{padding:10px 9px}#roi .qK{font-size:10px}#roi .qTop{gap:4px}#roi dl>div{font-size:14px}#roi .qHero{padding-top:98px}}
@media(max-width:380px){#roi .qFields{grid-template-columns:1fr}#roi .qTop button{font-size:12px;padding:9px 7px}#roi .qLegend span:before{width:10px}#roi .qStats{font-size:11px}}
@media(prefers-reduced-motion:reduce){#roi *{animation:none!important;transition:none!important}}`}</style>
 <div className="qWrap">
 <section className="qGrid qHero" id="estimate">
 <div>
 <p className="qK">ROI calculator</p>
 <h1>What could you <em>win back?</em></h1>
 <p>Start with a sample or enter your monthly numbers. See what’s left after serving new clients and paying for ReCapture.</p>
 <div className="qFields">
 <label>Industry sample<select value={industry} onChange={e=>preset(e.target.value)}><option value="">General business</option>{INDUSTRIES.map(i=><option value={i.value} key={i.value}>{i.label}</option>)}</select></label>
 <label>Monthly plan<select value={plan} onChange={e=>setPlan(+e.target.value)}>{plans.map((p,i)=><option key={p} value={i}>{p}{i<5?' · '+usd(fees[i]):' quote'}</option>)}</select></label>
 <Field label="Revenue per client ($)" value={value} onChange={v=>{edit(v!=='');setValue(v)}}/>
 <Field label="Completed forms" whole value={count} onChange={setCount}/>
 {plan===5&&<Field label="Monthly quote ($)" value={quote} onChange={setQuote}/>}
 </div>
 <Range label="Contribution margin" value={margin} onChange={setMargin}/>
 <small>Enter the share left after direct costs. Use 50% if a $2,000 client costs $1,000 to serve.</small>
 </div>
 <div className="qCard qMain" id="projection">
 <div className="qTop"><span className="qK">Estimate</span><div className="qTabs">{['Monthly','Annual'].map((t,i)=><button key={t} aria-pressed={annual===!!i} onClick={()=>setAnnual(!!i)}>{t}</button>)}</div></div>
 <div aria-live="polite"><strong key={String(annual)+'-'+plan} className="qBig" style={{fontSize:profit.length>12?'clamp(18px,6cqw,36px)':profit.length>8?'10cqw':'14cqw'}}>{profit}</strong>
 <p>{ready?(annual?'Annual':'Monthly')+' contribution after the plan fee':hint}</p></div>
 <Curve period={period} ready={ready} capacity={capacity} rate={rate} fee={fee} choose={setRate}/>
 <div className="qStats"><div>Return on fee<b>{result}</b></div><div>Break-even recovery<b>{ready?thresholdLabel:'N/A'}</b></div></div>
 </div>
 </section></div>
 <RoiNav/>
 <div className="qWrap">
 <section id="rates" className="qGrid qBlock">
 <div><p className="qK">Recovery assumptions</p><h2>Which leads <em>become clients?</em></h2>
 <p>With {fmt(sub)} completed forms and {abandon}% abandonment, an estimated {fmt(lost)} inquiries went unfinished.</p>
 <p>At {rate}% recovery and a {close}% close rate, that’s <b>{fmt(clients,3)} additional paying clients per month</b> on average.</p>{ready&&<p className="qInline">After the monthly fee <b>{usd(net)}</b></p>}</div>
 <div className="qCard">
 <Range label="Form abandonment" value={abandon} max={99} onChange={setAbandon}/>
 <Range label="Unfinished forms recovered" value={rate} onChange={setRate}/>
 <Range label="Recovered leads that close" value={close} onChange={setClose}/>
 <Field label="Monthly ad spend ($)" optional value={spend} onChange={setSpend}/>
 <small>Ad spend only affects the cost-per-lead comparison. The model assumes your existing budget stays the same.</small>
 </div></section>
 <section id="breakdown" className="qBlock">
 <p className="qK">Monthly breakdown</p><h2>From form starts <em>to revenue.</em></h2>
 {ready?<><div className="qGrid qLedger">
 <div className="qCard"><h3>Lead recovery</h3><Rows rows={[
 ['Estimated starts',fmt(sub+lost)],['Completed forms',fmt(sub)],['Unfinished forms',fmt(lost)],['Estimated mobile drop-offs',fmt(lost*(selected?.mobileTraffic??65)/100)],['Recovered leads',fmt(recovered)],['New clients',fmt(clients,3)],
 ['Fee per recovered lead',recovered?usd(fee/recovered):'N/A'],
 ...(ads>0?[['Ad cost per lead before',sub?usd(ads/sub):'N/A'],['Ad cost per lead after',sub+recovered?usd(ads/(sub+recovered)):'N/A']]:[])
 ]}/></div>
 <div className="qCard"><h3>Return on recovery</h3><Rows rows={[
 ['Recovered revenue',usd(revenue)],['Direct costs',usd(contribution-revenue)],['Client contribution',usd(contribution)],[plans[plan]+' subscription',usd(-fee)],['After the fee',usd(net)],['Monthly clients to cover fee',perClient?fmt(Math.ceil(fee/perClient)):'Out of reach'],['Time to cover one fee',contribution>0?fmt(Math.max(1,Math.ceil(fee*30/contribution)))+' days':'N/A'],['Annual recovered revenue',usd(revenue*12)],['Annual contribution after fees',usd(net*12)]
 ]}/></div></div>
 <div className="qEnd"><p>{threshold>100?'Even full recovery won’t cover this fee at these assumptions.':net<0?'The current estimate falls short of the fee by '+usd(-net)+' per month.':'Estimated monthly contribution covers the fee with '+usd(net)+' left.'}</p><Link href="/pricing" className="qBtn">Compare plans →</Link></div></>:<p>{hint} <a href="#estimate">Edit inputs ↑</a></p>}
 </section>
 <section id="method" className="qGrid qBlock">
 <div><p className="qK">The math</p><h2>What goes into <em>your estimate?</em></h2>
 <p>Industry values are illustrative starting points. Your actual results depend on lead quality, follow-up and costs.</p>
 <Link href="/demo" className="qBtn">Try the live demo →</Link></div>
 <div className="qNotes">{[
 ['How are incomplete forms estimated?', 'Completed forms × abandonment rate ÷ completion rate. We use '+(selected?.mobileTraffic??65)+'% as an illustrative mobile share of unfinished forms. Mobile share does not affect revenue.'],
 ['Why are clients shown as decimals?', 'Unfinished forms × recovery rate × close rate gives an expected average. A result of 0.5 means roughly one new client every two months. Revenue uses the unrounded average. Counts are rounded for display.'],
 ['What does return on fee mean?', 'Multiply new clients by revenue per client and contribution margin. Subtract the subscription, then divide by the subscription for the return percentage. The model assumes these sales are incremental. It excludes other overhead, taxes and any extra follow-up costs outside your margin.'],
 ['How do I read the chart?', 'The copper line shows contribution before the fee at different recovery rates. The dotted line is your subscription. Where they meet, you break even. Both amounts scale by twelve for an annual view.'],
 ['What does payback assume?', 'Time to cover one monthly fee assumes contribution arrives evenly over 30 days. More than 30 days means the current pace doesn’t cover recurring monthly fees. Annual figures repeat the same month twelve times.']
 ].map(([q,a])=><details key={q}><summary>{q}</summary><p>{a}</p></details>)}
 <Link href="/start-trial" className="qTrial">Start your 7-day free trial →</Link></div>
 </section></div></main><Footer/></>
}
