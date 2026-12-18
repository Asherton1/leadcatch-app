'use client'

import { eligibleInquiry, paidCents, saleCents, subscriptionMRR, type RevenueRow } from '@/lib/dashboard-summary'
import Drop from '../Drop'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import AdminNav from '../components/AdminNav'
import Footer from '../components/Footer'
import '../landing.css'

interface DemoRequest { id: string; name: string; email: string; phone: string; service: string; message: string; created_at: string }
interface Client { id: string; name: string | null; email: string | null; first_name: string | null; last_name: string | null; company_name: string | null; api_key: string; active: boolean; trial_ends_at: string | null; stripe_customer_id: string | null; stripe_subscription_id: string | null; plan: string | null; created_at: string }
type Tab = 'health' | 'demos' | 'signups' | 'activity'

function formatDate(d: string) { return new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' }) }
function timeAgo(d: string) { const mins = Math.floor((Date.now() - new Date(d).getTime()) / 60000); if (mins < 60) return `${mins}m ago`; const hrs = Math.floor(mins / 60); if (hrs < 24) return `${hrs}h ago`; return `${Math.floor(hrs / 24)}d ago` }
function daysUntil(d: string | null) { if (!d) return null; return Math.ceil((new Date(d).getTime() - Date.now()) / 86400000) }

function CopyBtn({ text }: { text: string }) {
  const [copied, setCopied] = useState(false)
  return <button onClick={e => { e.stopPropagation(); navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 2000) }} style={{ background: 'none', border: '1px solid #2a2a2a', borderRadius: 4, color: copied ? '#3fa96b' : '#85858d', fontSize: '0.6rem', padding: '2px 6px', cursor: 'pointer', fontFamily: 'inherit', marginLeft: '0.5rem' }}>{copied ? 'Copied' : 'Copy'}</button>
}

function DetailRow({ label, value, copy, mono }: { label: string; value: string; copy?: boolean; mono?: boolean }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.5rem 0', borderBottom: '1px solid #1a1a1a' }}>
      <span style={{ fontSize: '0.65rem', fontWeight: 600, color: '#85858d', textTransform: 'uppercase', letterSpacing: '0.08em' }}>{label}</span>
      <span style={{ fontSize: mono ? '0.7rem' : '0.8rem', color: '#fff', fontFamily: mono ? 'monospace' : 'inherit', display: 'flex', alignItems: 'center', wordBreak: 'break-all', textAlign: 'right', maxWidth: '60%' }}>{label==='API Key'&&value?'••••••••'+value.slice(-4):value||'None'}{copy && value && <CopyBtn text={value} />}</span>
    </div>
  )
}

