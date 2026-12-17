'use client'

import { type ReactNode, useCallback, useLayoutEffect, useEffect, useRef, useState } from 'react'

const cases = [
  {
    name: 'Recovery Proof', title: 'See which inquiries became paying clients.',
    copy: 'Sarah clicked a Google ad and left the form unfinished. Watch how a follow-up turned into a $3,750 payment.',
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

const chapters = [
  ['Captured','Replied','Booked','Paid'],
  ['Sale','Paid','Refund','Net'],
  ['Invoice','Paid','Pending','Balance'],
]
const paths = {
  form:'M6 3h12a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1ZM9 8h6M9 12h6M9 16h3',
  chat:'M21 11a9 8 0 0 1-9 8 10 10 0 0 1-4-1L3 21l1.5-5.5A9 8 0 1 1 21 11ZM8 11h.2m3.7 0h.2m3.7 0h.2',
  date:'M4 5h16v16H4zM8 3v4m8-4v4M4 10h16M9 15l2 2 4-4',
  card:'M3 5h18v14H3zM3 10h18M7 15h3',
  back:'M9 5l-6 6 6 6M3 11h11a6 6 0 0 1 6 6v2',
  check:'M4 12l5 5L20 6',
  clock:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM12 7v5l4 2',
  replay:'M4 4v6h6M4 10a8 8 0 1 1 1 7',
  pause:'M8 5v14m8-14v14',play:'M6 4l13 8-13 8z'
}
function Glyph({name}:{name:keyof typeof paths}) {
  return <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={name==='pause'?3:1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[name]}/></svg>
}
const icons = [
  ['form','chat','date','check'],
  ['card','check','back','check'],
  ['form','card','clock','clock']
] as const
const money = new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0})
const duration = 9600

function SceneSwap({chapter,children}:{chapter:number;children:ReactNode}){
  const last=useRef({chapter,children})
  const [exit,setExit]=useState<{content:ReactNode;from:number}|null>(null)
  useLayoutEffect(()=>{
    const prev=last.current
    if(prev.chapter!==chapter){
      setExit(window.matchMedia('(prefers-reduced-motion: reduce)').matches?null:{content:prev.children,from:prev.chapter})
    }
    last.current={chapter,children}
  },[chapter,children])
  return <div className="rpSwap" data-back={!!exit&&exit.from>chapter}>
    {exit&&<div key={'old'+chapter} className="rpScene rpOut" aria-hidden="true"
      onAnimationEnd={e=>{if(e.target===e.currentTarget)setExit(null)}}>{exit.content}</div>}
    <div key={chapter} className="rpScene rpIn">{children}</div>
  </div>
}

const exampleFirm = {
  ...cases[0], name:'Legal intake', source:'Google Ads',
  events:[['Form left unfinished','Sun · 9:47 PM'],['Replied to intake','Mon · 8:26 AM'],['Consultation booked','Mon · 8:40 AM'],['Agreement signed','Thursday']],
  note:'Fictional example. The retainer is the amount agreed, not a payment receipt.'
}
export type SectorStory = {
  name:string; source:string; form:string; ask:string; reply:string; booked:string; time:string
  amount:number; label:string; outcome:string; finalStep:string; when:string
}
export function IntakeStory({story}:{story?:SectorStory}){
  const [cycle,setCycle]=useState(0)
  const advance=useCallback(()=>setCycle(n=>n+1),[])
  return <div className="rpShow lawStory" data-recapture="ignore">
    <Film mode={0} story={story} legal={!story} key={cycle} advance={advance}/>
    <ProofStyles/>
  </div>
}

