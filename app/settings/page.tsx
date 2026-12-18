"use client"

import Drop from '../Drop'
import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { supabase } from "@/lib/supabase"
import "../dashboard/dashboard.css"
import "./settings.css"
import Footer from '../components/Footer'
import '../landing.css'
import AdminNav from '../components/AdminNav'
import Logo from '../components/Logo'

interface ClientSettings {
  id: string
  company_name: string | null
  allowed_domains: string[] | null
  website_url: string | null
  contact_email: string | null
  contact_phone: string | null
  booking_url: string | null
  business_address: string | null
  business_hours: string | null
  avg_lead_value: number
  auto_email_enabled: boolean
  email_delay_minutes: number
  sender_name: string | null
  email_header: string | null
  from_email: string | null
  reply_to_email: string | null
  email_footer: string | null
  message_template: string | null
  sms_enabled: boolean
  finish_anywhere_enabled: boolean
  predict_enabled: boolean | null
  finish_consent_confirmed: boolean
  sms_phone: string | null
  email_alert_enabled: boolean
  email_alert_address: string | null
  slack_webhook_url: string | null
  teams_webhook_url: string | null
  ghl_webhook_url: string | null
  ai_callback_enabled: boolean
  ai_callback_acknowledged_at: string | null
  ai_callback_acknowledged_terms_version: string | null
  ai_agent_name: string | null
  ai_services_list: string | null
  ai_call_hours_start: string | null
  ai_call_hours_end: string | null
  quiet_hours_start: string | null
  quiet_hours_end: string | null
  webhook_url: string | null
  meta_pixel_id: string | null
  meta_access_token: string | null
  meta_test_event_code: string | null
  meta_ad_account_id: string | null
  meta_capi_enabled: boolean
  google_ads_conversion_id: string | null
  google_ads_conversion_label: string | null
  google_ads_developer_token: string | null
  google_ads_enabled: boolean
  google_ads_customer_id: string | null
  google_ads_oauth_connected: boolean
  google_ads_oauth_connected_at: string | null
  api_key: string
  plan: string | null
  trial_ends_at: string | null
  retell_agent_id: string | null
  min_lead_score: number
  lead_notification_email: string | null
  brand_color: string | null
  company_tagline: string | null
  business_name: string | null
}

const DELAY_OPTIONS = [
  { value: 0, label: "Immediately" },
  { value: 5, label: "5 minutes" },
  { value: 15, label: "15 minutes" },
  { value: 30, label: "30 minutes" },
  { value: 60, label: "1 hour" },
  { value: 120, label: "2 hours" },
]

const HOUR_OPTIONS = Array.from({ length: 24 }, (_, i) => {
  const h = i % 12 || 12
  const ampm = i < 12 ? "AM" : "PM"
  return { value: `${String(i).padStart(2, "0")}:00`, label: `${h}:00 ${ampm}` }
})

const SCORE_OPTIONS = [
  { value: 0, label: "All leads (no minimum)" },
  { value: 30, label: "Warm & Hot only (30+)" },
  { value: 70, label: "Hot leads only (70+)" },
]

function Toggle({ on, onChange, disabled, label }: { label:string; on: boolean; onChange: (v: boolean) => void; disabled?: boolean }) {
  return (
    <button
      type="button"
      className={`settings-toggle ${on ? "on" : "off"}`}
      onClick={() => !disabled && onChange(!on)}
      disabled={disabled}
      role="switch" aria-checked={on} aria-label={label}
    >
      <div className="settings-toggle-thumb" />
    </button>
  )
}

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false)
  return (
    <button
      type="button"
      className="settings-copy-btn"
      onClick={() => { navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 2000) }}
    >
      {copied ? (
        <svg width="14" height="14" viewBox="0 0 14 14" fill="none"><path d="M2.5 7L5.5 10L11.5 4" stroke="#3fa96b" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"/></svg>
      ) : (
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
      )}
      {copied ? "Copied" : "Copy"}
    </button>
  )
}

