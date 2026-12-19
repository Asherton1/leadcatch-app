'use client'

import { subscriptionMRR } from '@/lib/dashboard-summary'
import Drop from '../Drop'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import Image from 'next/image'
import AdminNav from '../components/AdminNav'
import Footer from '../components/Footer'
import '../landing.css'

interface DemoRequest { id: string; name: string; email: string; phone: string; service: string; message: string; created_at: string }
interface Client { id: string; name: string | null; email: string | null; first_name: string | null; last_name: string | null; company_name: string | null; active: boolean; trial_ends_at: string | null; stripe_customer_id: string | null; stripe_subscription_id: string | null; billing_status?:string|null;billing_cancel_at?:string|null; plan: string | null; created_at: string }
type Tab = 'demos' | 'signups' | 'activity'

function BillingRisk({clients}:{clients:Client[]}) {
  const now=Date.now()
  const items=clients.flatMap(c=>{
    const remaining=c.trial_ends_at?Date.parse(c.trial_ends_at)-now:Infinity
    const status=c.billing_status||''
    const reason=status==='canceled'?'Canceled':
      ['unpaid','incomplete','past_due','paused'].includes(status)?'Payment needs attention':
      c.billing_cancel_at?'Cancellation scheduled for '+new Date(c.billing_cancel_at).toLocaleDateString('en-US'):
      remaining<=0?'Trial ended':remaining<=72*3600000?'Trial ends within 72 hours':''
    return reason?[{c,reason}]:[]
  })
  return <section style={{padding:'1.25rem',border:'1px solid #8884',borderRadius:14,marginBottom:24,background:'linear-gradient(110deg,#ff6b3510,transparent)'}}>
    <h2 style={{margin:0,fontSize:18}}>Subscription watch <span style={{color:'#ff814c'}}>{items.length}</span></h2>
    <p style={{fontSize:14,lineHeight:1.5,marginBottom:items.length?14:0}}>Payment issues, cancellations and trials ending within 72 hours</p>
    {items.map(({c,reason})=><div key={c.id} style={{display:'flex',justifyContent:'space-between',gap:10,flexWrap:'wrap',borderTop:'1px solid #8884',padding:'12px 0',fontSize:14}}>
      <a href={'/dashboard?client='+encodeURIComponent(c.id)} style={{color:'inherit'}}>{c.company_name||c.name||c.id}</a>
      <span>{reason}</span>
    </div>)}
  </section>
}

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
      <span style={{ fontSize: mono ? '0.7rem' : '0.8rem', color: '#fff', fontFamily: mono ? 'monospace' : 'inherit', display: 'flex', alignItems: 'center', wordBreak: 'break-all', textAlign: 'right', maxWidth: '60%' }}>{value || 'None'}{copy && value && <CopyBtn text={value} />}</span>
    </div>
  )
}

