'use client'
import { useSectionPlayback } from './useSectionPlayback'
import { useState, useEffect, useRef } from 'react'

const demos = [
  {
    name: 'Intent Signals',
    title: 'Who’s worth a call?',
    copy: 'Sarah came back twice after clicking your ad. On visit three, she left a phone number on an unfinished form.',
    notes: [
      'First visit from Google Ads',
      'Two more visits to the same site',
      'Phone number saved · Follow up',
    ],
    icon: 'M2 13h4l3-9 5 16 3-10 2 3h3',
  },
  {
    name: 'Exclusion Signals',
    title: 'Keep junk out of your campaigns.',
    copy: 'Separate bots, quick exits and junk leads from the visits you send back to Meta and Google.',
    notes: [
      'Incoming sessions',
      'Low-quality visits flagged',
      'Exclusions sent separately',
    ],
    icon: 'M3 5h18l-7 8v5l-4 2v-7z',
  },
  {
    name: 'Breakpoint',
    title: 'Where do people give up?',
    copy: 'Switch between mobile and desktop to see which field costs you the most leads.',
    notes: [
      '100 form starts per device',
      'Compare field completion',
      'The biggest gap is at Phone',
    ],
    icon: 'M3 4v16h18M7 8h13M7 12h9M7 16h4',
  },
  {
    name: 'Finish Anywhere',
    title: 'One text can finish the form.',
    copy: 'With SMS consent, ask for the missing detail by text. The reply goes into the original inquiry.',
    notes: [
      'One answer missing',
      'Sarah replies by text',
      'Reply saved to the original lead',
    ],
    icon: 'M4 4h16v13H9l-5 4zM8 9h8m-8 4h5',
  },
  {
    name: 'Live Visitors',
    title: 'Catch the inquiry before it’s lost.',
    copy: 'Follow one visit from a Google ad to an unfinished form. See which details were saved.',
    notes: [
      'Visitor arrives from paid search',
      'Consultation form opened',
      'Tab closed · Contact saved',
    ],
    icon: 'M12 12l8-8M17 3a10 10 0 1 0 4 5M13 7a5 5 0 1 0 4 5',
  },
  {
    name: 'Response Guard',
    title: 'Who’s still waiting?',
    copy: 'Reminders escalate after 5, 15 and 30 business minutes. Mark the lead contacted to stop them.',
    notes: [
      '5 minutes · First reminder',
      '15 minutes · Follow-up due',
      '30 minutes · Escalated',
    ],
    icon: 'M12 7v5l4 2M9 2h6M12 4a9 9 0 1 0 .01 0',
  },
  {
    name: 'Measurement Integrity',
    title: 'Quiet week or broken tracking?',
    copy: 'Visits keep coming in, but the form goes silent. See which page needs a fix.',
    notes: [
      'Checking pages with forms',
      'A script failed to load',
      'Traffic continues without captures',
    ],
    icon: 'M12 2l9 4v6q-1 6-9 10-8-4-9-10V6zM8 12l3 3 5-6',
  },
]
function Journey({beat}: {beat:number}) {
  const path="M0 105 C31 105 27 86 53 86 S108 93 126 72 S144 55 170 55 S209 65 235 36 S266 17 287 17 H340"
  const x=[53,170,287], y=[86,55,17]
  return <>
    <div className="film-label">Google Ads · Consultation</div>
    <div key={beat} className="film-title">{['First visit','Third visit','Call Sarah Mitchell'][beat]}</div>
    <svg viewBox="0 0 340 128" className="film-plot" aria-hidden="true">
      <defs>
        <linearGradient id="intentGold"><stop stopColor="#ff5a1a"/><stop offset="1" stopColor="#ffc489"/></linearGradient>
        <linearGradient id="intentWash" x2="0" y2="1"><stop stopColor="#ff7632" stopOpacity=".42"/><stop offset="1" stopColor="#ff6120" stopOpacity="0"/></linearGradient>
        <clipPath id="intentClip"><rect width="340" height="130" style={{transform:'scaleX('+x[beat]/340+')'}} className="film-sweep"/></clipPath>
      </defs>
      {[20,52,84,116].map(v=><path key={v} stroke="#ffffff17" strokeDasharray="2 5" d={'M0 '+v+'h340'}/>)}
      <path stroke="#ffffff26" strokeWidth="1.5" d={path}/>
      <g clipPath="url(#intentClip)">
        <path d={path+' V130 H0 Z'} fill="url(#intentWash)" stroke="none"/>
        {Array.from({length:17},(_,i)=><path key={i} d={path} transform={'translate(0 '+(i+1)*7+') scale(1 '+(1-i*.052)+')'} stroke="#ff8139" opacity={.42-i*.021} strokeWidth=".65"/>)}
        <path d={path} stroke="url(#intentGold)" strokeWidth="2.6" className="film-glow"/>
      </g>
      {x.map((v,i)=><g key={v} transform={'translate('+v+' '+y[i]+')'}>
        <path d={'M0 0 V'+(120-y[i])} stroke={i<=beat?'#ffa06a88':'#ffffff20'} strokeDasharray="2 4"/>
        <circle r="4" stroke={i<=beat?'#ff965e':'#605754'} fill="#171619" strokeWidth="2"/>
      </g>)}
      <g className="film-cursor" style={{transform:'translate('+x[beat]+'px,'+y[beat]+'px)'}}>
        <circle r="13" stroke="#ff884a" className="film-pulse"/>
        <circle r="5" fill="white" stroke="#ff7738" strokeWidth="2.5" className="film-glow"/>
      </g>
    </svg>
    <div className="film-axis">{['Ad click','Returned','Form started'].map((s,i)=><span key={s} data-on={i<=beat}>{s}</span>)}</div>
  </>
}

