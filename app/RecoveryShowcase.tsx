'use client'

import { useEffect, useRef, useState } from 'react'

const cases = [
  {
    name: 'Recovery Proof', title: 'See which inquiries became paying clients.',
    copy: 'Follow one unfinished consultation request from a Google ad to a booked appointment and a payment your team logged.',
    label: 'Payment logged', amount: '$3,750', buyer: 'Sarah Mitchell', source: 'Google Ads',
    events: [['Form left unfinished', '9:12 AM'], ['Replied to follow-up', '9:26 AM'], ['Consultation booked', '10:04 AM'], ['Payment logged', '$3,750']],
    note: 'Your team records each outcome on the original inquiry.',
  },
  {
    name: 'Refunds', title: 'What did you actually keep?',
    copy: 'A $3,750 payment came in. Then $750 went back to the customer. Compare the sale with the net payment in one place.',
    label: 'Net payment', amount: '$3,000', buyer: 'Sarah Mitchell', source: 'Invoice 0002',
    events: [['Original sale', '$3,750'], ['Payment received', '$3,750'], ['Refund issued', '−$750'], ['Net after refund', '$3,000']],
    note: 'Stripe preview · The $750 refund is already deducted.',
  },
  {
    name: 'Installments', title: 'See what’s still outstanding.',
    copy: 'A customer pays the first half of a $1,250 invoice. See the $625 collected and the $625 still due without counting the same sale twice.',
    label: 'Payment received', amount: '$625', buyer: 'Jordan Ellis', source: 'Invoice 0003',
    events: [['Invoice total', '$1,250'], ['First installment', '$625'], ['Second installment', 'Pending'], ['Outstanding', '$625']],
    note: 'Stripe preview · Only the first installment has been paid.',
  },
]

