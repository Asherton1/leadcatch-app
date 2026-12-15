'use client'

import { useState } from 'react'
import './why-us-accordion.css'
import {
  BreakpointVisual, TimingVisual, AttributionVisual,
  IntentSignalsVisual, ReturningVisual, AuditVisual,
  LiveVisitorVisual, LeakMapVisual, FinishAnywhereVisual,
  ResponseGuardVisual, ExclusionVisual,
  SmsAlertVisual, LeadScoreVisual, RecoveryEmailVisual, VoiceBetaVisual,
} from './why-us-visuals'

interface FeatureItem {
  icon: React.ReactNode
  title: string
  badge?: string
  description: string
  visual: React.ReactNode
}

function IndexRow({
  item,
  open,
  onOpen,
}: {
  item: FeatureItem
  open: boolean
  onOpen: () => void
}) {
  return (
    <div className={'wu-card' + (open ? ' wu-open' : '')}>
      <button
        className="wu-card-trigger"
        onClick={onOpen}
        aria-expanded={open}
        type="button"
      >
        <span className="wu-card-icon">{item.icon}</span>
        <span className="wu-card-label">
          <span className="wu-card-title">{item.title}</span>
          {item.badge && <span className="wu-card-badge">{item.badge}</span>}
        </span>
        <span className="wu-card-mark" aria-hidden="true">
          <svg width="13" height="13" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round">
            <line x1="7" y1="2" x2="7" y2="12" />
            <line x1="2" y1="7" x2="12" y2="7" />
          </svg>
        </span>
      </button>

      {/* Phone only: the detail drops under the row it belongs to.
          On a desktop the same content is in the panel to the right,
          and this is display:none. */}
      <div className="wu-card-drawer" style={{ maxHeight: open ? '1600px' : '0' }}>
        <div className="wu-card-drawer-in">
          <p className="wu-card-desc">{item.description}</p>
          {item.visual}
        </div>
      </div>
    </div>
  )
}

/* ── Mock Visuals ─────────────────────────────────────────────────────────── */

/* ── Feature Data ─────────────────────────────────────────────────────────── */

