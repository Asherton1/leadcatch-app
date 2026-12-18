'use client'

import { useState, useEffect, useRef } from 'react'
import Link from 'next/link'
import BlogNav from '../components/BlogNav'
import Footer from '../components/Footer'
import DemoMobileStatusBar from '../components/DemoMobileStatusBar'
import '../blog/blog.css'
import '../landing.css'

const TOTAL_FIELDS = 6
type FormFields = {
  name: string
  email: string
  phone: string
  service: string
  plan_tier: string
  message: string
  website: string
}
const EMPTY: FormFields = {
  name: '',
  email: '',
  phone: '',
  service: '',
  plan_tier: '',
  message: '',
  website: '',
}
function countCompleted(f: FormFields) {
  const { website, ...real } = f
  return Object.values(real).filter((v) => v.trim().length > 0).length
}

const REVENUE_MAP: Record<string, number> = {
  medspa: 2800,
  dental: 1900,
  'plastic-surgery': 6500,
  dermatology: 2200,
  wellness: 1600,
  'property-mgmt': 3200,
  'luxury-auto': 8500,
  'real-estate': 12000,
  'home-services': 1400,
  legal: 4500,
  other: 2000,
}

const INDUSTRY_LABELS: Record<string, string> = {
  medspa: 'Med Spa',
  dental: 'Dental Practice',
  'plastic-surgery': 'Plastic Surgery',
  dermatology: 'Dermatology',
  wellness: 'Wellness Clinic',
  'property-mgmt': 'Property Management',
  'luxury-auto': 'Luxury Auto',
  'real-estate': 'Real Estate',
  'home-services': 'Home Services',
  legal: 'Legal Services',
  other: 'Other',
}

function getInitials(name: string) {
  const parts = name.trim().split(/\s+/)
  if (parts.length >= 2)
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
  if (parts[0]?.length > 0) return parts[0][0].toUpperCase()
  return '?'
}

function formatTime() {
  const now = new Date()
  const h = now.getHours()
  const m = now.getMinutes().toString().padStart(2, '0')
  const ampm = h >= 12 ? 'PM' : 'AM'
  return `${h % 12 || 12}:${m} ${ampm}`
}

const sample: FormFields = {
  ...EMPTY,
  name: 'Sarah Whitfield',
  email: 's.whitfield@example.com',
  phone: '(214) 555-0182',
  service: 'medspa',
}
const entries = [
  'name',
  'email',
  'phone',
  'service',
  'plan_tier',
  'message',
] as const
const labels = [
  'Full name',
  'Email address',
  'Phone number',
  'Business type',
  'Plan interest',
  'Message',
]
const placeholders = ['Jane Smith', 'jane@example.com', '(214) 555-0100']
const plans = [
  ['pro', 'Pro', '$397/mo', 'HIPAA + AI voice, one website'],
  [
    'enterprise',
    'Enterprise',
    'From $1,997/mo',
    'Multi-location groups, franchise systems and high-volume practices',
  ],
]
function Check4() {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true">
      <path
        d="m6 16 7 7L26 9"
        fill="none"
        stroke="currentColor"
        strokeWidth="3.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        pathLength="1"
      />
    </svg>
  )
}
function Threads4({ end = false }: { end?: boolean }) {
  return (
    <svg
      aria-hidden="true"
      className="dx-lines"
      viewBox="0 0 800 410"
      preserveAspectRatio="none"
    >
      <defs>
        <linearGradient id={end ? 'dx-end' : 'dx-wire'}>
          <stop stopColor="#ff6b20" stopOpacity="0" />
          <stop offset=".25" stopColor="#ff813f" />
          <stop offset=".52" stopColor="#ffd1a5" />
          <stop offset=".79" stopColor="#ff7523" />
          <stop offset="1" stopColor="#ff8838" stopOpacity="0" />
        </linearGradient>
      </defs>
      {Array.from({ length: 28 }, (_, k) => {
        const id = (end ? 'edge' : 'strand') + k
        return (
          <g key={k} fill="none" style={{ animationDelay: -k * 0.16 + 's' }}>
            <path
              id={id}
              stroke={'url(#' + (end ? 'dx-end' : 'dx-wire') + ')'}
              opacity=".33"
              strokeWidth=".72"
              pathLength={100}
              d={
                end
                  ? 'M-10 ' +
                    (85 + k * 9) +
                    ' C 180 ' +
                    (350 - k * 4) +
                    ' 210 384 412 366 S 690 ' +
                    (298 + k * 4) +
                    ' 810 ' +
                    (48 + k * 10)
                  : 'M-10 ' +
                    (94 + k * 10) +
                    ' C180 ' +
                    (360 - k * 9) +
                    ' 205 225 390 215 S615 ' +
                    (52 + k * 12) +
                    ' 810 ' +
                    (360 - k * 12)
              }
            />
            {k % 3 === 0 && (
              <use
                href={'#' + id}
                stroke="#ffb57a"
                strokeWidth="1.25"
                strokeDasharray="3 97"
                style={{ animationDelay: -k * 0.43 + 's' }}
              />
            )}
          </g>
        )
      })}
    </svg>
  )
}
const pathSteps = ['Capture','Follow-up','Invoice','Proof']
const captions = [
 'Sarah leaves before submitting. Four fields are already in the lead record.',
 'With permission to follow up, the team sends a booking link. Sarah replies.',
 'Sarah books. Her invoice is open, so recovered revenue is still $0.',
 'The sample Stripe payment matches her invoice. Recovery Proof records $2,800.',
]
function Journey(){
 const [step,setStep]=useState(0)
 const [playing,play]=useState(false)
 const panel=useRef<HTMLDivElement>(null)
 useEffect(()=>{
  const media=matchMedia('(prefers-reduced-motion: reduce)')
  const sync=()=>play(!media.matches)
  sync()
  media.addEventListener('change',sync)
  return ()=>media.removeEventListener('change',sync)
 },[])
 useEffect(()=>{
  if(!playing)return
  let timer:ReturnType<typeof setTimeout>|undefined
  let visible=false
  function schedule(){
   clearTimeout(timer)
   if(visible&&!document.hidden)timer=setTimeout(()=>setStep(i=>(i+1)%4),4500)
  }
  const io=new IntersectionObserver(([s])=>{visible=s.isIntersecting;schedule()},{threshold:.3})
  io.observe(panel.current!)
  document.addEventListener('visibilitychange',schedule)
  return ()=>{clearTimeout(timer);io.disconnect();document.removeEventListener('visibilitychange',schedule)}
 },[step,playing])
 return <div className="jBox" ref={panel} data-playing={playing}>
 <div className="jHead"><b>Sample journey</b><button type="button" onClick={()=>play(!playing)}>{playing?'Ⅱ   Pause':'▷   Play'}</button></div>
 <div className="jID"><span>SW</span>Sarah Whitfield<small>0{step+1} / 04</small></div>
 <div className="jStage">
 <Threads4/>
 <div key={step} className="jScene">
 {step===0?<div className="jSheet">
 <div className="jTitle"><b>Consultation form</b><small>Unsent</small></div>
 {['Sarah Whitfield',sample.email,sample.phone,'Med Spa'].map((s,i)=><div key={s} className="jLine" style={{animationDelay:i*.34+'s'}}><Check4/>{s}</div>)}
 <div className="jTrack"><i/></div>
 </div>:step===1?<div className="jChat">
 <div><small>Team · 10:12 AM</small>Hi Sarah, would you like to finish booking your consultation?</div>
 <div><small>Sarah · 10:16 AM</small>Yes, Thursday works!</div>
 </div>:<div className="jSheet jInvoice">
 <div className="jTitle"><b>{step===2?'Invoice 0002':'Recovery Proof'}</b><small>{step===2?'Open':'Matched'}</small></div>
 <strong>{step===2?'$0':'$2,800'}</strong>Recovered revenue
 <div className="jDetail"><span>Invoice total</span><b>$2,800</b></div>
 <div className="jDetail"><span>Stripe payment</span><b>{step===2?'Pending':'Paid'}</b></div>
 {step===3&&<div className="jSeal"><Check4/></div>}
 </div>}
 </div></div>
 <div className="jKeys" role="group" aria-label="Sample stages">{pathSteps.map((label,i)=><button key={label} type="button" aria-pressed={i===step} onClick={()=>{play(false);setStep(i)}}>
 <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" strokeLinecap="round"><path d={['M4 3h16v18H4zM8 8h8M8 12h6M8 16h3','M3 4h18v13H9l-6 4zM7 9h10M7 13h6','M5 2l3 2 4-2 4 2 3-2v20l-3-2-4 2-4-2-3 2ZM9 9h6M9 14h4','M12 2l9 4v6q-1 7-9 10-8-3-9-10V6ZM8 12l3 3 5-6'][i]}/></svg>{label}
 </button>)}</div>
 <div className="jCaption" aria-live={playing?'off':'polite'}><div key={step}>{captions[step]}</div></div>
 </div>
}

