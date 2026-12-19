'use client'
import {createElement as h,useState,useEffect,type ChangeEvent} from 'react'
import Logo from '../../../components/Logo'
import {supabase} from '@/lib/supabase'

const labels={ready:'Available',batch:'Prepared',paid:'Settled'}
type Stage=keyof typeof labels
type Item={id:string;owner:string;name:string;at:string;amount:number;batch:string|null;prepared:string|null;payout:string|null;method:string|null;reference:string|null;settled:string|null}
type Action='prepare'|'release'|'record'
type RequestData={action:Action;items:Item[];method:string;reference:string;day:string}
const stages=Object.keys(labels) as Stage[]
const statusOf=(r:Item):Stage=>r.payout?'paid':r.batch?'batch':'ready'
const sum=(rs:Item[])=>rs.reduce((s,r)=>s+r.amount,0)
const usd=(v:number)=>(v/100).toLocaleString('en-US',{style:'currency',currency:'USD'})
const iso=(v:string)=>new Date(v).toISOString().slice(0,10)
const date=(v:string)=>new Date(v).toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'})
const keyOf=(r:Item)=>r.payout||r.batch||r.owner
function groupRows(items:Item[],stage:Stage){
 const groups=new Map<string,Item[]>()
 for(const row of items){
   if(statusOf(row)!==stage)continue
   const key=keyOf(row)
   if(!groups.has(key))groups.set(key,[])
   groups.get(key)!.push(row)
 }
 return Array.from(groups.values()).sort((a,b)=>stage==='ready'?sum(b)-sum(a):
   (b[0].settled||b[0].prepared||'').localeCompare(a[0].settled||a[0].prepared||''))
}
function cents(v:string){
 if(!/^\d{1,12}(\.\d{1,2})?$/.test(v))return -1
 const [whole,fraction='']=v.split('.')
 return Number(whole)*100+Number(fraction.padEnd(2,'0'))
}
const validRef=(s:string)=>/^[A-Za-z0-9][A-Za-z0-9._:-]{2,99}$/.test(s.trim())
function csv(rows:Item[]){
 const quote=(s:string)=>'"'+(/^[\s]*[=+@-]/.test(s)?"'":'')+s.replace(/"/g,'""')+'"'
 return [['Partner','Partner ID','Invoice','Invoice date UTC','USD','Status','Batch','Settlement date UTC','Method','Reference'],
   ...rows.map(r=>[r.name,r.owner,r.id,iso(r.at),(r.amount/100).toFixed(2),labels[statusOf(r)],r.batch||'',r.settled?iso(r.settled):'',r.method||'',r.reference||''])]
   .map(line=>line.map(quote).join(',')).join('\r\n')
}
function download(rows:Item[]){
 const a=document.createElement('a')
 const url=URL.createObjectURL(new Blob([csv(rows)],{type:'text/csv;charset=utf-8'}))
 a.href=url;a.download='ReCapture-'+labels[statusOf(rows[0])]+'-'+keyOf(rows[0]).slice(0,8)+'.csv'
 a.click();setTimeout(()=>URL.revokeObjectURL(url),1500)
}
const css=`
.pay{min-height:100vh;color:#fafafa;background:radial-gradient(ellipse 710px 430px at 78% 0,#321b11,transparent),#09090b;font:15px/1.45 var(--font-geist-sans),sans-serif;font-variant-numeric:tabular-nums;color-scheme:dark;overflow-wrap:anywhere}
.pay *{box-sizing:border-box}.pay>div{width:min(1080px,92%);margin:auto;padding-bottom:60px}
.pay header,.pay .line{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}
.pay header{padding:20px 0;margin-bottom:36px;border-bottom:1px solid #ffffff20}
.pay h1,.pay h2,.pay p{margin:0}.pay h1{font-size:clamp(34px,5vw,52px);line-height:1.15;letter-spacing:-.055em;margin:6px 0 10px}
.pay h2{font-size:22px;letter-spacing:-.035em}.pay small,.pay p{display:block;color:#bdbdc6;font-size:13px}
.pay .tag{font-size:11px;text-transform:uppercase;letter-spacing:.14em;color:#ffa16a;font-weight:650}
.pay button,.pay input,.pay a{min-width:0;border-radius:9px;background:#151517;color:inherit;border:1px solid #ffffff25;font:inherit;padding:10px 13px;min-height:44px}
.pay button,.pay a{cursor:pointer;text-decoration:none;font-size:14px;font-weight:600}
.pay button:hover,.pay a:hover{border-color:#ff955a}.pay button:disabled{opacity:.55;cursor:default}
.pay :focus-visible{outline:2px solid #ffb179;outline-offset:2px}
.pay input{width:100%;font-size:16px;background:#09090b;margin-top:6px}
.pay nav{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin:26px 0 18px}
.pay nav button{isolation:isolate;position:relative;overflow:hidden;text-align:left;padding:clamp(14px,2vw,24px);border-radius:16px}
.pay nav b{display:block;color:#fafafa;font-size:clamp(21px,3vw,34px);letter-spacing:-.05em;margin:5px 0}
.pay nav svg{position:absolute;width:42%;bottom:0;right:0;opacity:.33;z-index:-1;mask-image:linear-gradient(90deg,transparent,black)}
.pay [aria-pressed=true]{background:linear-gradient(130deg,#422618,#241812);border-color:#bb673b;color:#ffad79}
.pay nav [aria-pressed=true] svg{opacity:.9}
.pay .grid{display:grid;grid-template-columns:1fr 1.22fr;gap:18px;align-items:start}
.pay section,.pay aside{min-width:0;padding:clamp(15px,2vw,25px);border:1px solid #ffffff21;border-radius:17px;background:linear-gradient(145deg,#1c1c1f,#101012)}
.pay .list{margin-top:14px;max-height:540px;overflow:auto;padding:4px}
.pay .entry{width:100%;display:grid;grid-template-columns:1fr auto;gap:10px;align-items:center;text-align:left;padding:15px 12px;margin-bottom:6px}
.pay .entry small{font-weight:400;margin-top:4px;font-size:12px}
.pay .ticket{padding:16px 0;border-block:1px dashed #ffffff36;margin:16px 0}
.pay .ticket strong{font-size:clamp(32px,4.3vw,45px);color:#ff985d;line-height:1.2;letter-spacing:-.05em}
.pay .invoice{display:flex;align-items:center;gap:12px;padding:11px 4px;border-bottom:1px solid #ffffff19}
.pay .invoice span{flex:1;min-width:0}.pay .invoice input{width:20px;height:20px;min-height:0;accent-color:#ff803f;margin:0}
.pay .items{max-height:260px;overflow:auto;margin:10px 0 18px}
.pay .primary{background:linear-gradient(#ff995e,#ff7234);color:#190d05;border-color:#ffa16a}
.pay .actions{display:flex;flex-wrap:wrap;gap:8px;margin-top:14px}.pay .actions button{flex:auto}
.pay .panel{padding:16px;background:#09090b;border:1px solid #ffffff24;border-radius:12px;margin-top:14px}
.pay .panel label{display:block;margin:12px 0;font-size:14px}
.pay .panel .check{display:flex;gap:10px;align-items:center}.pay .check input{width:20px;height:20px;min-height:0;flex-shrink:0;accent-color:#ff803f;margin:0}
.pay .notice{color:#ffb581;margin:12px 0}
@media(max-width:730px){.pay .grid{grid-template-columns:100%}.pay .intro{text-align:center}.pay nav{gap:6px}.pay nav button{padding:12px 5px;text-align:center;font-size:12px}.pay nav b{font-size:clamp(15px,4.2vw,21px)}.pay nav small{font-size:11px}.pay .list{max-height:285px}.pay .entry{padding:12px 9px}.pay header{margin-bottom:26px}}
`
function Desk({rows,save,sample=false}:{rows:Item[];save:(r:RequestData)=>Promise<string>;sample?:boolean}){
 const [stage,tab]=useState<Stage>('ready')
 const [key,select]=useState('')
 const [query,find]=useState('')
 const [skip,omit]=useState<string[]>([])
 const [action,ask]=useState<Action|null>(null)
 const [amount,enter]=useState('')
 const [reference,ref]=useState('')
 const [method,channel]=useState('ACH')
 const [day,when]=useState('')
 const [verified,verify]=useState(false)
 const [message,tell]=useState('')
 const [busy,lock]=useState(false)
 const [error,fail]=useState('')
 const groups=groupRows(rows,stage).filter(g=>g.some(i=>[i.name,i.id,i.batch,i.reference,i.owner].some(s=>s?.toLowerCase().includes(query.toLowerCase().trim()))))
 const group=groups.find(g=>keyOf(g[0])===key)||groups[0]||[]
 const first=group[0]
 const selected=group.filter(i=>!skip.includes(i.id))
 const total=sum(selected)
 const latest=selected.map(r=>iso(r.at)).sort().pop()||''
 const today=new Date().toISOString().slice(0,10)
 const duplicate=rows.some(i=>i.reference&&i.reference===reference.trim())
 const valid=!!total&&selected.length<=200&&(action!=='record'||(verified&&validRef(reference)&&!duplicate&&cents(amount)===total&&day>=latest&&day<=today))
 function clear(){ask(null);enter('');ref('');when('');channel('ACH');verify(false);fail('')}
 function move(k=''){clear();select(k);omit([]);tell('')}
 async function commit(){
   if(!valid||busy||!action)return
   lock(true);fail('')
   try{
     const next=await save({action,items:selected,method,reference:reference.trim(),day})
     tab(action==='record'?'paid':action==='release'?'ready':'batch')
     find('');move(next)
     tell(first.name+' · '+usd(total)+(action==='prepare'?' reserved.':action==='release'?' returned to available.':' recorded as settled.'))
   }catch{fail('Unable to confirm the update. Reload and check the batch and reference before retrying.')}
   finally{lock(false)}
 }
 const button=(text:string,fn:()=>void,primary=false,disabled=false)=>h('button',{className:primary?'primary':'',disabled:busy||disabled,onClick:fn},text)
 const nav=stages.map((s,j)=>{
   const items=rows.filter(r=>statusOf(r)===s)
   return h('button',{key:s,disabled:busy,'aria-pressed':s===stage,onClick:()=>{move();find('');tab(s)}},
     labels[s],h('b',null,usd(sum(items))),h('small',null,items.length+(items.length===1?' invoice':' invoices')),
     h('svg',{viewBox:'0 0 140 110','aria-hidden':true},Array.from({length:19},(_,i)=>h('path',{key:i,d:`M0 ${100-i*3} H${32+j*12} l42 -42 h80`,transform:`translate(${i*2} ${i*1.4})`,stroke:i%5?'#d56c37':'#ffd0a5',strokeWidth:.9,fill:'none'}))))
 })
 const confirm=action&&first&&h('div',{className:'panel'},
   h('b',null,action==='record'?'Match an external payment':action==='release'?'Release this unpaid batch?':'Reserve these commissions?'),
   h('p',null,first.name+' · '+usd(total)+' · '+selected.length+' selected'),
   action==='record'?h('div',null,
     h('div',{className:'actions'},['ACH','Stripe'].map(m=>h('button',{key:m,disabled:busy,'aria-pressed':method===m,onClick:()=>{channel(m);verify(false)}},m))),
     h('label',null,'Settled amount in USD',h('input',{inputMode:'decimal',value:amount,disabled:busy,onChange:(e:ChangeEvent<HTMLInputElement>)=>{enter(e.target.value);verify(false)}})),
     amount&&cents(amount)!==total&&h('small',{className:'notice'},'The amount must match the batch exactly.'),
     h('label',null,'Payment reference',h('input',{value:reference,maxLength:100,placeholder:'Transaction ID only',disabled:busy,onChange:(e:ChangeEvent<HTMLInputElement>)=>{ref(e.target.value);verify(false)}})),
     duplicate?h('small',{className:'notice'},'This reference has already been recorded.'):reference&&!validRef(reference)&&h('small',null,'Use 3 to 100 letters, numbers, periods, colons, hyphens or underscores. Start with a letter or number.'),
     h('label',null,'Settlement date (UTC)',h('input',{type:'date',value:day,min:latest,max:today,disabled:busy,onChange:(e:ChangeEvent<HTMLInputElement>)=>{when(e.target.value);verify(false)}})),
     h('label',{className:'check'},h('input',{type:'checkbox',checked:verified,disabled:busy,onChange:(e:ChangeEvent<HTMLInputElement>)=>verify(e.target.checked)}),'I verified the payment to '+first.name+' outside ReCapture.')):
     h('p',null,action==='release'?'Only release if no payment was sent. These invoices will be available again.':'This prevents another batch from including these invoices. No funds will move.'),
   error&&h('p',{role:'alert',className:'notice'},error),
   h('div',{className:'actions'},button('Cancel',clear),button(busy?'Saving…':action==='record'?'Record settlement':action==='release'?'Confirm release':'Confirm batch',commit,true,!valid)))
 const detail=first&&h('aside',{id:'payout-detail',tabIndex:-1},
   h('p',{className:'tag'},stage==='ready'?'Batch builder':stage==='batch'?'Reserved commissions':'Settlement receipt'),
   h('h2',null,first.name),h('small',null,'Partner '+first.owner.slice(0,8)),
   h('div',{className:'ticket line'},h('strong',null,usd(total)),h('small',null,selected.length+' of '+group.length+' invoices')),
   first.batch&&h('p',null,'Batch '+first.batch.slice(0,8)+' · '+date(first.prepared!)),
   first.payout&&h('div',null,h('b',null,first.method+' · '+date(first.settled!)),h('p',null,first.reference)),
   stage==='ready'&&group.length>200&&h('p',null,'Select up to 200 invoices per batch.'),
   stage==='ready'&&!action&&h('div',{className:'actions'},button('Select up to 200',()=>omit(group.slice(200).map(r=>r.id))),button('Clear selection',()=>omit(group.map(r=>r.id)))),
   h('div',{className:'items'},group.map(r=>h('label',{key:r.id,className:'invoice'},
     stage==='ready'&&h('input',{type:'checkbox',disabled:busy||!!action,checked:!skip.includes(r.id),onChange:()=>omit(skip.includes(r.id)?skip.filter(i=>i!==r.id):[...skip,r.id])}),
     h('span',null,r.id,h('small',null,date(r.at))),h('b',null,usd(r.amount))))),
   confirm||h('div',{className:'actions'},button('Export CSV',()=>download(selected),false,!selected.length),
     stage==='ready'&&button('Prepare batch',()=>ask('prepare'),true,!valid),
     stage==='batch'&&button('Release',()=>ask('release')),
     stage==='batch'&&button('Reconcile',()=>ask('record'),true)))
 return h('main',{className:'pay'},h('style',null,css),h('div',null,
   h('header',null,h(Logo),sample?h('small',null,'Sample ledger'):h('a',{href:'/admin/partners'},'Commissions')),
   h('div',{className:'intro'},h('p',{className:'tag'},'Partner operations'),h('h1',null,'Partner payouts'),
     h('p',null,sample?'Fictional data · Reload to restore the sample.':'Prepare batches and record completed payments. Transfers happen outside ReCapture.')),
   h('nav',{'aria-label':'Payout status'},nav),h('p',{role:'status',className:'notice'},message),
   h('div',{className:'grid'},h('section',null,h('h2',null,stage==='ready'?'Approved balances':stage==='batch'?'Prepared batches':'Settlement history'),
     h('input',{type:'search',disabled:busy,value:query,'aria-label':'Search payouts',placeholder:'Partner, invoice or reference',onChange:(e:ChangeEvent<HTMLInputElement>)=>{move();find(e.target.value)}}),
     h('div',{className:'list'},groups.length?groups.map(g=>{
       const r=g[0]
       return h('button',{className:'entry',disabled:busy,key:keyOf(r),'aria-pressed':r===first,onClick:()=>{move(keyOf(r));if(window.matchMedia('(max-width:730px)').matches)document.getElementById('payout-detail')?.focus()}},
         h('span',null,r.name,h('small',null,r.reference||r.batch?.slice(0,8)||'Partner '+r.owner.slice(0,8))),h('b',null,usd(sum(g))))
     }):h('small',null,query?'No results.':'Nothing in this queue.'))),detail)))
}

export default function Payouts(){
 const [rows,set]=useState<Item[]|null>(null)
 const [error,fail]=useState(false)
 useEffect(()=>{
   let live=true
   const {data:{subscription}}=supabase.auth.onAuthStateChange(event=>{
     if(event==='SIGNED_OUT'){live=false;set(null);fail(true)}
   })
   async function load(){
     try{
       const {data,error}=await supabase.rpc('rc_payout_workspace')
       if(error||!Array.isArray(data))throw error
       if(live)set(data as Item[])
     }catch{if(live)fail(true)}
   }
   void load()
   return ()=>{live=false;subscription.unsubscribe()}
 },[])
 async function save({action,items,method,reference,day}:RequestData){
   const first=items[0]
   const common={partner_key:first.owner,expected:sum(items)}
   const mutation=action==='prepare'?await supabase.rpc('rc_prepare_batch',{...common,items:items.map(i=>i.id)}):
     await supabase.rpc('rc_close_batch',{...common,batch_key:first.batch,action_key:action,channel:method,receipt:reference,settlement_day:day||null})
   if(mutation.error)throw mutation.error
   const {data,error}=await supabase.rpc('rc_payout_workspace')
   if(error||!Array.isArray(data))throw new Error('Refresh required')
   const fresh=data as Item[]
   set(previous=>previous?fresh:null)
   const updated=fresh.find(r=>r.id===first.id)
   return updated?keyOf(updated):''
 }
 if(rows)return h(Desk,{rows,save})
 return h('main',{className:'pay'},h('style',null,css),h('div',null,h('header',null,h(Logo),h('a',{href:'/admin/partners'},'Commissions')),h('p',{role:'status'},error?'Payouts unavailable. Check admin access or try again later.':'Loading partner payouts…')))
}
