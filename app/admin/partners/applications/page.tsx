'use client'
import {createElement as h,useState,useEffect,type ChangeEvent} from 'react'
import Logo from '../../../components/Logo'
import {supabase} from '@/lib/supabase'

const labels={pending:'In review',approved:'Awaiting sign-in',active:'Active',declined:'Declined'}
type Stage=keyof typeof labels
type Choice='approved'|'declined'
type Application={id:string;name:string;agency:string;email:string;message:string;submitted:string;state:Stage;code?:string;decided?:string;activated?:string}
const date=(v:string)=>new Date(v).toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'})
const css=`
.onb{min-height:100vh;background:radial-gradient(ellipse 620px 410px at 74% 3%,#2f190f,transparent),#09090b;color:#fafafa;font:15px/1.5 var(--font-geist-sans),sans-serif;color-scheme:dark;overflow-wrap:anywhere}
.onb *{box-sizing:border-box}
.onb>div{width:min(1070px,92%);margin:auto;padding-bottom:64px}
.onb header,.onb .line{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}
.onb header{padding:20px 0;border-bottom:1px solid #ffffff20;margin-bottom:40px}
.onb p,.onb h1,.onb h2{margin:0}
.onb small,.onb p{display:block;color:#bdbdc5;font-size:14px}
.onb h1{font-size:clamp(32px,5vw,53px);line-height:1.15;letter-spacing:-.055em;margin:8px 0 10px}
.onb h2{font-size:26px;letter-spacing:-.04em;line-height:1.2}
.onb .tag{font-size:11px;text-transform:uppercase;letter-spacing:.15em;color:#ffa16d;font-weight:650}
.onb button,.onb a,.onb input{font:inherit;background:#18181a;color:inherit;border:1px solid #ffffff25;border-radius:9px;padding:11px 14px;min-height:45px;min-width:0}
.onb button,.onb a{font-size:14px;font-weight:600;cursor:pointer;text-decoration:none}
.onb button:disabled{opacity:.6;cursor:default}
.onb input{font-size:16px;width:100%;background:#0b0b0d}
.onb button:hover,.onb a:hover{border-color:#ff965e}
.onb :focus-visible{outline:2px solid #ffa46f;outline-offset:3px}
.onb nav{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin:30px 0 18px}
.onb nav button{display:flex;align-items:center;justify-content:space-between;gap:6px;background:#131315;color:#c4c4ca;text-align:left;padding:15px}
.onb nav strong{font-size:22px}
.onb [aria-pressed=true]{background:linear-gradient(120deg,#432516,#221814);color:#ffa16a;border-color:#b46035}
.onb .grid{display:grid;grid-template-columns:2fr 3fr;gap:18px;align-items:start}
.onb section,.onb aside{min-width:0;padding:20px;border-radius:18px;border:1px solid #ffffff21;background:linear-gradient(145deg,#1b1b1e,#101012)}
.onb .entry{width:100%;display:flex;align-items:center;gap:14px;margin-top:10px;text-align:left;padding:14px}
.onb .initial{display:grid;place-items:center;flex-shrink:0;width:43px;height:43px;background:linear-gradient(145deg,#3b3937,#211e1d);color:#ff9d62;border:1px solid #ffffff20;border-radius:11px}
.onb .entry small{font-weight:400;font-size:13px}
.onb aside{padding:clamp(18px,3vw,32px);overflow:hidden}
.onb .art{margin:-32px -32px 24px;padding:36px 32px 28px;position:relative;isolation:isolate;border-bottom:1px solid #ffffff1f;background:linear-gradient(110deg,#282422,#191719)}
.onb .art svg{position:absolute;right:-10px;top:0;height:100%;width:65%;z-index:-1;mask-image:linear-gradient(90deg,transparent,#000);opacity:.64}
.onb .art h2{margin:12px 0 6px}
.onb .note{border-block:1px solid #ffffff1c;margin:20px 0;padding:18px 0;white-space:pre-wrap}
.onb .note p{margin-top:8px;color:#dddde2}
.onb .actions{display:flex;gap:9px;flex-wrap:wrap;margin-top:16px}
.onb .primary{background:linear-gradient(#ff985e,#ff7335);border-color:#ffa16a;color:#180c05}
.onb .copy{margin-top:14px}
.onb .status{color:#ffac7f;margin:12px 0}
@media(max-width:720px){.onb .grid{grid-template-columns:100%}.onb nav{grid-template-columns:1fr 1fr}.onb nav button{padding:10px;font-size:13px}.onb .intro{text-align:center}.onb section{padding:13px}.onb header{margin-bottom:25px}.onb header a{padding:11px;font-size:13px}.onb .actions button{flex:auto}}
`