export function FirmMath({unit="new matter",plural="matters",initial=2500,count=2}:{unit?:string;plural?:string;initial?:number;count?:number}){
  const [profit,setProfit]=useState(initial)
  const [matters,setMatters]=useState(count)
  const fee=397*12
  const net=profit*matters-fee
  return <div className="lfMath" data-recapture="ignore">
    <label htmlFor="lfProfit">Profit per {unit} <b>{money.format(profit)}</b></label>
    <input id="lfProfit" type="range" min="50" max={initial<1000?3000:20000} step="50" value={profit} aria-valuetext={money.format(profit)} onChange={e=>setProfit(Number(e.target.value))}/>
    <label htmlFor="lfMatters">Extra {plural} per year <b>{matters}</b></label>
    <input id="lfMatters" type="range" min="0" max={initial<1000?60:12} value={matters} onChange={e=>setMatters(Number(e.target.value))}/>
    <div className="lfRow">Additional profit <strong>{money.format(profit*matters)}</strong></div>
    <div className="lfRow">Annual subscription <strong>−{money.format(fee)}</strong></div>
    <div className="lfTotal" aria-live="polite">Estimated annual impact <strong key={net}>{money.format(net)}</strong></div>
  </div>
}
function Film({mode,advance,legal=false,story}:{story?:SectorStory;mode:number;advance:()=>void;legal?:boolean}){
  const item = story?{
    name:story.form,buyer:story.name,source:story.source,note:'Illustrative example.',
    events:[['Form left unfinished','Sun · 9:47 PM'],['Reply received','Mon · 8:26 AM'],[story.booked,'Mon · 8:40 AM'],[story.outcome,story.when]]
  }:legal?exampleFirm:cases[mode]
  const [time,seek] = useState(0)
  const [visible,setVisible] = useState(false)
  const [paused,pause] = useState(false)
  const [reduced,reduce] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const elapsed = useRef(0)
  const done = time>=duration
  const chapter = Math.max(0,Math.min(3,Math.floor(time/2400)))
  const fraction = time/2400-chapter
  const [manual,setManual]=useState<number|null>(null)
  useEffect(()=>{
    if(manual===null)return
    if(reduced||!paused){setManual(null);return}
    const index=manual
    let frame=0
    const start=performance.now()
    function draw(now:number){
      const ms=Math.max(0,now-start)
      if(ms>=1180){elapsed.current=index*2400+1850;seek(elapsed.current);setManual(null);return}
      elapsed.current=index*2400+1850*Math.min(1,ms/1180)
      seek(elapsed.current)
      frame=requestAnimationFrame(draw)
    }
    frame=requestAnimationFrame(draw)
    return ()=>cancelAnimationFrame(frame)
  },[manual,reduced,paused])
  const progress = 1-Math.pow(1-Math.min(1,fraction*2.3),3)
  const jump = (ms:number,stop:boolean)=>{
    elapsed.current=ms
    seek(ms)
    pause(stop)
  }
  useEffect(()=>{
    const motion=window.matchMedia('(prefers-reduced-motion: reduce)')
    function preference(){
      reduce(motion.matches)
      if(motion.matches) jump(duration,true)
    }
    preference()
    motion.addEventListener('change',preference)
    const node=ref.current
    let inView=false
    function visibility(){setVisible(inView && !document.hidden)}
    const observer=typeof IntersectionObserver!=='undefined'?new IntersectionObserver(([e])=>{
      inView=e.intersectionRatio>=.36
      visibility()
    },{threshold:[0,.36]}):null
    if(observer&&node) observer.observe(node)
    else {inView=true;visibility()}
    document.addEventListener('visibilitychange',visibility)
    return ()=>{observer?.disconnect();document.removeEventListener('visibilitychange',visibility);motion.removeEventListener('change',preference)}
  },[])
  useEffect(()=>{
    if(paused||done||!visible)return
    let frame=0,prev=performance.now()
    function tick(now:number){
      if(now-prev>=32){
        elapsed.current=Math.min(duration,elapsed.current+Math.max(0,now-prev))
        prev=now
        seek(elapsed.current)
      }
      if(elapsed.current<duration)frame=requestAnimationFrame(tick)
    }
    frame=requestAnimationFrame(tick)
    return ()=>cancelAnimationFrame(frame)
  },[visible,paused,done])
  const step=icons[mode][chapter]
  const payment=mode===0?(story?.amount??(legal?5000:3750))*progress:mode===1?
    (chapter<2?3750:chapter===2?3750-750*progress:3000):
    (chapter===0?1250:chapter===1?625*progress:625)
  const amount=money.format(Math.round(payment))
  const label=story?story.label:legal?'Retainer agreed':mode===0?'Payment logged':mode===1?['Invoice total','Payment received','Net after refund','Net payment'][chapter]:['Invoice total','First payment','Next installment','Outstanding'][chapter]
  const ratio=mode===0?progress:mode===1?payment/3750:chapter===0?1:payment/1250
  // Keep the final result readable. Pausing or leaving the viewport cancels the handoff.
  useEffect(()=>{
    if(!done||paused||!visible||reduced)return
    const timer=window.setTimeout(advance,1400)
    return ()=>window.clearTimeout(timer)
  },[done,paused,visible,reduced,advance])
  const replayOnly=done&&reduced
  const control=replayOnly?'Replay':paused?'Play':'Pause'
  return <div ref={ref} className="rpMovie" id="rp-card" role="group" aria-label={item.name+' animated example'} data-hold={(paused&&manual===null)||!visible||done}>
    <div className="rpTop">
      <span><i/> {legal?'Sample intake':mode===0?'Sample inquiry':'Stripe preview'}</span>
      <button type="button" aria-label={control+' example'} onClick={()=>replayOnly?jump(0,false):pause(!paused)}>
        <Glyph name={replayOnly?'replay':paused?'play':'pause'}/>{control}
      </button>
    </div>
    <div className="rpIdentity"><span>{item.buyer.split(' ').map(word=>word[0]).join('')}</span><strong>{item.buyer}</strong><small>{item.source}</small></div>
    <div className="rpTheatre" aria-hidden="true">
      <svg className="rpOrbits" viewBox="0 0 510 310" preserveAspectRatio="xMidYMid slice">
        {Array.from({length:9},(_,i)=><g key={i} transform={'rotate(-16 255 155)'}>
          <ellipse cx="255" cy="155" rx={206+12*i} ry={88+10*i} fill="none" stroke="#ff8041" opacity={.3-i*.025} strokeWidth=".85"/>
          {i%3===0 && <ellipse cx="255" cy="155" rx={206+i*12} ry={88+i*10} pathLength="100" fill="none" stroke="#ffac6d" strokeWidth="2" strokeLinecap="round" strokeDasharray="4 96" strokeDashoffset={-time/75-i*11}/>}
        </g>)}
      </svg>
      <SceneSwap chapter={chapter}>
        {mode===0 && chapter===0 ? <div className="rpPaper">
          <div className="rpMini"><Glyph name="form"/>{story?.form??'Consultation request'}</div>
          <div className="rpInput">{item.buyer}</div>
          <div className="rpInput"><span style={{clipPath:'inset(0 '+(100-progress*100)+'% 0 0)'}}>{item.buyer.split(' ')[0].toLowerCase()}@example.com</span></div>
          <div className="rpStamp"><Glyph name={fraction>.48?'check':'clock'}/>{fraction>.48?'Inquiry captured':'Form left unfinished'}</div>
        </div>:mode===0&&chapter===1?<div className="rpChat">
          <div>{story?.ask??'Still interested in a consultation?'}</div>
          <div><span>{item.buyer.split(' ')[0]}</span>{fraction<.32?'•••':(story?.reply??'Yes! Is Thursday open?')}</div>
        </div>:mode===0&&chapter===2?<div className="rpPaper rpBooking">
          <div className="rpMini"><Glyph name="date"/>{story?.booked??'Consultation booked'}</div>
          <div className="rpWeek">{['M','T','W','T','F'].map((day,i)=><div key={i}>{day}<b>{i+15}</b></div>)}</div>
          <div className="rpSlot"><Glyph name="check"/>Thursday · {story?.time??'10:30 AM'}</div>
        </div>
        :mode===1&&chapter<3?<div className="rpLedger">
          <div className="rpMini"><Glyph name={step}/>{label}</div>
          <strong>{amount}</strong>
          <div className="rpTrack"><i style={{transform:'scaleX('+(chapter===0?progress:ratio)+')'}}/></div>
          <div className="rpEntry"><span>Original sale</span><b>$3,750</b></div>
          <div className="rpEntry" key={chapter}><span>{['Payment','Payment','Refund'][chapter]}</span>
            <b>{chapter===0?'Pending':chapter===1?'Paid':'−'+money.format(3750-Math.round(payment))}</b>
          </div>
        </div>:mode===2&&chapter<3?<div className="rpLedger">
          <div className="rpMini"><Glyph name={step}/>{label}</div>
          <strong>{amount}</strong>
          <div className="rpSplit">
            {['First','Second'].map((part,i)=><div key={part} data-paid={i===0&&chapter>0} data-due={i===1&&chapter===2}>
              <i style={{transform:'scaleX('+(i===1||chapter===0?0:chapter===1?progress:1)+')'}}/>
              <span>{chapter===0?part:i===0?'Paid':'Pending'}</span><b>$625</b>
            </div>)}
          </div>
        </div>:<div className="rpDial">
          <svg viewBox="0 0 260 260" className="rpRing">
            <circle cx="130" cy="130" r="121" fill="none" stroke="#ffffff20" strokeDasharray="1.2 5.14" strokeWidth="6"/>
            <circle cx="130" cy="130" r="111" fill="none" stroke="#ffffff14" strokeWidth="4"/>
            <circle cx="130" cy="130" r="111" fill="none" stroke="#ff7842" pathLength="100" strokeDasharray={ratio*100+' 100'} strokeWidth="4" strokeLinecap="round" transform="rotate(-90 130 130)"/>
          </svg>
          <div className="rpSeal"><Glyph name={step}/></div>
          <small>{label}</small><strong>{amount}</strong>
          <span>{story?story.outcome:legal?'Agreement signed':mode===0?'Consultation client':mode===1?(chapter>1?'−$750 refunded':'Invoice 0002'):(chapter>0?'50% of $1,250':'Two installments')}</span>
        </div>}
      </SceneSwap>
    </div>
    <div className="rpTimeline" role="group" aria-label="View a step">
      {(story?['Inquiry','Reply','Booked',story.finalStep]:legal?['Intake','Reply','Booked','Signed']:chapters[mode]).map((s,i)=><button key={s} type="button" aria-pressed={i===chapter} data-past={i<chapter} onClick={()=>{setManual(reduced?null:i);jump(i*2400+(reduced?1850:0),true)}}>
        <span><i style={{transform:'scaleX('+(i<chapter?1:i===chapter?(paused?1:fraction):0)+')'}}/></span>
        <Glyph name={icons[mode][i]}/>{s}
      </button>)}
    </div>
    <div className="rpFoot" key={chapter} aria-live={paused?"polite":"off"}><span>{item.events[chapter][0]}</span><b>{item.events[chapter][1]}</b></div>
    <p className="rpSR">{item.events.map(e=>e.join(' ')).join('. ')}. {item.note}</p>
    {reduced && <span className="rpSR">Select any step to review it.</span>}
  </div>
}
export default function RecoveryShowcase() {
  const [active, select] = useState(0)
  const [replay, restart] = useState(0)
  const [next,setNext]=useState<number|null>(null)
  useEffect(()=>{
    if(next===null)return
    const id=window.setTimeout(()=>{
      select(next);restart(v=>v+1);setNext(null)
    },window.matchMedia('(prefers-reduced-motion: reduce)').matches?0:200)
    return ()=>window.clearTimeout(id)
  },[next])
  const advance=useCallback(()=>{
    setNext(pending=>pending??((active+1)%cases.length))
  },[active])
  return (
    <section id="recovery-proof" aria-labelledby="rp-title" className="rpShow" data-switching={next!==null}>
      <div className="dir-wrap">
        <div className="rpCopy">
          <p className="dir-eyebrow">Recovery Proof</p>
          <h2 id="rp-title">From unfinished form<br/>to <em>money collected.</em></h2>
          <div className="rpChoices" role="group" aria-label="Choose a sample inquiry">
            {cases.map((c,i) => (
              <button type="button" key={c.name} aria-pressed={i===active} aria-controls="rp-card"
                onClick={() => { setNext(i) }}>
                <span>0{i+1}</span>{c.name}<b aria-hidden="true">
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M3 12h18m-7-7 7 7-7 7" />
                  </svg>
                </b>
              </button>
            ))}
          </div>
          <div className="rpCaption" key={replay}>
            {cases.map((item,i)=><div key={item.name} aria-hidden={i!==active} style={{gridArea:"1/1",visibility:i===active?"visible":"hidden"}}><h3>{item.title}</h3><p>{item.copy}</p></div>)}
          </div>
        </div>
        <Film key={active+"-"+replay} mode={active} advance={advance}/>
      </div>
      <ProofStyles/>
    </section>
  )
}

