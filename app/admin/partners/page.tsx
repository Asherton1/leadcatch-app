'use client'

import { createElement as h, useEffect, useState, type ChangeEvent } from 'react'
import Logo from '../../components/Logo'
import { supabase } from '@/lib/supabase'

const labels = { pending:'Needs review', approved:'Approved unpaid', paid:'Paid', excluded:'Excluded' }
type Status = keyof typeof labels
type Entry = {
  id:string; owner:string; partner:string; account:string; basis:number; amount:number; at:string
  status:Status; method?:string; settled?:string; reviewed?:string; reason?:string
}
type Decision = 'approved' | 'excluded'
const usd = (v:number) => (v/100).toLocaleString('en-US',{style:'currency',currency:'USD'})
const day = (v:string) => new Date(v).toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'})
const sum = (rows:Entry[]) => rows.reduce((s,r)=>s+r.amount,0)
const statuses = Object.keys(labels) as Status[]
const css = `
.rc-review{background:radial-gradient(ellipse 720px 410px at 77% 0,#321c12,transparent),#09090b;min-height:100vh;color:#fcfcfc;font:15px/1.5 var(--font-geist-sans),sans-serif;font-variant-numeric:tabular-nums;color-scheme:dark;overflow-wrap:anywhere}
.rc-review *{box-sizing:border-box}
.rc-review>div{width:min(1110px,92%);margin:auto;padding:0 0 60px}
.rc-review header,.rc-review .row{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
.rc-review header{border-bottom:1px solid #ffffff20;padding:20px 0;margin-bottom:38px}
.rc-review h1,.rc-review h2,.rc-review p{margin:0}
.rc-review h1{font-size:clamp(32px,5vw,52px);letter-spacing:-.055em;line-height:1.1;margin:8px 0 12px}
.rc-review h2{font-size:21px;letter-spacing:-.035em}
.rc-review small,.rc-review p{display:block;color:#b7b7bf;font-size:13px}
.rc-review .label{font-size:11px;letter-spacing:.16em;color:#ff965b;text-transform:uppercase;font-weight:650}
.rc-review button,.rc-review a,.rc-review input{background:#141416;border:1px solid #ffffff26;color:inherit;min-height:44px;font:inherit;border-radius:9px;padding:10px 14px}
.rc-review input{font-size:16px;width:100%;min-width:0}
.rc-review a,.rc-review button{cursor:pointer;text-decoration:none;font-weight:550;font-size:14px}
.rc-review button:hover,.rc-review a:hover{border-color:#ff995e}
.rc-review button:disabled{cursor:default;opacity:.58}
.rc-review :focus-visible{outline:2px solid #ffae7b;outline-offset:2px}
.rc-review .totals{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin:26px 0}
.rc-review .totals button{background:linear-gradient(140deg,#1b1b1e,#101012);text-align:left;padding:clamp(12px,1.8vw,22px);position:relative;isolation:isolate;overflow:hidden;border-radius:15px;min-width:0}
.rc-review .totals button[aria-pressed=true]{border-color:#e67640;background:linear-gradient(135deg,#422416,#1b1310)}
.rc-review .totals strong{display:block;font-size:clamp(21px,2.7vw,34px);letter-spacing:-.05em;margin:8px 0}
.rc-review .totals svg{position:absolute;bottom:0;right:0;width:55%;opacity:.24;z-index:-1;mask-image:linear-gradient(90deg,transparent,black)}
.rc-review .totals [aria-pressed=true] svg{opacity:.8}
.rc-review .work{display:grid;grid-template-columns:1.22fr 1fr;gap:18px;align-items:start}
.rc-review section,.rc-review aside{min-width:0;border-radius:17px;border:1px solid #ffffff21;background:#121214;padding:clamp(15px,2vw,24px)}
.rc-review section input,.rc-review aside input{margin:14px 0;background:#09090b}
.rc-review .invoice{width:100%;text-align:left;padding:15px 12px;border:1px solid transparent;border-top-color:#ffffff17;background:none;border-radius:0;display:grid;grid-template-columns:1fr auto;align-items:center;gap:10px}
.rc-review .invoice[aria-pressed=true]{background:#281c16;border:1px solid #934a28;border-radius:9px}
.rc-review .invoice:hover{background:#ffffff09}
.rc-review .invoice b{font-size:17px;text-align:right;letter-spacing:-.03em}
.rc-review .invoice small{font-weight:400;margin-top:4px}
.rc-review aside{background:linear-gradient(160deg,#202023,#111113 70%);position:sticky;top:16px}
.rc-review aside h2{font-size:25px;margin:12px 0 2px}
.rc-review aside .row{padding:12px 0;border-bottom:1px solid #ffffff16}
.rc-review .ticket{margin:18px 0;border-block:1px dashed #ffffff33;padding:18px 0}
.rc-review .ticket strong{display:block;font-size:38px;line-height:1.3;letter-spacing:-.05em;color:#ff9257}
.rc-review .actions{display:flex;gap:8px;margin-top:14px}
.rc-review .actions button{flex:1}
.rc-review .primary{background:linear-gradient(#ff9d64,#ff7131);color:#170a02;border-color:#ff965d}
.rc-review .feedback{margin:14px 0;color:#ffb58b}
.rc-review .group{margin-top:16px;padding:10px 0;color:#ffad80;border-top:1px solid #ffffff21}
@media(max-width:760px){.rc-review .totals{grid-template-columns:1fr 1fr}.rc-review .work{grid-template-columns:100%}.rc-review .intro{text-align:center}.rc-review header{margin-bottom:26px}.rc-review aside{position:static}.rc-review .invoice{padding:13px 8px}.rc-review .totals button{font-size:13px}.rc-review .actions{flex-wrap:wrap}}
`