function ColorPicker({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const presets = ["#ff6b35", "#4a9eff", "#3fa96b", "#8b5cf6", "#ef4444", "#f59e0b", "#ec4899", "#06b6d4"]
  return (
    <div className="settings-color-picker">
      {presets.map(c => (
        <button
          key={c}
          type="button"
          className={`settings-color-swatch ${value === c ? "active" : ""}`}
          style={{ background: c }}
          onClick={() => onChange(c)}
        />
      ))}
      <input type="color" value={value || "#ff6b35"} onChange={e => onChange(e.target.value)} className="settings-color-custom" />
    </div>
  )
}

export default function SettingsPage() {
  const router = useRouter()
  const [authed, setAuthed] = useState<boolean | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [settings, setSettings] = useState<ClientSettings | null>(null)
  const [showVoiceDisclaimer, setShowVoiceDisclaimer] = useState(false)
  const [voiceDisclaimerChecked, setVoiceDisclaimerChecked] = useState(false)
  const [userEmail, setUserEmail] = useState("")
  const [isPro, setIsPro] = useState(false)
  const [panel,selectPanel]=useState("Connections")
  const [original,remember]=useState<ClientSettings|null>(null)
  const [fault,notify]=useState("")
  const changed=!!original && !!settings && JSON.stringify(original)!==JSON.stringify(settings)
  useEffect(()=>{
    if(!changed)return
    function warn(e:BeforeUnloadEvent){e.preventDefault();e.returnValue=""}
    window.addEventListener("beforeunload",warn)
    return ()=>window.removeEventListener("beforeunload",warn)
  },[changed])
  function choosePanel(name:string,target?:string){
    selectPanel(name)
    requestAnimationFrame(()=>{
      const el=document.getElementById(target||"rcConfig")
      el?.focus({preventScroll:true})
      el?.scrollIntoView({block:"start"})
    })
  }

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      if (!session) { router.replace("/login"); return }
      setUserEmail(session.user.email ?? "")
      setAuthed(true)

      const { data, error } = await supabase
        .from("clients")
        .select("*")
        .eq("user_id", session.user.id)
        .single()

      if (!error && data) {
        setSettings(data as ClientSettings)
        remember(data as ClientSettings)
        setIsPro(data.plan === "pro" || data.plan === "enterprise" || data.plan === "admin" || data.is_admin === true)
      }
      setLoading(false)
    })
  }, [router])

  async function handleSave() {
    if (!settings) return
    setSaving(true)
    notify('')
    try {
    const { error } = await supabase
      .from("clients")
      .update({
        company_name: settings.company_name,
        allowed_domains: settings.allowed_domains,
        website_url: settings.website_url,
        contact_email: settings.contact_email,
        contact_phone: settings.contact_phone,
        booking_url: settings.booking_url,
        business_address: settings.business_address,
        business_hours: settings.business_hours,
        avg_lead_value: settings.avg_lead_value,
        auto_email_enabled: settings.auto_email_enabled,
        email_delay_minutes: settings.email_delay_minutes,
        sender_name: settings.sender_name,
        email_header: settings.email_header,
        from_email: settings.from_email,
        reply_to_email: settings.reply_to_email,
        email_footer: settings.email_footer,
        message_template: settings.message_template,
        sms_enabled: settings.sms_enabled,
        finish_anywhere_enabled: settings.finish_anywhere_enabled,
        predict_enabled: settings.predict_enabled,
        finish_consent_confirmed: settings.finish_consent_confirmed,
        sms_phone: settings.sms_phone,
        email_alert_enabled: settings.email_alert_enabled,
        email_alert_address: settings.email_alert_address,
        slack_webhook_url: settings.slack_webhook_url,
        teams_webhook_url: settings.teams_webhook_url,
        ghl_webhook_url: settings.ghl_webhook_url,
        ai_callback_enabled: settings.ai_callback_enabled,
        ai_callback_acknowledged_at: settings.ai_callback_acknowledged_at,
        ai_callback_acknowledged_terms_version: settings.ai_callback_acknowledged_terms_version,
        ai_agent_name: settings.ai_agent_name,
        ai_services_list: settings.ai_services_list,
        ai_call_hours_start: settings.ai_call_hours_start,
        ai_call_hours_end: settings.ai_call_hours_end,
        quiet_hours_start: settings.quiet_hours_start,
        quiet_hours_end: settings.quiet_hours_end,
        webhook_url: settings.webhook_url,
        meta_pixel_id: settings.meta_pixel_id,
        meta_access_token: settings.meta_access_token,
        meta_test_event_code: settings.meta_test_event_code,
        meta_ad_account_id: settings.meta_ad_account_id,
        meta_capi_enabled: settings.meta_capi_enabled,
        google_ads_conversion_id: settings.google_ads_conversion_id,
        google_ads_conversion_label: settings.google_ads_conversion_label,
        google_ads_developer_token: settings.google_ads_developer_token,
        google_ads_enabled: settings.google_ads_enabled,
        google_ads_customer_id: settings.google_ads_customer_id,
        min_lead_score: settings.min_lead_score,
        lead_notification_email: settings.lead_notification_email,
        brand_color: settings.brand_color,
        company_tagline: settings.company_tagline,
      })
      .eq("id", settings.id)

    if (!error) {
      remember(settings)
      setSaved(true)
      setTimeout(() => setSaved(false), 3000)
    } else notify("Save failed. Please retry.")
    } catch { notify("Save failed. Please retry.") }
    finally { setSaving(false) }
  }

  function update(field: keyof ClientSettings, value: unknown) {
    if (!settings) return
    setSettings(prev=>prev?{...prev,[field]:value}:prev)
  }

  // === AI Voice Callback opt-in disclaimer ===
  // When client enables AI Voice Callback for the first time, show TCPA/SB140
  // disclaimer modal and require explicit acknowledgment before enabling.
  // Existing acknowledged clients pass through transparently.
  function handleVoiceCallbackToggle(newValue: boolean) {
    if (!settings) return
    if (newValue === false) {
      // Turning it off is always allowed -- no friction
      update("ai_callback_enabled", false)
      return
    }
    // Turning it on: check if they've already acknowledged
    if (settings.ai_callback_acknowledged_at) {
      // Previously acknowledged -- enable directly
      update("ai_callback_enabled", true)
      return
    }
    // First-time enable -- show modal
    setShowVoiceDisclaimer(true)
  }

  function acceptVoiceDisclaimer() {
    if (!settings) return
    if (!voiceDisclaimerChecked) return
    setSettings({
      ...settings,
      ai_callback_enabled: true,
      ai_callback_acknowledged_at: new Date().toISOString(),
      ai_callback_acknowledged_terms_version: "v1.0-2026-05",
    })
    setShowVoiceDisclaimer(false)
    setVoiceDisclaimerChecked(false)
  }

  function cancelVoiceDisclaimer() {
    setShowVoiceDisclaimer(false)
    setVoiceDisclaimerChecked(false)
  }

  if (authed === null || loading) {
    return (
      <div style={{ minHeight: "100vh", background: "#080808", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "Inter, sans-serif" }}>
        <div style={{ color: "#85858d", fontSize: "0.875rem" }}>Loading settings...</div>
      </div>
    )
  }

  if (!settings) {
    return (
      <div style={{ minHeight: "100vh", background: "#080808", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "Inter, sans-serif" }}>
        <div style={{ color: "#91919a", fontSize: "0.875rem" }}>No account found. <a href="/dashboard" style={{ color: "#ff6b35" }}>Go to Dashboard</a></div>
      </div>
    )
  }

  const menu=["Connections","Business","Recovery","Alerts","Ads","Webhooks","Tracking",...(settings.plan==="admin"?[]:["Plan"])]
  const configured=(active:boolean,ready:unknown)=>!active?"Off":ready?"Configured":"Needs setup"
  const hook=(url:string|null)=>configured(url!=null,url?.trim()?.startsWith("https://")||url?.trim()?.startsWith("http://"))
  const routes=[
    ["Google Ads","Conversion events","Ads","google",configured(settings.google_ads_enabled,settings.google_ads_oauth_connected && settings.google_ads_customer_id?.trim() && settings.google_ads_conversion_id?.trim() && settings.google_ads_conversion_label?.trim()),"M3 19L11 4h3l7 15h-5L12 11l-4 8Z"],
    ["Meta","Conversions API","Ads","meta",configured(settings.meta_capi_enabled,settings.meta_pixel_id?.trim()&&settings.meta_access_token?.trim()),"M12 12C8 4 5 4 3 12s4 10 9 0 8-8 9 0-4 10-9 0Z"],
    ["Slack","Team alerts","Alerts","slack",hook(settings.slack_webhook_url),"M9 3L6 21M18 3l-3 18M3 9h18M3 15h18"],
    ["Microsoft Teams","Team alerts","Alerts","teams",hook(settings.teams_webhook_url),"M3 6h12v13H3zM6 10h6m-3 0v6m9-8h3v8h-3M18 5v-1"],
    ["GoHighLevel","CRM inquiries","Alerts","ghl",hook(settings.ghl_webhook_url),"M4 19V9m-3 3 3-3 3 3m5 7V4m-3 3 3-3 3 3m5 12v-7m-3 3 3-3 3 3"],
    ["Outbound webhook","Zapier, Make or custom URL","Webhooks","web",settings.webhook_url?hook(settings.webhook_url):"Off","M9 6a3 3 0 1 0 6 0 3 3 0 1 0-6 0M5 15a3 3 0 1 0 0 6 3 3 0 1 0 0-6m14 0a3 3 0 1 0 0 6 3 3 0 1 0 0-6M8 18h8M6 15l4-6m4 0 4 6"]
  ]
  const count=routes.filter(r=>r[4]==="Configured").length
  const needs=routes.filter(r=>r[4]==="Needs setup").length
  const message=saving?"Saving…":fault|| (changed?"Unsaved changes":saved?"Changes saved":"Up to date")
  return (
    <div className="dashboard">
      <AdminNav />
      <header className="header">
        <div className="logo">
          <span style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <Logo />
          </span>
        </div>
        <div className="header-right">
          <a href="/dashboard" className="settings-back-link">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M19 12H5"/><polyline points="12 19 5 12 12 5"/></svg>
            Dashboard
          </a>
          <span className="client-name">{userEmail}</span>
        </div>
      </header>

      <div className="settings-container cfg">
        <style>{configStyles}</style>
        <div className="cfgHead"><div><small>Workspace settings</small><h1>{settings.company_name?.trim()||"Settings"}</h1></div><span>{settings.website_url?.replace(/^https?:\/\//,"")}</span></div>
        <div className="cfgLayout">
        <nav aria-label="Settings categories">
          {menu.map((name,i)=><button type="button" key={name} onClick={()=>choosePanel(name)} aria-pressed={panel===name}><small>0{i+1}</small>{name}</button>)}
          <select aria-label="Settings category" value={panel} onChange={e=>choosePanel(e.target.value)}>{menu.map(n=><option key={n}>{n}</option>)}</select>
        </nav>
        <div id="rcConfig" tabIndex={-1}>
        {panel==="Connections"&&<section className="cfgHome">
          <div className="cfgHero">
            <div><small>Integrations</small><h2>Connections</h2>
            <p>{needs?needs+" need"+(needs===1?"s":"")+" setup. ":""}These settings show what’s configured. Delivery hasn’t been tested.</p></div>
            <div className="cfgStat"><strong>{count}<span> / {routes.length}</span></strong>Configured<div>{routes.map(([name,,,,state])=><i key={name} title={name+" · "+state} data-state={state}/>)}</div></div>
          </div>
          <div className="cfgGrid">{routes.map(([name,desc,page,id,state,path])=>
            <button key={name} type="button" onClick={()=>choosePanel(page,id)}>
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={path}/></svg>
              <span><b>{name}</b>{desc}</span><em data-state={state}>{state}</em>
            </button>)}</div>
          <p className="cfgNote">Looking for the tracking script or allowed domains? <button type="button" onClick={()=>choosePanel("Tracking")}>Open tracking</button></p>
        </section>}
        {panel==="Business"&&<>
        <div className="settings-section">
          <div className="settings-section-header">
            <div className="settings-section-icon">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#ff6b35" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>
            </div>
            <div>
              <h2 className="settings-section-title">Business Profile</h2>
              <p className="settings-section-desc">Your business details used across ReCapture</p>
            </div>
          </div>
          <div className="settings-fields">
            <div className="settings-field">
              <label className="settings-label">Company Name</label>
              <input aria-label="Company Name" type="text" className="settings-input" value={settings.company_name ?? ""} onChange={e => update("company_name", e.target.value)} placeholder="Your Business Name" />
            </div>
            <div className="settings-field">
              <label className="settings-label">Website URL</label>
              <input aria-label="Website URL" type="url" className="settings-input" value={settings.website_url ?? ""} onChange={e => update("website_url", e.target.value)} placeholder="https://yourbusiness.com" />
            </div>
            <div className="settings-row">
              <div className="settings-field">
                <label className="settings-label">Contact Email</label>
                <input aria-label="Contact Email" type="email" className="settings-input" value={settings.contact_email ?? ""} onChange={e => update("contact_email", e.target.value)} placeholder="hello@yourbusiness.com" />
              </div>
              <div className="settings-field">
                <label className="settings-label">Contact Phone</label>
                <input aria-label="Contact Phone" type="tel" className="settings-input" value={settings.contact_phone ?? ""} onChange={e => update("contact_phone", e.target.value)} placeholder="(214) 555-1234" />
              </div>
            </div>
            <div className="settings-field">
              <label className="settings-label">
                Business Address
                <span style={{ color: "#ff6b35", marginLeft: "0.35rem" }}>*</span>
              </label>
              <input
                type="text"
                className="settings-input"
                value={settings.business_address ?? ""}
                onChange={e => update("business_address", e.target.value)}
                placeholder="123 Main St, Dallas, TX 75201"
                style={!settings.business_address ? { borderColor: "rgba(255,107,53,0.4)" } : undefined}
              />
              <span className="settings-hint">
                Required by CAN-SPAM Act. This appears in the footer of every recovery email.
                {!settings.business_address && (
                  <span style={{ color: "#ff6b35", display: "block", marginTop: "0.35rem", fontWeight: 600 }}>
                    Add a business address before recovery emails will send.
                  </span>
                )}
              </span>
            </div>
            <div className="settings-row">
              <div className="settings-field">
                <label className="settings-label">Booking URL</label>
                <input aria-label="Booking URL" type="url" className="settings-input" value={settings.booking_url ?? ""} onChange={e => update("booking_url", e.target.value)} placeholder="Link included in recovery emails" />
              </div>
              <div className="settings-field">
                <label className="settings-label">Average Lead Value</label>
                <div className="settings-input-prefix">
                  <span className="settings-prefix">$</span>
                  <input type="number" className="settings-input" value={settings.avg_lead_value ?? 0} onChange={e => update("avg_lead_value", parseInt(e.target.value) || 0)} />
                </div>
              </div>
            </div>
            <div className="settings-field">
              <label className="settings-label">Business Hours</label>
              <input aria-label="Business Hours" type="text" className="settings-input" value={settings.business_hours ?? ""} onChange={e => update("business_hours", e.target.value)} placeholder="Mon-Fri 9am-5pm, Sat 10am-2pm" />
              <span className="settings-hint">Used by AI Voice Callback to know when to call leads</span>
            </div>
          </div>
        </div>
        <div className="settings-section">
          <div className="settings-section-header">
            <div className="settings-section-icon">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#ff6b35" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="13.5" cy="6.5" r="2.5"/><circle cx="19" cy="17" r="2"/><circle cx="6" cy="12" r="2.5"/><path d="M12 22s8-4 8-12c0-3.31-2.69-6-6-6"/></svg>
            </div>
            <div>
              <h2 className="settings-section-title">Branding</h2>
              <p className="settings-section-desc">Customize how ReCapture represents your business</p>
            </div>
          </div>
          <div className="settings-fields">
            <div className="settings-field">
              <label className="settings-label">Company Tagline</label>
              <input aria-label="Company Tagline" type="text" className="settings-input" value={settings.company_tagline ?? ""} onChange={e => update("company_tagline", e.target.value)} placeholder="Your trusted partner in dental care" />
              <span className="settings-hint">Used in recovery email footers and AI voice introductions</span>
            </div>
            <div className="settings-field">
              <label className="settings-label">Brand Color</label>
              <ColorPicker value={settings.brand_color ?? "#ff6b35"} onChange={v => update("brand_color", v)} />
              <span className="settings-hint">Applied to recovery email buttons and accents</span>
            </div>
          </div>
        </div>
        </>}
        {panel==="Recovery"&&<>
        <div className="settings-section">
          <div className="settings-section-header">
            <div className="settings-section-icon">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#ff6b35" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>
            </div>
            <div>
              <h2 className="settings-section-title">Recovery Emails</h2>
              <p className="settings-section-desc">Automatically email leads who abandon your forms</p>
            </div>
            <Toggle label="Recovery emails" on={settings.auto_email_enabled} onChange={v => update("auto_email_enabled", v)} />
          </div>
          <Drop>{settings.auto_email_enabled && (
            <div className="settings-fields">
              <div className="settings-row">
                <div className="settings-field">
                  <label className="settings-label">Sender Name</label>
                  <input aria-label="Sender Name" type="text" className="settings-input" value={settings.sender_name ?? ""} onChange={e => update("sender_name", e.target.value)} placeholder="Your Business Name" />
                  <span className="settings-hint">Shows as the &ldquo;from&rdquo; name in the recovery email</span>
                </div>
                <div className="settings-field">
                  <label className="settings-label">Email Subject Prefix</label>
                  <input aria-label="Email Subject Prefix" type="text" className="settings-input" value={settings.email_header ?? ""} onChange={e => update("email_header", e.target.value)} placeholder="Lead Recovery" />
                </div>
              </div>
              <div className="settings-row">
                <div className="settings-field">
                  <label className="settings-label">From Email</label>
                  <input aria-label="From Email" type="email" className="settings-input" value={settings.from_email ?? ""} onChange={e => update("from_email", e.target.value)} placeholder="hello@yourbusiness.com" />
                  <span className="settings-hint">Custom sender email (requires domain verification)</span>
                </div>
                <div className="settings-field">
                  <label className="settings-label">Reply-To Email</label>
                  <input aria-label="Reply-To Email" type="email" className="settings-input" value={settings.reply_to_email ?? ""} onChange={e => update("reply_to_email", e.target.value)} placeholder="hello@yourbusiness.com" />
                  <span className="settings-hint">Where replies to recovery emails are sent</span>
                </div>
              </div>
              <div className="settings-field">
                <label className="settings-label">Send Delay</label>
                <select aria-label="Send Delay" className="settings-select" value={settings.email_delay_minutes} onChange={e => update("email_delay_minutes", parseInt(e.target.value))}>
                  {DELAY_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
                <span className="settings-hint">How long after abandonment to send the recovery email</span>
              </div>
              <div className="settings-field">
                <label className="settings-label">Custom Recovery Message</label>
                <textarea aria-label="Custom Recovery Message" className="settings-textarea" value={settings.message_template ?? ""} onChange={e => update("message_template", e.target.value)} placeholder="Hi {name}, we noticed you were looking at our services..." rows={3} />
                <span className="settings-hint">Use &#123;name&#125; to insert the lead&apos;s name. Leave blank for default template.</span>
              </div>
              <div className="settings-field">
                <label className="settings-label">Email Footer</label>
                <input aria-label="Email Footer" type="text" className="settings-input" value={settings.email_footer ?? ""} onChange={e => update("email_footer", e.target.value)} placeholder="123 Main St, Dallas TX | (214) 555-1234" />
                <span className="settings-hint">Custom footer text at the bottom of recovery emails</span>
              </div>
            </div>
          )}</Drop>
        </div>
        <div className="settings-section">
          <div className="settings-section-header">
            <div className="settings-section-icon">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#ff6b35" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z"/></svg>
            </div>
            <div>
              <h2 className="settings-section-title">AI Voice Callback</h2>
              <p className="settings-section-desc">Our AI calls abandoned leads back within 60 seconds on behalf of your business</p>
            </div>
            <Toggle label="AI voice callback" on={settings.ai_callback_enabled} onChange={v => handleVoiceCallbackToggle(v)} disabled={!isPro} />
          </div>
          <Drop>{settings.ai_callback_enabled && (
            <div className="settings-fields">
              <div className="settings-field">
                <label className="settings-label">Agent Name</label>
                <input aria-label="Agent Name" type="text" className="settings-input" value={settings.ai_agent_name ?? "Sarah"} onChange={e => update("ai_agent_name", e.target.value)} placeholder="Sarah" />
                <span className="settings-hint">The name the AI introduces herself as: &ldquo;Hi, this is {settings.ai_agent_name || "Sarah"} from {settings.company_name || "your business"}&rdquo;</span>
              </div>
              <div className="settings-field">
                <label className="settings-label">Your Services</label>
                <textarea aria-label="Your Services" className="settings-textarea" value={settings.ai_services_list ?? ""} onChange={e => update("ai_services_list", e.target.value)} placeholder="Botox, dermal fillers, laser hair removal, CoolSculpting, chemical peels, HydraFacials..." rows={3} />
                <span className="settings-hint">List your services so the AI can answer questions about what you offer</span>
              </div>
              <div className="settings-row">
                <div className="settings-field">
                  <label className="settings-label">Call Hours Start</label>
                  <select aria-label="Call Hours Start" className="settings-select" value={settings.ai_call_hours_start ?? "09:00"} onChange={e => update("ai_call_hours_start", e.target.value)}>
                    {HOUR_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                  </select>
                </div>
                <div className="settings-field">
                  <label className="settings-label">Call Hours End</label>
                  <select aria-label="Call Hours End" className="settings-select" value={settings.ai_call_hours_end ?? "18:00"} onChange={e => update("ai_call_hours_end", e.target.value)}>
                    {HOUR_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                  </select>
                </div>
              </div>
              <span className="settings-hint">AI will only call leads during these hours. Outside these hours, leads are queued for the next available window.</span>
              {!isPro && (
                <div className="settings-upgrade-hint">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#ff6b35" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2L4 6v6c0 5.25 3.5 10.15 8 11.35C16.5 22.15 20 17.25 20 12V6L12 2z"/></svg>
                  AI Voice Callback requires the <a href="/pricing">Pro plan</a>
                </div>
              )}
            </div>
          )}</Drop>
        </div>
        </>}
        {panel==="Alerts"&&<>
        <div className="settings-section">
          <div className="settings-section-header">
            <div className="settings-section-icon">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#ff6b35" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>
            </div>
            <div>
              <h2 className="settings-section-title">Lead Preferences</h2>
              <p className="settings-section-desc">Control which leads trigger alerts and how they are managed</p>
            </div>
          </div>
          <div className="settings-fields">
            <div className="settings-field">
              <label className="settings-label">Minimum Lead Score for Alerts</label>
              <select aria-label="Minimum Lead Score for Alerts" className="settings-select" value={settings.min_lead_score} onChange={e => update("min_lead_score", parseInt(e.target.value))}>
                {SCORE_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
              <span className="settings-hint">Only trigger SMS, Slack, and AI callbacks for leads above this score</span>
            </div>
            <div className="settings-field">
              <label className="settings-label">Lead Notification Email</label>
              <input aria-label="Lead Notification Email" type="email" className="settings-input" value={settings.lead_notification_email ?? ""} onChange={e => update("lead_notification_email", e.target.value)} placeholder="manager@yourbusiness.com" />
              <span className="settings-hint">Daily lead summary sent to this address (separate from instant alerts)</span>
            </div>
          </div>
        </div>
        <div className="settings-section">
          <div className="settings-section-header">
            <div className="settings-section-icon">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#ff6b35" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>
            </div>
            <div>
              <h2 className="settings-section-title">Alerts & Notifications</h2>
              <p className="settings-section-desc">Get notified instantly when a lead abandons your form</p>
            </div>
          </div>
          <div className="settings-fields">
            {/* Email Alerts */}
            <div className="settings-toggle-row">
              <div className="settings-toggle-info">
                <div className="settings-toggle-label">Email Lead Alerts</div>
                <div className="settings-toggle-desc">Receive an email notification for every captured lead</div>
              </div>
              <Toggle label="Email alerts" on={settings.email_alert_enabled} onChange={v => update("email_alert_enabled", v)} />
            </div>
            <Drop>{settings.email_alert_enabled && (
              <div className="settings-field settings-indent">
                <label className="settings-label">Notification Email</label>
                <input aria-label="Notification Email" type="email" className="settings-input" value={settings.email_alert_address ?? ""} onChange={e => update("email_alert_address", e.target.value)} placeholder="alerts@yourbusiness.com" />
                <span className="settings-hint">Where lead alert emails are delivered</span>
              </div>
            )}</Drop>

            {/* Finish Anywhere */}
            <div className="settings-toggle-row">
              <div className="settings-toggle-info">
                <div className="settings-toggle-label">
                  Finish Anywhere
                  <span className="settings-badge-pro">Pro</span>
                </div>
                <div className="settings-toggle-desc">
                  When somebody gives a phone number but not an email, we text them and
                  they reply with it. No link, no going back to your site.
                </div>
              </div>
              <Toggle label="Finish Anywhere"
                on={settings.finish_anywhere_enabled}
                onChange={v => update("finish_anywhere_enabled", v)}
                disabled={!isPro || !settings.finish_consent_confirmed}
              />
            </div>

            <div className="settings-toggle-row settings-indent">
              <div className="settings-toggle-info">
                <div className="settings-toggle-label">Consent line is on my form</div>
                <div className="settings-toggle-desc">
                  Required before Finish Anywhere can be switched on. Add a line near your
                  phone field reading: &ldquo;We may text you about this enquiry. Reply STOP
                  to opt out.&rdquo; Without it we would be texting somebody who never
                  agreed to hear from you, which is not something we will do.
                </div>
              </div>
              <Toggle label="SMS consent line"
                on={settings.finish_consent_confirmed}
                onChange={v => {
                  update("finish_consent_confirmed", v)
                  if (!v) update("finish_anywhere_enabled", false)
                }}
                disabled={!isPro}
              />
            </div>

            {/* Predict and Intercept */}
            <div className="settings-toggle-row">
              <div className="settings-toggle-info">
                <div className="settings-toggle-label">
                  Predict and Intercept
                  <span className="settings-badge-pro">Pro</span>
                </div>
                <div className="settings-toggle-desc">When a visitor looks about to give up on your form, show a small card offering to take their phone number instead. It appears on your site, so review it before switching on.</div>
              </div>
              <Toggle label="Predict and intercept" on={!!settings.predict_enabled} onChange={v => update("predict_enabled", v)} disabled={!isPro} />
            </div>

            {/* SMS */}
            <div className="settings-toggle-row">
              <div className="settings-toggle-info">
                <div className="settings-toggle-label">
                  SMS Alerts
                  <span className="settings-badge-pro">Pro</span>
                </div>
                <div className="settings-toggle-desc">Get a text message within 60 seconds of form abandonment</div>
              </div>
              <Toggle label="SMS alerts" on={settings.sms_enabled} onChange={v => update("sms_enabled", v)} disabled={!isPro} />
            </div>
            <Drop>{settings.sms_enabled && (
              <div className="settings-field settings-indent">
                <label className="settings-label">Phone Number</label>
                <input aria-label="Phone Number" type="tel" className="settings-input" value={settings.sms_phone ?? ""} onChange={e => update("sms_phone", e.target.value)} placeholder="(214) 555-1234" />
                <p style={{ fontSize: "0.75rem", color: "#9c9ca4", lineHeight: 1.55, marginTop: "0.45rem" }}>
                  Lead alerts and uncontacted-lead escalations are sent to this number. Message and data rates may apply. Reply STOP at any time to stop receiving them.
                </p>
              </div>
            )}</Drop>

            {/* SMS Alert Template Customization */}
            <div className="settings-toggle-row">
              <div className="settings-toggle-info">
                <div className="settings-toggle-label">
                  Customize Alert Messages
                  <span className="settings-badge-pro">Pro</span>
                </div>
                <div className="settings-toggle-desc">Personalize the SMS messages you receive when leads abandon your forms</div>
              </div>
              <a
                href="/settings/sms-templates"
                style={{
                  fontSize: "0.85rem",
                  color: isPro ? "#ff6b35" : "#85858d",
                  textDecoration: "none",
                  fontWeight: 500,
                  padding: "0.5rem 0.85rem",
                  border: "1px solid " + (isPro ? "rgba(255,107,53,0.3)" : "#1f1f1f"),
                  borderRadius: "5px",
                  pointerEvents: isPro ? "auto" : "none",
                  opacity: isPro ? 1 : 0.5,
                }}
              >
                {isPro ? "Edit Templates" : "Upgrade to Pro"}
              </a>
            </div>

            {/* Slack */}
            <div id="slack" tabIndex={-1} className="settings-toggle-row">
              <div className="settings-toggle-info">
                <div className="settings-toggle-label">
                  Slack Alerts
                  <span className="settings-badge-pro">Pro</span>
                </div>
                <div className="settings-toggle-desc">Post lead details to your Slack channel instantly</div>
              </div>
              <Toggle label="Slack alerts" on={settings.slack_webhook_url != null} onChange={v => { update("slack_webhook_url", v ? "" : null) }} disabled={!isPro} />
            </div>
            <Drop>{settings.slack_webhook_url != null && (
              <div className="settings-field settings-indent">
                <label className="settings-label">Slack Webhook URL</label>
                <input aria-label="Slack Webhook URL" type="password" autoComplete="off" className="settings-input" value={settings.slack_webhook_url ?? ""} onChange={e => update("slack_webhook_url", e.target.value)} placeholder="https://hooks.slack.com/services/..." />
              </div>
            )}</Drop>

            {/* Teams */}
            <div id="teams" tabIndex={-1} className="settings-toggle-row">
              <div className="settings-toggle-info">
                <div className="settings-toggle-label">Microsoft Teams Alerts</div>
                <div className="settings-toggle-desc">Post lead details to your Teams channel instantly</div>
              </div>
              <Toggle label="Teams alerts" on={settings.teams_webhook_url != null} onChange={v => { if (!v) update("teams_webhook_url", null); else update("teams_webhook_url", "") }} disabled={!isPro} />
            </div>
            <Drop>{settings.teams_webhook_url != null && (
              <div className="settings-field settings-indent">
                <label className="settings-label">Teams Incoming Webhook URL</label>
                <input aria-label="Teams Incoming Webhook URL" type="password" autoComplete="off" className="settings-input" value={settings.teams_webhook_url ?? ""} onChange={e => update("teams_webhook_url", e.target.value)} placeholder="https://outlook.office.com/webhook/..." />
                <div style={{ fontSize: '0.8125rem', color: '#888', marginTop: '0.5rem' }}>
                  In Teams, go to your channel → ... → Connectors → Incoming Webhook → Configure → copy the URL.
                </div>
              </div>
            )}</Drop>

            {/* GoHighLevel */}
            <div id="ghl" tabIndex={-1} className="settings-toggle-row">
              <div className="settings-toggle-info">
                <div className="settings-toggle-label">GoHighLevel Sync</div>
                <div className="settings-toggle-desc">Push abandoned leads directly into your GHL workflow</div>
              </div>
              <Toggle label="GoHighLevel" on={settings.ghl_webhook_url != null} onChange={v => { if (!v) update("ghl_webhook_url", null); else update("ghl_webhook_url", "") }} disabled={!isPro} />
            </div>
            <Drop>{settings.ghl_webhook_url != null && (
              <div className="settings-field settings-indent">
                <label className="settings-label">GHL Inbound Webhook URL</label>
                <input aria-label="GHL Inbound Webhook URL" type="password" autoComplete="off" className="settings-input" value={settings.ghl_webhook_url ?? ""} onChange={e => update("ghl_webhook_url", e.target.value)} placeholder="https://services.leadconnectorhq.com/hooks/..." />
                <div style={{ fontSize: '0.8125rem', color: '#888', marginTop: '0.5rem' }}>
                  In GHL, create a workflow → trigger: &ldquo;Inbound Webhook&rdquo; → copy the URL. Lead data fires the workflow with name, email, phone, score, and value fields.
                </div>
              </div>
            )}</Drop>

            {/* Quiet Hours */}
            <div className="settings-toggle-row" style={{ borderBottom: "none" }}>
              <div className="settings-toggle-info">
                <div className="settings-toggle-label">Quiet Hours</div>
                <div className="settings-toggle-desc">Pause SMS and AI callbacks during off-hours (emails still send)</div>
              </div>
              <Toggle label="Quiet hours" on={!!settings.quiet_hours_start} onChange={v => { if (v) { update("quiet_hours_start", "21:00"); update("quiet_hours_end", "08:00") } else { update("quiet_hours_start", null); update("quiet_hours_end", null) } }} />
            </div>
            <Drop>{!!settings.quiet_hours_start && (
              <div className="settings-row settings-indent">
                <div className="settings-field">
                  <label className="settings-label">Quiet From</label>
                  <select aria-label="Quiet From" className="settings-select" value={settings.quiet_hours_start ?? "21:00"} onChange={e => update("quiet_hours_start", e.target.value)}>
                    {HOUR_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                  </select>
                </div>
                <div className="settings-field">
                  <label className="settings-label">Quiet Until</label>
                  <select aria-label="Quiet Until" className="settings-select" value={settings.quiet_hours_end ?? "08:00"} onChange={e => update("quiet_hours_end", e.target.value)}>
                    {HOUR_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                  </select>
                </div>
              </div>
            )}</Drop>

            {!isPro && (
              <div className="settings-upgrade-hint">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#ff6b35" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2L4 6v6c0 5.25 3.5 10.15 8 11.35C16.5 22.15 20 17.25 20 12V6L12 2z"/></svg>
                SMS, Slack, and AI Voice Callback require the <a href="/pricing">Pro plan</a>
              </div>
            )}
          </div>
        </div>
        </>}
        {panel==="Ads"&&<>
        <div className="settings-section">
          <div className="settings-section-header">
            <div className="settings-section-icon">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#ff6b35" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 3v18h18"/><path d="M7 12l4-4 4 4 5-5"/></svg>
            </div>
            <div>
              <h2 className="settings-section-title">Ad Platform Integrations</h2>
              <p className="settings-section-desc">Send server-side conversion events to Meta and Google when leads are captured</p>
            </div>
          </div>
          <div className="settings-fields">

            {/* Meta CAPI */}
            <div id="meta" tabIndex={-1} className="settings-toggle-row">
              <div className="settings-toggle-info">
                <div className="settings-toggle-label">Meta Conversions API</div>
                <div className="settings-toggle-desc">Fire server-side Lead events to your Meta Pixel for accurate ad attribution</div>
              </div>
              <Toggle label="Meta" on={settings.meta_capi_enabled} onChange={v => update("meta_capi_enabled", v)} />
            </div>
            <Drop>{settings.meta_capi_enabled && (
              <div className="settings-indent">
                <div className="settings-field">
                  <label className="settings-label">Pixel ID</label>
                  <input aria-label="Pixel ID" type="text" className="settings-input" value={settings.meta_pixel_id ?? ""} onChange={e => update("meta_pixel_id", e.target.value)} placeholder="1234567890123456" />
                  <span className="settings-hint">Find in Meta Events Manager → Data Sources → your Pixel</span>
                </div>
                <div className="settings-field">
                  <label className="settings-label">Access Token</label>
                  <input aria-label="Access Token" type="password" className="settings-input" value={settings.meta_access_token ?? ""} onChange={e => update("meta_access_token", e.target.value)} placeholder="EAAxxxxxxxxxxxxxxxxxxxxxx" />
                  <span className="settings-hint">Generate in Events Manager → Settings → Conversions API → Generate Access Token</span>
                </div>
                <div className="settings-field">
                  <label className="settings-label">Test Event Code <span style={{ color: "#91919a", fontWeight: 400 }}>(optional)</span></label>
                  <input type="text" className="settings-input" value={settings.meta_test_event_code ?? ""} onChange={e => update("meta_test_event_code", e.target.value)} placeholder="TEST12345" />
                  <span className="settings-hint">Use only while testing, leave blank in production</span>
                </div>
                <div className="settings-field">
                  <label className="settings-label">Ad Account ID <span style={{ color: "#91919a", fontWeight: 400 }}>(optional)</span></label>
                  <input type="text" className="settings-input" value={settings.meta_ad_account_id ?? ""} onChange={e => update("meta_ad_account_id", e.target.value)} placeholder="act_1234567890" />
                  <span className="settings-hint">Enables suppression: when a recovered lead converts, we add them to an exclusion audience so you stop paying to advertise to someone who already bought. Requires a token with ads_management access.</span>
                </div>
              </div>
            )}</Drop>

            {/* Google Ads */}
            <div id="google" tabIndex={-1} className="settings-toggle-row" style={{ borderBottom: "none" }}>
              <div className="settings-toggle-info">
                <div className="settings-toggle-label">Google Ads Conversions</div>
                <div className="settings-toggle-desc">Send conversion events to Google Ads for offline conversion tracking</div>
              </div>
              <Toggle label="Google Ads" on={settings.google_ads_enabled} onChange={v => update("google_ads_enabled", v)} />
            </div>
            <Drop>{settings.google_ads_enabled && (
              <div className="settings-indent">
                <div className="settings-field">
                  <label className="settings-label">Customer ID</label>
                  <input aria-label="Customer ID" type="text" className="settings-input" value={settings.google_ads_customer_id ?? ""} onChange={e => update("google_ads_customer_id", e.target.value)} placeholder="1234567890" />
                  <span className="settings-hint">Your 10-digit Google Ads account ID, no dashes (top-right of Google Ads)</span>
                </div>
                <div className="settings-field">
                  <label className="settings-label">Conversion ID</label>
                  <input aria-label="Conversion ID" type="text" className="settings-input" value={settings.google_ads_conversion_id ?? ""} onChange={e => update("google_ads_conversion_id", e.target.value)} placeholder="AW-12345678" />
                  <span className="settings-hint">Format: AW-XXXXXXXXX (from Google Ads → Tools → Conversions)</span>
                </div>
                <div className="settings-field">
                  <label className="settings-label">Conversion Label</label>
                  <input aria-label="Conversion Label" type="text" className="settings-input" value={settings.google_ads_conversion_label ?? ""} onChange={e => update("google_ads_conversion_label", e.target.value)} placeholder="abc-DEFGhij_kLmN" />
                  <span className="settings-hint">From the same conversion action page in Google Ads</span>
                </div>
                <div className="settings-field">
                  <label className="settings-label">Authorization</label>
                  {settings.google_ads_oauth_connected ? (
                    <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", padding: "0.75rem 1rem", background: "rgba(34, 197, 94, 0.08)", border: "1px solid rgba(34, 197, 94, 0.2)", borderRadius: "0.375rem" }}>
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#22c55e" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
                      <span style={{ color: "#22c55e", fontSize: "0.875rem", fontWeight: 500 }}>Connected to Google Ads</span>
                      <a href="/api/auth/google-ads/start" style={{ marginLeft: "auto", color: "#888", fontSize: "0.8125rem", textDecoration: "underline" }}>Reconnect</a>
                    </div>
                  ) : (
                    <a href="/api/auth/google-ads/start" className="settings-button-primary" style={{ display: "inline-flex", alignItems: "center", gap: "0.5rem", padding: "0.625rem 1rem", background: "#ff6b35", color: "#fff", textDecoration: "none", borderRadius: "0.375rem", fontSize: "0.875rem", fontWeight: 500, width: "fit-content" }}>
                      Connect with Google
                    </a>
                  )}
                  <span className="settings-hint">Authorize ReCapture to send conversion events on your behalf (one-time)</span>
                </div>
              </div>
            )}</Drop>

          </div>
        </div>
        </>}
        {panel==="Webhooks"&&<>
        <div id="web" tabIndex={-1} className="settings-section">
          <div className="settings-section-header">
            <div className="settings-section-icon">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#ff6b35" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>
            </div>
            <div>
              <h2 className="settings-section-title">Integrations</h2>
              <p className="settings-section-desc">Connect ReCapture to your existing tools</p>
            </div>
          </div>
          <div className="settings-fields">
            <div className="settings-field">
              <label className="settings-label">
                Outbound Webhook URL
                <span className="settings-badge-pro" style={{ marginLeft: "8px" }}>Pro</span>
              </label>
              <input
                type="url"
                className="settings-input"
                value={settings.webhook_url ?? ""}
                onChange={e => update("webhook_url", e.target.value)}
                placeholder="https://hooks.zapier.com/..."
                disabled={!isPro}
              />
              <span className="settings-hint">
                {isPro
                  ? "Sends lead data to Zapier, Make, or any endpoint in real time"
                  : "Upgrade to Pro to unlock real-time webhook delivery to Zapier, Make, or any endpoint"}
              </span>
            </div>
            <div className="settings-field">
              <label className="settings-label">API Key</label>
              <div className="settings-api-row">
                <code className="settings-api-key">{"••••••••" + settings.api_key.slice(-4)}</code>
                <CopyButton text={settings.api_key} />
              </div>
              <span className="settings-hint">Use this key in your tracking script to connect your website</span>
            </div>
          </div>
        </div>

        </>}
        {panel==="Tracking"&&<>
        <div className="settings-section">
          <div className="settings-section-header">
            <div className="settings-section-icon">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10" />
                <line x1="2" y1="12" x2="22" y2="12" />
                <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
              </svg>
            </div>
            <div>
              <h2 className="settings-section-title">Authorized Domains</h2>
              <p className="settings-section-desc">Domains where ReCapture is authorized to capture form data. Required for security.</p>
            </div>
          </div>
          <div className="settings-field">
            <label className="settings-label">Allowed domains</label>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem", marginBottom: "0.75rem", minHeight: "2.5rem", padding: "0.75rem", background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: "6px" }}>
              {(settings.allowed_domains ?? []).length === 0 && (
                <span style={{ color: "#91919a", fontSize: "0.85rem", fontStyle: "italic" }}>
                  No domains authorized. Add at least one below to enable tracking.
                </span>
              )}
              {(settings.allowed_domains ?? []).map((domain, idx) => (
                <span key={idx} style={{ display: "inline-flex", alignItems: "center", gap: "0.5rem", padding: "0.35rem 0.75rem", background: "rgba(255,107,53,0.12)", border: "1px solid rgba(255,107,53,0.3)", borderRadius: "999px", fontSize: "0.85rem", color: "#ff6b35", fontWeight: 500 }}>
                  {domain}
                  <button
                    type="button"
                    onClick={() => {
                      const next = (settings.allowed_domains ?? []).filter((_, i) => i !== idx)
                      update("allowed_domains", next)
                    }}
                    style={{ background: "none", border: "none", color: "#ff6b35", cursor: "pointer", padding: 0, display: "flex", alignItems: "center", opacity: 0.7 }}
                    aria-label={`Remove ${domain}`}
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                      <line x1="18" y1="6" x2="6" y2="18" />
                      <line x1="6" y1="6" x2="18" y2="18" />
                    </svg>
                  </button>
                </span>
              ))}
            </div>
            <div style={{ display: "flex", gap: "0.5rem" }}>
              <input
                type="text"
                className="settings-input"
                placeholder="example.com"
                style={{ flex: 1 }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault()
                    const input = e.currentTarget
                    const raw = input.value.trim()
                    if (!raw) return
                    const cleaned = raw
                      .toLowerCase()
                      .replace(/^https?:\/\//, "")
                      .replace(/\/.*$/, "")
                      .replace(/^www\./, "")
                    if (!cleaned) return
                    const current = settings.allowed_domains ?? []
                    if (current.includes(cleaned)) {
                      input.value = ""
                      return
                    }
                    update("allowed_domains", [...current, cleaned])
                    input.value = ""
                  }
                }}
              />
              <button
                type="button"
                className="settings-btn"
                onClick={(e) => {
                  const input = (e.currentTarget.previousElementSibling as HTMLInputElement)
                  if (!input) return
                  const raw = input.value.trim()
                  if (!raw) return
                  const cleaned = raw
                    .toLowerCase()
                    .replace(/^https?:\/\//, "")
                    .replace(/\/.*$/, "")
                    .replace(/^www\./, "")
                  if (!cleaned) return
                  const current = settings.allowed_domains ?? []
                  if (current.includes(cleaned)) {
                    input.value = ""
                    return
                  }
                  update("allowed_domains", [...current, cleaned])
                  input.value = ""
                }}
                style={{ background: "#ff6b35", color: "#0a0a0a", border: "none", padding: "0 1.25rem", borderRadius: "6px", fontWeight: 600, cursor: "pointer", fontSize: "0.9rem" }}
              >
                Add
              </button>
            </div>
            <span className="settings-hint">
              Press Enter or click Add. Subdomains are matched automatically (e.g., adding <code style={{ color: "#ff6b35" }}>example.com</code> covers <code style={{ color: "#ff6b35" }}>www.example.com</code> and <code style={{ color: "#ff6b35" }}>app.example.com</code>).
              {(settings.allowed_domains ?? []).length === 0 && (
                <span style={{ color: "#ff6b35", display: "block", marginTop: "0.35rem", fontWeight: 600 }}>
                  ⚠ Tracker will reject all requests until at least one domain is added.
                </span>
              )}
            </span>
          </div>
        </div>
        <div className="settings-section">
          <div className="settings-section-header">
            <div className="settings-section-icon">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#ff6b35" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>
            </div>
            <div>
              <h2 className="settings-section-title">Tracking Script</h2>
              <p className="settings-section-desc">Add this to your website to start capturing abandoned leads</p>
            </div>
          </div>
          <div className="settings-fields">
            <div className="settings-code-block">
              <div className="settings-code-header">
                <span>HTML</span>
                <CopyButton text={'<script src="https://www.userecapture.com/track.js?key=' + settings.api_key + '"></script>'} />
              </div>
              <pre className="settings-code">{'<script\n  src="https://www.userecapture.com/track.js?key=' + settings.api_key + '"\n></script>'}</pre>
            </div>
            <span className="settings-hint">Paste this before the closing &lt;/body&gt; tag on every page with a form</span>
          </div>
        </div>
        </>}
        {panel==="Plan"&&<>
        {settings.plan !== "admin" && (
        <div className="settings-section">
          <div className="settings-section-header">
            <div className="settings-section-icon">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#ff6b35" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="1" y="4" width="22" height="16" rx="2" ry="2"/><line x1="1" y1="10" x2="23" y2="10"/></svg>
            </div>
            <div>
              <h2 className="settings-section-title">Plan & Billing</h2>
              <p className="settings-section-desc">Manage your subscription and billing details</p>
            </div>
          </div>
          <div className="settings-fields">
            <div className="settings-plan-card">
              <div className="settings-plan-info">
                <div className="settings-plan-name">{(settings.plan ?? "essentials").charAt(0).toUpperCase() + (settings.plan ?? "essentials").slice(1)}</div>
                <div className="settings-plan-price">
                  {settings.plan === "enterprise" ? "Custom pricing" : "$397/mo"}
                </div>
                {settings.trial_ends_at && (
                  <div className="settings-plan-trial">
                    Trial ends {new Date(settings.trial_ends_at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                  </div>
                )}
              </div>
              {settings.plan !== "pro" && settings.plan !== "enterprise" && (
                <a href="/pricing" className="settings-upgrade-btn">Upgrade to Pro</a>
              )}
            </div>
          </div>
        </div>
        )}
        </>}
        </div></div>
        <div className="cfgSave">
          <span role="status">{message}</span>
          {changed&&<button type="button" disabled={saving} onClick={()=>{setSettings(original);notify("");setSaved(false)}}>Discard</button>}
          <button type="button" className="settings-save-btn" disabled={saving||!changed} onClick={handleSave}>Save changes</button>
        </div>
      </div>
      <Footer />

      {showVoiceDisclaimer && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.85)",
            zIndex: 1000,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "1rem",
          }}
          onClick={cancelVoiceDisclaimer}
        >
          <div
            style={{
              background: "#0f0f0f",
              border: "1px solid #1f1f1f",
              borderRadius: "12px",
              maxWidth: "540px",
              width: "100%",
              padding: "2rem",
              boxShadow: "0 24px 60px rgba(0,0,0,0.6)",
            }}
            onClick={e => e.stopPropagation()}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", marginBottom: "1.25rem" }}>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#ff6b35" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 2L4 6v6c0 5.25 3.5 10.15 8 11.35C16.5 22.15 20 17.25 20 12V6L12 2z"/>
              </svg>
              <h2 style={{ margin: 0, fontSize: "1.15rem", color: "#fff", fontWeight: 700 }}>
                Enable AI Voice Callback
              </h2>
            </div>

            <p style={{ color: "#aaa", fontSize: "0.9rem", lineHeight: 1.65, marginTop: 0, marginBottom: "1rem" }}>
              AI Voice Callback places automated phone calls to visitors who abandon your forms.
              Federal and state laws (including TCPA, FCC rules, and Texas SB 140) require that you
              obtain proper consent before placing automated calls.
            </p>

            <p style={{ color: "#aaa", fontSize: "0.9rem", lineHeight: 1.65, marginBottom: "1.25rem" }}>
              By enabling AI Voice Callback, you confirm that:
            </p>

            <ul style={{ color: "#aaa", fontSize: "0.875rem", lineHeight: 1.7, paddingLeft: "1.25rem", marginBottom: "1.5rem" }}>
              <li>Your contact form includes consent language authorizing automated calls.</li>
              <li>Your privacy policy discloses use of AI voice technology.</li>
              <li>You comply with TCPA, applicable state laws (including Texas SB 140), and the National Do Not Call Registry.</li>
              <li>You accept responsibility for visitor consent compliance.</li>
            </ul>

            <label
              style={{
                display: "flex",
                alignItems: "flex-start",
                gap: "0.65rem",
                cursor: "pointer",
                marginBottom: "1.5rem",
                padding: "0.85rem",
                background: "#161616",
                border: "1px solid #242424",
                borderRadius: "8px",
              }}
            >
              <input
                type="checkbox"
                checked={voiceDisclaimerChecked}
                onChange={e => setVoiceDisclaimerChecked(e.target.checked)}
                style={{ marginTop: "0.2rem", accentColor: "#ff6b35", cursor: "pointer" }}
              />
              <span style={{ color: "#ddd", fontSize: "0.85rem", lineHeight: 1.55 }}>
                I confirm my forms include consent language and I accept responsibility for visitor consent compliance.
              </span>
            </label>

            <div style={{ display: "flex", gap: "0.75rem", justifyContent: "flex-end" }}>
              <button
                onClick={cancelVoiceDisclaimer}
                style={{
                  background: "transparent",
                  color: "#999",
                  border: "1px solid #2a2a2a",
                  padding: "0.625rem 1.25rem",
                  borderRadius: "6px",
                  fontSize: "0.875rem",
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                Cancel
              </button>
              <button
                onClick={acceptVoiceDisclaimer}
                disabled={!voiceDisclaimerChecked}
                style={{
                  background: voiceDisclaimerChecked ? "#ff6b35" : "#3a2a25",
                  color: voiceDisclaimerChecked ? "#0a0a0a" : "#85858d",
                  border: "none",
                  padding: "0.625rem 1.25rem",
                  borderRadius: "6px",
                  fontSize: "0.875rem",
                  fontWeight: 700,
                  cursor: voiceDisclaimerChecked ? "pointer" : "not-allowed",
                }}
              >
                Enable AI Voice Callback
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  )
}
const configStyles=`.cfg.settings-container{max-width:1120px;margin:24px auto 0;padding-bottom:50px;font-family:var(--font-geist-sans,Geist),sans-serif;--c:var(--db-brand-ink,#ff8756);--line:var(--border,#353537);--muted:var(--text-secondary,#b7b7be);color:var(--text-primary,#fafafa)}
.cfg *{box-sizing:border-box}
.cfg :is(button,select){cursor:pointer;font-family:inherit}
.cfg button:disabled{opacity:.52;cursor:default}
.cfg :is(button,input,select,a):focus-visible{outline:2px solid var(--c);outline-offset:3px}
.cfgHead,.cfgHero,.cfgSave{display:flex;gap:20px;align-items:center;justify-content:space-between}
.cfgHead{margin:30px 0}
.cfgHead small,.cfgHero small{color:var(--c);text-transform:uppercase;letter-spacing:.15em;font-size:11px;font-weight:650}
.cfgHead h1,.cfgHero h2{font-size:clamp(28px,4vw,40px);letter-spacing:-.05em;line-height:1.1;margin:8px 0 0;overflow-wrap:anywhere}
.cfgHead span,.cfgNote,.cfgHero p{font-size:14px;color:var(--muted);line-height:1.55;overflow-wrap:anywhere}
.cfgLayout{display:grid;grid-template-columns:205px minmax(0,1fr);gap:30px;align-items:start}
.cfgLayout nav{display:grid;position:sticky;top:90px;gap:3px;z-index:3}
.cfgLayout nav button,.cfgLayout nav select,.cfgGrid button,.cfgSave button:not(.settings-save-btn){display:flex;gap:15px;align-items:center;border:1px solid transparent;background:none;text-align:left;border-radius:10px;color:var(--muted);padding:14px;font-size:14px;font-weight:550;min-height:44px}
.cfgLayout nav small{font-size:11px;font-variant-numeric:tabular-nums;opacity:.75}
.cfgLayout nav button[aria-pressed=true]{background:linear-gradient(110deg,rgba(255,115,56,.17),rgba(255,115,56,.04));border-color:rgba(255,115,56,.3);color:var(--c)}
.cfgLayout nav select{display:none}
#rcConfig,.cfg [tabindex]{scroll-margin-top:110px;outline:none}
.cfgHero,.cfg .settings-section,.cfgGrid button,.cfgLayout nav select,.cfgSave{background:var(--bg-card,#151517);border:1px solid var(--line);border-radius:16px}
.cfgHero{position:relative;isolation:isolate;overflow:hidden;padding:30px}
.cfgHero:before{content:"";position:absolute;inset:0;background:radial-gradient(ellipse at right top,rgba(255,113,43,.19),transparent 72%);z-index:-1}
.cfgHero h2{font-size:30px}
.cfgHero p{max-width:390px;margin:12px 0 0}
.cfgStat{min-width:175px;color:var(--muted);font-size:13px}
.cfgStat strong{display:block;line-height:1;font-size:44px;letter-spacing:-.06em;color:var(--text-primary);margin-bottom:6px}
.cfgStat span{font-size:20px;letter-spacing:-.02em;color:var(--muted)}
.cfgStat div{display:flex;gap:4px;margin-top:16px}
.cfgStat i{flex:1;height:6px;border-radius:2px;background:var(--line)}
.cfgStat i[data-state="Configured"]{background:var(--c)}
.cfgStat i[data-state="Needs setup"]{background:repeating-linear-gradient(115deg,#edb760 0 2px,transparent 2px 4px)}
.cfgGrid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(310px,100%),1fr));gap:12px;margin:14px 0 22px}
.cfgGrid button{min-height:100px;padding:18px;transition:border-color .18s}
.cfgGrid button:hover,.cfgLayout nav button:hover{border-color:var(--c)}
.cfgGrid svg,.cfgGrid em[data-state="Configured"]{color:var(--c)}
.cfgGrid span{flex:1;font-size:12px;font-weight:400;line-height:1.5}
.cfgGrid b{display:block;font-size:16px;color:var(--text-primary);font-weight:640;letter-spacing:-.03em}
.cfgGrid em{font-size:12px;font-style:normal}
.cfgGrid em[data-state="Needs setup"]{color:#eeb966}
.cfgNote button{background:none;border:none;color:var(--c);padding:0;font:inherit;text-decoration:underline;text-underline-offset:4px}
.cfgSave{position:sticky;bottom:10px;gap:8px;padding:10px 14px;z-index:5;margin:24px 0;box-shadow:0 10px 35px #0003}
.cfgSave span{flex:1;font-size:13px;color:var(--muted)}
.cfg .settings-save-btn{min-height:44px;border-radius:9px}
.cfg .settings-section{margin:0 0 15px}
.cfg :is(.settings-toggle-info,.settings-field,.settings-fields,.settings-section-header>div){min-width:0;overflow-wrap:anywhere}
.cfg .settings-toggle{flex-shrink:0}
.cfg .settings-code{white-space:pre-wrap;overflow-wrap:anywhere}
@media(max-width:760px){
.cfgLayout{grid-template-columns:minmax(0,1fr);gap:12px}
.cfgLayout nav{top:6px}
.cfgLayout nav button{display:none}
.cfgLayout nav select{display:block;width:100%;font-size:16px;padding:12px}
.cfgHead,.cfgHero{flex-direction:column;text-align:center;gap:10px}
.cfgHead{margin:20px 0}
.cfgHero{padding:22px 15px;gap:18px}
.cfgStat{width:80%}
.cfgStat strong{display:inline;font-size:27px;margin-right:12px}
.cfgSave{padding:8px;bottom:max(6px,env(safe-area-inset-bottom));gap:2px}
.cfgSave span{font-size:12px}
.cfg .cfgSave button{padding:8px;font-size:12px;width:auto}
.cfgGrid button{padding:14px;min-height:80px;gap:10px}
.cfg .settings-section{padding:16px}
.cfg .settings-input,.cfg .settings-select{font-size:16px}
.cfgNote{text-align:center}
}`
