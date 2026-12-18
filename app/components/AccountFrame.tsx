'use client'

import { useState, type ReactNode } from 'react'
import Link from 'next/link'
import Logo from './Logo'
import Footer from './Footer'

const marks={
 login:'M14 14a6 6 0 1 0-4-4L2 18v4h4v-3h3v-2h2Z M16 7h.1',
 mail:'M2 5h20v14H2Z M2 6l10 8L22 6',
 sent:'M2 8l10-6 10 6v13H2Z M2 8l10 7 10-7 M7 9l3 2 6-5',
 expired:'M4 4h16M4 20h16M6 4c0 6 6 6 6 8s-6 2-6 8M18 4c0 6-6 6-6 8s6 2 6 8',
 reset:'M5 10h14v11H5Z M8 10V7a4 4 0 0 1 8 0v3 M12 14v3'
}

export function SecretField({id,label,value,change,current=false,disabled=false}:{id:string;label:string;value:string;change:(value:string)=>void;current?:boolean;disabled?:boolean}){
 const [visible,show]=useState(false)
 return <div>
  <div className="acRow"><label htmlFor={id}>{label}</label>{current&&<Link href="/forgot-password">Forgot password?</Link>}</div>
  <div className="acInput">
   <input id={id} type={visible?'text':'password'} name={id} autoComplete={current?'current-password':'new-password'} minLength={current?undefined:8} required disabled={disabled} value={value} onChange={e=>change(e.target.value)} />
   <button type="button" onClick={()=>show(!visible)} aria-controls={id} aria-label={(visible?'Hide ':'Show ')+label.toLowerCase()}>{visible?'Hide':'Show'}</button>
  </div>
 </div>
}

export default function AccountFrame({stage,title,description,children}:{stage:keyof typeof marks;title:string;description:ReactNode;children:ReactNode}){
 return <>
  <main className="acPage">
   <style>{accountStyles}</style>
   <div className="acBrand"><Link href="/" aria-label="ReCapture home"><Logo/></Link></div>
   <section className="acPanel" aria-labelledby="acTitle">
    <div className="acIllustration" aria-hidden="true">
     <svg viewBox="0 0 480 116" preserveAspectRatio="none">
      {[-1,1].map(side=><g key={side} transform={side===1?'translate(480 116) rotate(180)':undefined}>
       {Array.from({length:12},(_,i)=><path key={i} d={`M-12 ${6+i*9} C90 ${-42+i*18},108 ${94+i*2},211 58`} fill="none" stroke="#ff874d" strokeOpacity={.1+i*.022} strokeWidth=".9"/>)}
       <path className="acGlint" d="M-12 51 C90 48,108 104,211 58" stroke="#ffbc86" fill="none" strokeWidth="2"/>
      </g>)}
     </svg>
     <div key={stage}><svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round"><path d={marks[stage]}/></svg></div>
    </div>
    <div className="acContent">
     <header aria-live="polite"><h1 id="acTitle">{title}</h1><p>{description}</p></header>
     {children}
    </div>
   </section>
  </main>
  <Footer/>
 </>
}

const accountStyles=`
.acPage{--ac:#ff8955;--muted:#b7b7bf;--line:#37373b;background:radial-gradient(ellipse at 50% 30%,#331b10,transparent 53%),#09090b;min-height:100svh;padding:clamp(24px,6vh,64px) 16px 48px;font:15px/1.55 var(--font-geist-sans,Geist),sans-serif;color:#fafafa}
.acPage *{box-sizing:border-box}
.acBrand{display:flex;justify-content:center;margin-bottom:clamp(24px,5vh,48px)}
.acPanel{max-width:470px;margin:auto;background:linear-gradient(140deg,#1b1b1e,#101012);border:1px solid var(--line);border-radius:22px;overflow:hidden;box-shadow:0 26px 72px #0006}
.acIllustration{position:relative;display:grid;place-items:center;height:112px;background:radial-gradient(ellipse at center,#70321466,transparent 68%)}
.acIllustration>svg{position:absolute;width:100%;height:100%;inset:0}
.acGlint{stroke-dasharray:32 280;filter:drop-shadow(0 0 4px #ff712b);animation:acFlow 4s ease-in-out infinite}
.acIllustration div{position:relative;display:grid;place-items:center;height:64px;width:64px;border-radius:19px;background:linear-gradient(145deg,#62371f,#1f1511 85%);color:#ff9965;border:1px solid #bb6c43;box-shadow:inset 0 1px #ffbb8777,0 8px 35px #0b0606;animation:acEnter .34s ease-out}
.acContent{padding:0 clamp(20px,6vw,40px) 30px;overflow-wrap:anywhere}
.acContent header{text-align:center;margin-bottom:25px}
.acContent h1{font-size:clamp(27px,6vw,34px);letter-spacing:-.045em;line-height:1.12;margin:0 0 12px;text-wrap:balance}
.acContent p{color:var(--muted);margin:0;text-wrap:pretty}
.acContent form,.acActions{display:grid;gap:19px}
.acRow,.acInput{display:flex;justify-content:space-between;align-items:center;gap:8px}
.acContent label,.acRow a{font-size:14px;font-weight:550}
.acPage button,.acPage input{font:inherit;color:inherit;background:none;border:0;padding:0}
.acPage button{cursor:pointer}
.acPage a,.acPage button.acText{color:var(--ac);text-decoration:none}
.acPage a:hover,.acText:hover{text-decoration:underline;text-underline-offset:4px}
.acInput{background:#0c0c0f;border:1px solid #434349;border-radius:10px;padding:0 14px;margin-top:7px}
.acInput input{display:block;font-size:16px;min-width:0;width:100%;min-height:50px;outline:none}
.acInput:focus-within{border-color:var(--ac);box-shadow:0 0 0 3px #ff75331f}
.acInput button{color:var(--muted);font-size:13px;min-height:44px;min-width:44px}
.acPage :is(button,a):focus-visible{outline:2px solid var(--ac);outline-offset:3px}
.acPage .acPrimary{display:block;width:100%;padding:14px 10px;border-radius:10px;background:linear-gradient(#ff945f,#ff7230);box-shadow:inset 0 1px #ffc69c;color:#1a0c05;font-weight:680;text-align:center;text-decoration:none}
.acPage button:disabled{cursor:wait;opacity:.65}
.acContent .acBottom{border-top:1px solid var(--line);margin-top:26px;padding-top:20px;text-align:center;font-size:14px}
.acContent [role=alert]{color:#ffb39a;font-size:14px}
.acContent .acHint{font-size:13px;margin:7px 0 0}
.acContent .acMatch{color:var(--ac)}
.acActions{text-align:center}
.acActions button{min-height:44px}
@keyframes acFlow{from{stroke-dashoffset:32}to{stroke-dashoffset:-280}}
@keyframes acEnter{from{opacity:.55;transform:scale(.85)}}
@media(prefers-reduced-motion:reduce){.acPage *{animation:none!important}}
@media(max-width:530px){.acIllustration{height:98px}.acIllustration div{height:55px;width:55px}.acPage{padding-inline:12px}.acPage .acRow a{font-size:13px}}
`