function Review({rows,submit,sample=false}:{rows:Entry[];submit:(e:Entry,d:Decision,n:string)=>Promise<void>;sample?:boolean}){
 const [status,filter]=useState<Status>('pending')
 const [id,select]=useState('')
 const [query,search]=useState('')
 const [decision,choose]=useState<Decision|null>(null)
 const [note,write]=useState('')
 const [busy,lock]=useState(false)
 const [message,tell]=useState('')
 const matches=rows.filter(e=>e.status===status && [e.partner,e.account,e.id].some(s=>s.toLowerCase().includes(query.trim().toLowerCase())))
 const current=matches.find(e=>e.id===id)||matches[0]
 function clear(next=''){select(next);choose(null);write('');tell('')}
 async function confirm(){
   if(!decision||busy||!current||current.status!=='pending'||(decision==='excluded'&&!note.trim()))return
   lock(true)
   try{
     await submit(current,decision,note.trim())
     clear()
     tell(current.account+' · '+usd(current.amount)+(decision==='approved'?' approved. No funds sent.':' excluded.'))
   }catch{tell('Unable to verify this decision. Reload the ledger before retrying.')}
   finally{lock(false)}
 }
 const totals=statuses.map((s,i)=>{
   const group=rows.filter(r=>r.status===s)
   return h('button',{key:s,disabled:busy,'aria-pressed':status===s,onClick:()=>{filter(s);search('');clear()}},
     labels[s],h('strong',null,usd(sum(group))),h('small',null,group.length+(group.length===1?' invoice':' invoices')),
     h('svg',{viewBox:'0 0 150 90','aria-hidden':true},Array.from({length:18},(_,j)=>h('path',{key:j,fill:'none',stroke:j%5?'#ee733a':'#ffbc83',strokeWidth:.8,d:`M0 95 Q${105-i*18} ${72-j*4} 160 ${j*4+i*10}`}))))
 })
 function line(label:string,value:string){return h('div',{className:'row'},h('small',null,label),h('b',null,value))}
 const detail=current&&h('aside',{id:'review-detail',tabIndex:-1},
   h('p',{className:'label'},labels[status]),h('h2',null,current.partner),h('p',null,current.account),
   line('Invoice',current.id),line('Payment date',day(current.at)),line('Subscription paid',usd(current.basis)),
   h('div',{className:'ticket'},h('small',null,'Partner commission · 20%'),h('strong',null,usd(current.amount))),
   current.reviewed&&line('Reviewed',day(current.reviewed)),current.reason&&h('p',null,current.reason),
   current.settled&&line(current.method||'Paid',day(current.settled)),
   status==='approved'&&h('p',null,'This balance includes prepared batches. Open Payouts to see which invoices are available.'),
   status==='pending'&&(!decision?h('div',null,h('p',null,'Check the invoice and referral before approving. Approval does not send money.'),
     h('div',{className:'actions'},h('button',{disabled:busy,onClick:()=>choose('excluded')},'Exclude'),h('button',{disabled:busy,className:'primary',onClick:()=>choose('approved')},'Review approval'))):
     h('div',null,h('b',null,(decision==='approved'?'Approve ':'Exclude ')+usd(current.amount)+' for '+current.partner+'?'),
       h('p',null,'This decision closes the review. No funds will move.'),
       h('label',null,decision==='excluded'?'Reason required':'Internal note (optional)',h('input',{value:note,maxLength:240,disabled:busy,onChange:(e:ChangeEvent<HTMLInputElement>)=>write(e.target.value)})),
       h('div',{className:'actions'},h('button',{disabled:busy,onClick:()=>choose(null)},'Cancel'),
         h('button',{className:'primary',disabled:busy||(decision==='excluded'&&!note.trim()),onClick:confirm},busy?'Saving…':decision==='approved'?'Confirm approval':'Confirm exclusion')))))
 const groups=Array.from(new Set(matches.map(e=>e.owner))).map(owner=>{
   const group=matches.filter(e=>e.owner===owner)
   return h('div',{key:owner},h('div',{className:'row group'},h('b',null,group[0].partner),h('b',null,usd(sum(group)))),
     group.map(e=>h('button',{key:e.id,className:'invoice','aria-pressed':e===current,disabled:busy,onClick:()=>{
       clear(e.id)
       if(window.matchMedia('(max-width:760px)').matches)document.getElementById('review-detail')?.focus()
     }},h('span',null,e.account,h('small',null,day(e.at)+' · '+e.id)),h('b',null,usd(e.amount)))))
 })
 return h('main',{className:'rc-review'},h('style',null,css),h('div',null,
   h('header',null,h(Logo),sample?h('small',null,'Admin preview'):h('nav',{className:'row'},h('a',{href:'/admin/partners/payouts'},'Payouts'),h('a',{href:'/admin/partners/performance'},'Performance'),h('a',{href:'/admin/partners/applications'},'Applications'),h('a',{href:'/admin'},'Back to admin'))),
   h('div',{className:'intro'},h('p',{className:'label'},'Partner operations'),h('h1',null,'Commission review'),
     h('p',null,sample?'Fictional accounts · Changes last until you reload.':'All partners · USD · Dates shown in UTC')),
   h('div',{className:'totals'},totals),
   h('p',{className:'feedback',role:'status'},message),
   h('div',{className:'work'},h('section',null,h('div',{className:'row'},h('h2',null,labels[status]),h('small',null,usd(sum(matches))+' shown')),
     h('input',{type:'search','aria-label':'Find invoices',placeholder:'Partner, account or invoice',value:query,disabled:busy,onChange:(e:ChangeEvent<HTMLInputElement>)=>{search(e.target.value);clear()}}),
     matches.length?groups:h('p',null,query?'No matching invoices.':'No invoices in this queue.')),detail)))
}

