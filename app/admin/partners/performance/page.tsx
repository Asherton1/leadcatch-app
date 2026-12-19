'use client'
import {createElement as h,useState,useEffect,type ChangeEvent} from 'react'
import {subscriptionMRR} from '@/lib/dashboard-summary'
import {supabase} from '@/lib/supabase'
import Logo from '../../../components/Logo'

const labels={gross:'Payments',firsts:'New clients',mrr:'Current MRR',growth:'Growth'}
type Metric=keyof typeof labels
type Day={age:number;gross:number;earned:number;firsts:number}
type Partner={id:string;name:string;enabled:boolean;plans:string[];days:Day[]}
type Report={through:string;partners:Partner[]}
const money=(v:number)=>(v/100).toLocaleString('en-US',{style:'currency',currency:'USD',minimumFractionDigits:v%100?2:0})
const percent=(v:number|null,gross:number)=>v===null?(gross?'New':'No data'):(v>0?'+':'')+v.toLocaleString('en-US',{maximumFractionDigits:1})+'%'
const ratio=(now:number,before:number)=>before?(now-before)*100/before:null
const metrics=Object.keys(labels) as Metric[]
function summarize(p:Partner,n:number){
 const result={gross:0,prior:0,firsts:0,earned:0,mrr:0,unknown:0,series:Array<number>(6).fill(0),past:Array<number>(6).fill(0)}
 for(const d of p.days){
   if(d.age<1||d.age>2*n)continue
   const k=5-Math.floor(((d.age-1)%n)/(n/6))
   if(d.age<=n){
     result.gross+=d.gross
     result.earned+=d.earned
     result.firsts+=d.firsts
     result.series[k]+=d.gross
   }else{
     result.prior+=d.gross
     result.past[k]+=d.gross
   }
 }
 for(const plan of p.plans){
   const amount=subscriptionMRR([{plan,active:true,stripe_subscription_id:'active'}])
   if(!amount)result.unknown++
   result.mrr+=amount*100
 }
 return {...p,...result,growth:ratio(result.gross,result.prior)}
}
type Row=ReturnType<typeof summarize>
function rank(rows:Row[],metric:Metric){
 return [...rows].sort((a,b)=>(b[metric]??-Infinity)-(a[metric]??-Infinity)||b.gross-a.gross||a.name.localeCompare(b.name))
}
function value(m:Metric,r:Row){
 return m==='growth'?percent(r.growth,r.gross):m==='firsts'?String(r.firsts):money(r[m])
}
function period(end:string,offset:number){
 const d=new Date(end+'T00:00:00Z')
 d.setUTCDate(d.getUTCDate()-offset)
 return d.toLocaleDateString('en-US',{month:'short',day:'numeric',year:'2-digit',timeZone:'UTC'})
}
const css=`
.perf{min-height:100vh;background:radial-gradient(ellipse 680px 410px at 79% 0,#311b11,transparent),#09090b;color:#fafafa;font:15px/1.45 var(--font-geist-sans),sans-serif;font-variant-numeric:tabular-nums;overflow-wrap:anywhere;color-scheme:dark}
.perf *{box-sizing:border-box}.perf>div{width:min(1120px,92%);margin:auto;padding-bottom:55px}
.perf .line,.perf header{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}
.perf header{padding:19px 0;border-bottom:1px solid #ffffff20;margin-bottom:38px}
.perf h1,.perf h2,.perf p{margin:0}.perf h1{font-size:clamp(32px,5vw,51px);letter-spacing:-.055em;line-height:1.12;margin:8px 0}
.perf h2{font-size:22px;letter-spacing:-.035em}.perf small,.perf p{display:block;color:#bcbcc5;font-size:13px}
.perf .tag{font-size:11px;letter-spacing:.14em;color:#ffa16b;text-transform:uppercase;font-weight:650}
.perf button,.perf a,.perf input{font:inherit;color:inherit;background:#141416;border:1px solid #ffffff21;border-radius:9px;padding:10px 14px;min-height:44px;min-width:0}
.perf button,.perf a{cursor:pointer;text-decoration:none;font-weight:550;font-size:14px}
.perf button:hover,.perf a:hover{border-color:#ff9356}.perf :focus-visible{outline:2px solid #ffaf7d;outline-offset:2px}
.perf [aria-pressed=true]{color:#ffad7a;border-color:#b55e31;background:linear-gradient(120deg,#422516,#241915)}
.perf nav{display:flex;gap:6px}
.perf .kpis{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin:26px 0 18px}
.perf .kpis button{text-align:left;padding:clamp(12px,1.8vw,21px);border-radius:15px}
.perf .kpis strong{display:block;font-size:clamp(23px,3vw,34px);letter-spacing:-.055em;margin:7px 0 4px}
.perf .work{display:grid;grid-template-columns:1fr 1.08fr;gap:18px;align-items:start}
.perf section,.perf aside{min-width:0;padding:clamp(16px,2vw,25px);border-radius:17px;background:linear-gradient(140deg,#1a1a1e,#101012);border:1px solid #ffffff20}
.perf input{width:100%;font-size:16px;margin:16px 0;background:#0b0b0d}
.perf .entry{width:100%;display:grid;grid-template-columns:26px 1fr auto;align-items:center;gap:9px;text-align:left;padding:13px 11px;margin:3px 0;background-color:transparent}
.perf .entry small{font-size:12px;font-weight:450}.perf .entry b{font-size:16px;text-align:right}
.perf .entry span{min-width:0}.perf .entry i{display:block;height:3px;background:#ffffff18;margin-top:8px}.perf .entry em{display:block;height:100%;background:#ff9159;transition:width .35s}
.perf aside{background:radial-gradient(ellipse at 90% 0,#3c251b,transparent 52%),#141416}
.perf aside h2{font-size:27px;margin:5px 0 14px}
.perf .big{font-size:clamp(32px,4vw,43px);letter-spacing:-.05em}.perf .accent{color:#ffa16b}
.perf .bars{display:grid;grid-template-columns:repeat(6,1fr);gap:5px;margin:20px 0 14px}
.perf .bars button{padding:7px 2px;background:transparent;font-size:12px;color:#c7c7cf;border:1px solid transparent}
.perf .bars button[aria-pressed=true]{background:#ffffff08;border-color:#ff965e65;color:#ffab7b}
.perf .bars span{display:flex;align-items:flex-end;justify-content:center;gap:3px;height:116px;margin-bottom:8px;background:repeating-linear-gradient(to top,#ffffff12 0 1px,transparent 1px 29px)}
.perf .bars i{width:30%;border-radius:4px 4px 0 0;background:#797980;transition:height .32s}.perf .bars i+i{background:linear-gradient(#ffbe87,#ff6b31);box-shadow:0 0 16px #ff7e3828}
.perf .compare{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:12px 0 18px}
.perf .compare b{font-size:18px}.perf .detail{padding:12px 0;border-top:1px solid #ffffff1a}
.perf details{margin-top:20px;color:#c3c3cb;font-size:14px}.perf summary{cursor:pointer;padding:12px 0;color:white}
@media(max-width:760px){.perf .work{grid-template-columns:100%}.perf .kpis{grid-template-columns:1fr 1fr}.perf .intro{justify-content:center;text-align:center}.perf .intro>div{width:100%}.perf .intro nav{margin:auto}.perf header{margin-bottom:25px}.perf .entry{padding:12px 8px;gap:6px}.perf .compare small{font-size:12px}.perf .kpis small{font-size:12px}.perf .entry b{max-width:110px}}
@media(prefers-reduced-motion:reduce){.perf *{transition:none!important}}
`
function Analytics({data,sample=false}:{data:Report;sample?:boolean}){
 const [n,days]=useState(30)
 const [metric,sort]=useState<Metric>('gross')
 const [query,search]=useState('')
 const [id,pick]=useState('')
 const [bucket,focus]=useState(5)
 const all=rank(data.partners.map(p=>summarize(p,n)),metric)
 const total=summarize({name:'Portfolio',id:'',enabled:true,plans:all.flatMap(p=>p.plans),days:all.flatMap(p=>p.days)},n)
 const rows=all.filter(r=>r.name.toLowerCase().includes(query.trim().toLowerCase()))
 const current=rows.find(r=>r.id===id)||rows[0]
 const peak=Math.max(1,...all.map(r=>Math.abs(r[metric]??0)))
 const high=current?Math.max(1,...current.series,...current.past):1
 const span=n/6
 const range=(age:number,len:number)=>period(data.through,age+len-1)+' – '+period(data.through,age)
 const notes={gross:'Approved invoices',firsts:'First payment',mrr:'Monthly list price',growth:'Payment change'}
 const cards=metrics.map(m=>h('button',{key:m,'aria-pressed':metric===m,onClick:()=>{sort(m);pick('');focus(5)}},
   labels[m],h('strong',null,value(m,total)),h('small',null,notes[m])))
 const list=rows.map(r=>{
   const pos=r[metric]===null?'':String(all.findIndex(a=>a[metric]===r[metric])+1).padStart(2,'0')
   return h('button',{key:r.id,className:'entry','aria-pressed':current===r,onClick:()=>{
     pick(r.id);focus(5)
     if(window.matchMedia('(max-width:760px)').matches)document.getElementById('performance-detail')?.focus()
   }},h('small',null,pos),h('span',null,r.name,!r.enabled&&h('small',null,'Referrals paused'),
     h('i',{'aria-hidden':true},h('em',{style:{width:Math.abs(r[metric]??0)/peak*100+'%',background:(r[metric]??0)<0?'#a6a6b0':undefined}}))),
     h('b',null,value(metric,r),h('small',null,metric==='firsts'?money(r.gross)+' paid':r.firsts+' new')))
 })
 const line=(label:string,v:string)=>h('div',{className:'line detail'},h('small',null,label),h('b',null,v))
 const offset=(5-bucket)*span
 const detail=current&&h('aside',{id:'performance-detail',tabIndex:-1},
   h('p',{className:'tag'},'Partner breakdown'),h('h2',null,current.name),
   h('small',null,'Approved subscription payments'),
   h('div',{className:'line'},h('strong',{className:'big'},money(current.gross)),h('b',{className:'accent'},value('growth',current))),
   h('p',null,'Previous '+n+' days · '+money(current.prior)),
   h('div',{className:'bars'},current.series.map((amt,i)=>h('button',{key:i,onClick:()=>focus(i),'aria-pressed':bucket===i,
     'aria-label':range((5-i)*span,span)+' · '+money(amt)+' vs '+money(current.past[i])},
     h('span',null,h('i',{style:{height:100*current.past[i]/high+'%'}}),h('i',{style:{height:100*amt/high+'%'}})),period(data.through,(5-i)*span).split(',')[0]))),
   h('small',null,'Select a '+span+'-day block to compare payments.'),
   h('div',{className:'compare','aria-live':'polite'},h('div',null,h('small',null,'Prior · '+range(offset+n,span)),h('b',null,money(current.past[bucket]))),
     h('div',null,h('small',{className:'accent'},'Current · '+range(offset,span)),h('b',{className:'accent'},money(current.series[bucket])))),
   line('New paying clients',String(current.firsts)),line('Current MRR',money(current.mrr)),line('Approved commissions',money(current.earned)))
 return h('main',{className:'perf'},h('style',null,css),h('div',null,
   h('header',null,h(Logo),sample?h('small',null,'Sample portfolio'):h('a',{href:'/admin/partners'},'Commissions')),
   h('div',{className:'line intro'},h('div',null,h('p',{className:'tag'},'Partner operations'),h('h1',null,'Partner performance'),h('p',null,range(0,n)+' · Complete UTC days')),
     h('nav',{'aria-label':'Reporting period'},[30,90].map(d=>h('button',{key:d,'aria-pressed':n===d,onClick:()=>{days(d);focus(5)}},d+' days')))),
   h('div',{className:'kpis'},cards),
   total.unknown>0&&h('p',{className:'accent'},total.unknown+' unrecognized plans omitted from MRR.'),
   h('div',{className:'work'},h('section',null,h('div',{className:'line'},h('h2',null,'Rankings'),h('small',null,'By '+labels[metric].toLowerCase())),
     h('input',{type:'search','aria-label':'Search partners',placeholder:'Search partners',value:query,onChange:(e:ChangeEvent<HTMLInputElement>)=>{search(e.target.value);pick('')}}),
     list.length?list:h('p',null,query?'No matching partners.':'No partners yet.'),
     h('p',{style:{marginTop:14}},'Select a total to rank partners. Search keeps portfolio totals and ranks intact.')),detail),
   h('details',null,h('summary',null,'How the numbers work'),
     'Payments are gross subscription amounts on approved invoices, including settled commissions. Each client counts once on their first approved payment in the ledger. Growth compares payments with the preceding equal period. New means no previous payments in that period and is unranked. Current MRR uses today’s list prices for active, non-trial subscriptions with approved payment history. It stays fixed across date ranges. History begins when invoice recording starts.')))
}
export default function PerformancePage(){
 const [data,set]=useState<Report|null>(null)
 const [error,fail]=useState(false)
 useEffect(()=>{
   let live=true
   const {data:{subscription}}=supabase.auth.onAuthStateChange(event=>{
     if(event==='SIGNED_OUT'){live=false;set(null);fail(true)}
   })
   async function load(){
     try{
       const response=await supabase.rpc('rc_partner_performance')
       if(response.error||!Array.isArray(response.data?.partners))throw response.error
       if(live)set(response.data as Report)
     }catch{if(live)fail(true)}
   }
   void load()
   return ()=>{live=false;subscription.unsubscribe()}
 },[])
 if(data)return h(Analytics,{data})
 return h('main',{className:'perf'},h('style',null,css),h('div',null,h('header',null,h(Logo),h('a',{href:'/admin/partners'},'Commissions')),h('p',{role:'status'},error?'Performance unavailable. Check admin access or try again later.':'Loading partner performance…')))
}