export default function AdminPage() {
  const router = useRouter()
  const [authorized, setAuthorized] = useState(false)
  const [demos, setDemos] = useState<DemoRequest[]>([])
  const [clients, setClients] = useState<Client[]>([])
  const [tab, setTab] = useState<Tab>('demos')
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [expandedId, setExpandedId] = useState<string | null>(null)

  const [accessError,setAccessError]=useState(false)
  useEffect(() => {
    let revision=0
    function clear(){
      revision++
      setAuthorized(false)
      setClients([])
      setDemos([])
      setExpandedId(null)
      setSearch('')
    }
    async function load(){
      const current=++revision
      const {data,error}=await supabase.rpc('rc_admin_overview')
      if(current!==revision)return
      if(error||!data){
        clear()
        setAccessError(true)
        return
      }
      setAccessError(false)
      setDemos(data.demos)
      setClients(data.clients)
      setLoading(false)
      setAuthorized(true)
    }
    const {data:{subscription}}=supabase.auth.onAuthStateChange(event=>{
      if(event==='SIGNED_OUT'){clear();router.replace('/login')}
      if(event==='SIGNED_IN'){clear();void Promise.resolve().then(load)}
    })
    const onVisibility=()=>{if(document.hidden)clear();else void load()}
    document.addEventListener('visibilitychange',onVisibility)
    const timer=window.setInterval(()=>{if(!document.hidden)void load()},120000)
    void load()
    return ()=>{
      revision++
      subscription.unsubscribe()
      document.removeEventListener('visibilitychange',onVisibility)
      window.clearInterval(timer)
    }
  }, [router])

  // A client counts toward MRR only when Stripe says there is a subscription
  // behind them, priced by the plan they are actually on. This used to be
  // every active client not on a hardcoded comp list, multiplied by 200, a
  // price that no longer exists. On 11 Dec 2026 it read $800 while not one
  // account had a subscription: two of the four it counted were demo rows and
  // a third was hello@userecapture.com. The true figure was zero.
  const activeClients = clients.filter(c => c.active)
  const mrr = subscriptionMRR(activeClients)
  const trialsExpiring = clients.filter(c => { const d = daysUntil(c.trial_ends_at); return d !== null && d >= 0 && d <= 3 })
  const convRate = demos.length > 0 ? Math.round((clients.length / demos.length) * 100) : 0

  const fDemos = demos.filter(d => !search || d.name?.toLowerCase().includes(search.toLowerCase()) || d.email?.toLowerCase().includes(search.toLowerCase()))
  const fClients = clients.filter(c => !search || c.email?.toLowerCase().includes(search.toLowerCase()) || c.company_name?.toLowerCase().includes(search.toLowerCase()) || c.first_name?.toLowerCase().includes(search.toLowerCase()))
  const activity = [...demos.map(d => ({ type: 'demo' as const, date: d.created_at, data: d })), ...clients.map(c => ({ type: 'signup' as const, date: c.created_at, data: c }))].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
  const fActivity = activity.filter(a => { if (!search) return true; if (a.type === 'demo') { const d = a.data as DemoRequest; return d.name?.toLowerCase().includes(search.toLowerCase()) || d.email?.toLowerCase().includes(search.toLowerCase()) } const c = a.data as Client; return c.email?.toLowerCase().includes(search.toLowerCase()) || c.company_name?.toLowerCase().includes(search.toLowerCase()) })

  function toggle(id: string) { setExpandedId(expandedId === id ? null : id) }

  if (!authorized) return <main style={{padding:40,textAlign:"center"}}>{accessError?<p>Admin access could not be verified. <a href="/admin">Retry</a> or <a href="/login">sign in</a>.</p>:"Verifying admin access…"}</main>

  const sty = { stat: { background: '#111', border: '1px solid #1e1e1e', borderRadius: 12, padding: '1.25rem' } }

  return (
    <div style={{ minHeight: '100vh', background: '#0a0a0a', fontFamily: "var(--font-geist-sans), -apple-system, BlinkMacSystemFont, sans-serif" }}>
      <AdminNav />
      {/* Utility actions: external tools + sign out, no redundant logo or ADMIN badge */}
      <div className="admin-utility" style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', padding: '0.625rem 1.5rem', borderBottom: '1px solid #1a1a1a', background: '#0a0a0a', gap: '0.5rem', flexWrap: 'wrap' }}>
        <a href="https://resend.com" target="_blank" style={{ fontSize: '0.7rem', color: '#85858d', textDecoration: 'none', padding: '0.3rem 0.6rem', border: '1px solid #1e1e1e', borderRadius: 6 }}>Resend</a>
        <a href="https://dashboard.stripe.com" target="_blank" style={{ fontSize: '0.7rem', color: '#85858d', textDecoration: 'none', padding: '0.3rem 0.6rem', border: '1px solid #1e1e1e', borderRadius: 6 }}>Stripe</a>
        <button style={{ background: 'transparent', border: '1px solid #1e1e1e', borderRadius: 6, color: '#91919a', fontSize: '0.7rem', padding: '0.3rem 0.6rem', cursor: 'pointer', fontFamily: 'inherit' }} onClick={() => supabase.auth.signOut().then(() => router.push('/'))}>Sign Out</button>
      </div>

      <div style={{ maxWidth: '1000px', margin: '0 auto', padding: '2rem 1.5rem' }}>
        {/* Stats */}
        <BillingRisk clients={clients} />
        <div className="admin-stats" style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: '0.75rem', marginBottom: '2rem' }}>
          <div style={sty.stat}><div style={{ fontSize: '1.75rem', fontWeight: 700, color: '#fff' }}>{demos.length}</div><div style={{ fontSize: '0.65rem', color: '#85858d', textTransform: 'uppercase', letterSpacing: '0.08em', fontWeight: 600 }}>Demo Requests</div></div>
          <div style={sty.stat}><div style={{ fontSize: '1.75rem', fontWeight: 700, color: '#fff' }}>{clients.length}</div><div style={{ fontSize: '0.65rem', color: '#85858d', textTransform: 'uppercase', letterSpacing: '0.08em', fontWeight: 600 }}>Signups</div></div>
          <div style={sty.stat}><div style={{ fontSize: '1.75rem', fontWeight: 700, color: '#ff6b35' }}>{activeClients.length}</div><div style={{ fontSize: '0.65rem', color: '#85858d', textTransform: 'uppercase', letterSpacing: '0.08em', fontWeight: 600 }}>Active</div></div>
          <div style={sty.stat}><div style={{ fontSize: '1.75rem', fontWeight: 700, color: '#22c55e' }}>${mrr}<span style={{ fontSize: '0.7rem', color: '#85858d' }}>/mo</span></div><div style={{ fontSize: '0.65rem', color: '#85858d', textTransform: 'uppercase', letterSpacing: '0.08em', fontWeight: 600 }}>Estimated MRR</div></div>
          <div style={sty.stat}><div style={{ fontSize: '1.75rem', fontWeight: 700, color: trialsExpiring.length > 0 ? '#f59e0b' : '#85858d' }}>{trialsExpiring.length}</div><div style={{ fontSize: '0.65rem', color: '#85858d', textTransform: 'uppercase', letterSpacing: '0.08em', fontWeight: 600 }}>Trials Exp.</div></div>
          <div style={sty.stat}><div style={{ fontSize: '1.75rem', fontWeight: 700, color: '#fff' }}>{convRate}%</div><div style={{ fontSize: '0.65rem', color: '#85858d', textTransform: 'uppercase', letterSpacing: '0.08em', fontWeight: 600 }}>Conversion</div></div>
        </div>

        {/* Tabs + Search */}
        <div className="admin-controls" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', gap: '1rem', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', gap: '0.4rem' }}>
            {([['demos', `Demos (${demos.length})`], ['signups', `Signups (${clients.length})`], ['activity', 'Activity']] as [Tab, string][]).map(([t, l]) => (
              <button key={t} style={{ padding: '0.45rem 0.9rem', background: tab === t ? '#1a1a1a' : 'transparent', border: tab === t ? '1px solid #333' : '1px solid #1e1e1e', borderRadius: 8, color: tab === t ? '#fff' : '#85858d', fontSize: '0.75rem', cursor: 'pointer', fontFamily: 'inherit', fontWeight: 600 }} onClick={() => { setTab(t); setExpandedId(null) }}>{l}</button>
            ))}
          </div>
          <input type="text" placeholder="Search..." value={search} onChange={e => setSearch(e.target.value)} style={{ padding: '0.45rem 0.9rem', background: '#111', border: '1px solid #1e1e1e', borderRadius: 8, fontSize: '0.75rem', color: '#fff', outline: 'none', fontFamily: 'inherit', width: '220px', boxSizing: 'border-box' }} />
        </div>

        {/* List */}
        {loading ? <p style={{ color: '#85858d', textAlign: 'center', padding: '3rem 0' }}>Loading...</p> : (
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
                <div key={c.id}>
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
      </div>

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
