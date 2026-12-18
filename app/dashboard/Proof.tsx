'use client'

import Drop from '../Drop'
import {useState,useEffect,useRef} from 'react'
import {supabase} from '@/lib/supabase'
import {saleCents,pipelineCents,paidCents,eligibleInquiry,currentOutcome as current,historyOf,outcomeSources as sources} from '@/lib/dashboard-summary'

type Kind='reply'|'booking'|'payment'
type Evidence={kind:Kind;at:string;source:string;cents:number;voided:boolean}
type Row={id:string;name:string|null;email:string|null;created_at:string;email_sent_at:string|null;status:string;estimated_value:number;suppressed_at?:string|null; converted_value?:number|null;suspected_bot?:boolean|null;disqualified_at?:string|null;proof_events?:Evidence[]|null}
const labels={reply:'Customer replied',booking:'Appointment booked',payment:'Payment collected'}
const kinds=Object.keys(labels) as Kind[]
const money=(n:number)=>new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',minimumFractionDigits:n%100?2:0}).format(n/100)
const date=(s:string)=>new Date(s).toLocaleString('en-US',{month:'short',day:'numeric',year:'numeric',hour:'numeric',minute:'2-digit'})
function comparison(l:Row){
 const sale=saleCents(l), paid=paidCents(l)
 if(!sale&&!paid)return null
 if(!paid)return 'No payment logged'
 if(!sale)return 'No sale amount'
 if(sale===paid)return 'Amounts match'
 return paid<sale?'Payment below sale':'Payment above sale'
}
function report(rows:Row[]){
 const leads=rows.filter(eligibleInquiry)
 const paid=leads.filter(l=>paidCents(l)>0)
 const sales=leads.filter(l=>saleCents(l)>0)
 const review=leads.filter(l=>saleCents(l)!==paidCents(l))
 return {leads,paid,sales,review,reply:leads.filter(l=>current(l,'reply')),booking:leads.filter(l=>current(l,'booking')),
 total:paid.reduce((sum,l)=>sum+paidCents(l),0),
 recorded:leads.reduce((sum,l)=>sum+saleCents(l),0),
 estimate:leads.reduce((sum,l)=>sum+pipelineCents(l),0)}
}
function example(){
 return ['Alex Morgan','Jordan Ellis','Sam Rivera','Casey Quinn','Taylor Reed','Parker Lee','Avery Bell','Remy Blake'].map((name,i):Row=>{
 const stamp=(h:number)=>new Date(Date.now()-(220+i*36-h)*60000).toISOString()
 const proof_events:Evidence[]=[]
 const amount=[185000,125000,65000][i]??0
 if(i<6)proof_events.push({kind:'reply',source:'Email',at:stamp(17),cents:0,voided:false})
 if(i<4)proof_events.push({kind:'booking',source:'Calendar',at:stamp(45),cents:0,voided:false})
 if(amount)proof_events.push({kind:'payment',source:'Paid invoice',at:stamp(110),cents:amount,voided:false})
 return {id:'sample-'+i,name,email:null,created_at:stamp(0),email_sent_at:stamp(6),status:amount?'converted':i<6?'contacted':'abandoned',estimated_value:850,converted_value:amount?amount/100+(i===0?350:0):null,proof_events}
 })
}
type InvoiceFigures={net:number;total:number;remaining:number;refunds:number}
const cases=[
  {name:'Paid in full',net:375000,total:375000,remaining:0,refunds:0},
  {name:'Refund',net:300000,total:375000,remaining:0,refunds:75000},
  {name:'Installments',net:250000,total:375000,remaining:125000,refunds:0}
]
function InvoiceBreakdown({figures,exampleName}:{figures:InvoiceFigures;exampleName?:string}){
 const {net,refunds,total,remaining}=figures
 const slices=[['Net paid',net],['Refunded',refunds],['Outstanding',remaining]] as const
 const scale=Math.max(total,net+refunds+remaining,1)
 return <div className="pfSlip" aria-live="polite">
   <div className="pfTop"><span>{exampleName||'Invoice breakdown'}</span><span>Invoice total <b>{money(total)}</b></span></div>
   <div className="pfRail" aria-hidden="true">{slices.map(([key,n])=><i key={key} style={{width:100*n/scale+'%'}}/>)}</div>
   <div className="pfSplit">{slices.map(([key,n])=><div key={key}><span>{key}</span><strong>{money(n)}</strong></div>)}</div>
   {exampleName&&<p>{remaining?'Two $1,250 payments received. One $1,250 installment remains.':refunds?'A $750 refund reduced the original $3,750 payment to $3,000.':'One $3,750 payment covered the full invoice.'}</p>}
 </div>
}
function SampleReceipts(){
 const [active,setActive]=useState(0)
 return <section className="pfExamples" aria-label="Sample invoice scenarios">
   <div className="pfTop"><strong>Sample invoices</strong><span>Illustrations only · Excluded from totals</span></div>
   <div className="pfOptions">{cases.map((c,i)=><button type="button" key={c.name} aria-pressed={active===i} onClick={()=>setActive(i)}>{c.name}</button>)}</div>
   <InvoiceBreakdown figures={cases[active]} exampleName={cases[active].name}/>
 </section>
}
export default function Proof({rows,period,account,onSave,loading,error,limited}:{rows:Row[];period:string;account:string;onSave:(id:string,events:Evidence[])=>void;loading:boolean;error:boolean;limited:boolean}){
 const links=useRef(new Map<string,string>())
 const [demo,setDemo]=useState(false), [samples,setSamples]=useState<Row[]>([])
 const [index,choose]=useState(0), [selected,select]=useState(''), [query,search]=useState('')
 const [open,expand]=useState(false),[count,more]=useState(6)
 const [kind,setKind]=useState<Kind>('reply'),[source,setSource]=useState('Email'),[amount,setAmount]=useState('')
 const [busy,setBusy]=useState(false),[message,note]=useState('')
 function reset(){choose(0);select('');search('');more(6);note('');setAmount('')}
 function sync(){
     const sample=location.hash==='#proof-example'
     if(sample || location.hash==='#proof'){
       links.current.clear();setSamples(sample?example():[]);setDemo(sample);reset();expand(true)
       if(!sample && new URLSearchParams(location.search).has('invoiceConnection')){
         try { select(sessionStorage.getItem('proof-return-lead') || '') } catch {}
       }
       requestAnimationFrame(()=>document.getElementById('proof')?.scrollIntoView({block:'start'}))
     }else{setDemo(false);reset();expand(false)}
   }
 function navigate(e:React.MouseEvent<HTMLAnchorElement>){
   if(e.ctrlKey||e.metaKey||e.altKey||e.shiftKey||busy)return
   e.preventDefault()
   history.pushState(null,'',e.currentTarget.hash)
   sync()
 }
 useEffect(()=>{
   sync()
   window.addEventListener('hashchange',sync)
   window.addEventListener('popstate',sync)
   return ()=>{
     window.removeEventListener('hashchange',sync)
     window.removeEventListener('popstate',sync)
   }
 },[])
 const summary=report(demo?samples:rows)
 const groups=[summary.leads,summary.reply,summary.booking,summary.paid,summary.sales,summary.review]
 const titles=['Unfinished','Replied','Booked','Paid','Recorded sales','Review amounts']
 const matches=groups[index].filter(l=>[l.name,l.email].some(s=>s?.toLowerCase().includes(query.trim().toLowerCase()))||!query.trim())
 const lead=summary.leads.find(l=>l.id===selected)
 const trail=lead?historyOf(lead):[]
 const unavailable=!demo&&(loading||error)
 function pick(k:Kind){setKind(k);setSource(sources[k][0]);setAmount('');note('')}
 async function save(l:Row,voided=false){
   if(busy||unavailable)return
   const cents=kind==='payment'&&!voided?Math.round(Number(amount)*100):0
   if(kind==='payment'&&!voided&&(!/^\d+(\.\d{1,2})?$/.test(amount)||!Number.isSafeInteger(cents)||cents<=0)){note('Enter a positive total with up to two decimal places.');return}
   const events=[...(l.proof_events??[]),{kind,source:voided?current(l,kind)!.source:source,at:new Date().toISOString(),cents,voided}]
   setBusy(true);note('')
   try{
     if(demo)setSamples(prev=>prev.map(r=>r.id===l.id?{...r,proof_events:events}:r))
     else{
       let write=supabase.from('leads').update({proof_events:events}).eq('id',l.id).eq('client_id',account).is('disqualified_at',null).neq('status','submitted')
       write=l.proof_events==null?write.is('proof_events',null):write.eq('proof_events',JSON.stringify(l.proof_events))
       const result=await write.select('id').single()
       if(result.error||!result.data)throw Error()
       onSave(l.id,events)
     }
     setAmount('');note(demo?'Example updated. No live data changed.':voided?'Correction recorded.':'Confirmation saved.')
   }catch{note('Could not save. Refresh to check for changes before retrying.')}
   finally{setBusy(false)}
 }
 return <section id="proof" className="rcp" aria-label="Recovery proof">
 <style>{styles}</style>
 {!demo && typeof window !== 'undefined' && (!selected || new URLSearchParams(window.location.search).get('invoiceConnection') !== 'review') && new URLSearchParams(window.location.search).has('invoiceConnection') &&
  <p role="status">{new URLSearchParams(window.location.search).get('invoiceConnection') === 'review'
    ? 'Open an inquiry to review the Stripe account within 10 minutes.'
    : 'No account was saved. Open an inquiry to try again.'}</p>}
 <header><div><b className="eyebrow">Recovery Proof</b><span className="period">{demo?'Example data':period}</span></div>
 <div className="actions">{demo?<a onClick={navigate} href="#proof">Return to live data</a>:<a onClick={navigate} href="#proof-example">Try example</a>}
 <button type="button" aria-expanded={open} onClick={()=>expand(!open)}>{open?'Close':'View proof'} {open?'−':'+'}</button></div></header>
 {unavailable?<p>{error?'Could not load outcomes. Refresh to retry.':'Loading outcomes…'}</p>:<>
 <div className="overview">
 <div><div className="amount">{money(summary.total)}</div><strong>Logged payments from {summary.paid.length} {summary.paid.length===1?'inquiry':'inquiries'}</strong></div>
 <div className="stages">{groups.slice(0,4).map((g,i)=><button key={i} aria-pressed={open&&index===i} type="button" onClick={()=>{reset();choose(i);expand(true)}}>
 <b>{g.length}</b><span>{titles[i]}</span><i><u style={{width:(100*g.length/Math.max(1,summary.leads.length))+'%'}}/></i></button>)}</div>
 </div>
 {!demo&&limited&&<p role="status">Partial results. Only the latest loaded inquiries are included.</p>}
 <Drop>{open&&<>
 <div className="context">
 <button type="button" aria-pressed={index===4} onClick={()=>{reset();choose(4)}}>Recorded sales <b>{money(summary.recorded)}</b></button>
 <div>Open pipeline estimate <b>{money(summary.estimate)}</b></div>
 <button type="button" aria-pressed={index===5} onClick={()=>{reset();choose(5)}}>Review amounts <b>{summary.review.length}</b></button>
 </div>
 <p>{demo?'Sample account. Changes reset when you leave. ':''}Grouped by inquiry date. Logged payments are cumulative totals entered by your team. Invoice checks are separate. These figures do not verify bank deposits or measure incremental revenue.</p>
 {demo&&!lead&&<SampleReceipts/>}
 {lead?<div className="receipt"><button type="button" onClick={()=>select('')}>← Back to inquiries</button>
 <h3>{lead.name||lead.email||'Unnamed inquiry'}</h3>
 <div className="proofAmounts">
 <div>Recorded sale<strong>{saleCents(lead)?money(saleCents(lead)):'No amount'}</strong></div>
 <div>Payment logged<strong>{paidCents(lead)?money(paidCents(lead)):'None logged'}</strong></div>
 </div>
 {comparison(lead)&&<p>{comparison(lead)}{saleCents(lead)>0&&paidCents(lead)>0&&saleCents(lead)!==paidCents(lead)?' · '+money(Math.abs(saleCents(lead)-paidCents(lead)))+' difference':''}</p>}
 <div className="trail">
 <div>Unfinished inquiry captured <time>{date(lead.created_at)}</time></div>
 {lead.email_sent_at&&<div>Recovery email sent <time>{date(lead.email_sent_at)}</time></div>}
 {trail.map((e,i)=><div key={i}><span>{e.voided?'Withdrawn · ':trail.slice(i+1).some(later=>later.kind===e.kind)?'Superseded · ':'Current · '}{labels[e.kind]} {e.cents?money(e.cents):''} · {e.source}</span><time>Logged {date(e.at)}</time></div>)}
 </div>
 <InvoicePanel links={links} key={JSON.stringify([account,lead.id,demo])} leadId={lead.id} demo={demo} logged={paidCents(lead)}/>
 <form onSubmit={e=>{e.preventDefault();save(lead)}}>
 <strong>Confirm an outcome</strong>
 <div className="inputs">
 <label>Outcome<select value={kind} onChange={e=>pick(e.target.value as Kind)}>{kinds.map(k=><option key={k} value={k}>{labels[k]}</option>)}</select></label>
 <label>Checked against<select value={source} onChange={e=>setSource(e.target.value)}>{sources[kind].map(s=><option key={s}>{s}</option>)}</select></label>
 {kind==='payment'&&<label>Total collected (USD)<input inputMode="decimal" required value={amount} placeholder="0.00" onChange={e=>setAmount(e.target.value)}/></label>}
 </div>
 <p>{kind==='payment'?'Enter the net total received to date after refunds. Include earlier installments. This replaces the prior total. ':''}Confirm only what you checked. This logs evidence without changing sales status or sending ad events.</p>
 <div className="actions"><button type="submit" disabled={busy}>{busy?'Saving…':demo?'Try confirmation':'Confirm outcome'}</button>
 {current(lead,kind)&&<button type="button" disabled={busy} onClick={()=>save(lead,true)}>Withdraw confirmation</button>}</div>
 <span role="status">{message}</span>
 </form></div>:summary.leads.length?<>
  {index===5&&<p>These inquiries have a sale or payment on only one side, or the amounts differ. Check the invoice or receipt before updating a total. A difference may reflect a partial payment.</p>}
 <div className="filter"><strong>{titles[index]} · {matches.length}</strong><input type="search" aria-label="Find inquiry" placeholder="Search name or email" value={query} onChange={e=>{search(e.target.value);more(6)}}/></div>
 <div className="pfList">
 {matches.slice(0,count).map(l=><button type="button" className="entry" key={l.id} onClick={()=>{select(l.id);pick(index>=4?'payment':kinds.find(k=>!current(l,k))||'payment')}}>
 <span>{l.name||l.email||'Unnamed inquiry'}<small>{date(l.created_at)}</small></span>
 <span>{comparison(l)||(current(l,'booking')?'Booked':current(l,'reply')?'Replied':'No outcome yet')}<small>{saleCents(l)?'Sale '+money(saleCents(l)):'No sale amount'}</small></span>
 <span className="pfNet">{paidCents(l)?money(paidCents(l)):'None logged'}<small>Payment</small></span>
 <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg></button>)}
 </div>
 {!matches.length&&<p>{index===5&&!query.trim()?'No differences to review for this period.':'No matching inquiries. Select Unfinished to review every eligible inquiry.'}</p>}
 {matches.length>count&&<button type="button" onClick={()=>more(count+12)}>Show more</button>}
 </>:<p>No eligible inquiries in this period. Change the dashboard period or <a onClick={navigate} href="#proof-example">explore an example</a>.</p>}
 </>}</Drop>
 </>}
 </section>
}
const styles=`
.rcp{--ink:#f7f5f2;--muted:#b4b2b0;--edge:#ffffff20;--hot:#ff945b;scroll-margin-top:90px;width:100%;margin:24px 0;padding:clamp(18px,3vw,36px);border-radius:22px;border:1px solid var(--edge);background:radial-gradient(ellipse at 4% 0,#ff78251a,transparent 53%),#131315;color:var(--ink);font-size:14px;line-height:1.45;font-variant-numeric:tabular-nums;box-sizing:border-box}
.rcp *{box-sizing:border-box}
.rcp header,.rcp .overview,.rcp .filter,.rcp .entry,.rcp .trail>div{position:static;display:flex;justify-content:space-between;gap:14px;align-items:center;flex-wrap:wrap;background:transparent;padding:0;height:auto;border:0}
.rcp .eyebrow{text-transform:uppercase;color:var(--hot);letter-spacing:.15em;font-size:11px}
.rcp .period{display:inline-block;margin-left:14px;font-size:12px;color:var(--muted)}
.rcp .actions,.rcp .context,.rcp .inputs{display:flex;flex-wrap:wrap;gap:14px;align-items:center}
.rcp a,.rcp button{cursor:pointer;font:inherit;font-size:13px;color:var(--ink);text-decoration:none}
.rcp button{background:#ffffff09;border:1px solid var(--edge);border-radius:9px;padding:9px 13px;min-height:42px}
.rcp a,.rcp .entry b,.rcp .stages button[aria-pressed=true] b{color:var(--hot)}
.rcp button:hover,.rcp button[aria-pressed=true]{background:#ff7e2612;border-color:#ff864977}
.rcp .overview{margin:24px 0 4px;gap:22px}
.rcp .amount{font-size:clamp(36px,4vw,58px);font-weight:700;line-height:1.12;letter-spacing:-.055em;overflow-wrap:anywhere}
.rcp .overview strong,.rcp p,.rcp time,.rcp small,.rcp label,.rcp .context{color:var(--muted);font-size:13px;font-weight:400;line-height:1.55}
.rcp .stages{flex:1 1 460px;display:grid;grid-template-columns:repeat(4,1fr);gap:6px}
.rcp .stages button{text-align:left;min-width:0;background:none;border-color:transparent;padding:8px}
.rcp .stages b{font-size:26px;letter-spacing:-.045em;display:block;line-height:1.22}
.rcp .stages i,.rcp .stages u{display:block;height:5px;border-radius:6px;background:#ffffff19;margin-top:10px}
.rcp .stages u{background:linear-gradient(90deg,#ff662d,#ffb476);transition:width .35s}
.rcp .context,.rcp .filter,.rcp .receipt,.rcp form{margin-top:22px;border-top:1px solid var(--edge);padding:20px 0 0}
.rcp .proofAmounts{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px;color:var(--muted);font-size:12px}
.rcp .proofAmounts strong{display:block;color:var(--ink);font-size:20px;letter-spacing:-.035em;margin-top:4px;overflow-wrap:anywhere}
.rcp .proofAmounts div:last-child strong,.rcp .entry .proofComparison{color:var(--hot)}
.rcp .entry .proofComparison{font-size:13px}
.rcp .context b{color:var(--ink);margin-left:5px}
.rcp p{margin:10px 0}
.rcp input,.rcp select{color-scheme:dark;min-height:44px;font:inherit;font-size:16px;background:#0c0c0e;color:var(--ink);border:1px solid #ffffff38;border-radius:9px;padding:9px;width:100%;max-width:100%}
.rcp select{appearance:none;padding-right:38px;background-image:linear-gradient(45deg,transparent 50%,#eee 50%),linear-gradient(135deg,#eee 50%,transparent 50%);background-position:calc(100% - 19px) center,calc(100% - 14px) center;background-size:5px 5px;background-repeat:no-repeat}
.rcp .filter input{width:min(100%,275px)}
.rcp .entry,.rcp .trail>div{padding:14px 0;width:100%;text-align:left;border-bottom:1px solid var(--edge);border-radius:0}
.rcp .entry span,.rcp h3{overflow-wrap:anywhere;font-size:16px;font-weight:600}
.rcp .entry small{display:block;font-size:12px}
.rcp h3{color:var(--ink);font-size:24px;margin:20px 0 0}
.rcp .trail>div{gap:5px}
.rcp label{flex:1 1 200px;min-width:0;margin-top:10px}
.rcp form button[type=submit]{background:#ff813e;color:#15110f;font-weight:700}
.rcp form [role=status]{display:block;margin-top:12px;color:#ffc096}
@media(max-width:590px){.rcp .stages{grid-template-columns:1fr 1fr}.rcp .overview{gap:12px;margin-top:15px}.rcp .context{gap:4px;flex-direction:column;align-items:start}.rcp .actions{width:100%;justify-content:space-between}.rcp .inputs{gap:0}.rcp label{flex-basis:100%}.rcp .filter input{width:100%}}
@media(prefers-reduced-motion:reduce){.rcp .stages u{transition:none}}
#proof.rcp{--ink:var(--db-text-strong);--muted:var(--db-text-muted);--hot:var(--db-brand-ink);--edge:rgba(var(--db-ink),.15);background:radial-gradient(ellipse at 0 0,rgba(var(--db-brand-rgb),.075),transparent 46%),var(--db-surface)}
#proof.rcp .overview{display:grid;grid-template-columns:minmax(210px,1fr) minmax(0,2fr);margin:24px 0}
#proof.rcp .amount{color:var(--hot);margin-bottom:6px}
#proof.rcp .stages button{border:1px solid var(--edge);padding:12px}
#proof.rcp .stages button[aria-pressed=true],#proof.rcp .pfOptions button[aria-pressed=true],#proof.rcp .context button[aria-pressed=true]{border-color:var(--hot);background:rgba(var(--db-brand-rgb),.08);color:var(--hot)}
#proof.rcp .context{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin:0;padding-top:16px}
#proof.rcp .context>*{text-align:left;padding:12px;border:1px solid var(--edge);border-radius:10px;overflow-wrap:anywhere}
#proof.rcp .context b{display:block;font-size:20px;margin:5px 0 0;line-height:1.25}
#proof.rcp .pfExamples,#proof.rcp .pfSlip{padding:18px;border:1px solid var(--edge);border-radius:14px;margin-top:16px;background:var(--db-bg)}
#proof.rcp .pfTop{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:6px 18px;font-size:14px}
#proof.rcp .pfTop span{font-size:13px;color:var(--muted)}
#proof.rcp .pfTop b{color:var(--ink)}
#proof.rcp .pfOptions{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;margin-top:14px}
#proof.rcp .pfOptions button{padding:7px 3px;letter-spacing:-.02em}
#proof.rcp .pfSlip{background:linear-gradient(110deg,rgba(var(--db-brand-rgb),.07),transparent),var(--db-surface)}
#proof.rcp .pfRail{display:flex;height:12px;border-radius:4px;background:var(--edge);overflow:hidden;margin:18px 0}
#proof.rcp .pfRail i:first-child{background:linear-gradient(90deg,var(--db-brand),var(--hot))}
#proof.rcp .pfRail i:nth-child(2){background:repeating-linear-gradient(-45deg,var(--muted) 0 2px,transparent 2px 5px)}
#proof.rcp .pfRail i:last-child{background:rgba(var(--db-ink),.15)}
#proof.rcp .pfSplit{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;color:var(--muted);font-size:13px}
#proof.rcp .pfSplit strong{display:block;font-size:clamp(16px,2vw,24px);color:var(--ink);letter-spacing:-.035em;overflow-wrap:anywhere}
#proof.rcp .pfSplit div:first-child strong{color:var(--hot)}
#proof.rcp .pfSlip p{margin:12px 0 0}
#proof.rcp .pfList .entry{display:grid;grid-template-columns:minmax(0,1.4fr) minmax(0,1fr) minmax(0,1fr) 18px;gap:14px;padding:15px 10px;border:0;border-bottom:1px solid var(--edge);border-radius:0}
#proof.rcp .pfList .entry span{font-size:14px;min-width:0}
#proof.rcp .pfList .entry .pfNet{text-align:right;color:var(--hot)}
#proof.rcp .pfList .entry svg{color:var(--hot)}
#proof.rcp .pfList .entry small{font-weight:400;font-size:12px;margin-top:3px}
#proof.rcp .pfList .entry:hover{background:rgba(var(--db-brand-rgb),.055)}
#proof.rcp :is(p,button,time,label,.context,.overview strong){font-size:13px;line-height:1.5}
#proof.rcp button{min-height:44px}
#proof.rcp input,#proof.rcp select{background-color:var(--db-bg);border-color:var(--edge);color-scheme:inherit}
#proof.rcp :focus-visible{outline:2px solid var(--hot);outline-offset:-2px}
@media(prefers-reduced-motion:no-preference){#proof.rcp .pfRail i{transition:width .45s ease}}
@media(max-width:860px){#proof.rcp .overview{grid-template-columns:1fr;gap:16px}}
@media(max-width:600px){
#proof.rcp header .period{display:block;margin:4px 0 0}
#proof.rcp .context{grid-template-columns:1fr;align-items:stretch;gap:6px}
#proof.rcp .context>*{display:flex;justify-content:space-between;gap:10px;align-items:center}
#proof.rcp .context b{font-size:16px;margin:0}
#proof.rcp .stages{grid-template-columns:repeat(2,minmax(0,1fr))}
#proof.rcp .pfExamples,#proof.rcp .pfSlip{padding:12px}
#proof.rcp .pfSplit{grid-template-columns:1fr}
#proof.rcp .pfSplit div{display:flex;justify-content:space-between;align-items:center;gap:8px}
#proof.rcp .pfOptions button{font-size:12px;overflow-wrap:anywhere}
#proof.rcp .pfList .entry{grid-template-columns:minmax(0,1fr) minmax(0,1fr) 16px;padding-inline:0;gap:8px}
#proof.rcp .pfList .entry>span:first-child{grid-column:1/-1}
#proof.rcp .pfList .entry>span:first-child small{margin:0}
#proof.rcp .proofAmounts{grid-template-columns:1fr}
}
@media(max-width:370px){#proof.rcp .pfOptions{grid-template-columns:1fr}}
`
type InvoiceState = {
  disabled?: boolean
  connected?: boolean
  review?: string
  merchant?: string
  canConnect?: boolean
  live?: boolean
  link?: { id: string; reference: string; provider: string }
  evidence?: { live: boolean; net: number; refunds: number; total: number; remaining: number }
}
function InvoicePanel({
  links,
  leadId,
  demo,
  logged,
}: {
  links: {current: Map<string,string>}
  leadId: string
  demo: boolean
  logged: number
}) {
  const [state, set] = useState<InvoiceState>({})
  const [reference, change] = useState('')
  const [provider, choose] = useState('manual')
  const [busy, lock] = useState(true)
  const [error, notify] = useState('')
  const [intro, showIntro] = useState(false)
  const [notice, inform] = useState('')
  async function run(action: string, signal?: AbortSignal): Promise<void> {
    if (action === 'approve' || action === 'discard') inform('')
    lock(true)
    notify('')
    try {
      if (demo) {
        if (action === 'link') {
          if (Array.from(links.current.values()).includes(reference.trim())) {
            notify('This invoice is already linked.')
            return
          }
          links.current.set(leadId, reference.trim())
        }
        if (action === 'unlink') links.current.delete(leadId)
        const saved = links.current.get(leadId)
        set(saved ? {link:{id:'example',provider:'manual',reference:saved}} : {})
        change('')
        return
      }
      const {
        data: { session },
      } = await supabase.auth.getSession()
      if (!session) throw Error()
      const response = await fetch('/api/proof-invoices', {
        method: 'POST',
        signal,
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer ' + session.access_token,
        },
        body: JSON.stringify({
          action,
          leadId,
          reference: reference.trim(),
          provider,
          id: action === 'approve' || action === 'discard' ? state.review : state.link?.id,
        }),
      })
      const data = await response.json()
      if (!response.ok) {
        set({})
        notify(data.error || 'Please refresh.')
        return
      }
      if (data.url) {
        try { sessionStorage.setItem('proof-return-lead', leadId) } catch {}
        window.location.assign(data.url)
        return
      }
      if (data.reviewed) {
        inform(action === 'approve' ? 'Account saved.' : 'Selection discarded. No account saved in Proof.')
        showIntro(false)
        const here = new URL(window.location.href)
        here.searchParams.delete('invoiceConnection')
        history.replaceState(history.state, '', here.toString())
        return await run('read')
      }
      set(data)
      change('')
      choose('manual')
    } catch {
      if (!signal?.aborted) {
        set({})
        notify('Could not load invoice details.')
      }
    } finally {
      if (!signal?.aborted) lock(false)
    }
  }
  useEffect(() => {
    const controller = new AbortController()
    void run('read', controller.signal)
    return () => controller.abort()
    // Panel is keyed by account, inquiry and example mode.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  if (state.disabled) return null
  const { link, evidence: e } = state
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        if (!busy && !link && !error && !state.review && !intro) void run('link')
      }}
    >
      <strong>{demo ? 'Sample invoice' : 'Invoice evidence'}</strong>
      {notice && <p role="status">{notice}</p>}
      {!busy && state.merchant && <p style={{overflowWrap:'anywhere'}}>Stripe · {state.live ? 'Live' : 'Test mode'} · {state.merchant}</p>}
      {busy ? (
        <p role="status">Checking invoice…</p>
      ) : error ? (
        <>
          <p role="alert">{error}</p>
          <button type="button" onClick={() => run('read')}>
            Refresh
          </button>
        </>
      ) : state.review ? (
        <div style={{padding:'16px 0'}} aria-label="Review Stripe account">
          <strong>Is this the account that issues your invoices?</strong>
          <p style={{overflowWrap:'anywhere'}}>{state.live ? 'Live account' : 'Test account'} · <b>{state.review}</b></p>
          <p>Match this ID with the one in your Stripe Dashboard. If Stripe created a new account or the ID differs, discard this selection. You have 10 minutes to confirm.</p>
          <div className="actions">
            <button type="button" onClick={() => run('approve')}>Confirm account</button>
            <button type="button" onClick={() => run('discard')}>Discard selection</button>
          </div>
          <p>Discarding leaves Proof unlinked. Manage Stripe permissions separately in Stripe.</p>
        </div>
      ) : intro && state.canConnect ? (
        <>
          <p>Sign in to the Stripe account that issued your invoices. If Stripe asks you to create a business, return here and check the account ID before confirming.</p>
          <p>Stripe may request read and write access. Proof checks invoices and payments without changing them.</p>
          <div className="actions">
            <button type="button" onClick={() => run('connect')}>Continue to Stripe</button>
            <button type="button" onClick={() => showIntro(false)}>Cancel</button>
          </div>
        </>
      ) : link ? (
        <>
          <p style={{ overflowWrap: 'anywhere' }}>
            {link.reference} ·{' '}
            {link.provider === 'manual'
              ? 'Reference only · Payment unverified'
              : e
                ? 'Stripe invoice matched'
                : 'Verification unavailable · Review invoice'}
          </p>
          {e && (
            <>
              <p>
                {!e.live ? 'Test mode · ' : ''}
                {e.net > 0
                  ? 'Stripe payment verified'
                  : e.refunds
                    ? 'Fully refunded'
                    : 'No payment verified'}{' '}

              </p>
            <InvoiceBreakdown figures={e}/>
              {e.live && e.net !== logged && (
                <p>
                  Difference from logged payment ·{' '}
                  {money(Math.abs(e.net - logged))}
                </p>
              )}
            </>
          )}
          <div className="actions">
            <button type="button" onClick={() => run('read')}>
              Refresh
            </button>
            <button type="button" onClick={() => run('unlink')}>
              Remove link
            </button>
          </div>
        </>
      ) : (
        <>
          <div className="inputs">
            {state.connected && (
              <label>
                Source
                <select
                  value={provider}
                  onChange={(event) => choose(event.target.value)}
                >
                  <option value="manual">Manual reference</option>
                  <option value="stripe">
                    Stripe{state.live ? '' : ' · Test mode'}
                  </option>
                </select>
              </label>
            )}
            <label>
              {provider === 'stripe' ? 'Stripe invoice ID' : 'Invoice number'}
              <input
                required
                pattern="[a-zA-Z0-9._\/#\-]{1,80}"
                title="Use letters, numbers, dots, underscores, slashes, # or hyphens"
                maxLength={80}
                placeholder={provider === 'stripe' ? 'in_…' : 'INV-1042'}
                value={reference}
                onChange={(event) => change(event.target.value)}
              />
            </label>
          </div>
          <p>
            {provider === 'stripe'
              ? 'Use a USD invoice with the same email as this inquiry.'
              : 'A reference alone does not verify payment.'}{' '}
            Linking leaves reported totals unchanged.
          </p>
          <div className="actions">
            <button type="submit">Link invoice</button>
            {state.canConnect && (
              <button type="button" onClick={() => showIntro(true)}>
                Connect Stripe{state.live ? '' : ' · Test mode'}
              </button>
            )}
          </div>
        </>
      )}
    </form>
  )
}