function Meter4({ value }: { value: number }) {
  const [amount, setAmount] = useState(0)
  const last = useRef(0)
  useEffect(() => {
    const start = performance.now(),
      from = last.current
    if (matchMedia('(prefers-reduced-motion:reduce)').matches) {
      setAmount(value)
      last.current = value
      return
    }
    let id = 0
    const frame = (t: number) => {
      const p = Math.min(1, (t - start) / 670)
      last.current = Math.round(from + (value - from) * (1 - (1 - p) ** 3))
      setAmount(last.current)
      if (p < 1) id = requestAnimationFrame(frame)
    }
    id = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(id)
  }, [value])
  return <>${amount.toLocaleString('en-US')}</>
}
export default function TestForm() {
  const [fields, setFields] = useState<FormFields>(EMPTY)
  const [submitted, setSubmitted] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [captureTime, setCaptureTime] = useState('')
  const [idle, setIdle] = useState(false)
  const [example, setExample] = useState(true)
  const [phase, setPhase] = useState(1)
  const idleTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const stage = useRef<HTMLElement>(null)
  useEffect(
    () => () => {
      if (idleTimer.current) clearTimeout(idleTimer.current)
    },
    [],
  )
  useEffect(() => {
    if (!example) return
    const media = matchMedia('(prefers-reduced-motion: reduce)')
    let visible = false,
      timer: ReturnType<typeof setTimeout> | undefined
    const sync = () => {
      clearTimeout(timer)
      if (media.matches) {
        setPhase(5)
        return
      }
      if (visible && !document.hidden)
        timer = setTimeout(
          () => setPhase((p) => (p === 5 ? 1 : p + 1)),
          phase === 5 ? 5000 : phase === 4 ? 4000 : 1600,
        )
    }
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting
      sync()
    })
    io.observe(stage.current!)
    document.addEventListener('visibilitychange', sync)
    media.addEventListener('change', sync)
    return () => {
      io.disconnect()
      clearTimeout(timer)
      media.removeEventListener('change', sync)
      document.removeEventListener('visibilitychange', sync)
    }
  }, [example, phase])
  function handleChange(field: keyof FormFields, value: string) {
    setFields((prev) => ({ ...prev, [field]: value }))
    if (field === 'website') return
    if (!captureTime && value.trim()) setCaptureTime(formatTime())
    setIdle(false)
    setError('')
    if (idleTimer.current) clearTimeout(idleTimer.current)
    idleTimer.current = setTimeout(() => setIdle(true), 4000)
  }
  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (fields.website || example || loading) return
    if (fields.name.trim().length < 3) {
      setError('Enter at least three characters for your name.')
      return
    }
    const digits = fields.phone.replace(/\D/g, '')
    if (digits.length > 0 && new Set(digits.split('')).size === 1) {
      setError('Check your phone number and try again.')
      return
    }
    setLoading(true)
    setError('')
    try {
      const response = await fetch('/api/demo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(fields),
      })
      if (!response.ok) throw Error()
      if (idleTimer.current) clearTimeout(idleTimer.current)
      setSubmitted(true)
    } catch {
      setError('We couldn’t confirm your request. Please try again.')
    } finally {
      setLoading(false)
    }
  }
  const data = example
    ? {
        ...sample,
        email: phase >= 2 ? sample.email : '',
        phone: phase >= 3 ? sample.phone : '',
        service: phase >= 4 ? sample.service : '',
      }
    : fields
  const completed = countCompleted(data),
    active = completed > 0,
    done = !example && submitted
  const abandoned = active && !done && (example ? phase === 5 : idle)
  const revenue = data.service ? REVENUE_MAP[data.service] || 2000 : 0
  const state = done
    ? 'Request sent'
    : !active
      ? 'Waiting for input'
      : abandoned
        ? 'Abandonment detected'
        : 'Capturing live'
  const present = (key: (typeof entries)[number]) =>
    key === 'service'
      ? INDUSTRY_LABELS[data.service]
      : key === 'plan_tier'
        ? plans.find((p) => p[0] === data.plan_tier)?.[1]
        : data[key]
  return (
    <div className="demo-page-wrap">
      <BlogNav />
      <main className="dx">
        <style>{`.demo-page-wrap{background:#080809;color:#f7f7f9;font-family:var(--font-geist-sans),sans-serif}
.dx{overflow:clip;background:#080809;--ember:#ff8849;--edge:#ffffff1d;--sub:#b6b5bc;color:#fafafa;line-height:1.45;letter-spacing:-.015em}
.dx *{box-sizing:border-box}
.dx :is(h1,h2,p,dl,dd){margin:0}
.dx :is(button,a,select){cursor:pointer}
.dx a{text-decoration:none;color:inherit}
.dx :is(input,button,select,textarea){font:inherit;color:inherit}
.dx button{background:none;border:none}
.dx :focus-visible{outline:2px solid var(--ember);outline-offset:3px}
.dx .dx-width{width:min(1160px,89%);margin:auto}
.dx-top{position:relative;display:grid;grid-template-columns:1fr 1fr;align-items:center;padding:clamp(115px,10vw,162px) 0 clamp(48px,6vw,94px)}
.dx-top>div:first-child{z-index:1}
.dx .dx-k,.dx-header>span{text-transform:uppercase;font-size:11px;font-weight:630;letter-spacing:.155em;color:var(--ember)}
.dx h1,.dx h2{font-size:clamp(44px,5.72vw,78px);line-height:1;letter-spacing:-.068em;font-weight:635;text-wrap:balance}
.dx h1{margin:20px 0 24px}
.dx h1 span,.dx h2 span{background:linear-gradient(100deg,#ffa76b,#ff6f31 86%);background-clip:text;color:transparent}
.dx p:not(.dx-k){color:var(--sub);font-size:clamp(16px,1.32vw,19px);line-height:1.56}
.dx-top p:not(.dx-k){max-width:445px;margin-bottom:32px;text-wrap:pretty}
.dx .dx-go,.dx .dx-watch{display:inline-flex;align-items:center;justify-content:center;gap:18px;font-size:15px;letter-spacing:-.02em;font-weight:610;min-height:50px;transition:color .3s,background-color .3s,box-shadow .3s}
.dx .dx-go{background:#ff7538;color:#1a0b04;padding:0 22px;border-radius:6px;box-shadow:inset 0 1px #ffb38a,0 7px 26px #ff5f1622}
.dx .dx-go:hover{background:#ff925a;box-shadow:0 9px 30px #ff57153b}
.dx .dx-watch{margin-left:24px;color:#dddde0;font-weight:510}
.dx .dx-watch:hover{color:var(--ember)}
.dx-go span{font-size:20px}
.dx-art{width:100%;aspect-ratio:1.25;position:relative;display:grid;place-items:center;container-type:inline-size;perspective:1100px}
.dx-art:before{content:"";position:absolute;inset:-30%;background:radial-gradient(ellipse closest-side,#ff782737,#e24f0d0d 55%,transparent)}
.dx-lines{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
.dx-lines g{transform-origin:center;animation:dx-tide 5.6s ease-in-out infinite alternate}
.dx-lines use{animation:dx-run 3.8s linear infinite}
@keyframes dx-tide{0%{transform:scaleY(.68) skewY(-5deg)}100%{transform:scaleY(1.1) skewY(6deg)}}
@keyframes dx-run{to{stroke-dashoffset:-100}}
.dx-art .dx-lines{width:156%;left:-21%;opacity:.83}
.dx-float{position:relative;width:61%;aspect-ratio:1;transform-style:preserve-3d;transform:rotateY(-18deg) rotateX(12deg) rotateZ(9deg);animation:dx-breathe 5.3s ease-in-out infinite alternate}
@keyframes dx-breathe{to{transform:translateY(-3%) rotateY(-8deg) rotateX(5deg) rotateZ(5deg)}}
.dx-back{position:absolute;inset:40% 0 0;background:linear-gradient(125deg,#c75117,#481300 62%);border:2px solid #ff974f;border-radius:8%;box-shadow:0 2px #ffba77,0 5px #9b2e08,0 7px #ff9354,0 12px 4px #441600,0 30px 65px #f4460b55}
.dx-paper{position:absolute;inset:2% 5% 8%;border:1px solid #ffffff70;border-radius:4cqw;padding:4cqw;transform:translateZ(5px);background:linear-gradient(134deg,#504640,#232326 26%,#101013 78%);box-shadow:inset 0 2px #ffebd355,0 3px #7e7772,0 6px #0f0e0c,0 12px 24px #000a;animation:dx-letter 5.6s ease-in-out infinite}
@keyframes dx-letter{0%,100%{translate:0 2%}44%,72%{translate:0 -9%}}
.dx-paper>div:first-child{display:flex;align-items:center;gap:.8cqw;font-size:2.55cqw;font-weight:640;letter-spacing:-.05em}
.dx-paper i{color:var(--ember);font-style:normal;font-size:5cqw;line-height:.8}
.dx-person{display:flex;gap:2cqw;align-items:center;padding:4cqw 0 3cqw;font-size:3.5cqw;font-weight:550;letter-spacing:-.045em}
.dx-person b{display:grid;place-items:center;width:8cqw;aspect-ratio:1;font-size:2.8cqw;border:1px solid #ff915678;border-radius:50%;color:#ffb789;background:linear-gradient(120deg,#914121,#361d15)}
.dx-person small{display:block;font-size:2.15cqw;color:#c9c9cc;letter-spacing:0;font-weight:400}
.dx-ink i{display:block;width:92%;height:.92cqw;margin-top:1.9cqw;background:linear-gradient(90deg,#ff813c,#ffbe91 25%,#63554d 47%,#484142);border-radius:2px;transform-origin:left;animation:dx-fill 4s ease-in-out infinite}
.dx-ink i:nth-child(2){width:78%;animation-delay:.22s}.dx-ink i:last-child{width:60%;animation-delay:.44s}
@keyframes dx-fill{0%,100%{scale:.15 1;opacity:.3}35%,80%{scale:1;opacity:1}}
.dx-envelope{position:absolute;bottom:0;width:100%;left:0;transform:translateZ(12px);filter:drop-shadow(0 2px 1px #611901)}
.dx-seal,.dx-chip{display:grid;place-items:center;background:linear-gradient(135deg,#40372f,#171416 57%);color:#ff9a5c;border:1px solid #ffa76f;box-shadow:inset 0 2px 2px #ffffff40,0 3px #471606,0 6px #fa8e45,0 14px 20px #5a180877}
.dx-seal{position:absolute;width:22%;aspect-ratio:1;left:39%;top:60%;border-radius:50%;transform:translateZ(18px)}
.dx-seal svg,.dx-chip svg{width:72%;filter:drop-shadow(0 0 6px #ff5908)}
.dx-seal path{stroke-dasharray:1;animation:dx-tick 5.6s ease infinite}
@keyframes dx-tick{0%,20%{stroke-dashoffset:1}37%,84%{stroke-dashoffset:0}100%{stroke-dashoffset:-1}}
.dx-work{scroll-margin-top:95px;padding-top:42px;border-top:1px solid var(--edge)}
.dx-bar,.dx-header,.dx-unsent,.dx-identity,.dx-switch,.dx-ex>div:not(.dx-unsent)>div,.dx dl>div{display:flex;align-items:center;justify-content:space-between;gap:12px}
.dx-work h2{font-size:clamp(36px,4vw,55px)}
.dx-switch{padding:4px;border:1px solid #ffffff26;background:#101012;gap:0}
.dx-switch button{font-size:14px;padding:0 19px;min-height:42px;font-weight:520;color:#b8b8bd}
.dx-switch button[aria-pressed=true]{color:white;background:#302b28}
.dx p.dx-guide{max-width:760px;margin:17px 0 29px;font-size:16px}
.dx-board{display:grid;grid-template-columns:1fr 1fr;border:1px solid #ffffff26;overflow:hidden;border-radius:22px;background:linear-gradient(127deg,#1a1a1d,#101012 48%);box-shadow:inset 0 1px #ffffff12,0 22px 65px #0003}
.dx-left,.dx-right{min-width:0;padding:clamp(22px,3vw,42px);position:relative}
.dx-right{background:radial-gradient(ellipse 82% 43% at 50% 22%,#ff68241a,transparent),#0d0d0f;border-left:1px solid var(--edge)}
.dx-header{margin-bottom:24px}
.dx-header>span{font-size:11px;letter-spacing:.1em}
.dx-header small,.dx-hint,.dx-identity small,.dx-metrics small{color:#aaaab2;font-size:13px}
.dx-right .dx-header small{color:#ffb383;animation:dx-up .5s both}
.dx-right .dx-header small:before{content:"";display:inline-block;width:6px;height:6px;border-radius:50%;background:currentColor;box-shadow:0 0 10px #ff8049;margin:0 7px 2px 0}
.dx-ex{display:grid;gap:21px}
.dx-ex small,.dx form label,.dx-plans>span{display:block;color:#cdccd1;font-size:14px;font-weight:480}
.dx-ex>div:not(.dx-unsent)>div,.dx form :is(input,textarea,select){padding:13px 15px;min-height:51px;margin-top:8px;background:#09090ba6;color:#fff;border:1px solid var(--edge);border-radius:7px;width:100%;line-height:1.4;transition:border-color .55s;font-size:16px}
.dx-ex>div.filled>div{border-color:#ff823a50}
.dx-ex svg,.dx-plans svg{width:21px;color:#ff985b;flex-shrink:0;animation:dx-up .62s both}
.dx-ex span,.dx-unsent b,.dx dl dd,.dx-metrics strong,.dx-note,.dx form,.dx-thanks{animation:dx-up .56s cubic-bezier(.22,.9,.28,1) both}
@keyframes dx-up{from{opacity:0;transform:translateY(7px)}}
.dx-unsent{background:#ffffff05;padding:18px;margin-top:8px;font-size:14px;color:#bcbcc1;border-radius:6px;transition:background .5s}
.dx-unsent b{font-weight:550;color:#fafafa}
.dx-lost .dx-unsent{background:#f5752221}.dx-lost .dx-unsent b{color:#ffa36d}
.dx form{display:grid;gap:18px}
.dx form :is(input,select,textarea){appearance:auto;font-weight:430;min-width:0;display:block;color-scheme:dark}
.dx form textarea{resize:vertical}
.dx form :is(label,select){min-width:0}
.dx-inputs{display:grid;grid-template-columns:1fr 1fr;gap:16px}
.dx-plans{display:grid;gap:8px}
.dx .dx-plans button{position:relative;display:block;text-align:left;border:1px solid var(--edge);padding:14px 45px 14px 14px;background:#09090a80;transition:border-color .36s;font-size:15px}
.dx .dx-plans button[aria-pressed=true]{border-color:#ff803f91}
.dx-plans em{font-style:normal;color:#ffae81;font-size:13px;margin-left:6px}
.dx-plans small{display:block;color:var(--sub);margin-top:2px;font-size:13px}
.dx-plans i{position:absolute;right:12px;top:calc(50% - 11px);border:1px solid #ffffff2e;width:23px;height:23px;display:grid;place-items:center;border-radius:4px}
.dx form p:not(.dx-k){font-size:14px}.dx form p[role=alert]{color:#ffad86}
.dx button:disabled{opacity:.6;cursor:wait}
.dx-thanks{padding:15% 0}.dx-thanks svg{width:64px;color:var(--ember)}.dx-thanks h2{font-size:38px;margin:14px 0}.dx-thanks a{margin:20px 14px 0 0}
.dx-signal{position:relative;display:grid;place-items:center;height:clamp(96px,10vw,132px);margin:-8px 0 20px}
.dx-chip{width:68px;height:68px;position:relative;transform:perspective(440px) rotateX(29deg) rotateZ(-40deg);border-radius:18px;font-size:46px;font-weight:570;box-shadow:inset 0 2px #ffffff3b,0 4px #411d0c,0 6px #e5773b,0 10px #381304,0 17px 36px #fc5d193d;transition:transform .85s,background-color .8s}
.dx-chip span{line-height:1;transform:rotate(40deg);text-shadow:0 0 12px #ff5e00}
.dx-lost .dx-chip{transform:perspective(440px) rotateX(15deg) rotateZ(0deg);background:linear-gradient(130deg,#ff9a57,#ed5612);color:white}
.dx-chip svg{animation:dx-up .65s both}
.dx-metrics{display:grid;grid-template-columns:1fr 1.24fr 1fr;line-height:1.2;text-align:center;margin:10px -8px}
.dx-metrics>div+div{border-left:1px solid var(--edge)}
.dx-metrics strong{display:block;font-size:clamp(24px,2.5vw,34px);font-weight:590;letter-spacing:-.055em;margin-top:7px;font-variant-numeric:tabular-nums}
.dx-metrics div:nth-child(2) strong{color:#ff9758}
.dx-metrics i{font-size:.59em;color:#96959e;font-style:normal}
.dx-bars{display:grid;grid-template-columns:repeat(6,1fr);gap:5px;margin:26px 0}
.dx-bars i{height:4px;background:#ffffff15}.dx-bars i:after{content:"";display:block;height:100%;background:linear-gradient(90deg,#f26019,#ffb56f);scale:0 1;transform-origin:left;transition:scale .75s cubic-bezier(.22,.94,.28,1)}
.dx-bars .on:after{scale:1;box-shadow:0 0 12px #ff63194f}
.dx-identity{justify-content:flex-start;margin-bottom:15px;overflow-wrap:anywhere}
.dx-identity b{display:grid;place-items:center;flex:none;width:44px;height:44px;background:linear-gradient(145deg,#773719,#241610);border:1px solid #ff9a634d;color:#ffac7e;border-radius:50%;font-weight:550}
.dx-identity strong{display:block;font-size:19px;font-weight:570;letter-spacing:-.035em}
.dx dl>div{padding:11px 0;border-top:1px solid var(--edge);align-items:baseline;font-size:14px}
.dx dt{color:var(--sub);flex-shrink:0}.dx dd{text-align:right;overflow-wrap:anywhere;max-height:140px;overflow:auto}
.dx p.dx-note{margin:18px 0 7px;font-size:15px;min-height:3.12em}
.dx-hint{font-size:12px}.dx-right .dx-watch{margin-left:0;color:var(--ember)}
.dx-end{position:relative;text-align:center;margin-top:54px;padding:100px 5% 148px;background:radial-gradient(ellipse at 50% 130%,#fb59152b,transparent 64%)}
.dx-end div{position:relative}
.dx-end h2{font-size:clamp(39px,5vw,72px);margin:21px 0}
.dx-end p:not(.dx-k){max-width:476px;margin:0 auto 30px;text-wrap:balance}
.dx-end svg{mask-image:linear-gradient(90deg,black,transparent 34% 66%,black),linear-gradient(transparent 68%,black 90%)}
@media(max-width:980px){.dx-top{grid-template-columns:1.08fr 1fr}.dx-inputs{grid-template-columns:1fr}.dx-metrics small{font-size:11px}.dx .dx-watch{margin-left:14px}.dx .dx-go{padding-inline:15px}.dx-right .dx-watch{margin-left:0}}
@media(max-width:800px){
.dx-top{grid-template-columns:1fr;padding:86px 0 49px;text-align:center}
.dx-art{grid-row:1;width:min(100%,410px);margin:0 auto 18px}
.dx-top p:not(.dx-k){margin:0 auto 25px;text-wrap:balance}
.dx h1{font-size:clamp(39px,10.9vw,62px);margin:12px 0 18px}
.dx-work{padding-top:36px;scroll-margin-top:78px}
.dx-bar{align-items:stretch;flex-direction:column;gap:20px}
.dx-switch button{flex:1;padding:0 4px}
.dx-board{grid-template-columns:1fr;border-radius:16px}
.dx-right{border:0;border-top:1px solid var(--edge)}
.dx-sample .dx-ex>div:not(.dx-unsent){display:flex;align-items:center;justify-content:space-between;gap:8px;border-bottom:1px solid var(--edge);min-height:37px}
.dx-sample .dx-ex>div:not(.dx-unsent)>div{background:none;padding:0;margin:0;min-height:0;width:auto;border:0;font-size:13px;gap:4px;overflow-wrap:anywhere}
.dx-ex small{font-size:12px;flex:none}
.dx-ex{gap:0}.dx-ex svg{width:15px}.dx-unsent{padding:11px;font-size:12px;margin-top:12px}
.dx-header{margin-bottom:12px;gap:4px}.dx-header>span{font-size:10px;letter-spacing:.03em}.dx-header small{font-size:12px}
.dx-signal{height:70px;margin:2px 0 10px}.dx-chip{width:46px;height:46px;font-size:33px;border-radius:12px}
.dx p.dx-guide{font-size:14px;margin:14px 0 20px}
.dx-left,.dx-right{padding:19px 16px}.dx-metrics small{display:block;min-height:2.4em;text-wrap:balance;padding:0 2px}
.dx-bars{margin:16px 0}.dx dl>div{font-size:13px;padding:8px 0}.dx-sample dl{display:none}
.dx p.dx-note{font-size:13px;margin-top:10px;min-height:0}.dx-identity{margin-bottom:6px}
.dx-end{padding:60px 5% 132px;margin-top:18px}.dx-end svg{mask-image:linear-gradient(transparent 70%,black 95%)}
.dx .dx-go,.dx .dx-watch{font-size:14px}.dx .dx-watch{margin-left:14px}
}
@media(max-width:370px){.dx .dx-go,.dx .dx-watch{font-size:13px}.dx .dx-go{gap:8px;padding:0 10px}.dx .dx-watch{margin-left:8px}.dx-header small{font-size:11px}.dx-header>span{font-size:9px}}
.dx-after{text-align:center;padding:clamp(50px,7vw,110px) 0;background:radial-gradient(ellipse 42% 45% at 50% 32%,#ff681215,transparent)}
.dx-motion{max-width:790px;height:clamp(115px,13vw,160px);position:relative;display:grid;place-items:center;margin:0 auto 22px}
.dx-motion svg{width:100%;height:100%;position:absolute;inset:0}
.dx-motion g{transform-origin:center;animation:dx-tide 5s ease-in-out infinite alternate}
.dx-motion use{animation:dx-run 3.9s linear infinite}
.dx-orb{position:relative;display:grid;place-items:center;width:66px;aspect-ratio:1;color:#ff924d;font-size:52px;line-height:1;border-radius:20px;background:linear-gradient(150deg,#472819,#171212 64%);box-shadow:inset 0 1px 3px #ffbf8a,0 4px #77320b,0 5px #ff9b57,0 0 36px #ff6e243b;transform:rotate(-9deg);animation:dx-lift 3.2s ease-in-out infinite alternate}
.dx-orb span{transform:translateY(-4px);text-shadow:0 0 16px #ff5b1c}
@keyframes dx-lift{to{transform:translateY(-6px) rotate(6deg)}}
.dx-after h2{margin:17px auto 22px;font-size:clamp(35px,5vw,68px)}
.dx-after p:not(.dx-k){max-width:550px;margin:auto;text-wrap:balance}
.dx-reply{display:flex;gap:14px;align-items:center;text-align:left;max-width:466px;margin:35px auto 0;color:#efeff1;font-size:15px}
.dx-reply b{border-radius:50%;background:linear-gradient(135deg,#743711,#281610);color:#ffae78;border:1px solid #ff9a6366;width:44px;flex:none;line-height:42px;text-align:center}
.dx-reply div{padding:16px 20px;border:1px solid #ffffff21;border-radius:17px 17px 17px 3px;background:linear-gradient(120deg,#201f20,#151516);animation:dx-message 6s ease-in-out infinite}
.dx-reply small{display:block;margin-bottom:5px;color:#adabb0}
.dx-reply span{color:#ffac77}
@keyframes dx-message{0%,100%{transform:translateY(3px)}45%,70%{transform:translateY(-3px);border-color:#ff873c55}}
.dx-after+.dx-end{margin-top:0;border-top:1px solid #ffffff15}
.dx .dx-go{border-radius:12px}
.dx-top{gap:5%;grid-template-columns:1fr 1.1fr}
.jBox{min-width:0;text-align:left;container-type:inline-size;padding:clamp(18px,2.2vw,32px);background:linear-gradient(145deg,#1c1c20,#0e0e10 70%);box-shadow:inset 0 1px #ffffff12,0 26px 62px #0008;border:1px solid #ffffff29;border-radius:24px;font-variant-numeric:tabular-nums}
.jHead,.jID,.jTitle,.jDetail,.jLine{display:flex;align-items:center;justify-content:space-between;gap:10px}
.jHead{border-bottom:1px solid var(--edge);padding-bottom:10px}
.jHead b{font-size:11px;text-transform:uppercase;letter-spacing:.13em}
.jHead b:before{content:'';display:inline-block;width:7px;height:7px;border-radius:50%;background:#ff7941;box-shadow:0 0 12px #ff742e;margin-right:9px}
.dx .jHead button{font-size:13px;padding:10px 3px;color:#ddd}
.jID{font-size:15px;font-weight:580;margin-top:15px}
.jID span{background:#38221a;border:1px solid #ff955750;color:#ffac77;font-size:12px;border-radius:50%;width:32px;line-height:30px;text-align:center}
.jID small{margin-left:auto;color:#b5b4bf;letter-spacing:.08em}
.jStage{position:relative;isolation:isolate;background:radial-gradient(ellipse,#ff762928,transparent 70%);margin:0 -12px;overflow:hidden}
.jStage:before{content:'';background:radial-gradient(#ffdbb923 1px,transparent 1px) center/14px 14px;position:absolute;inset:0;mask-image:linear-gradient(transparent,#000 24% 76%,transparent)}
.jStage .dx-lines{opacity:.66;z-index:-1}
.jScene{height:clamp(265px,63cqw,330px);display:grid;place-items:center;position:relative;animation:jIn .52s cubic-bezier(.2,.84,.23,1) both}
.jSheet,.jChat{width:min(82%,342px);font-size:clamp(13px,3.5cqw,16px)}
.jSheet,.jChat>div{padding:clamp(14px,4.5cqw,24px);background:linear-gradient(146deg,#322e2d,#151517 73%);border:1px solid #ffffff3d;box-shadow:inset 0 1px #ffffff12,0 3px #332924,0 14px 32px #0009;border-radius:17px;position:relative}
.jTitle small,.jChat small{color:#ffac74;font-weight:550}
.jTitle{padding-bottom:10px;border-bottom:1px solid #ffffff20}
.jLine{justify-content:start;margin-top:10px;animation:jIn .55s both}
.jLine svg{width:18px;color:#ffa26b}
.jTrack{margin-top:15px;background:#ffffff18;height:5px;border-radius:5px}
.jTrack i{display:block;width:66.666%;height:100%;border-radius:inherit;background:linear-gradient(90deg,#ff6931,#ffb777);animation:jFill 1.55s both;transform-origin:left}
.jChat>div{width:89%;border-radius:16px 16px 16px 3px}
.jChat small{display:block;margin-bottom:5px}
.jChat>div+div{margin:12px 0 0 auto;width:77%;border-radius:16px 16px 3px 16px;background:linear-gradient(145deg,#70381f,#351d16);animation:jIn .55s .7s both}
.jInvoice{color:#bdbdc5}
.jInvoice b,.jInvoice strong{color:white}
.jInvoice strong{display:block;font-size:clamp(40px,11cqw,57px);letter-spacing:-.06em;line-height:1.1;margin-top:12px}
.jDetail{margin-top:9px}
.jDetail:last-of-type b{color:#ffad78}
.jSeal{position:absolute;right:9%;top:35%;width:17%;aspect-ratio:1;border-radius:14px;background:linear-gradient(150deg,#ffb372,#f45619);color:#21110a;display:grid;place-items:center;box-shadow:0 0 26px #ff772b55,inset 0 1px #fff8;animation:jIn .55s .2s both}
.jSeal svg{width:80%}
.jKeys{display:grid;grid-template-columns:repeat(4,1fr);gap:5px}
.dx .jKeys button{min-width:0;padding:11px 0;border-radius:6px;border-top:2px solid #ffffff29;color:#c5c4cc;font-size:clamp(11px,3cqw,14px);transition:.32s}
.jKeys svg{display:block;width:18px;margin:0 auto 6px}
.dx .jKeys button[aria-pressed=true]{background:linear-gradient(125deg,#ff945536,#ffffff0e);border-color:#ff8541;color:#ffae77}
.jCaption{border-top:1px solid var(--edge);padding-top:15px;margin-top:15px;min-height:62px;color:#ceccd1;font-size:14px;line-height:1.5}
.jCaption div{animation:jIn .45s both}
.jBox[data-playing=false] .dx-lines *{animation-play-state:paused}
@keyframes jIn{from{opacity:0;transform:translateY(12px) scale(.97)}to{opacity:1;transform:none}}
@keyframes jFill{from{transform:scaleX(0)}}
@media(max-width:800px){.dx-top{grid-template-columns:1fr;gap:28px;padding-top:103px}.jBox{width:100%;max-width:540px;margin:auto}.dx .dx-top{width:min(93%,600px)}}
@container(max-width:365px){.jSheet,.jChat{width:92%}.jCaption{font-size:13px;min-height:77px}.jID{font-size:13px}.jKeys{gap:2px}.jHead b{letter-spacing:.07em}.jHead{gap:3px}}

@media(prefers-reduced-motion:reduce){.dx *,.dx *:after{animation:none!important;transition:none!important}}
`}</style>
        <section className="dx-top dx-width">
          <div>
            <p className="dx-k">Live demo</p>
            <h1>
              From form
              <br />
              <span>to payment.</span>
            </h1>
            <p>
              Follow one unfinished inquiry to a matched payment. This simulation uses sample data. No messages or payments are sent.
            </p>
            <a
              href="#live-demo"
              onClick={() => setExample(false)}
              className="dx-go"
            >
              Try it yourself <span>↓</span>
            </a>
            <a
              href="#live-demo"
              className="dx-watch"
              onClick={() => setExample(true)}
            >
              See the form
            </a>
          </div>
          <Journey />
        </section>
        <section ref={stage} className="dx-work dx-width" id="live-demo">
          <div className="dx-bar">
            <h2>See both sides.</h2>
            <div role="group" aria-label="Demo mode" className="dx-switch">
              {['Sample journey', 'Try it yourself'].map((s, i) => (
                <button
                  type="button"
                  key={s}
                  aria-pressed={example === (i === 0)}
                  disabled={loading}
                  onClick={() => setExample(!i)}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
          <p className="dx-guide">
            {example
              ? 'Watch Sarah fill in four fields and leave. This example loops without sending a request.'
              : 'This is a live form. Use fictional details to test it. Pause for four seconds to simulate leaving. Submit only if you want us to contact you.'}
          </p>
          <div
            className={
              'dx-board' +
              (example ? ' dx-sample' : '') +
              (abandoned ? ' dx-lost' : '')
            }
          >
            <div className="dx-left">
              <div className="dx-header">
                <span>01　 /　 Visitor</span>
                <small>{example ? 'Example form' : 'Live form'}</small>
              </div>
              {example ? (
                <div className="dx-ex" key="sample">
                  {entries.slice(0, 4).map((key, i) => (
                    <div key={key} className={data[key] ? 'filled' : ''}>
                      <small>{labels[i]}</small>
                      <div>
                        <span key={data[key]}>{present(key) || 'Waiting'}</span>
                        {data[key] && <Check4 />}
                      </div>
                    </div>
                  ))}
                  <div className="dx-unsent">
                    <b key={abandoned ? 'left' : 'edit'}>
                      {abandoned ? 'Tab closed' : 'Filling out the form…'}
                    </b>
                    <span>0 submissions</span>
                  </div>
                </div>
              ) : done ? (
                <div className="dx-thanks" role="status">
                  <Check4 />
                  <h2>Request received.</h2>
                  <p>We’ll be in touch within 24 hours.</p>
                  <Link href="/start-trial" className="dx-go">
                    Start your 7-day free trial →
                  </Link>{' '}
                  <Link href="/">Back to home</Link>
                </div>
              ) : (
                <form onSubmit={handleSubmit}>
                  <div className="dx-inputs">
                    {(['name', 'email', 'phone'] as const).map((key, i) => (
                      <label key={key}>
                        {labels[i]}
                        <input
                          name={key}
                          type={['text', 'email', 'tel'][i]}
                          placeholder={placeholders[i]}
                          value={fields[key]}
                          autoComplete="off"
                          onChange={(e) => handleChange(key, e.target.value)}
                        />
                      </label>
                    ))}
                    <label>
                      Business type
                      <select
                        name="service"
                        value={fields.service}
                        onChange={(e) =>
                          handleChange('service', e.target.value)
                        }
                      >
                        <option value="">Select your industry…</option>
                        {Object.entries(INDUSTRY_LABELS).map(([v, n]) => (
                          <option key={v} value={v}>
                            {n}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>
                  <div
                    className="dx-plans"
                    role="group"
                    aria-label="Plan interest"
                  >
                    <span>Plan interest</span>
                    {plans.map(([v, n, price, desc]) => (
                      <button
                        type="button"
                        key={v}
                        aria-pressed={fields.plan_tier === v}
                        onClick={() => handleChange('plan_tier', v)}
                      >
                        <strong>{n}</strong> <em>{price}</em>
                        <small>{desc}</small>
                        <i>{fields.plan_tier === v && <Check4 />}</i>
                      </button>
                    ))}
                  </div>
                  <label>
                    Message (optional)
                    <textarea
                      name="message"
                      rows={2}
                      placeholder="Tell us about your business…"
                      value={fields.message}
                      onChange={(e) => handleChange('message', e.target.value)}
                    />
                  </label>
                  <div
                    style={{ position: 'absolute', left: '-9999px' }}
                    aria-hidden="true"
                  >
                    <input
                      tabIndex={-1}
                      type="text"
                      name="website"
                      autoComplete="off"
                      value={fields.website}
                      onChange={(e) => handleChange('website', e.target.value)}
                    />
                  </div>
                  <p>
                    Want a walkthrough? Use your real contact details and we’ll
                    reach out within 24 hours.
                  </p>
                  {error && <p role="alert">{error}</p>}
                  <button type="submit" disabled={loading} className="dx-go">
                    {loading ? 'Submitting…' : 'Request a demo →'}
                  </button>
                </form>
              )}
            </div>
            <div className="dx-right">
              <div className="dx-header">
                <span>02　 /　 ReCapture</span>
                <small key={state}>{state}</small>
              </div>
              <div className="dx-signal" aria-hidden="true">
                <Threads4 />
                <div className="dx-chip">
                  {abandoned || done ? <Check4 /> : <span>↗</span>}
                </div>
              </div>
              <div className="dx-metrics">
                <div>
                  <small>
                    {done
                      ? 'Requests'
                      : abandoned
                        ? 'Abandoned leads'
                        : 'Active sessions'}
                  </small>
                  <strong key={state}>{active ? 1 : 0}</strong>
                </div>
                <div>
                  <small>Est. value at risk</small>
                  <strong>
                    <Meter4 value={revenue} />
                  </strong>
                </div>
                <div>
                  <small>Fields captured</small>
                  <strong key={completed}>
                    {completed}
                    <i> / 6</i>
                  </strong>
                </div>
              </div>
              <div className="dx-bars">
                {entries.map((k) => (
                  <i key={k} className={data[k].trim() ? 'on' : ''} />
                ))}
              </div>
              <div className="dx-identity">
                <b>{data.name.trim() ? getInitials(data.name) : '+'}</b>
                <div>
                  <strong>{data.name.trim() || 'Your visitor'}</strong>
                  <small>
                    {example
                      ? 'Sample lead'
                      : active
                        ? 'First activity · ' + captureTime
                        : 'Waiting for the first field'}
                  </small>
                </div>
              </div>
              <dl>
                {entries
                  .slice(1)
                  .filter((k, i) => i < 3 || data[k].trim())
                  .map((key, i) => (
                    <div key={key}>
                      <dt>{labels[i + 1]}</dt>
                      <dd key={String(!!data[key])}>
                        {present(key) || 'Waiting'}
                      </dd>
                    </div>
                  ))}
              </dl>
              <p className="dx-note" key={state}>
                {done
                  ? 'Your demo request was sent.'
                  : abandoned
                    ? 'Four seconds of inactivity simulate a visitor leaving. The unfinished inquiry is still here.'
                    : active
                      ? 'The details appear here before anyone presses Submit.'
                      : 'Start typing to see the dashboard update.'}
              </p>
              {revenue > 0 && (
                <small className="dx-hint">
                  Illustrative value based on the business type.
                </small>
              )}
              {abandoned && !example && (
                <Link className="dx-watch" href="/start-trial">
                  Start your 7-day free trial →
                </Link>
              )}
            </div>
          </div>
        </section>
        <section className="dx-after">
          <div className="dx-width">
            <p className="dx-k">After the tab closes</p>
            <h2>
              She got interrupted.
              <br />
              <span>You still have a way back.</span>
            </h2>
            <p>
              Sarah left before she could book. With her contact details and
              permission to follow up, your team can pick up where she left off.
            </p>
            <div className="dx-reply">
              <b>SW</b>
              <div>
                <small>Sample follow-up</small>Hi Sarah, want to finish booking
                your consultation? <span>Here’s where you left off.</span>
              </div>
            </div>
          </div>
        </section>
        <section className="dx-end">
          <Threads4 end />
          <div>
            <p className="dx-k">Your turn</p>
            <h2>
              What’s slipping through
              <br />
              <span>your forms?</span>
            </h2>
            <p>
              Connect ReCapture to your existing forms and see which inquiries
              you could recover.
            </p>
            <Link href="/start-trial" className="dx-go">
              Start your 7-day free trial →
            </Link>
            <Link href="/why-us" className="dx-watch">
              Why ReCapture?
            </Link>
          </div>
        </section>
      </main>
      <Footer />
      {!example && !submitted && (
        <DemoMobileStatusBar
          hasStarted={active}
          status={abandoned ? 'abandoned' : 'capturing'}
          completed={completed}
          totalFields={TOTAL_FIELDS}
          revenueAtRisk={revenue}
          fields={fields}
          industryLabel={INDUSTRY_LABELS[fields.service] || ''}
          captureTime={captureTime}
        />
      )}
    </div>
  )
}