export default function PartnerReview(){
 const [rows,setRows]=useState<Entry[]|null>(null)
 const [error,setError]=useState('')
 useEffect(()=>{
   let live=true
   const {data:{subscription}}=supabase.auth.onAuthStateChange(event=>{
     if(event==='SIGNED_OUT'){live=false;setRows(null);setError('Please sign in again.')}
   })
   async function load(){
     try{
       const {data,error}=await supabase.rpc('rc_admin_ledger')
       if(error||!Array.isArray(data))throw error
       if(live)setRows(data as Entry[])
     }catch{if(live)setError('Partner review is unavailable. Check your admin access or try again later.')}
   }
   void load()
   return ()=>{live=false;subscription.unsubscribe()}
 },[])
 async function submit(e:Entry,d:Decision,n:string){
   const {error}=await supabase.rpc('rc_review_invoice',{
     invoice_key:e.id,partner_key:e.owner,expected_amount:e.amount,expected_basis:e.basis,
     decision_key:d,review_note:n
   })
   if(error)throw error
   setRows(prev=>prev?.map(row=>row.id===e.id?{...row,status:d,reason:n,reviewed:new Date().toISOString()}:row)??null)
 }
 if(rows)return h(Review,{rows,submit})
 return h('main',{className:'rc-review'},h('style',null,css),h('div',null,
   h('header',null,h(Logo),h('a',{href:'/admin'},'Back to admin')),h('p',{role:'status'},error||'Loading commissions…')))
}
