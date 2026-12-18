'use client'

import BlogNav from '../components/BlogNav'
import Footer from '../components/Footer'
import { useEffect, useState } from 'react'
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
      desc: 'Capture unfinished forms, prioritize follow-up and see which campaigns brought in paying customers.',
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
      desc: 'See every location in one dashboard. Compare results by site and send follow-up under each location’s name.',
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
    cta: { label: 'Explore Enterprise', href: '/enterprise' },
  }
}

const CHOICES = [1, 2, 3, 4, 5]


const navItems = [['plans','Plans'],['value','Break-even'],['benefits','Features'],['questions','FAQ']]
const usd=(v:number)=>v.toLocaleString('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0})
const questions=[
  ['When will my card be charged?', 'Pro and Group include a seven-day trial. A card is required. Cancel before the trial ends to avoid a charge. Otherwise, the monthly price for your chosen plan starts on day eight.'],
  ['Which plan covers multiple locations?', 'Pro covers one website, including its pages, forms and subdomains. Group covers two to four locations. For five or more, Enterprise pricing depends on your footprint.'],
  ['Can I cancel anytime?', 'Yes. Cancel from your dashboard. If you cancel during a paid month, access continues through the end of that billing period.'],
  ['Do I need to replace my forms?', 'Keep your existing HTML forms. Add the tracking script directly or through Google Tag Manager, then test a sample inquiry.'],
  ['How does follow-up work?', 'Your team can review unfinished inquiries and set a recovery schedule. Email and AI voice callbacks are off until enabled. Voice is in beta and has not yet run on live traffic.'],
  ['Can I request a BAA?', 'A Business Associate Agreement is available on request and included with Enterprise. Contact hello@userecapture.com to discuss your setup before using protected health information.']
]
function PricingNav(){
 const [index,setIndex]=useState(0)
 useEffect(()=>{
   const nodes=navItems.map(([id])=>document.getElementById(id))
   let raf=0
   function measure(){
     raf=0
     let current=0
     nodes.forEach((e,i)=>{if(e&&e.getBoundingClientRect().top<Math.max(175,innerHeight*.34))current=i})
     setIndex(current)
   }
   function queue(){if(!raf)raf=requestAnimationFrame(measure)}
   measure()
   window.addEventListener('scroll',queue,{passive:true})
   window.addEventListener('resize',queue)
   return ()=>{window.removeEventListener('scroll',queue);window.removeEventListener('resize',queue);cancelAnimationFrame(raf)}
 },[])
 return <nav aria-label="Pricing sections" className="pDock"><div>
   <i aria-hidden="true" style={{transform:'translateX('+index*100+'%)'}}/>
   {navItems.map(([id,label],i)=><a key={id} href={'#'+id} aria-current={index===i?'location':undefined} onClick={e=>{
     if(e.ctrlKey||e.shiftKey||e.metaKey||e.altKey)return
     e.preventDefault()
     history.replaceState(history.state,'','#'+id)
     document.getElementById(id)?.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})
   }}>
   <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={['M3 4h18v16H3zM3 10h18M7 15h3','M3 20h18M5 16v-4m6 4V8m6 8V4','M3 6l2 2 3-4m3 2h10M3 16l2 2 3-4m3 2h10','M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M9 9a3 3 0 1 1 4 3q-1 0-1 2m0 3h.1'][i]}/></svg>{label}</a>)}
 </div></nav>
}
function PriceArt({sites}:{sites:number}){
 // Each footprint is [x, street level, half width, floors].
 const blocks = [
  [[120,116,38,6]],
  [[79,108,26,5],[161,108,26,4]],
  [[120,81,23,5],[74,118,23,3],[166,118,23,4]],
  [[120,77,21,5],[61,106,21,4],[179,106,21,4],[120,135,21,3]],
  [[120,74,20,6],[57,105,19,4],[183,105,19,5],[94,129,17,3],[146,129,17,4]]
 ][sites-1]
 const diamond=(w:number)=>'M0 '+(-w/2)+' l'+w+' '+w/2+' l-'+w+' '+w/2+' l-'+w+' -'+w/2+'Z'
 function tower(w:number,floors:number){
  const step=w*.27,h=step*floors
  return <g>
   {[-1,1].map(side=><g key={side} transform={'matrix('+side+' -.5 0 1 0 0)'}>
    <rect width={w} height={h} y={-h} fill={side===1?'url(#rcShade)':'url(#rcCopper)'}/>
    {Array.from({length:floors},(_,f)=><g key={f} transform={'translate(0 '+(-step*(f+1))+')'}>
     <rect width={w} height={step*.78} fill="#111118" opacity=".86"/>
     {Array.from({length:6},(_,j)=><rect key={j} x={(j+.18)*w/6} width={w*.125} y={step*.1} height={step*.57} fill={(f*7+j*3+side+2)%5<2?'#ffb175':'#80625a'} opacity={side===1 ? .47 : .95}/>)}
     <path d={'M0 0H'+w} stroke="#ffc89a" strokeOpacity=".54" strokeWidth=".6"/>
    </g>)}
    <rect className="rcSweep" width={w} height={step*.65} y={-step} fill="#ffad67" style={{'--rise':-(h-step)+'px'} as React.CSSProperties}/>
    <path d={'M0 0V-'+h} stroke="#ffca97" strokeWidth="1"/>
   </g>)}
   <g transform={'translate(0 '+(-h)+')'}>
    <path d={diamond(w)} fill="url(#rcRoof)" stroke="#ffcc9c" strokeWidth="1.25"/>
    <path d={diamond(w*.79)} fill="#241d20" stroke="#ffc598" strokeWidth=".7"/>
    <path d={diamond(w*.54)} fill="#ff772f" filter="url(#rcHaze)"/>
    <path d={diamond(w*.39)} fill="#ff9d58" stroke="#fff1d6"/>
   </g>
  </g>
 }
 return <svg className="pArt" aria-hidden="true" viewBox="0 0 240 184">
  <defs>
   <filter id="rcHaze" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="3"/></filter>
   <radialGradient id="rcAura"><stop stopColor="#ff6522" stopOpacity=".38"/><stop offset="1" stopColor="#ff6522" stopOpacity="0"/></radialGradient>
   {[
    ['rcCopper','#ff914f','#743620'],['rcShade','#ac502b','#27242a'],
    ['rcRoof','#fff0cf','#ff702c'],['rcRoad','#40312d','#17171c'],
    ['rcEdge','#141418','#ea6b35','#17171b']
   ].map(([id,...colors])=><linearGradient key={id} id={id} x2="100%" y2={id==='rcEdge'?'0%':'70%'}>{colors.map((color,i)=><stop key={i} offset={i/(colors.length-1)} stopColor={color}/>)}</linearGradient>)}
   <pattern id="rcGrid" width="24" height="12" patternUnits="userSpaceOnUse"><path d="M0 0L24 12M0 12L24 0" stroke="#ffbd94" strokeOpacity=".23" strokeWidth=".65"/></pattern>
  </defs>
  <rect width="240" height="184" fill="url(#rcAura)"/>
  <g transform="translate(120 109)">
   <path d={diamond(111)} transform="translate(0 11)" stroke="#ff6b22" strokeWidth="3" filter="url(#rcHaze)"/>
   <path d="M-112 0H112V10L0 66 -112 10Z" fill="url(#rcEdge)"/>
   <path d="M-112 5L0 61 112 5" stroke="#ff9e67" fill="none"/>
   <path d={diamond(112)} fill="url(#rcRoad)" stroke="#ffa16a"/>
   <path d={diamond(111)} fill="url(#rcGrid)"/>
   {[diamond(102),'M-51 -26L51 25M-51 26L51 -25',diamond(48)].map((d,i)=><g key={i} fill="none">
    <path d={d} stroke="#0e0d10" strokeWidth="5"/>
    <path d={d} stroke="#e86c36" strokeWidth=".85"/>
    <path d={d} className="pPulse" pathLength="100" stroke="#ff782e" strokeWidth="5" filter="url(#rcHaze)"/>
    <path d={d} className="pPulse" pathLength="100" stroke="#fff2ce" strokeWidth="1.65"/>
   </g>)}
  </g>
  {blocks.map(([x,y,w,n],i)=><g key={i} transform={'translate('+x+' '+y+')'}>
    <path d={diamond(w+6)} fill="#171318" stroke="#ff8a4d"/>
    <g className="rcBuild" style={{animationDelay:i*85+'ms'}}>
     {tower(w,n)}
     {sites===1&&<g transform="translate(0 -62)">{tower(19,3)}</g>}
    </g>
  </g>)}
 </svg>
}
function Details({rows}:{rows:string[][]}){
 const [active,set]=useState(-1)
 return <div className="pRows">{rows.map(([q,a],i)=><div key={q}>
   {a?<button type="button" aria-expanded={i===active} onClick={()=>set(i===active?-1:i)}>{q}<span aria-hidden="true">+</span></button>:<h3>{q}</h3>}
   {a&&<div className="pFold" aria-hidden={active!==i}><div><p>{a}</p></div></div>}
 </div>)}</div>
}