function Demo({index,beat,done,contact}:{index:number,beat:number,done:boolean,contact:(v:boolean)=>void}) {
  const [device,swap]=useState(0)
  const mobile=[100,92,54,49], desktop=[100,95,88,82]
  const values=device?desktop:mobile
  const progress=done?2:beat
  return <div className="film">
    {index===0 && <Journey beat={beat}/>}
    {index===1 && <>
      <div className="film-label">Campaign feedback</div>
      <div className="film-title" key={beat}>{['4 visits to review','3 flagged visits','1 genuine prospect'][beat]}</div>
      <div className="film-grid">{['Return visit','Bot activity','4 sec bounce','Marked junk'].map((s,i)=>
        <div className="film-row" key={s} style={{transitionDelay:i*70+'ms',opacity:beat===2&&i>0?.55:1}}>
          <span>{s}</span><span className={beat&&i===0?'film-hot':''} key={beat}>{beat===0?'Checking…':i===0?'Keep':'Exclude'}</span>
        </div>)}</div>
    </>}
    {index===2 && <>
      <div className="film-toggle" role="group" aria-label="Compare devices">{['Mobile','Desktop'].map((v,i)=><button key={v} aria-pressed={i===device} onClick={()=>swap(i)}>{v}</button>)}</div>
      <div className="film-bars">{['Name','Email','Phone','Service'].map((s,i)=>
        <div key={s} className={i===2&&beat>0?'film-hot':''}><span>{s}</span>
          <div><i style={{width:(beat||i===0?values[i]:0)+'%',transitionDelay:i*100+'ms'}}/></div>
          <span>{beat||!i?values[i]+'%':'…'}</span>
        </div>)}</div>
      <div className="film-label">{['100 starts per device','Field completion','Phone · 34 point gap'][beat]}</div>
    </>}
    {index===3 && <>
      <div className="film-label">Sarah Mitchell · SMS</div>
      <div className="film-chat">
        <div>Hi Sarah, this is Northgate. What service do you need? Reply STOP to opt out.</div>
        <div key={beat>0?'reply':'wait'}>{beat?'Estate planning, please.':<span className="film-dots"><i/><i/><i/></span>}</div>
      </div>
      <div className="film-row"><span>Service</span><span key={beat===2?'saved':'empty'} className={beat===2?'film-hot':''}>{beat===2?'Estate planning ✓':'Missing'}</span></div>
    </>}
    {index===4 && <>
      <div className="film-label">Google Ads · Single session</div>
      <div className="film-title" key={beat}>{['Visitor 042','Consultation form','Sarah Mitchell'][beat]}</div>
      <div className="film-trail">{['Viewed services','Entered contact details','Left without submitting'].map((label,i)=>
        <div key={label} data-on={i<=beat}><i/>{label}<time>{['9:40','9:42','9:43'][i]}</time></div>)}</div>
    </>}
    {index===5 && <>
      <div className="film-label">Megan Whitfield · $6,500 estimate</div>
      <div className="film-title" key={done?'done':beat}>{done?'Contacted': ['5 min waiting','15 min waiting','30 min waiting'][beat]}</div>
      <div className="film-clock">{Array.from({length:31},(_,i)=><i key={i} data-on={i<=[5,15,30][progress]} style={{transitionDelay:(i%15)*38+'ms'}}/>)}</div>
      <div className="film-times"><span>0</span><span>15</span><span>30 min</span></div>
      <button className="film-call" disabled={done} onClick={()=>contact(true)}>{done?'✓ Reminders stopped':'Mark contacted'}</button>
    </>}
    {index===6 && <>
      <div className="film-label">/consultation · Tracking health</div>
      <div className="film-title" key={beat}>{['Checking activity','Script failed to load','Check this page'][beat]}</div>
      {['Page visits','Form captures'].map((s,i)=><div key={s} className="film-trace"><span>{s}</span>
        <svg viewBox="0 0 200 50" aria-hidden="true">
          <path d="M0 43 H200" stroke="#ffffff26"/>
          <path d={'M0 35 L14 27 21 31 35 8 49 26 65 17 76 23 88 12 101 31 '+(i&&beat?'110 43 H200':'110 25 126 11 140 32 158 20 168 27 185 10 200 21')} key={i&&beat?'failed':'ok'} pathLength="1" className="film-line" stroke={i?'#ff8a50':'#eee'} strokeWidth="2"/>
        </svg></div>)}
    </>}
  </div>
}
// Lead with recovery and follow-up, then show diagnosis and measurement.
const order = [3,5,0,2,4,1,6]
const chapters = order.map(id=>demos[id])