function ProofStyles(){
  return <style>{`
.rpShow{background:#0a0a0b;color:#fafafa;padding:clamp(64px,8vw,124px) clamp(20px,4vw,54px);scroll-margin-top:66px;position:relative;isolation:isolate;overflow:hidden;border-block:1px solid #222}
.rpShow .dir-wrap{display:grid;grid-template-columns:1fr 1fr;align-items:center;gap:clamp(34px,7vw,106px)}
.rpShow .rpCopy,.rpShow .rpMovie{min-width:0}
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
.rpCaption{display:grid;align-items:start;margin-top:28px;min-height:130px}
.rpCaption h3{font-size:21px;letter-spacing:-.035em;line-height:1.25;font-weight:590;color:white;margin:0 0 9px}
.rpCaption p{font-size:16px;line-height:1.6;color:#aeafb6;margin:0;max-width:46ch}
.rpMovie{position:relative;isolation:isolate;min-width:0;overflow:hidden;border-radius:24px!important;border:1px solid #ffffff26;background:linear-gradient(155deg,#1b1b1e,#0e0e10 60%);box-shadow:0 28px 70px #0008,0 0 80px #ff600008;color:white;font-variant-numeric:tabular-nums;container-type:inline-size}
.rpTop,.rpTop span,.rpIdentity,.rpFoot,.rpMini,.rpSlot,.rpStamp,.rpSeal{display:flex;align-items:center}
.rpTop,.rpFoot{justify-content:space-between}
.rpTop,.rpIdentity,.rpFoot,.rpTimeline{margin:0 clamp(16px,6cqw,34px)}
.rpTop{height:57px;border-bottom:1px solid #ffffff1c}
.rpTop span,.rpDial small{text-transform:uppercase;font-size:11px;letter-spacing:.13em;font-weight:620;color:#d3d1d0}
.rpTop i{width:7px;height:7px;border-radius:50%;background:#ff7438;box-shadow:0 0 14px #ff672f;margin-right:10px}
#rp-card button{background:none!important;box-shadow:none!important;border:0!important;min-height:44px;color:#c4c3ca;gap:7px;font-size:13px;line-height:1.35}
#rp-card button:hover,#rp-card button:focus-visible{color:white}
#rp-card button:focus-visible{outline:2px solid #ff8147!important;outline-offset:2px}
.rpTop svg{width:16px}
.rpIdentity{height:65px;gap:10px}
.rpIdentity>span{display:grid;place-items:center;background:#35221b;color:#ff9564;border:1px solid #ff86583d;border-radius:50%;width:32px;height:32px;font-size:12px;font-weight:650}
.rpIdentity strong{font-size:clamp(13px,3.6cqw,16px);font-weight:560;letter-spacing:-.025em}
.rpIdentity small{margin-left:auto;color:#b6b4b8;font-size:clamp(11px,3cqw,13px)}
.rpTheatre{height:clamp(258px,64cqw,324px);position:relative;display:grid;place-items:center;perspective:1000px;overflow:hidden;background:radial-gradient(ellipse at center,#b044167a,transparent 69%)}
.rpTheatre:before{position:absolute;content:"";inset:0;background:radial-gradient(#ffcda437 .8px,transparent 1px) 0 0/16px 16px;mask-image:linear-gradient(transparent,#000 32%,#000 70%,transparent)}
.rpOrbits{position:absolute;width:100%;height:100%;inset:0;mask-image:linear-gradient(transparent,#000 22%,#000 78%,transparent)}
.rpSwap{position:relative;width:100%;display:grid;place-items:center}.rpScene{grid-area:1/1;position:relative;width:100%;display:grid;place-items:center}
.rpPaper,.rpChat{width:min(78%,330px);font-size:clamp(13px,3.6cqw,16px)}
.rpPaper{padding:clamp(15px,5cqw,24px);border:1px solid #ffffff40;border-radius:20px;background:linear-gradient(135deg,#393638,#171719 66%);box-shadow:0 2px 0 #605755,0 6px 0 #292221,0 7px 0 #ff753f80,0 14px 38px #000a,inset 0 1px 0 #ffffff30;transform:rotateX(8deg) rotateZ(-3deg)}
.rpMini,.rpSlot{gap:9px;font-weight:590}
.rpMini svg{color:#ff9364}
.rpInput{border:1px solid #ffffff20;padding:9px 12px;background:#111114;border-radius:7px;margin-top:10px;color:#dbd9dc}
.rpInput span{display:inline-block;vertical-align:middle}
.rpStamp,.rpSlot{gap:7px;justify-content:center;margin-top:14px;border-radius:9px;padding:8px;background:linear-gradient(100deg,#ff6525,#ff9b68);box-shadow:inset 0 1px 0 #ffffff6b,0 5px 15px #ff621729;color:#200d05;font-weight:660}
.rpChat{display:grid;gap:16px}
.rpChat div{max-width:86%;padding:15px 18px;color:white;line-height:1.4;border-radius:18px 18px 18px 3px;background:linear-gradient(120deg,#434045,#232327);box-shadow:0 12px 25px #0005,inset 0 1px 0 #ffffff45}
.rpChat div+div{justify-self:end;border-radius:18px 18px 3px 18px;background:linear-gradient(125deg,#ff9c6a,#ff6b31);color:#261004;font-weight:560}
.rpChat span{display:block;font-size:11px;margin-bottom:4px;text-transform:uppercase;font-weight:700;letter-spacing:.08em}
.rpBooking{transform:rotateX(6deg) rotateZ(3deg)}
.rpWeek{display:flex;justify-content:space-between;color:#b7b6ba;margin-top:17px;font-size:12px;text-align:center}
.rpWeek b{display:grid;place-items:center;color:#fff;width:clamp(29px,8cqw,40px);aspect-ratio:1;margin-top:5px;font-size:16px}
.rpWeek div:nth-child(4) b{border-radius:50%;background:#ff743a;color:#160d08;box-shadow:0 0 18px #ff69276b}
.rpDial{display:flex;flex-direction:column;align-items:center;justify-content:center;width:clamp(232px,56cqw,286px);aspect-ratio:1;position:relative;background:radial-gradient(circle at 50% 30%,#33211a,#131214 65%,#251911);border-radius:50%;box-shadow:0 12px 36px #0009,inset 0 0 0 1px #ffc69322,0 0 50px #ff631930}
.rpRing{position:absolute;inset:0;width:100%;height:100%;filter:drop-shadow(0 0 6px #ff692c88)}
.rpSeal{background:linear-gradient(135deg,#ffae74,#ff5109);color:#210f08;width:37px;height:37px;justify-content:center;border-radius:50%;box-shadow:0 0 24px #ff712b60,inset 0 1px 1px #ffe2b9;margin-bottom:12px}
.rpSeal svg{stroke-width:2.5}
.rpDial small{font-size:10px;color:#ffc5a5}
.rpDial strong{font-size:clamp(43px,11.2cqw,56px);letter-spacing:-.063em;font-weight:610;line-height:1.23}
.rpDial>span{font-size:12px;color:#c8bcb7}
.rpTimeline{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px;padding:15px 0}
#rp-card .rpTimeline button{flex-direction:column;justify-content:flex-start;gap:6px;min-width:0;font-size:clamp(11px,3cqw,13px);padding:0 0 4px}
.rpTimeline button span{display:block;overflow:hidden;width:100%;height:3px;background:#363538;border-radius:4px;margin-bottom:6px}
.rpTimeline i{display:block;background:#ff7942;width:100%;height:100%;transform-origin:left}
#rp-card .rpTimeline button[aria-pressed=true]{color:#ff9666;font-weight:600}
.rpTimeline button[data-past=true] svg{color:#ff8450}
.rpFoot{border-top:1px solid #ffffff1c;min-height:61px;gap:6px;font-size:clamp(12px,3.3cqw,14px);color:#c3c2c9}
.rpFoot b{font-weight:570;color:white;white-space:nowrap}
.rpSR{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}

.rpLedger{width:min(82%,340px);padding:clamp(15px,5cqw,24px);border-radius:19px;border:1px solid #ffffff38;background:linear-gradient(140deg,#363132,#151517 72%);box-shadow:0 15px 36px #0009,0 3px 0 #4f3930;font-size:clamp(13px,3.6cqw,16px);text-align:left}
.rpLedger strong{display:block;font-size:clamp(36px,10cqw,52px);letter-spacing:-.055em;line-height:1.15;margin:9px 0 14px}
.rpTrack{background:repeating-linear-gradient(115deg,#ffac772b 0 3px,#ffac7766 3px 5px);height:9px;border-radius:8px;overflow:hidden;margin-bottom:12px}
.rpTrack i,.rpSplit i{display:block;height:100%;background:linear-gradient(100deg,#ff7136,#ffab77);transform-origin:left}
.rpEntry{display:flex;justify-content:space-between;line-height:1.8;color:#cfccca}
.rpEntry b{color:white}.rpEntry:last-child b{color:#ff9967}
.rpSplit{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.rpSplit div{border-radius:11px;overflow:hidden;position:relative;padding:10px 12px;background:#ffffff0a;box-shadow:inset 0 0 0 1px #ffffff30}
.rpSplit i{position:absolute;inset:0}
.rpSplit span,.rpSplit b{display:block;position:relative;line-height:1.4}
.rpSplit b{font-size:1.3em}
.rpSplit [data-paid=true] {color:#161416;background:#ffc5a7}
.rpSplit [data-due=true] {box-shadow:inset 0 0 0 1px #ff8a50;color:#ffac80}
@media(prefers-reduced-motion:no-preference){
.rpEntry:last-child,.rpSplit [data-due=true]{animation:rpPop .38s ease-out both}
}
@keyframes rpLift{from{opacity:0;transform:translate3d(0,22px,-90px) rotateX(-14deg)}to{opacity:1;transform:none}}
@keyframes rpPop{0%{opacity:0;transform:translateY(14px) scale(.76)}75%{transform:scale(1.045)}100%{opacity:1;transform:none}}
@media(prefers-reduced-motion:no-preference){

.rpSwap{--enter:18%;--leave:-19%}
.rpSwap[data-back=true]{--enter:-18%;--leave:19%}
@keyframes rpDepart{to{opacity:0;transform:translateX(var(--leave)) scale(.85) rotate(-3deg)}}
@keyframes rpArrive{from{opacity:0;transform:translateX(var(--enter)) scale(.89) rotate(2deg)}to{opacity:1;transform:none}}
@keyframes rpSlideAway{to{opacity:0;transform:translateY(-14px) scale(.975)}}
.rpOut{animation:rpDepart .32s ease-in both}
.rpOut *{animation:none!important}
.rpIn{animation:rpArrive .52s .11s cubic-bezier(.18,.78,.2,1) both}
.rpFoot,.rpCaption,.rpMovie{animation:rpLift .46s cubic-bezier(.18,.78,.2,1) both}
.rpShow[data-switching=true] .rpMovie,.rpShow[data-switching=true] .rpCaption{animation:rpSlideAway .2s ease-in both}
.rpTimeline button{transition:color .3s,background-color .3s}
.rpTimeline button svg{transition:transform .35s}
.rpTimeline button[aria-pressed=true] svg{transform:translateY(-2px) scale(1.1)}

.rpChat div+div,.rpSeal,.rpStamp,.rpSlot,.rpWeek div:nth-child(4) b{animation:rpPop .4s ease-out both}
.rpChat div+div{animation-delay:.34s}.rpSeal{animation-delay:.16s}.rpSlot,.rpStamp{animation-delay:.72s}.rpWeek div:nth-child(4) b{animation-delay:.35s}
.rpMovie[data-hold=true] .rpIn *{animation:none}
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
}
      `}</style>
}