export default function RecoveryShowcase() {
  const [active, select] = useState(0)
  const [replay, restart] = useState(0)
  const [seen, show] = useState(false)
  const root = useRef<HTMLElement>(null)
  const item = cases[active]
  useEffect(() => {
    if (!root.current || !('IntersectionObserver' in window)) { show(true); return }
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) { show(true); observer.disconnect() }
    }, { threshold: 0.15 })
    observer.observe(root.current)
    return () => observer.disconnect()
  }, [])
  return (
    <section ref={root} id="recovery-proof" aria-labelledby="rp-title" className="rpShow">
      <div className="dir-wrap">
        <div className="rpCopy">
          <p className="dir-eyebrow">Recovery Proof</p>
          <h2 id="rp-title">From unfinished form<br/>to <em>money collected.</em></h2>
          <div className="rpChoices" role="group" aria-label="Choose a sample inquiry">
            {cases.map((c,i) => (
              <button type="button" key={c.name} aria-pressed={i===active} aria-controls="rp-card"
                onClick={() => { select(i); restart(v=>v+1) }}>
                <span>0{i+1}</span>{c.name}<b aria-hidden="true">
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M3 12h18m-7-7 7 7-7 7" />
                  </svg>
                </b>
              </button>
            ))}
          </div>
          <div aria-live="polite" className="rpCaption">
            <h3>{item.title}</h3><p>{item.copy}</p>
          </div>
        </div>
        <div id="rp-card" className="rpCard">
          <header><span><i/> Sample inquiry</span>
            <button type="button" aria-label="Replay sample animation" onClick={()=>restart(v=>v+1)}>
              <svg width="15" height="15" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><path d="M3 3v5h5M3.3 8a7 7 0 1 1 .4 5"/></svg>Replay
            </button>
          </header>
          <div key={active+'-'+replay+'-'+seen} className={seen?'rpRun':''}>
            <div className="rpBuyer"><b>{item.buyer}</b><span>{item.source}</span></div>
            <div className="rpMoney"><span>{item.label}</span><strong>{item.amount}</strong></div>
            {active===0 ? <div className="rpTrail" aria-hidden="true">{['Captured','Replied','Booked','Paid'].map(s=><span key={s}>{s}</span>)}</div> :
            <div className="rpBreakdown">
              <div className="rpBar" aria-hidden="true"><i style={{width:active===1?'80%':'50%'}}/></div>
              <div><span>{active===1?'80% kept':'50% paid'}</span><span>{active===1?'20% refunded':'50% due'}</span></div>
            </div>}
            <ol>{item.events.map(([name,value],i)=><li key={name} style={{animationDelay:(0.16+i*0.32)+'s'}}><span>{name}</span><b>{value}</b></li>)}</ol>
            <p className="rpNote">{item.note}</p>
          </div>
        </div>
      </div>
      <style>{`
.rpShow{background:#0a0a0b;color:#fafafa;padding:clamp(64px,8vw,124px) clamp(20px,4vw,54px);scroll-margin-top:66px;position:relative;isolation:isolate;overflow:hidden;border-block:1px solid #222}
.rpShow .dir-wrap{display:grid;grid-template-columns:1fr 1fr;align-items:center;gap:clamp(34px,7vw,106px)}
.rpShow .rpCopy,.rpShow .rpCard{min-width:0}
.rpShow h2{color:#fff;font-size:clamp(34px,3.65vw,56px);letter-spacing:-.061em;line-height:1.07;font-weight:640;margin:16px 0 32px}
.rpShow h2 em{color:#ff7645;font-style:normal}
.rpShow button{font:inherit;cursor:pointer;color:inherit;background:none;border:0;padding:0;display:flex;align-items:center}
.rpShow button:focus-visible{outline:2px solid #ff8757;outline-offset:3px}
.rpShow .rpChoices button{gap:14px;width:100%;font-size:18px;letter-spacing:-.03em;color:#b3b3b8;text-align:left;box-sizing:border-box}
@media(min-width:801px){
#recovery-proof .rpChoices{border:1px solid #343436;border-radius:14px!important;overflow:hidden;background:#111113}
#recovery-proof .rpChoices button{display:grid;grid-template-columns:22px minmax(0,1fr) 22px;align-items:center;min-height:66px;padding:12px 22px;border:0;border-radius:0!important;box-shadow:none!important;line-height:1.35;font-weight:520;background:transparent!important;transition:color .18s,background-color .18s}
#recovery-proof .rpChoices button+button{border-top:1px solid #323235}
#recovery-proof .rpChoices button span{font-variant-numeric:tabular-nums;letter-spacing:.08em;color:#99999f}
#recovery-proof .rpChoices button:hover{background:#1d1d20!important;color:white}
#recovery-proof .rpChoices button[aria-pressed=true]{color:white;background:linear-gradient(100deg,#321f18,#201917)!important}
#recovery-proof .rpChoices button[aria-pressed=true] span{color:#ff8657}
#recovery-proof .rpChoices button:focus-visible{outline-offset:-4px}
}

.rpChoices button span,.rpCard header span,.rpMoney span{font-size:11px;letter-spacing:.12em;font-weight:620;text-transform:uppercase}
.rpChoices button b{display:grid;place-items:center;width:22px;height:22px}
.rpChoices button b svg{transform:rotate(-45deg);transform-origin:center}
@media(prefers-reduced-motion:no-preference){.rpChoices button b svg{transition:transform .22s ease}}
.rpShow .rpChoices button:is([aria-pressed=true],:hover){color:white}
.rpChoices button[aria-pressed=true] :is(span,b){color:#ff7645}
.rpChoices button[aria-pressed=true] b svg{transform:rotate(0deg)}
.rpCaption{margin-top:28px;min-height:130px}
.rpCaption h3{font-size:21px;letter-spacing:-.035em;line-height:1.25;font-weight:590;color:white;margin:0 0 9px}
.rpCaption p{font-size:16px;line-height:1.6;color:#aeafb6;margin:0;max-width:46ch}
.rpShow .rpCard{position:relative;background:linear-gradient(155deg,#1a1a1c,#101012 68%);border:1px solid #39393d;border-radius:24px;box-shadow:0 28px 65px #0006;padding:0 clamp(22px,3vw,42px) 28px;font-variant-numeric:tabular-nums}
.rpCard:before{content:"";position:absolute;inset:-30%;background:radial-gradient(ellipse,#ff682525,transparent 68%);z-index:-1;pointer-events:none}
.rpCard header,.rpBuyer,.rpCard li,.rpBreakdown>div:last-child{display:flex;justify-content:space-between;align-items:center;gap:10px}
.rpCard header{height:62px;border-bottom:1px solid #ffffff1c;color:#bbbcc2}
.rpCard header i{display:inline-block;width:7px;height:7px;background:#ff7645;box-shadow:0 0 12px #ff764590;border-radius:100%;margin-right:9px}
.rpShow .rpCard header button{font-size:13px;gap:6px;min-height:44px}
.rpCard header button:hover{color:white}
.rpBuyer{padding:22px 0 24px;font-size:15px;color:white}
.rpBuyer span{color:#bbbcc2;font-size:13px}
.rpMoney span{color:#b9bac1}
.rpMoney strong{display:block;font-size:clamp(50px,5.4vw,80px);font-weight:580;letter-spacing:-.064em;line-height:1.12;color:white}
.rpTrail,.rpBreakdown{height:44px;margin:23px 0 16px;font-size:12px;color:#c6c6cd}
.rpTrail{display:flex;justify-content:space-between;position:relative}
.rpTrail:before,.rpTrail:after{content:"";position:absolute;top:5px;left:5px;right:5px;height:2px;background:#363639}
.rpTrail:after,.rpBar i{background:#ff7645;transform-origin:left}
.rpTrail span{display:flex;flex-direction:column;gap:9px;align-items:center;z-index:1}
.rpTrail span:first-child{align-items:flex-start}.rpTrail span:last-child{align-items:flex-end}
.rpTrail span:before{content:"";width:12px;height:12px;border-radius:100%;background:#ff7645;box-shadow:0 0 0 4px #1a1a1c}
.rpBar{height:10px;background:repeating-linear-gradient(120deg,#48484d 0 2px,#2a2a2d 2px 6px);overflow:hidden;border-radius:6px;margin:0 0 9px}
.rpBar i{display:block;height:100%}
.rpCard ol{padding:0;margin:0;list-style:none}
.rpCard li{padding:12px 0;border-top:1px solid #ffffff14;font-size:14px;color:#b7b7bf;line-height:1.4}
.rpCard b{font-weight:550;color:white}
.rpCard li:last-child b{color:#ff895a}
.rpCard .rpNote{color:#b9b9bf;font-size:13px;line-height:1.45;margin:12px 0 0}
@keyframes rpEnter{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
@keyframes rpFill{from{transform:scaleX(0)}to{transform:scaleX(1)}}
@media(prefers-reduced-motion:no-preference){
.rpRun .rpTrail span,.rpRun li,.rpRun .rpMoney strong,.rpRun .rpNote{animation:rpEnter .46s ease both}
.rpRun .rpTrail span:nth-child(2){animation-delay:.38s}.rpRun .rpTrail span:nth-child(3){animation-delay:.72s}.rpRun .rpTrail span:last-child{animation-delay:1.08s}.rpRun .rpNote{animation-delay:1.32s}
.rpRun .rpTrail:after,.rpRun .rpBar i{animation:rpFill 1.17s .12s ease-in-out both}
}
@media(max-width:800px){
.rpShow .dir-wrap{grid-template-columns:minmax(0,1fr);gap:22px}
.rpShow #rp-title{font-size:clamp(26px,8.7vw,42px)!important;letter-spacing:-.061em!important;line-height:1.09!important;margin:12px 0 24px}
.rpShow .rpChoices{display:flex;gap:6px;flex-wrap:wrap}
.rpShow .rpChoices button{border:1px solid #414145;border-radius:9px;width:auto;min-height:44px;padding:8px clamp(6px,2vw,10px);font-size:13px}
.rpShow .rpChoices button[aria-pressed=true]{background:#ff76451a;border-color:#ff7645;color:#ff926a}
.rpChoices button span,.rpChoices button b{display:none}
.rpCaption{margin-top:20px;min-height:0}
.rpCaption p{font-size:15px}
.rpCard li{font-size:13px}.rpShow .rpCard{padding-inline:18px}
.rpTrail{font-size:11px}
}
      `}</style>
    </section>
  )
}