const features: FeatureItem[] = [
  {
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#ff6b35" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
    ),
    title: 'Live Visitor Tracking',
    description: 'Recovery is the second half. The first is seeing who is on your site right now: what page they are on, where they came from, what device, and an intent score that climbs as they engage. When someone opens your form, you watch it happen. When they leave without submitting, you already know who they were. No other tool in this comparison shows you the visitor before they become a lead.',
    visual: <LiveVisitorVisual />,
  },
  {
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#ff6b35" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>
    ),
    title: 'Leak Map: Every Way an Inquiry Escapes',
    description: 'A form is one way somebody gives up on you. On a phone it is rarely the most common one. They tap your number at nine at night and nobody answers. They open your booking page, see a three week wait, and close it. Every one of those people wanted to talk to you, and nothing you own records a single one. Leak Map captures the lot: phone taps, email and text taps, booking pages opened and abandoned, alongside the form starts. There is no name attached to a phone tap, so these are not leads to chase. What they tell you is how many people tried to reach you and failed, and which route is costing you most. If most of your call taps land outside business hours, that is a staffing conversation rather than a marketing one.',
    visual: <LeakMapVisual />,
  },
  {
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#ff6b35" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="9"/><line x1="8" y1="12" x2="16" y2="12"/></svg>
    ),
    title: 'Finish Anywhere: They Complete It By Text',
    description: 'Every recovery tool on the market sends a link and asks the person to start again. Almost nobody does, because going back and retyping what you already typed is worse than never starting. Finish Anywhere removes the going back. Somebody abandons your form after giving a phone number, and we text them the actual question they stalled on, worded the way your form worded it. They reply in plain English from wherever they are, and the answer lands on the lead alongside everything they already entered. No link to click, no second visit, no retyping. It only runs for clients who have added a consent line to their form, because this sends a text to somebody who never pressed submit, and that is not a corner we are willing to cut.',
    visual: <FinishAnywhereVisual />,
  },
  {
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#ff6b35" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15 14"/></svg>
    ),
    title: 'Response Guard: Nobody Lets a Hot Lead Go Cold',
    description: 'Catching the inquiry is half of it. The other half is somebody actually picking up the phone, and that is where most of these die. The alert arrives, the front desk is busy, it scrolls up the channel, and a lead worth thousands sits untouched for three days. Response Guard puts a clock on every high-intent inquiry and escalates when nobody acts: five minutes, fifteen, thirty, each one louder than the last, with the value of the lead attached. The money is the part that works, because three uncontacted leads is ignorable and nineteen thousand dollars waiting is not. The clock only runs during your own opening hours, so nothing is overdue at midnight, and it stops the moment somebody marks the lead contacted.',
    visual: <ResponseGuardVisual />,
  },
  {
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#ff6b35" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="9"/><line x1="8" y1="12" x2="16" y2="12"/></svg>
    ),
    title: 'Exclusion Signals: Tell the Platforms What Not to Want',
    description: 'Every tool in this category only ever sends positive signal. You feed Meta and Google your conversions, they go and find more people like that, and nothing ever tells them what a bad lead looks like. So they keep finding those too, and you keep paying for them. ReCapture sends the other half. Bots and instant bounces are flagged automatically, and anything else your team marks as junk goes back to the platforms as a disqualified signal. Meta gets a zero-value event so value-based optimisation learns the pattern is worthless. Google gets a retraction, which removes the conversion outright so Smart Bidding stops counting it as a win. Nobody else can do this, because nobody else sees the session before it reaches a CRM.',
    visual: <ExclusionVisual />,
  },
  {
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#ff6b35" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>
    ),
    title: 'Breakpoint: Field-Level Drop-Off',
    description: 'Everyone fills in a name. Fewer give a phone number. Almost nobody reaches an open text box asking them to describe their situation. ReCapture shows you the exact field where people quit, and how many you lose at each step. Breakpoint splits it by mobile and desktop, which is usually where the answer is: a phone input that rejects a space costs you nothing on a laptop and a third of your inquiries on a phone. The steepest fall is the field costing you the most, and until you can see it, changing your form is guesswork. Podium, GoHighLevel, and CartStack tell you a form was abandoned. None of them tell you where.',
    visual: <BreakpointVisual />,
  },
  {
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#ff6b35" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>
    ),
    title: 'Inquiry Timing',
    description: 'A twenty-four hour breakdown of when inquiries actually arrive, split between business hours and after hours, with your busiest windows ranked. For most high-consideration businesses the answer is nights and weekends, from a phone, right after something happened. If your peak sits at nine in the evening, that is not a marketing insight, it is a staffing decision, and this is the chart that starts the conversation.',
    visual: <TimingVisual />,
  },
  {
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#ff6b35" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z"/>
      </svg>
    ),
    title: 'AI Voice Callback in 60 Seconds (Beta)',
    description: 'Currently in beta and not yet running on live client traffic. When someone abandons your form and leaves a phone number, ReCapture can call them back within a minute. A real phone call, with a voice that identifies itself as an AI assistant calling on behalf of the business, offers to help, and collects their booking preferences. The Lead Response Management study, run by InsideSales.com with an MIT Sloan faculty fellow in 2007, found the odds of qualifying a lead are 21 times higher at five minutes than at thirty. It measured qualifying, not closing. We will take the beta label off when it has run on live traffic, not before.',
    visual: <VoiceBetaVisual />,
  },
  {
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#ff6b35" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
      </svg>
    ),
    title: 'Instant SMS Lead Alerts',
    description: 'Your phone buzzes within 60 seconds of someone abandoning your form. Not an email you check later. A text message with their name, their email, and what they were looking for. On the one large study anyone has published, calling a lead at five minutes rather than thirty makes you 21 times likelier to qualify it. No other form abandonment tool offers real-time SMS alerts.',
    visual: <SmsAlertVisual />,
  },
  {
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#ff6b35" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/>
      </svg>
    ),
    title: 'Lead Scoring',
    description: 'Not every abandoned lead is worth the same follow-up. Someone who typed their name, email, phone number, and selected "$15,000 tummy tuck" is not the same as someone who typed one letter and bounced. ReCapture scores every lead as hot, warm, or cold based on fields completed, contact data provided, time on form, and form detail richness. Your team sees instantly who to call first.',
    visual: <LeadScoreVisual />,
  },
  {
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#ff6b35" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/>
      </svg>
    ),
    title: 'Auto-Recovery Emails',
    description: 'When someone abandons your form and they entered an email, ReCapture automatically sends a branded recovery email on your behalf. Not from us, from your business, with your name and your booking link. This closes the loop without your team lifting a finger.',
    visual: <RecoveryEmailVisual />,
  },
  {
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#ff6b35" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 3v18h18"/><path d="m19 9-5 5-4-4-3 3"/></svg>
    ),
    title: 'Channel & Campaign Attribution',
    description: 'Every report you get today counts submissions, which quietly penalises the channels producing your most considered prospects. We attribute every captured inquiry back to the channel that produced it: paid search, paid social, organic, referral, direct, broken out by campaign name across Google and Meta, submitted or not. Untagged traffic is handled rather than dropped: Local Services Ads and anything missing UTM parameters get attributed by platform, which matters when somebody else manages your tagging.',
    visual: <AttributionVisual />,
  },
  {
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#ff6b35" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 14a1 1 0 0 1-.78-1.63l9.9-10.2a.5.5 0 0 1 .86.46l-1.92 6.02A1 1 0 0 0 13 10h7a1 1 0 0 1 .78 1.63l-9.9 10.2a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14z"/></svg>
    ),
    title: 'Intent Signals to Meta & Google',
    description: 'Meta and Google only ever learn from people who press submit, so your campaigns optimise against a fraction of real demand. Every recovered inquiry goes back as a server-side conversion event: hashed, deduplicated against your existing pixel, and weighted by how much intent the person actually showed, so a third-time returner does not look like a first-time bounce. When one of those inquiries eventually closes, the real value goes back too. No other tool in this comparison feeds the ad platforms anything at all.',
    visual: <IntentSignalsVisual />,
  },
  {
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#ff6b35" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/></svg>
    ),
    title: 'Returning Visitor Detection',
    description: 'Somebody who starts your form three times across two weeks is telling you something a first-time visitor is not. Because none of those attempts ended in a submission, no CRM has any record of the pattern. We surface the repeat visits, show which device and when, weight them into the lead score, and put the people who are circling at the top of the queue.',
    visual: <ReturningVisual />,
  },
  {
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#ff6b35" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/>
      </svg>
    ),
    title: 'Free Form Audit Report',
    description: 'Before you become a client, we scan your site and send back what we can actually measure: how your form is built, how many fields it asks for, whether abandonment tracking exists, what analytics can and cannot see inside it, and how it compares to benchmarks for your industry. We do not estimate your revenue or guess at your traffic, because those are numbers only you have. Free, no commitment, and no competitor offers it.',
    visual: <AuditVisual />,
  },
]