function Applications({rows,decide,sample=false}:{rows:Application[];decide:(id:string,d:Choice)=>Promise<void>;sample?:boolean}){
 const [stage,setStage]=useState<Stage>('pending')
 const [selected,pick]=useState('')
 const [search,find]=useState('')
 const [decision,choose]=useState<Choice|null>(null)
 const [busy,lock]=useState(false)
 const [feedback,tell]=useState('')
 const matches=rows.filter(r=>r.state===stage&&[r.agency,r.name,r.email].some(s=>s.toLowerCase().includes(search.trim().toLowerCase())))
 const row=matches.find(r=>r.id===selected)||matches[0]
 function clear(id=''){pick(id);choose(null);tell('')}
 async function confirm(){
   if(!row||row.state!=='pending'||!decision||busy)return
   lock(true)
   try{
     await decide(row.id,decision)
     clear(row.id);find('');setStage(decision)
     tell(row.agency+(decision==='approved'?' approved. Send the invitation after your call.':' declined. No email sent.'))
   }catch{tell('Could not confirm this decision. Refresh to check the latest status.')}
   finally{lock(false)}
 }
 const origin=sample?'https://example.com':window.location.origin
 const text=row?.code?origin+'/signup?ref='+row.code:
   'Hi '+row?.name+', your ReCapture partnership is approved. Sign in with '+row?.email+' at '+origin+'/agency/partner to activate your referral link.'
 async function copy(){
   try{await navigator.clipboard.writeText(text);tell(row.code?'Referral link copied.':'Invitation copied.')}
   catch{(document.getElementById('partner-copy') as HTMLInputElement)?.select();tell('Select and copy the text in the field.')}
 }
 const detail=row&&h('aside',{id:'app-detail',tabIndex:-1},
   h('div',{className:'art'},h('svg',{viewBox:'0 0 240 140','aria-hidden':true},
     Array.from({length:24},(_,j)=>h('path',{key:j,d:`M${j*5} 150 L${82+j*5} ${10+j*1.9} L${179+j*5} 150`,stroke:j%6?'#cd6935':'#ffbd80',strokeWidth:j%6?.7:1.7,fill:'none'}))),
     h('p',{className:'tag'},labels[stage]),h('h2',null,row.agency),h('small',null,'Applied '+date(row.submitted))),
   h('div',{className:'line'},h('b',null,row.name),h('p',null,row.email)),
   h('div',{className:'note'},h('small',{className:'tag'},'Application notes'),h('p',null,row.message||'No notes provided.')),
   stage==='pending'?
     h('div',null,h('b',null,decision?(decision==='approved'?'Approve ':'Decline ')+row.agency+'?':'Ready to decide?'),
       h('p',null,decision?'This closes the review. No email will be sent.':'After your intro call, approve the agency to prepare its invitation.'),
       h('div',{className:'actions'},decision?
         h('button',{disabled:busy,onClick:()=>choose(null)},'Cancel'):
         h('button',{disabled:busy,onClick:()=>choose('declined')},'Decline'),
         h('button',{className:'primary',disabled:busy,onClick:decision?confirm:()=>choose('approved')},busy?'Saving…':decision?(decision==='approved'?'Confirm approval':'Confirm decline'):'Approve partner'))):
     h('div',null,h('b',null,stage==='approved'?'Invitation ready':stage==='active'?'Personal referral link':'Application closed'),
       row.decided&&h('p',null,'Reviewed '+date(row.decided)),
       row.activated&&h('p',null,'Activated '+date(row.activated)),
       (stage==='approved'||row.code)&&h('div',null,
         h('input',{className:'copy',id:'partner-copy',value:text,readOnly:true,'aria-label':row.code?'Referral link':'Invitation',onFocus:(e:ChangeEvent<HTMLInputElement>)=>e.target.select()}),
         h('div',{className:'actions'},h('button',{className:'primary',onClick:copy},row.code?'Copy link':'Copy invitation'))),
       stage==='active'&&!row.code&&h('p',null,'Referral link paused.')),
   h('p',{className:'status',role:'status'},feedback))
 return h('main',{className:'onb'},h('style',null,css),h('div',null,
   h('header',null,h(Logo),sample?h('small',null,'Admin preview'):h('a',{href:'/admin/partners'},'Commissions')),
   h('div',{className:'intro'},h('p',{className:'tag'},'Partner operations'),h('h1',null,'Partner applications'),
     h('p',null,sample?'Fictional applicants · No emails sent':'Review applicants and track who has activated a referral link.')),
   h('nav',{'aria-label':'Application status'},(Object.keys(labels) as Stage[]).map(s=>
     h('button',{key:s,disabled:busy,'aria-pressed':s===stage,onClick:()=>{setStage(s);find('');clear()}},labels[s],h('strong',null,rows.filter(r=>r.state===s).length)))),
   h('div',{className:'grid'},h('section',null,
     h('input',{type:'search',value:search,disabled:busy,'aria-label':'Search applications',placeholder:'Agency, name or email',onChange:(e:ChangeEvent<HTMLInputElement>)=>{find(e.target.value);clear()}}),
     matches.map(r=>h('button',{className:'entry',disabled:busy,key:r.id,'aria-pressed':r===row,onClick:()=>{clear(r.id);if(window.matchMedia('(max-width:720px)').matches)document.getElementById('app-detail')?.focus()}},
       h('span',{className:'initial','aria-hidden':true},r.agency.split(/\s+/).slice(0,2).map(w=>w[0]).join('').toUpperCase()),
       h('span',null,r.agency,h('small',null,r.name)))),
     !matches.length&&h('p',{className:'status'},search?'No matching applicants.':'No applications here yet.')),detail)))
}

export default function PartnerApplications(){
 const [rows,set]=useState<Application[]|null>(null)
 const [error,fail]=useState(false)
 useEffect(()=>{
   let live=true
   const {data:{subscription}}=supabase.auth.onAuthStateChange(event=>{
     if(event==='SIGNED_OUT'){live=false;set(null);fail(true)}
   })
   async function load(){
     try{
       const result=await supabase.rpc('rc_admin_applications')
       if(result.error||!Array.isArray(result.data))throw result.error
       if(live)set(result.data as Application[])
     }catch{if(live)fail(true)}
   }
   void load()
   return ()=>{live=false;subscription.unsubscribe()}
 },[])
 async function decide(id:string,d:Choice){
   const {error}=await supabase.rpc('rc_decide_application',{application_id:id,outcome:d})
   if(error)throw error
   set(old=>old?.map(r=>r.id===id?{...r,state:d,decided:new Date().toISOString()}:r)??null)
 }
 if(rows)return h(Applications,{rows,decide})
 return h('main',{className:'onb'},h('style',null,css),h('div',null,h('header',null,h(Logo),h('a',{href:'/admin/partners'},'Commissions')),h('p',{role:'status'},error?'Applications unavailable. Check your admin access or try again later.':'Loading applications…')))
}