export default function FeatureStudio() {
  const [index, pick] = useState(0),
    [beat, setBeat] = useState(0),
    [paused, pause] = useState(false),
    [cycle, restart] = useState(0)
  const root = useRef<HTMLDivElement>(null)
  const seen = useSectionPlayback(root)
  const [done, contact] = useState(false)
  const [open, expand] = useState(false)
  const trigger = useRef<HTMLButtonElement>(null)
  const current = chapters[index]
  const [pending,queue] = useState<number|null>(null)
  const [hold,holdPlayback] = useState(false)
  useEffect(()=>{
    if(pending===null)return
    const timer=window.setTimeout(()=>{
      const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
      contact(false)
      pick(pending)
      restart(v=>v+1)
      setBeat(reduced||hold?2:0)
      queue(null)
    },matchMedia('(prefers-reduced-motion: reduce)').matches?0:200)
    return ()=>window.clearTimeout(timer)
  },[pending,hold])
  useEffect(() => {
    const media = matchMedia('(prefers-reduced-motion: reduce)')
    function sync() {
      pause(media.matches)
      if (media.matches) setBeat(2)
    }
    sync()
    media.addEventListener('change', sync)
    return () => {
      media.removeEventListener('change', sync)
    }
  }, [])
  function select(i: number) {
    if (open) {
      expand(false)
      trigger.current?.focus({ preventScroll: true })
    }
    queue((i + chapters.length) % chapters.length)
  }
  useEffect(() => {
    if (paused || hold || open || pending!==null || !seen) return
    const timer = setTimeout(
      () => {
        if (beat < 2) setBeat(beat + 1)
        else {
          queue((index + 1) % chapters.length)
        }
      },
      beat === 2 ? 3400 : 2400,
    )
    return () => clearTimeout(timer)
  }, [paused, hold, open, pending, seen, beat, index, cycle])
  return (
    <div
      className={
        'studio' +
        (!seen || paused || hold ? ' st-paused' : '') +
        (open ? ' st-open' : '')
      }
      ref={root} data-switching={pending!==null}
      onKeyDown={(e) => {
        if (open && e.key === 'Escape') {
          expand(false)
          trigger.current?.focus()
        }
      }}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) expand(false)
      }}
      data-recapture="ignore"
    >
      <style>{`#rc-home .studio .st-stage:before{background:radial-gradient(ellipse at 50% 64%,#ff69220f,transparent 70%)}
#rc-home .studio .st-copy{min-height:158px}
#rc-home .studio .st-stage{padding-block:12px 18px;min-height:300px}
#rc-home .studio .st-foot p{margin:3px 0 0}
#rc-home .studio .st-actions button{font-size:20px}
.film{width:100%;max-width:470px;margin:auto;display:flex;flex-direction:column;justify-content:center;gap:12px;color:#faf9f7;font-size:14px;text-align:center;font-variant-numeric:tabular-nums}
.film-label{font-size:11px;font-weight:600;letter-spacing:.095em;color:#ff9764;text-transform:uppercase}
.film-title{font-size:clamp(24px,6.7vw,34px);font-weight:620;line-height:1.1;letter-spacing:-.05em}
.film-title,.film-chat>div,.film-row span:last-child{animation:filmIn .52s cubic-bezier(.16,1,.3,1) both}
.film-plot{width:100%;overflow:visible}
.film-glow{filter:drop-shadow(0 0 5px #ff6925)}
.film-sweep,.film-cursor{transition:transform 1s cubic-bezier(.32,0,.19,1)}
.film-pulse{transform-box:fill-box;transform-origin:center;animation:filmPulse 1.7s ease-out infinite}
.film-axis,.film-times{display:grid;grid-template-columns:repeat(3,1fr);color:#908e94;font-size:12px}
.film-axis [data-on=true],.film-hot{color:#ffa271}
.film-axis span{transition:color .5s .36s}
.film-row,.film-bars>div,.film-trace{display:flex;align-items:center;justify-content:space-between;gap:10px;min-height:39px;border-top:1px solid #ffffff15;transition:opacity .5s}
.film-row span:last-child:not(.film-hot){color:#b0adb4}
.film-toggle{display:flex;margin:auto;padding:3px;border:1px solid #ffffff22;border-radius:12px;background:#08080a}
.studio .film-toggle button,.studio .film-call{min-height:44px;padding:0 18px;border-radius:9px;font-size:14px;color:#bbb}
.studio .film-toggle button[aria-pressed=true]{background:#30241f;color:#ffa778}
.film-bars>div{border:0;display:grid;grid-template-columns:54px 1fr 44px;text-align:left}
.film-bars span:last-child{text-align:right}
.film-bars>div>div{background:#ffffff13}
.film-bars i{display:block;height:5px;background:currentColor;border-radius:3px;transition:width .7s}
.film-chat{display:grid;gap:10px;font-size:14px;text-align:left;line-height:1.45}
.film-chat>div{background:#29292e;border-radius:17px 17px 17px 4px;padding:12px 15px;max-width:92%;justify-self:start}
.film-chat>div+div{justify-self:end;color:#140a05;background:linear-gradient(125deg,#ffa368,#ff712e);border-radius:17px 17px 4px 17px;font-weight:550}
.film-dots{display:flex;gap:4px;padding:7px 0}
.film-dots i{width:6px;height:6px;background:#451b0a;border-radius:50%;animation:filmDot .9s infinite alternate}
.film-dots i+i{animation-delay:.2s}.film-dots i:last-child{animation-delay:.4s}
.film-trail>div{display:flex;gap:12px;align-items:center;height:47px;color:#87848b;transition:color .5s}
.film-trail [data-on=true]{color:white}
.film-trail i{width:9px;height:9px;border-radius:50%;background:#504946;position:relative}
.film-trail>div:not(:first-child) i:before{content:'';position:absolute;width:1px;height:38px;background:inherit;left:4px;bottom:9px}
.film-trail [data-on=true] i,.film-clock [data-on=true]{background:#ff8546;box-shadow:0 0 10px #ff651e70}
.film time{margin-left:auto;font-size:12px;color:#b1acaa}
.film-clock{display:flex;justify-content:space-between;height:52px;align-items:end}
.film-clock i{height:58%;width:3px;background:#474344;transition:background .3s}
.film-clock i:nth-child(5n+1){height:100%}
.film-times span:first-child{text-align:left}.film-times span:last-child{text-align:right}
.studio .film-call{align-self:center;color:#ffac81;border:1px solid #ff8a5259;background:#ff732412}
.film-trace svg{width:60%;overflow:visible}
.film-line{stroke-dasharray:1;animation:filmDraw 1.2s ease both}
.studio:is(.st-paused,.st-open) .film :is(.film-pulse,.film-dots i){animation-play-state:paused}
@keyframes filmDraw{from{stroke-dashoffset:1}}
@keyframes filmIn{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
@keyframes filmDot{to{transform:translateY(-3px);opacity:.4}}
@keyframes filmPulse{from{transform:scale(.42);opacity:1}to{transform:scale(1.3);opacity:0}}
@media(max-width:800px){
 #rc-home .studio .st-copy{min-height:148px}
 #rc-home .studio .st-stage{min-height:274px}
 #rc-home .studio .st-foot{min-height:0;gap:6px}
 #rc-home .studio .st-foot>div:first-child{min-height:46px}
}
@media(max-width:370px){.film{font-size:12px}.film-axis,.film-label{font-size:10px}#rc-home .studio .st-copy{min-height:185px}}
`}</style>
      <button
        ref={trigger}
        className="st-select"
        aria-label={'Explore seven features, ' + current.name}
        aria-expanded={open}
        aria-controls="feature-index"
        onClick={() => expand(!open)}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d={current.icon} />
        </svg>
        {current.name}
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="m5 9 7 7 7-7" />
        </svg>
      </button>
      <div
        id="feature-index"
        className="st-nav"
        role="group"
        aria-label="Explore seven features"
      >
        {chapters.map((c, i) => (
          <button
            key={c.name}
            aria-pressed={index === i}
            onClick={() => select(i)}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d={c.icon} />
            </svg>
            {c.name}
            <span>0{i + 1}</span>
          </button>
        ))}
      </div>
      <div className="st-screen" onPointerDown={() => expand(false)}>
        <div className="st-playhead" aria-hidden="true">
          {[0, 1, 2].map((i) => (
            <i key={i} className={beat >= i ? 'st-lit' : ''} />
          ))}
        </div>
        <div className="st-copy" key={index+":"+cycle}>
          <h3>{current.title}</h3>
          <p>{current.copy}</p>
        </div>
        <div className="st-stage" key={index + '-' + cycle}>
          <Demo
            index={order[index]}
            beat={beat}
            done={done}
            contact={(v) => {
              if (v) {
                contact(true)
                setBeat(2)

              }
            }}
          />
        </div>
        <div className="st-foot">
          <div>
            <small>Sample · 0{index + 1} / 07</small>
            <p key={index + '-' + beat}>
              {done
                ? 'Contacted · Reminders stopped'
                : order[index] === 2 && beat === 2
                  ? 'Compare the Phone field by device'
                  : current.notes[beat]}
            </p>
          </div>
          <div className="st-actions">
            {!paused && <button type="button" aria-label={hold?'Play features':'Pause features'} onClick={()=>holdPlayback(v=>!v)}>
              <svg width="17" height="17" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path d={hold?'M5 2L18 10L5 18Z':'M4 3h4v14H4zM12 3h4v14h-4z'}/></svg>
            </button>}
            <button
              aria-label="Previous feature"
              onClick={() => select((pending??index) - 1)}
            >
              ←
            </button>
            <button aria-label="Next feature" onClick={() => select((pending??index) + 1)}>
              →
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