export default function WhyUsAccordion() {
  const [open, setOpen] = useState<number | null>(null)
  const [last, setLast] = useState(0)
  const current = features[last]
  return (
    <div className="wu-index">
      <style>{`
      .wu-index .wu-preview{display:grid;isolation:isolate}
      .wu-index .wu-preview>div{grid-area:1/1;align-self:center;min-width:0;transition:opacity .35s ease,transform .46s cubic-bezier(.22,1,.36,1)}
      .wu-index .wu-preview>div[aria-hidden=true]{opacity:0;transform:translateY(12px);pointer-events:none}
      .wu-index .wu-start{text-align:center;padding:48px 16px;color:#ccc;font-size:16px}
      .wu-start svg{display:block;width:72%;margin:0 auto 24px;filter:drop-shadow(0 0 15px #ff773639)}
      .wu-start circle{transform-origin:100px 100px;animation:wu-pulse 4s ease-in-out infinite alternate}
      @keyframes wu-pulse{to{transform:scale(.88);opacity:.38}}
      @media(max-width:980px){.wu-index aside.wu-preview{display:none}}
      @media(prefers-reduced-motion:reduce){.wu-index .wu-preview>div{transition:none}.wu-start circle{animation:none}}
      `}</style>
      <div className="wu-grid">
        {features.map((item,i)=><IndexRow key={i} item={item} open={open===i}
        onOpen={()=>{setLast(i);setOpen(prev=>prev===i?null:i)}}/>)}
      </div>
      <aside className="wu-detail wu-preview" aria-live="polite">
        <div className="wu-start" aria-hidden={open!==null}>
          <svg viewBox="0 0 200 200" aria-hidden="true">
            {Array.from({length:15},(_,i)=><circle key={i} cx="100" cy="100" r={34+i*4.3} fill="none" stroke="#ff8444" strokeOpacity={.95-i*.06} strokeWidth=".75" style={{animationDelay:-i*.22+'s'}}/>)}
            <path d="M82 100H118M100 82V118" fill="none" stroke="#ff8c49" strokeLinecap="round" strokeWidth="8"/>
          </svg>
          Select a feature to see how it works.
        </div>
        <div aria-hidden={open===null}>
          <div className="wu-detail-in" key={last}>
            <h3 className="wu-detail-title">{current.title}</h3>
            {current.badge && <span className="wu-detail-badge">{current.badge}</span>}
            <p className="wu-detail-desc">{current.description}</p>
            {current.visual}
          </div>
        </div>
      </aside>
    </div>
  )
}