export default function PricingPage(){
 const [sites,pick]=useState(1)
 const [profit,change]=useState(1000)
 const [clients,count]=useState(1)
 const plan=resolve(sites)
 const enterprise=sites===5
 const fee=enterprise?1997:sites===1?PRO_MONTHLY:GROUP_MONTHLY
 const gross=clients*profit, limit=Math.max(fee,gross,1)
 const needed=Math.ceil(fee/profit)
 const features=enterprise?[
   ['Installation across your sites','Our team installs ReCapture across your locations.'],
   ['Location-level follow-up','Each location uses its own branding for recovery emails.'],
   ['Dedicated account contact','Work with one point of contact for your rollout and support.'],
   ['Business Associate Agreement','A BAA is included with your Enterprise agreement.']
 ]:plan.features.map(f=>[f==='Unlimited websites & locations'?'Coverage for two to four locations':f,FEATURE_INFO[f]||''])
 const choices=<div className="pPicks" role="group" aria-label="Number of locations">{CHOICES.map(n=><button type="button" key={n} aria-pressed={sites===n} onClick={()=>pick(n)}>{n===5?'5+':n}</button>)}</div>
 return <>
  <BlogNav/>
  <main id="rcPrice">
   <style>{`
#rcPrice{--orange:#ff7645;--line:#343436;--ash:#b9b9c1;--ease:cubic-bezier(.18,.78,.2,1);background:radial-gradient(ellipse 46% 560px at 78% 410px,#f95e131a,transparent),#0a0a0b;color:#fff;font-family:var(--font-geist-sans),sans-serif;letter-spacing:-.015em;overflow:clip}
#rcPrice *{box-sizing:border-box}
#rcPrice :is(p,h1,h2,h3){margin:0}
#rcPrice :is(h1,h2){font-weight:640;line-height:1.07;letter-spacing:-.058em;text-wrap:balance;margin:18px 0 22px}
#rcPrice h1{font-size:clamp(44px,4.7vw,68px)}
#rcPrice h2{font-size:clamp(34px,3.6vw,50px)}
#rcPrice h3{font-size:20px;font-weight:580;letter-spacing:-.035em}
#rcPrice em,#rcPrice .pText{font-style:normal;color:var(--orange)}
#rcPrice p{color:var(--ash);font-size:17px;line-height:1.58;max-width:43ch;text-wrap:pretty}
#rcPrice small{color:var(--ash);font-size:14px;font-weight:450;letter-spacing:-.01em;line-height:1.45}
#rcPrice button{font:inherit;cursor:pointer;background:none;color:inherit;border:0;padding:0;box-shadow:none}
#rcPrice :is(a,button,input):focus-visible{outline:2px solid #ff9a72;outline-offset:3px}
#rcPrice a{text-decoration:none}
#rcPrice .pWidth{width:min(1180px,91%);margin-inline:auto}
#rcPrice .pSplit{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);align-items:center;gap:clamp(36px,6vw,96px)}
#rcPrice .pHero{padding:clamp(126px,9vw,156px) 0 64px}
#rcPrice .pk{color:var(--orange);font-size:11px;font-weight:620;text-transform:uppercase;letter-spacing:.15em}
#rcPrice .pOptions{margin-top:28px;background:#111113;border-radius:16px;overflow:hidden;border:1px solid var(--line)}
#rcPrice .pOptions button{width:100%;display:grid;grid-template-columns:22px 1fr auto 22px;gap:14px;align-items:center;padding:15px 22px;text-align:left;color:var(--ash);border-radius:0!important;background:transparent!important}
#rcPrice .pOptions button+button{border-top:1px solid var(--line)}
#rcPrice .pOptions button:hover{background:#1c1c20!important}
#rcPrice .pOptions button[aria-pressed=true]{background:linear-gradient(110deg,#392018,#221a18)!important;color:white}
#rcPrice .pOptions button:focus-visible{outline-offset:-4px}
.pOptions button span:first-child{font-weight:650;font-size:11px;letter-spacing:.08em}
.pOptions button span:last-child{font-size:21px;transform:rotate(-45deg);transition:transform .3s}
.pOptions button[aria-pressed=true] span{color:var(--orange);transform:rotate(0)}
.pOptions b,.pOptions strong{font-size:18px;letter-spacing:-.035em;font-weight:570}
.pOptions b+small{display:block;margin-top:3px}
#rcPrice .pCard{padding:clamp(24px,3vw,40px);border:1px solid #ffffff28;border-radius:24px;background:linear-gradient(145deg,#1c1c1f,#101012 70%);box-shadow:0 24px 64px #0007;font-variant-numeric:tabular-nums;min-width:0}
#rcPrice .pBar,.pMath label,.pNet,.pMeasure>div:first-child,.pResult,.pEnd{display:flex;align-items:center;justify-content:space-between;gap:12px}
#rcPrice .pBar{padding-bottom:21px;border-bottom:1px solid var(--line)}
.pPicks{display:flex;gap:3px}
#rcPrice .pPicks button{width:44px;height:44px;border-radius:11px!important;color:#cccbd2;border:1px solid #ffffff12;background:#ffffff04!important;font-weight:550}
#rcPrice .pPicks button:hover{border-color:var(--orange)}
#rcPrice .pPicks button[aria-pressed=true]{background:#49291c!important;color:#ff9a69;border-color:#ff794477}
#rcPrice .pMoney{position:relative;isolation:isolate;container-type:inline-size;padding:34px 0 22px}


#rcPrice .pMoney[data-wide=true] .pDigits{font-size:clamp(36px,12cqw,62px)}
@container(max-width:410px){

#rcPrice .pMoney[data-wide=true] .pDigits small{font-size:13px}
}
@container(max-width:300px){


#rcPrice .pMoney[data-wide=true] .pDigits{font-size:32px}
#rcPrice .pMoney[data-wide=true] .pDigits small{font-size:12px}
}
.pDigits{font-size:clamp(46px,4.4vw,68px);letter-spacing:-.065em;line-height:1.08;font-weight:640;margin:15px 0 10px}
#rcPrice .pDigits small{font-size:17px}
#rcPrice .pPlan p{min-height:76px;font-size:16px;margin:6px 0 25px}
#rcPrice .pAction{display:flex;align-items:center;justify-content:center;gap:12px;padding:16px 20px;text-align:center;min-height:52px;border-radius:12px;background:linear-gradient(#ff8c54,#ff6b32);color:#170e08;font-weight:620;font-size:16px;letter-spacing:-.02em;box-shadow:0 8px 30px #ff702015}
#rcPrice .pAction:hover{filter:brightness(1.1)}
#rcPrice .pFine{display:block;margin:15px auto 0;min-height:40px;font-size:13px;max-width:44ch;text-align:center}
#rcPrice .pDock{position:sticky;top:96px;z-index:30;width:min(680px,94%);margin:auto;padding:6px;border-radius:20px;border:1px solid #ffffff26;background:linear-gradient(150deg,#242427ed,#111114f5);backdrop-filter:blur(22px);box-shadow:0 12px 34px #0008}
.pDock>div{position:relative;display:grid;grid-template-columns:repeat(4,1fr)}
#rcPrice .pDock a{display:flex;position:relative;align-items:center;justify-content:center;height:48px;color:#bbbcc4;font-size:14px;gap:8px;font-weight:540;border-radius:14px}
#rcPrice .pDock a:is([aria-current],:hover){color:white}
.pDock a[aria-current] svg{color:var(--orange)}
.pDock i{width:25%;position:absolute;inset:0 auto 0 0;background:linear-gradient(110deg,#4f2b1f,#2d201c);border:1px solid #ff804952;border-radius:14px;transition:transform .4s var(--ease)}
#rcPrice .pBlock{padding-block:clamp(66px,7vw,105px);scroll-margin-top:150px}
#rcPrice .pBlock+.pBlock{border-top:1px solid #ffffff17}
#rcPrice .pTop{align-items:start}
.pMath input{width:100%;accent-color:var(--orange);height:40px;margin:6px 0 17px;cursor:pointer}
.pMath label,.pNet,.pMeasure{font-size:16px;color:#ceced4}
.pMath b{font-weight:570;color:white}
.pMath label b{font-size:21px}
.pMeasure{margin:12px 0 20px}
.pTrack{height:7px;background:#ffffff15;border-radius:3px;overflow:hidden;margin-top:10px}
.pTrack i{display:block;height:100%;background:#ff7947;transform-origin:left;transition:transform .4s var(--ease)}
.pMeasure+.pMeasure i{background:#c2c1cc}
.pNet{border-top:1px solid var(--line);padding:18px 0 10px;flex-wrap:wrap}
.pNet strong{color:white;font-weight:600;font-size:32px;letter-spacing:-.05em}
.pResult{justify-content:start;gap:20px;margin:24px 0 8px;max-width:320px;line-height:1.45}
.pResult strong{color:var(--orange);font-size:64px;letter-spacing:-.06em;font-weight:600;line-height:1}
#rcPrice .pText{display:inline-block;padding:14px 0;font-weight:550;font-size:15px}
#rcPrice .pText:hover{text-decoration:underline}
.pTop .pPicks{margin-top:20px}
.pRows>div{border-bottom:1px solid var(--line)}
#rcPrice .pRows button,#rcPrice .pRows h3{width:100%;text-align:left;display:flex;justify-content:space-between;align-items:center;gap:16px;font-weight:530;letter-spacing:-.024em;font-size:17px;line-height:1.4;padding:18px 0}
.pRows button span{color:var(--orange);font-size:22px;transition:transform .25s}
.pRows button[aria-expanded=true] span{transform:rotate(45deg)}
.pFold{display:grid;grid-template-rows:0fr;transition:grid-template-rows .36s var(--ease)}
.pFold>div{overflow:hidden}
.pFold[aria-hidden=false]{grid-template-rows:1fr}
#rcPrice .pFold p{max-width:none;padding-bottom:20px;font-size:15px}
#rcPrice .pSub{font-size:26px;margin:64px 0 20px}
.pPromises{display:grid;grid-template-columns:repeat(3,1fr);gap:12px}
.pPromises>div{padding:24px;background:#131315;border:1px solid #ffffff17;border-radius:16px}
#rcPrice .pPromises p{font-size:15px;margin-top:8px}
.pClose{text-align:center;background:radial-gradient(ellipse at 50% 100%,#ff6e2221,transparent 70%)}
.pEnd{justify-content:center;gap:24px;flex-wrap:wrap;margin-top:32px}
.pArt{position:absolute;width:49%;height:100%;right:-3%;top:0;pointer-events:none}
#rcPrice .pMoney[data-wide=true] .pArt{width:44%}
@container(max-width:465px){
#rcPrice .pMoney .pArt{width:46%;right:-4%;top:-7%}
#rcPrice .pMoney[data-wide=true] .pArt{width:40%}
}
@container(max-width:380px){
#rcPrice .pMoney .pArt,#rcPrice .pMoney[data-wide=true] .pArt{display:block;position:static;width:100%;height:142px;margin:-10px auto 14px}
}
.rcSweep{opacity:0}
@keyframes rcLift{from{opacity:0;transform:translateY(10px) scaleY(.12)}to{opacity:1;transform:none}}
@keyframes rcLight{0%,54%,100%{opacity:0}8%,35%{opacity:.82}0%{transform:translateY(0)}50%,100%{transform:translateY(var(--rise))}}
@media(prefers-reduced-motion:no-preference){.rcBuild{animation:rcLift .62s cubic-bezier(.2,.85,.2,1) both}.rcSweep{animation:rcLight 3s ease-in-out infinite}}
.pPulse{stroke-dasharray:10 40}
@keyframes pStream{to{stroke-dashoffset:-100}}
@keyframes pIn{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:none}}
@media(prefers-reduced-motion:no-preference){.pPulse{animation:pStream 2.4s linear infinite}.pSwitch,.pResult strong{animation:pIn .36s var(--ease) both}}
@media(prefers-reduced-motion:reduce){#rcPrice *{transition:none!important}}
@media(max-width:920px){
#rcPrice .pWidth{width:min(610px,calc(100% - 40px))}
#rcPrice .pHero{padding:105px 0 44px}
#rcPrice .pSplit{grid-template-columns:minmax(0,1fr);gap:26px}
#rcPrice .pPromises{grid-template-columns:repeat(2,1fr)}
#rcPrice .pDock{top:82px}
#rcPrice h1{font-size:clamp(35px,10vw,52px)}
#rcPrice .pBlock{padding-block:52px}
}
@media(max-width:540px){
#rcPrice .pCard{padding:20px;border-radius:20px}
#rcPrice .pOptions button{padding:13px;gap:8px;grid-template-columns:17px 1fr auto 17px}
#rcPrice .pOptions :is(strong,b){font-size:15px}
#rcPrice .pOptions small{font-size:12px}
#rcPrice .pOptions strong small{display:none}
#rcPrice .pBar{flex-wrap:wrap;gap:10px;font-size:14px}
#rcPrice .pPicks button{width:39px}
#rcPrice .pDock a{flex-direction:column;gap:4px;font-size:12px;height:52px}
#rcPrice .pPromises{grid-template-columns:1fr}
#rcPrice .pPlan p{min-height:0}

#rcPrice .pMoney{padding:24px 0 15px}
#rcPrice .pDigits{font-size:40px}
#rcPrice .pDigits small{font-size:14px}
#rcPrice .pAction{padding-inline:10px;font-size:15px}
#rcPrice .pHero p,.pMath label,.pMeasure{font-size:15px}
.pEnd{flex-direction:column;gap:6px}
}
`}</style>
   <section className="pWidth pSplit pHero" id="plans">
     <div>
       <div className="pk">Plans &amp; pricing</div>
       <h1>Simple pricing.<br/><em>Room to grow.</em></h1>
       <p>Compare monthly plans by location count.</p>
       <div className="pOptions" role="group" aria-label="Choose a plan">
         {[1,2,5].map((n,i)=>{
           const option=resolve(n)
           return <button key={n} type="button" aria-pressed={plan.name===option.name} onClick={()=>pick(n===2&&sites>1&&sites<5?sites:n)}>
             <span>0{i+1}</span><div><b>{option.name}</b><small>{['One website','2–4 locations','5+ locations'][i]}</small></div>
             <strong>{option.price}<small> / mo</small></strong><span aria-hidden="true">→</span>
           </button>
         })}
       </div>
     </div>
     <div className="pCard pPlan">
       <div className="pBar"><span>Locations</span>{choices}</div>
       <div key={sites} className="pSwitch" aria-live="polite">
         <div className="pMoney" data-wide={enterprise}><PriceArt sites={sites}/><div className="pk">{plan.name} · {enterprise?'5+ locations':plan.scope}</div>
          <div className="pDigits">{enterprise&&<small>From </small>}{usd(fee)}<small> / mo</small></div>
          <small>{enterprise?'Custom quote by location count':sites===1?'All forms, pages and subdomains':(fee/sites).toLocaleString('en-US',{style:'currency',currency:'USD'})+' per location on average'}</small>
         </div>
         <p>{plan.desc}</p>
       </div>
       <Link className="pAction" href={plan.cta.href}>{plan.cta.label} <span aria-hidden="true">→</span></Link>
       <small className="pFine">{enterprise?'Review rollout options and request a tailored quote.':'Card required. Cancel before day 8 to avoid a charge. Then '+usd(fee)+'/month. Cancel anytime.'}</small>
     </div>
   </section>
   <PricingNav/>
   <section id="value" className="pWidth pSplit pBlock">
     <div><div className="pk">Monthly break-even · {plan.name}</div>
       <h2>How many new customers <em>cover the cost?</em></h2>
       <p>Use your profit per customer after direct costs. Adjust the number of extra customers you expect in a month.</p>
       <div className="pResult" aria-live="polite"><strong key={needed}>{needed}</strong><span>{needed===1?'extra customer':'extra customers'} to cover {enterprise?'the starting fee of ':''}{usd(fee)} a month.</span></div>
       <Link href="/calculator" className="pText">Explore the full ROI calculator →</Link>
     </div>
     <div className="pCard pMath" data-recapture="ignore">
       <label htmlFor="pProfit">Profit per customer <b>{usd(profit)}</b></label>
       <input type="range" id="pProfit" min="50" max="5000" step="50" value={profit} aria-valuetext={usd(profit)} onChange={e=>change(+e.target.value)}/>
       <label htmlFor="pClients">Extra customers <b>{clients}</b></label>
       <input type="range" id="pClients" min="0" max="40" value={clients} onChange={e=>count(+e.target.value)}/>
       {[gross,fee].map((v,i)=><div className="pMeasure" key={i}><div>{i===0?'Additional profit':plan.name+(enterprise?' starting fee':' fee')}<b>{usd(v)}</b></div><div className="pTrack"><i style={{transform:'scaleX('+v/limit+')'}}/></div></div>)}
       <div className="pNet"><span>After subscription</span><strong>{usd(gross-fee)}</strong></div>
       <small>Illustration based on {enterprise?'the Enterprise starting price':'your inputs'}. Actual results vary.</small>
     </div>
   </section>
   <section className="pBlock pWidth" id="benefits">
     <div className="pSplit pTop"><div><div className="pk">Plan details</div><h2>What’s included <em>in {plan.name}?</em></h2>
      <p>Choose your location count to compare coverage.</p>{choices}
      <Link href={plan.cta.href} className="pText">{plan.cta.label} →</Link></div>
      <div className="pSwitch" key={plan.name}><Details rows={features}/></div></div>
     <h3 className="pSub">Included in every plan</h3>
     <div className="pPromises">{PROMISES.map(([name,description])=><div key={name}><h3>{name}</h3><p>{description}</p></div>)}</div>
   </section>
   <section className="pBlock pWidth pSplit pTop" id="questions">
     <div><div className="pk">Before you start</div><h2>Questions about <em>your plan?</em></h2><Link href="/faq" className="pText">Browse all questions →</Link></div>
     <Details rows={questions}/>
   </section>
   <section className="pClose pBlock"><div className="pWidth">
     <h2>See a lead go from<br/><em>inquiry to payment.</em></h2>
     <div className="pEnd"><Link className="pAction" href="/dashboard-tour">Take the dashboard tour →</Link><Link className="pText" href="/demo">Try the live demo →</Link></div>
   </div></section>
  </main>
  <Footer/>
 </>
}