const day=86400000
type Account=Client & {is_admin?:boolean;google_ads_enabled?:boolean;google_ads_oauth_connected?:boolean;google_ads_customer_id?:string;google_ads_conversion_id?:string;google_ads_conversion_label?:string;meta_capi_enabled?:boolean;meta_pixel_id?:string;auto_email_enabled?:boolean}
type RecordRow=RevenueRow & {created_at:string;email_sent:boolean;meta_conversion_sent:boolean;google_conversion_sent:boolean}
type Snapshot={last:string|null;visitError:boolean;rows:RecordRow[]|null}
type Reports=Record<string,Snapshot>
const money=(value:number)=>value.toLocaleString('en-US',{style:'currency',currency:'USD',minimumFractionDigits:0,maximumFractionDigits:2})
function customer(c:Account){return c.company_name?.trim()||c.name||c.email||'Unnamed account'}
function assess(c:Account,s:Snapshot|undefined,now:number){
 const issues:string[]=[]
 const last=s?.last?Date.parse(s.last):0
 const unknown=s?.visitError||!!s?.last&&!Number.isFinite(last)
 const pulse=!c.api_key?'Setup needed':!s?'Checking':unknown?'Unavailable':last>=now-day?'Visit in 24h':'Quiet 24h'
 if(!c.api_key)issues.push('Install tracking')
 else if(unknown)issues.push('Retry visit check')
 else if(pulse==='Quiet 24h')issues.push('Check traffic')
 const googleIncomplete=c.google_ads_enabled&&(!c.google_ads_oauth_connected||!c.google_ads_customer_id?.trim()||!c.google_ads_conversion_id?.trim()||!c.google_ads_conversion_label?.trim())
 if(googleIncomplete)issues.push('Review Google Ads')
 if(c.meta_capi_enabled&&!c.meta_pixel_id?.trim())issues.push('Add Meta pixel ID')
 const remaining=c.trial_ends_at?Date.parse(c.trial_ends_at)-now:NaN
 const expiring=!c.stripe_subscription_id&&remaining>0&&remaining<=3*day
 if(expiring)issues.push('Trial ends soon')
 if(s&&!s.rows)issues.push('Check inquiry data')
 const rows=s?.rows?.filter(eligibleInquiry)
 const paid=rows?.reduce((sum,l)=>sum+paidCents(l),0)
 const sales=rows?.reduce((sum,l)=>sum+saleCents(l),0)
 const gaps=rows?.filter(l=>saleCents(l)!==paidCents(l)).length
 if(gaps)issues.push('Review amounts')
 return {c,s,issues,pulse,rows,paid,sales,gaps,expiring,googleIncomplete}
}
async function getReport(id:string,now:number):Promise<Snapshot>{
 const [v,l]=await Promise.allSettled([
  supabase.from('visitors').select('last_ping_at').eq('client_id',id).order('last_ping_at',{ascending:false,nullsFirst:false}).limit(1),
  supabase.from('leads').select('created_at,status,estimated_value,converted_value,suspected_bot,disqualified_at,proof_events,email_sent,meta_conversion_sent,google_conversion_sent',{count:'exact'}).eq('client_id',id).gte('created_at',new Date(now-30*day).toISOString()).lte('created_at',new Date(now).toISOString()).order('created_at',{ascending:false}).limit(1000)
 ])
 const visits=v.status==='fulfilled'&&!v.value.error?v.value.data:null
 const data=l.status==='fulfilled'&&!l.value.error?l.value:null
 return {last:visits?.[0]?.last_ping_at??null,visitError:!visits,rows:data?.data&&data.count===data.data.length?data.data as RecordRow[]:null}
}
function Pulse({recent}:{recent:boolean}){
 return <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" className={recent?'aoBeat':''}><path fill="currentColor" d="M12 22C9 19 1 14 1 8a6 6 0 0 1 11-3 6 6 0 0 1 11 3c0 6-8 11-11 14Z"/><path fill="none" stroke="var(--aoBg)" strokeWidth="1.8" d="M2 11h5l2-4 4 9 2-5h7"/></svg>
}
const filters=['All','Needs review','Quiet','Trials','Amounts']
function Health({accounts,reports,now,search,inspect}:{accounts:Account[];reports:Reports;now:number;search:string;inspect:(id:string)=>void}){
 const [filter,pick]=useState('All')
 const [open,expand]=useState('')
 const all=accounts.filter(c=>c.active&&!c.is_admin&&c.plan!=='admin').map(c=>assess(c,reports[c.id],now))
 const pending=all.filter(a=>!a.s).length
 const complete=all.filter(a=>a.rows)
 const rows=complete.flatMap(a=>a.rows||[])
 const checks=[all,all.filter(a=>a.issues.length),all.filter(a=>a.pulse==='Quiet 24h'),all.filter(a=>a.expiring),all.filter(a=>a.gaps)]
 const results=checks[filters.indexOf(filter)].filter(({c})=>[customer(c),c.email,c.name].some(v=>v?.toLowerCase().includes(search.toLowerCase().trim()))).sort((a,b)=>b.issues.length-a.issues.length||customer(a.c).localeCompare(customer(b.c)))
 const bins=Array.from({length:30},()=>0)
 for(const row of rows){const i=Math.min(29,Math.floor((now-Date.parse(row.created_at))/day));if(i>=0)bins[29-i]++}
 const peak=Math.max(1,...bins)
 const ready=complete.length>0&&!pending
 return <>
 <div className="aoHero">
  <div><small>Logged payments · 30 days</small><strong>{ready?money(rows.reduce((sum,l)=>sum+paidCents(l),0)/100):pending?'Pending':'N/A'}</strong>
   <p>{pending?'Checking '+pending+' accounts…':complete.length+' of '+all.length+' active customer accounts reporting'} · By inquiry date</p>
  </div>
  <div><div className="aoBetween"><b>{ready?rows.length:pending?'Pending':'N/A'} inquiries</b><span>Last 30 days</span></div>
   <div className="aoBars" role="img" aria-label={'Daily inquiries, oldest first. '+bins.join(', ')}>{bins.map((n,i)=><i key={i} title={(29-i)+' days ago · '+n+' inquiries'} style={{height:Math.max(3,n/peak*100)+'%',opacity:n?1:.14}}/>)}</div>
  </div>
 </div>
 <div className="aoMetrics">{[['Estimated MRR',money(subscriptionMRR(accounts))],['Active customers',all.length],['Visit in 24h',pending?'Pending':all.filter(a=>a.pulse==='Visit in 24h').length],['Needs review',pending?'Pending':checks[1].length]].map(([title,n])=><div key={title}>{title}<b>{n}</b></div>)}</div>
 <div className="aoFilters">{filters.map((n,i)=><button type="button" key={n} onClick={()=>pick(n)} aria-pressed={filter===n}>{n} <b>{checks[i].length}</b></button>)}</div>
 <div className="aoTable">
 <div className="aoRow aoLabels"><span>Customer</span><span>Heartbeat</span><span>Inquiries</span><span>Logged payments</span><span>Review</span><span/></div>
 {results.map(({c,s,pulse,issues,rows:r,paid,sales,gaps,googleIncomplete,expiring})=>{
 const visible=open===c.id
 return <div className="aoEntry" key={c.id}>
 <button className="aoRow" type="button" aria-expanded={visible} onClick={()=>expand(visible?'':c.id)}>
 <b>{customer(c)}</b><span className="aoPulse" data-recent={pulse==='Visit in 24h'}><Pulse recent={pulse==='Visit in 24h'}/>{pulse}</span>
 <span><small>Inquiries</small>{r?.length??(s?'N/A':'Pending')}</span><b><small>Payments</small>{paid==null?(s?'N/A':'Pending'):money(paid/100)}</b>
 <span className={issues.length?'aoFlag':''}>{issues[0]||(!s?'Checking':'No flags')}{issues.length>1?' +'+(issues.length-1):''}</span>
 <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="m3 6 5 5 5-5" fill="none" stroke="currentColor" strokeWidth="1.6"/></svg>
 </button>
 {visible&&<div className="aoDetail">
 <div><b>Tracking</b><p>{!c.api_key?'Tracking key missing.':!s?'Checking visits…':s.visitError?'Visit check unavailable.':s.last?'Last visit '+formatDate(s.last):'No visit recorded.'}</p>
 {pulse==='Quiet 24h'&&<p>Low traffic can explain a quiet day. Check the website for a fresh visit.</p>}
 {expiring&&<p>Trial ends {formatDate(c.trial_ends_at!)}.</p>}</div>
 <div><b>Recovery</b>{r?<><p>Sales {money((sales||0)/100)} · Payments {money((paid||0)/100)}</p><p>{gaps?gaps+' with different amounts. Check for installments or refunds.':'No amount differences.'}</p></>:<p>{s?'Unavailable or over 1,000 records. Excluded from totals.':'Checking records…'}</p>}</div>
 <div><b>Integrations</b><p>Google Ads · {!c.google_ads_enabled?'Off':googleIncomplete?'Needs setup':'Authorized'}<br/>Meta · {!c.meta_capi_enabled?'Off':c.meta_pixel_id?.trim()?'Enabled':'Pixel ID missing'}<br/>Recovery email · {c.auto_email_enabled?'Enabled':'Off'}</p>
 {r&&<p>Marked sent · Google {r.filter(l=>l.google_conversion_sent).length}, Meta {r.filter(l=>l.meta_conversion_sent).length}, email {r.filter(l=>l.email_sent).length}</p>}</div>
 <button type="button" onClick={()=>inspect(c.id)}>Account details</button>
 </div>}
 </div>})}
 {!results.length&&<p className="aoBlank">{pending?'Checking accounts…':'No active customers match this view.'}</p>}
 </div>
 <p className="aoFoot">Heartbeat shows website visits. A quiet day doesn’t confirm a tracking issue. Payments are logged totals, separate from subscription MRR. Integration settings don’t verify delivery.</p>
 </>
}
export default function AdminPage() {
  const router = useRouter()
  const [authorized, setAuthorized] = useState(false)
  const [demos, setDemos] = useState<DemoRequest[]>([])
  const [clients, setClients] = useState<Account[]>([])
  const [tab, setTab] = useState<Tab>('health')
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [expandedId, setExpandedId] = useState<string | null>(null)

  const [reports,put]=useState<Reports>({})
  const [now,stamp]=useState(0)
  const [refresh,reload]=useState(0)
  const [failed,fail]=useState(false)
  useEffect(() => {
    let stopped=false
    setLoading(true)
    fail(false)
    put({})
    async function load() {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) { setAuthorized(false);router.replace('/'); return }
      // Check is_admin flag in clients table
      const { data: meRow } = await supabase
        .from('clients')
        .select('is_admin')
        .eq('user_id', session.user.id)
        .single()
      if(stopped)return
      if (!meRow?.is_admin) { setAuthorized(false);router.replace('/'); return }
      setAuthorized(true)
      const {data:clientData,error,count}=await supabase.from('clients')
        .select('id,name,email,first_name,last_name,company_name,api_key,active,trial_ends_at,stripe_customer_id,stripe_subscription_id,plan,created_at,is_admin,google_ads_enabled,google_ads_oauth_connected,google_ads_customer_id,google_ads_conversion_id,google_ads_conversion_label,meta_capi_enabled,meta_pixel_id,auto_email_enabled',{count:'exact'})
        .order('created_at',{ascending:false})
      if(stopped)return
      if(error||!clientData||clientData.length!==count)throw Error()
      const {data:demoData,error:demoError}=await supabase.from('demo_requests').select('*').order('created_at',{ascending:false})
      if(stopped)return
      if(demoError)throw Error()
      const time=Date.now()
      stamp(time)
      setDemos(demoData ?? [])
      setClients(clientData ?? [])
      setLoading(false)
      const active=clientData.filter(c=>c.active&&!c.is_admin&&c.plan!=='admin')
      for(let i=0;i<active.length&&!stopped;i+=3){
        const batch=await Promise.all(active.slice(i,i+3).map(async c=>[c.id,await getReport(c.id,time)] as const))
        if(!stopped)put(prev=>({...prev,...Object.fromEntries(batch)}))
      }
    }
    load().catch(()=>{if(!stopped){fail(true);setLoading(false)}})
    return ()=>{stopped=true}
  },[router,refresh])
  const fDemos = demos.filter(d => !search || d.name?.toLowerCase().includes(search.toLowerCase()) || d.email?.toLowerCase().includes(search.toLowerCase()))
  const fClients = clients.filter(c => !search || c.email?.toLowerCase().includes(search.toLowerCase()) || c.company_name?.toLowerCase().includes(search.toLowerCase()) || c.first_name?.toLowerCase().includes(search.toLowerCase()))
  const activity = [...demos.map(d => ({ type: 'demo' as const, date: d.created_at, data: d })), ...clients.map(c => ({ type: 'signup' as const, date: c.created_at, data: c }))].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
  const fActivity = activity.filter(a => { if (!search) return true; if (a.type === 'demo') { const d = a.data as DemoRequest; return d.name?.toLowerCase().includes(search.toLowerCase()) || d.email?.toLowerCase().includes(search.toLowerCase()) } const c = a.data as Client; return c.email?.toLowerCase().includes(search.toLowerCase()) || c.company_name?.toLowerCase().includes(search.toLowerCase()) })

  function toggle(id: string) { setExpandedId(expandedId === id ? null : id) }

  if (!authorized) return failed?<p role="alert">Unable to check access. Reload to retry.</p>:null

  return (
    <div style={{ minHeight: '100vh', background: '#0a0a0a', fontFamily: "var(--font-geist-sans), -apple-system, BlinkMacSystemFont, sans-serif" }}>
      <AdminNav />
      {/* Utility actions: external tools + sign out, no redundant logo or ADMIN badge */}
      <div className="admin-utility" style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', padding: '0.625rem 1.5rem', borderBottom: '1px solid #1a1a1a', background: '#0a0a0a', gap: '0.5rem', flexWrap: 'wrap' }}>
        <a href="https://resend.com" target="_blank" style={{ fontSize: '0.7rem', color: '#85858d', textDecoration: 'none', padding: '0.3rem 0.6rem', border: '1px solid #1e1e1e', borderRadius: 6 }}>Resend</a>
        <a href="https://dashboard.stripe.com" target="_blank" style={{ fontSize: '0.7rem', color: '#85858d', textDecoration: 'none', padding: '0.3rem 0.6rem', border: '1px solid #1e1e1e', borderRadius: 6 }}>Stripe</a>
        <button style={{ background: 'transparent', border: '1px solid #1e1e1e', borderRadius: 6, color: '#91919a', fontSize: '0.7rem', padding: '0.3rem 0.6rem', cursor: 'pointer', fontFamily: 'inherit' }} onClick={() => supabase.auth.signOut().then(() => router.push('/'))}>Sign Out</button>
      </div>
      <main className="ao">
        <style>{adminStyles}</style>
        <div className="aoTop"><div><small>ReCapture admin</small><h1>Customer health</h1><span>{now&&!failed?'Checked '+formatDate(new Date(now).toISOString()):'Account overview'}</span></div>
        <button type="button" disabled={loading} onClick={()=>reload(n=>n+1)}>Refresh</button></div>
        <div className="aoControls"><nav aria-label="Admin views">{(['health','demos','signups','activity'] as Tab[]).map(t=><button type="button" aria-pressed={tab===t} key={t} onClick={()=>{setTab(t);setExpandedId(null);setSearch('')}}>{{health:'Health',demos:'Demos',signups:'Signups',activity:'Activity'}[t]}{!loading&&!failed&&(t==='demos'?' '+demos.length:t==='signups'?' '+clients.length:'')}</button>)}</nav>
        <input type="search" aria-label="Search records" placeholder="Search name or email" value={search} onChange={e=>setSearch(e.target.value)}/></div>
        {failed?<p role="alert">Could not load all accounts. Refresh to retry.</p>:loading?<p role="status">Loading accounts…</p>:tab==='health'?<Health accounts={clients} reports={reports} now={now} search={search} inspect={id=>{
          setTab('signups');setSearch('');setExpandedId(id)
          requestAnimationFrame(()=>document.getElementById('account-'+id)?.scrollIntoView({block:'center'}))
        }}/>: (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>

            {tab === 'demos' && (fDemos.length === 0 ? <p style={{ color: '#85858d', textAlign: 'center', padding: '3rem 0' }}>No demo requests found.</p> : fDemos.map(d => (
              <div key={d.id}>
                <div role="button" tabIndex={0} aria-expanded={expandedId === d.id} onKeyDown={e=>{if(e.target===e.currentTarget && (e.key==="Enter" || e.key===" ")){ e.preventDefault();toggle(d.id) }}} onClick={()=>toggle(d.id)} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: expandedId === d.id ? '#1a1a1a' : '#111', border: expandedId === d.id ? '1px solid #ff6b35' : '1px solid #1e1e1e', borderRadius: expandedId === d.id ? '10px 10px 0 0' : 10, padding: '1rem 1.25rem', cursor: 'pointer', transition: 'all 0.15s' }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: '0.85rem', fontWeight: 600, color: '#fff' }}>{d.name || 'None'}</div>
                    <div style={{ fontSize: '0.7rem', color: '#85858d' }}>{d.email} · {d.service || 'None'}</div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <span style={{ fontSize: '0.65rem', color: '#85858d' }}>{timeAgo(d.created_at)}</span>
                    <span style={{ color: '#ff6b35', fontSize: '1rem', transition: 'transform 0.2s', transform: expandedId === d.id ? 'rotate(45deg)' : 'none', display: 'inline-block' }}>+</span>
                  </div>
                </div>
                <Drop>{expandedId === d.id && (
                  <div style={{ background: '#141414', border: '1px solid #ff6b35', borderTop: 'none', borderRadius: '0 0 10px 10px', padding: '1.25rem', animation: 'fadeDown 0.2s ease' }}>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                      <DetailRow label="Name" value={d.name} />
                      <DetailRow label="Email" value={d.email} copy />
                      <DetailRow label="Phone" value={d.phone} copy />
                      <DetailRow label="Business Type" value={d.service} />
                      <DetailRow label="Message" value={d.message || 'None'} />
                      <DetailRow label="Submitted" value={formatDate(d.created_at)} />
                    </div>
                    <div style={{ display: 'flex', gap: '0.5rem', marginTop: '1rem' }}>
                      <a href={`mailto:${d.email}`} style={{ flex: 1, padding: '0.6rem', background: '#ff6b35', color: '#fff', fontWeight: 700, borderRadius: 8, textDecoration: 'none', fontSize: '0.75rem', textAlign: 'center' }}>Reply via Email</a>
                      {d.phone && <a href={`tel:${d.phone}`} style={{ flex: 1, padding: '0.6rem', background: 'transparent', border: '1px solid #2a2a2a', color: '#fff', fontWeight: 600, borderRadius: 8, textDecoration: 'none', fontSize: '0.75rem', textAlign: 'center' }}>Call</a>}
                    </div>
                  </div>
                )}</Drop>
              </div>
            )))}

            {tab === 'signups' && (fClients.length === 0 ? <p style={{ color: '#85858d', textAlign: 'center', padding: '3rem 0' }}>No signups found.</p> : fClients.map(c => {
              const trialDays = daysUntil(c.trial_ends_at)
              const expiring = trialDays !== null && trialDays >= 0 && trialDays <= 3
              const clientName = [c.first_name, c.last_name].filter(Boolean).join(' ') || c.name || c.email || 'None'
              return (
                <div key={c.id} id={"account-"+c.id}>
                  <div role="button" tabIndex={0} aria-expanded={expandedId === c.id} onKeyDown={e=>{if(e.target===e.currentTarget && (e.key==="Enter" || e.key===" ")){ e.preventDefault();toggle(c.id) }}} onClick={()=>toggle(c.id)} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: expandedId === c.id ? '#1a1a1a' : '#111', border: expandedId === c.id ? '1px solid #ff6b35' : '1px solid #1e1e1e', borderRadius: expandedId === c.id ? '10px 10px 0 0' : 10, padding: '1rem 1.25rem', cursor: 'pointer', transition: 'all 0.15s' }}>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: '0.85rem', fontWeight: 600, color: '#fff', display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                        {clientName}
                        <span style={{ fontSize: '0.55rem', fontWeight: 700, padding: '2px 6px', borderRadius: 999, background: c.active ? 'rgba(34,197,94,0.15)' : 'rgba(255,255,255,0.08)', color: c.active ? '#22c55e' : '#85858d' }}>{c.active ? 'Active' : 'Inactive'}</span>
                        {expiring && <span style={{ fontSize: '0.55rem', fontWeight: 700, padding: '2px 6px', borderRadius: 999, background: 'rgba(245,158,11,0.15)', color: '#f59e0b' }}>Trial {trialDays}d</span>}
                      </div>
                      <div style={{ fontSize: '0.7rem', color: '#85858d' }}>{c.company_name || 'No company'}</div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                      <span style={{ fontSize: '0.65rem', color: '#85858d' }}>{timeAgo(c.created_at)}</span>
                      <span style={{ color: '#ff6b35', fontSize: '1rem', transition: 'transform 0.2s', transform: expandedId === c.id ? 'rotate(45deg)' : 'none', display: 'inline-block' }}>+</span>
                    </div>
                  </div>
                  <Drop>{expandedId === c.id && (
                    <div style={{ background: '#141414', border: '1px solid #ff6b35', borderTop: 'none', borderRadius: '0 0 10px 10px', padding: '1.25rem', animation: 'fadeDown 0.2s ease' }}>
                      <div className="admin-detail-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
                        <DetailRow label="Name" value={clientName} />
                        <DetailRow label="Email" value={c.email || 'None'} copy />
                        <DetailRow label="Company" value={c.company_name || 'None'} />
                        <DetailRow label="Status" value={c.active ? 'Active' : 'Inactive'} />
                        <DetailRow label="Trial Ends" value={c.trial_ends_at ? formatDate(c.trial_ends_at) : 'None'} />
                        <DetailRow label="Stripe ID" value={c.stripe_customer_id || 'None'} copy mono />
                        <DetailRow label="API Key" value={c.api_key} copy mono />
                        <DetailRow label="Signed Up" value={formatDate(c.created_at)} />
                      </div>
                      <div style={{ display: 'flex', gap: '0.5rem', marginTop: '1rem' }}>
                        <a href={`mailto:${c.email}`} style={{ flex: 1, padding: '0.6rem', background: '#ff6b35', color: '#fff', fontWeight: 700, borderRadius: 8, textDecoration: 'none', fontSize: '0.75rem', textAlign: 'center' }}>Email Client</a>
                        {c.stripe_customer_id && <a href={`https://dashboard.stripe.com/customers/${c.stripe_customer_id}`} target="_blank" style={{ flex: 1, padding: '0.6rem', background: 'transparent', border: '1px solid #2a2a2a', color: '#fff', fontWeight: 600, borderRadius: 8, textDecoration: 'none', fontSize: '0.75rem', textAlign: 'center' }}>Stripe</a>}
                      </div>
                    </div>
                  )}</Drop>
                </div>
              )
            }))}

            {tab === 'activity' && (fActivity.length === 0 ? <p style={{ color: '#85858d', textAlign: 'center', padding: '3rem 0' }}>No activity found.</p> : fActivity.map((a, i) => {
              const id = a.type === 'demo' ? `d-${(a.data as DemoRequest).id}` : `c-${(a.data as Client).id}`
              if (a.type === 'demo') {
                const d = a.data as DemoRequest
                return (
                  <div key={id}>
                    <div role="button" tabIndex={0} aria-expanded={expandedId === id} onKeyDown={e=>{if(e.target===e.currentTarget && (e.key==="Enter" || e.key===" ")){ e.preventDefault();toggle(id) }}} onClick={()=>toggle(id)} style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', background: expandedId === id ? '#1a1a1a' : '#111', border: expandedId === id ? '1px solid #ff6b35' : '1px solid #1e1e1e', borderRadius: expandedId === id ? '10px 10px 0 0' : 10, padding: '1rem 1.25rem', cursor: 'pointer' }}>
                      <span style={{ fontSize: '0.55rem', fontWeight: 700, padding: '3px 6px', borderRadius: 4, background: 'rgba(255,107,53,0.1)', color: '#ff6b35', textTransform: 'uppercase', letterSpacing: '0.06em', flexShrink: 0 }}>Demo</span>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontSize: '0.85rem', fontWeight: 600, color: '#fff' }}>{d.name || 'None'}</div>
                        <div style={{ fontSize: '0.65rem', color: '#85858d' }}>{d.email}</div>
                      </div>
                      <span style={{ fontSize: '0.65rem', color: '#85858d' }}>{timeAgo(d.created_at)}</span>
                      <span style={{ color: '#ff6b35', fontSize: '1rem', transition: 'transform 0.2s', transform: expandedId === id ? 'rotate(45deg)' : 'none', display: 'inline-block' }}>+</span>
                    </div>
                    <Drop>{expandedId === id && (
                      <div style={{ background: '#141414', border: '1px solid #ff6b35', borderTop: 'none', borderRadius: '0 0 10px 10px', padding: '1.25rem', animation: 'fadeDown 0.2s ease' }}>
                        <div className="admin-detail-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
                          <DetailRow label="Name" value={d.name} />
                          <DetailRow label="Email" value={d.email} copy />
                          <DetailRow label="Phone" value={d.phone} copy />
                          <DetailRow label="Service" value={d.service} />
                          <DetailRow label="Message" value={d.message || 'None'} />
                          <DetailRow label="Date" value={formatDate(d.created_at)} />
                        </div>
                        <div style={{ display: 'flex', gap: '0.5rem', marginTop: '1rem' }}>
                          <a href={`mailto:${d.email}`} style={{ flex: 1, padding: '0.6rem', background: '#ff6b35', color: '#fff', fontWeight: 700, borderRadius: 8, textDecoration: 'none', fontSize: '0.75rem', textAlign: 'center' }}>Reply</a>
                          {d.phone && <a href={`tel:${d.phone}`} style={{ flex: 1, padding: '0.6rem', background: 'transparent', border: '1px solid #2a2a2a', color: '#fff', fontWeight: 600, borderRadius: 8, textDecoration: 'none', fontSize: '0.75rem', textAlign: 'center' }}>Call</a>}
                        </div>
                      </div>
                    )}</Drop>
                  </div>
                )
              }
              const c = a.data as Client
              const cn = [c.first_name, c.last_name].filter(Boolean).join(' ') || c.name || c.email || 'None'
              return (
                <div key={id}>
                  <div role="button" tabIndex={0} aria-expanded={expandedId === id} onKeyDown={e=>{if(e.target===e.currentTarget && (e.key==="Enter" || e.key===" ")){ e.preventDefault();toggle(id) }}} onClick={()=>toggle(id)} style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', background: expandedId === id ? '#1a1a1a' : '#111', border: expandedId === id ? '1px solid #ff6b35' : '1px solid #1e1e1e', borderRadius: expandedId === id ? '10px 10px 0 0' : 10, padding: '1rem 1.25rem', cursor: 'pointer' }}>
                    <span style={{ fontSize: '0.55rem', fontWeight: 700, padding: '3px 6px', borderRadius: 4, background: 'rgba(34,197,94,0.1)', color: '#22c55e', textTransform: 'uppercase', letterSpacing: '0.06em', flexShrink: 0 }}>Signup</span>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: '0.85rem', fontWeight: 600, color: '#fff', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>{cn} <span style={{ fontSize: '0.5rem', fontWeight: 700, padding: '2px 5px', borderRadius: 999, background: c.active ? 'rgba(34,197,94,0.15)' : 'rgba(255,255,255,0.08)', color: c.active ? '#22c55e' : '#85858d' }}>{c.active ? 'Active' : 'Inactive'}</span></div>
                      <div style={{ fontSize: '0.65rem', color: '#85858d' }}>{c.email}</div>
                    </div>
                    <span style={{ fontSize: '0.65rem', color: '#85858d' }}>{timeAgo(c.created_at)}</span>
                    <span style={{ color: '#ff6b35', fontSize: '1rem', transition: 'transform 0.2s', transform: expandedId === id ? 'rotate(45deg)' : 'none', display: 'inline-block' }}>+</span>
                  </div>
                  <Drop>{expandedId === id && (
                    <div style={{ background: '#141414', border: '1px solid #ff6b35', borderTop: 'none', borderRadius: '0 0 10px 10px', padding: '1.25rem', animation: 'fadeDown 0.2s ease' }}>
                      <div className="admin-detail-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
                        <DetailRow label="Name" value={cn} />
                        <DetailRow label="Email" value={c.email || 'None'} copy />
                        <DetailRow label="Company" value={c.company_name || 'None'} />
                        <DetailRow label="API Key" value={c.api_key} copy mono />
                        <DetailRow label="Trial Ends" value={c.trial_ends_at ? formatDate(c.trial_ends_at) : 'None'} />
                        <DetailRow label="Stripe" value={c.stripe_customer_id || 'None'} copy mono />
                      </div>
                      <div style={{ display: 'flex', gap: '0.5rem', marginTop: '1rem' }}>
                        <a href={`mailto:${c.email}`} style={{ flex: 1, padding: '0.6rem', background: '#ff6b35', color: '#fff', fontWeight: 700, borderRadius: 8, textDecoration: 'none', fontSize: '0.75rem', textAlign: 'center' }}>Email</a>
                        {c.stripe_customer_id && <a href={`https://dashboard.stripe.com/customers/${c.stripe_customer_id}`} target="_blank" style={{ flex: 1, padding: '0.6rem', background: 'transparent', border: '1px solid #2a2a2a', color: '#fff', fontWeight: 600, borderRadius: 8, textDecoration: 'none', fontSize: '0.75rem', textAlign: 'center' }}>Stripe</a>}
                      </div>
                    </div>
                  )}</Drop>
                </div>
              )
            }))}
          </div>
        )}
      </main>
      <style jsx>{`
        @keyframes fadeDown { from { opacity: 0; max-height: 0; } to { opacity: 1; max-height: 500px; } }
        @media (max-width: 768px) {
          .admin-stats { grid-template-columns: repeat(3, 1fr) !important; }
          .admin-controls { flex-direction: column !important; }
          .admin-detail-grid { grid-template-columns: 1fr !important; }
          .admin-actions { flex-wrap: wrap; }
        }
      `}</style>
      <Footer />
    </div>
  )
}
const adminStyles=`.ao{--aoBg:#101013;--line:#303034;--muted:#adadb6;--hot:#ff8958;max-width:1180px;padding:32px 22px 80px;margin:auto;font:14px/1.5 var(--font-geist-sans,Geist),sans-serif;color:#fafafa}
.ao *{box-sizing:border-box}
.ao button,.ao input{font:inherit;color:inherit;cursor:pointer;background:none;border:0;padding:0}
.ao input{cursor:text;max-width:100%}
.ao :focus-visible{outline:2px solid var(--hot);outline-offset:-2px}
.aoBetween,.aoTop,.aoControls,.ao nav,.aoFilters,.aoPulse{display:flex;align-items:center;gap:10px}
.aoBetween,.aoTop,.aoControls{justify-content:space-between}
.aoTop h1{font-size:clamp(28px,4vw,42px);letter-spacing:-.05em;margin:4px 0;line-height:1.13}
.aoTop small,.aoHero small{color:var(--hot);text-transform:uppercase;letter-spacing:.14em;font-size:11px;font-weight:650}
.aoTop button,.aoDetail button,.ao input{border:1px solid var(--line);border-radius:9px;padding:11px 16px;background:var(--aoBg)}
.aoTop span,.aoBetween span,.ao p,.aoFilters button,.aoLabels,.aoMetrics,.ao nav button{color:var(--muted);font-size:13px}
.aoControls{margin:26px 0 18px;flex-wrap:wrap}
.ao nav button,.aoFilters button{min-height:44px;padding:10px 14px;font-weight:550;border-bottom:2px solid transparent}
.ao button[aria-pressed=true]{background:linear-gradient(transparent,#ff712518);border-color:var(--hot);color:var(--hot)}
.ao button:hover{color:#fff;background-color:#ffffff07}
.aoHero,.aoMetrics,.aoTable{border:1px solid var(--line);border-radius:16px;background:var(--aoBg);overflow:hidden}
.aoHero{display:grid;grid-template-columns:1fr 1fr;align-items:center;gap:32px;padding:28px;background:radial-gradient(ellipse at 85% 120%,#602b17,transparent 60%),linear-gradient(110deg,#1b1b1e,#111113)}
.aoHero strong{display:block;font-size:clamp(36px,5vw,55px);letter-spacing:-.055em;line-height:1.2;margin:10px 0;overflow-wrap:anywhere}
.ao p{margin:5px 0}
.aoBars{height:90px;margin-top:16px;display:flex;gap:clamp(2px,.35vw,6px);align-items:end}
.aoBars i{flex:1;background:linear-gradient(#ffae71,#ff682b);border-radius:3px 3px 0 0;animation:aoGrow .56s ease-out;transform-origin:bottom}
.aoMetrics{display:grid;grid-template-columns:repeat(4,1fr);margin:14px 0 24px}
.aoMetrics div{padding:18px 24px;border-right:1px solid var(--line)}
.aoMetrics b{display:block;font-size:26px;color:#fff;letter-spacing:-.04em}
.aoMetrics div:last-child b,.aoFlag,.aoPulse[data-recent=true],.aoFilters b{color:var(--hot)}
.aoFilters{gap:4px;flex-wrap:wrap;margin-bottom:12px}
.aoFilters b{margin-left:5px}
.aoRow{display:grid;grid-template-columns:1.45fr 1.2fr .68fr 1.1fr 1.4fr 16px;align-items:center;gap:10px;text-align:left;width:100%;overflow-wrap:anywhere}
.ao .aoRow{padding:18px 20px;font-variant-numeric:tabular-nums}
.aoEntry{border-top:1px solid var(--line)}
.aoRow small{display:none}
.aoPulse{color:var(--muted);font-size:13px}
.aoRow[aria-expanded=true]>svg{transform:rotate(180deg)}
.aoDetail{display:grid;grid-template-columns:repeat(3,1fr);gap:18px;padding:20px;background:#ffffff04}
.aoDetail button{justify-self:start}
.aoBlank,.ao .aoFoot{padding:18px}
.aoBeat{animation:aoBeat 2.4s ease infinite}
@keyframes aoBeat{10%,26%{transform:scale(1.12)}18%,36%{transform:scale(1)}}
@keyframes aoGrow{from{transform:scaleY(.04)}}
@media(prefers-reduced-motion:reduce){.aoBeat,.aoBars i{animation:none}}
@media(max-width:800px){
.ao{padding:18px 14px 60px}
.aoHero,.aoDetail{grid-template-columns:1fr;gap:16px;padding:18px}
.aoMetrics{grid-template-columns:1fr 1fr}
.aoMetrics div{padding:12px;border-bottom:1px solid var(--line)}
.aoMetrics b{font-size:22px}
.ao .aoLabels{display:none}
.ao .aoRow{grid-template-columns:1fr 1fr 16px;padding:16px 12px;gap:12px 4px}
.aoRow>svg{grid-area:1/3}
.aoRow>:nth-child(3){grid-area:2/1}
.aoRow>:nth-child(4){grid-area:2/2}
.aoRow>:nth-child(5){grid-area:3/1/4/4;font-size:13px}
.aoRow small{display:block;color:var(--muted);font-size:12px;font-weight:400}
.ao nav{width:100%;gap:0;justify-content:space-between}
.ao nav button,.aoFilters button{padding:8px 6px;font-size:12px}
.ao input{width:100%;font-size:16px}
.aoTop{flex-wrap:wrap}
.aoTop span{display:block}
.aoPulse{font-size:12px;gap:4px}
}`
