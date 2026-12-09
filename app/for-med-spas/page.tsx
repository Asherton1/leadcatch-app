import Link from 'next/link'
import BlogNav from '../components/BlogNav'
import ScrollReveal from '../components/ScrollReveal'
import Footer from '../components/Footer'
import RelatedPages from '../components/RelatedPages'
import FAQSection from '../components/FAQSection'
import DashboardMockup from '../components/DashboardMockup'
import '../blog/blog.css'
import '../landing.css'

export const metadata = {
  title: 'Form Abandonment Recovery for Med Spas | ReCapture',
  description: 'Med spas lose two-thirds of consultation form starters before they submit. ReCapture is the recovery layer for high-ticket service businesses: capture every visitor who started typing, recover them in under five minutes.',
  keywords: 'form abandonment med spa, med spa lead recovery, med spa lead generation, consultation form tracking, med spa marketing',
  alternates: { canonical: '/for-med-spas' },
  openGraph: {
    title: 'Form Abandonment Recovery for Med Spas | ReCapture',
    description: 'Med spas lose two-thirds of consultation form starters before they submit. ReCapture captures and recovers them in under five minutes.',
    url: 'https://www.userecapture.com/for-med-spas',
    siteName: 'ReCapture',
    type: 'website',
    images: [{
      url: 'https://www.userecapture.com/api/og?title=Form%20Recovery%20for%20Med%20Spas&eyebrow=For%20Med%20Spas',
      width: 1200,
      height: 630,
      alt: 'ReCapture',
    }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Form Abandonment Recovery for Med Spas | ReCapture',
    description: 'Med spas lose 67% of consultation form starters. ReCapture recovers them in under five minutes.',
    images: ['https://www.userecapture.com/api/og?title=Form%20Recovery%20for%20Med%20Spas&eyebrow=For%20Med%20Spas'],
  },
}

const SAMPLE_LEADS = [
  { name: 'Sarah K.', initials: 'SK', email: 'sarah.k@gmail.com', service: 'Botox consultation', value: 850, status: 'Recovered' as const },
  { name: 'Maria R.', initials: 'MR', email: 'maria.r@outlook.com', service: 'Filler consultation', value: 1200, status: 'Contacted' as const },
  { name: 'Jessica T.', initials: 'JT', email: 'jess.t@yahoo.com', service: 'Laser package', value: 2400, status: 'Open' as const },
]

const FAQS: { question: string; answer: string }[] = [
  { question: "Is ReCapture HIPAA compliant for med spas?", answer: "Yes. ReCapture is HIPAA-eligible on Enterprise plans and includes a Business Associate Agreement (BAA). Aesthetic consultation forms often contain PHI (skin concerns, body areas, medication history): we handle that data with the same standards as your EMR." },
  { question: "What recovery rate should a med spa expect?", answer: "Recovery rate depends on how fast you follow up, what you offer, and how far people got before leaving, so any figure quoted before you have run it is a guess. Here is the arithmetic instead. A med spa seeing 150 form abandonments a month, recovering 10% of them, at an average procedure value of $2,800, is $42,000. Run the trial and the number will be yours rather than ours." },
  { question: "Does ReCapture integrate with Boulevard?", answer: "Yes, by webhook. When a consultation form is abandoned, ReCapture pushes the captured data into Boulevard in real time (name, phone, services of interest, fields completed) and triggers your recovery sequence at the same time." },
  { question: "Will my consultation forms still work exactly the same?", answer: "Yes. ReCapture is a passive tracking layer: it does not alter your form UI, validation, or submission flow. Visitors who submit normally still route to your booking system or thank-you page. ReCapture only acts when someone abandons." },
  { question: "Can I customize recovery emails to match my brand?", answer: "Yes. Every recovery email is fully customizable: your logo, colors, tone, signature, calls-to-action. We provide templates designed for the aesthetic vertical (warm, consultative, photo-rich) that you can edit in the dashboard. No coding required." },
]

export default function ForMedSpas() {
  return (
    <div style={{ minHeight: '100vh', background: '#0a0a0a', fontFamily: "var(--font-geist-sans), -apple-system, BlinkMacSystemFont, sans-serif", color: '#e4e4e7' }}>
      <BlogNav />
      <ScrollReveal />

      {/* HERO, two-column editorial. Text left, dashboard mockup right. */}
      <section className="hero-section" style={{ maxWidth: '1240px', margin: '0 auto', padding: '7rem 2rem 4rem' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1.1fr)', gap: '4rem', alignItems: 'center' }} className="hero-grid">
          <div>
            <p style={{ fontSize: '0.7rem', fontWeight: 700, color: '#ff6b35', letterSpacing: '0.2em', textTransform: 'uppercase', marginBottom: '1.5rem' }}>
              Med Spas
            </p>
            <h1 className="hero-h1" style={{ fontSize: 'clamp(2rem, 4.5vw, 3rem)', fontWeight: 800, letterSpacing: '-0.03em', lineHeight: 1.1, marginBottom: '1.5rem', color: '#fff' }}>
              When the consultation form fails, the patient is gone.
            </h1>
            <p className="hero-sub" style={{ fontSize: '1.0625rem', color: '#a1a1aa', lineHeight: 1.7, marginBottom: '2rem' }}>
              Two out of every three people who start a consultation form on a med spa website never finish it. They typed their name. They got distracted by a text, a kid, a meeting. They closed the tab. The marketing budget that drove them there does not get a refund.
            </p>
            <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
              <Link href="/signup?plan=pro" style={{ display: 'inline-block', background: '#ff6b35', color: '#0a0a0a', fontWeight: 700, padding: '0.875rem 1.75rem', borderRadius: '8px', textDecoration: 'none', fontSize: '0.95rem' }}>
                Start your 7-day free trial
              </Link>
              <Link href="/demo" style={{ display: 'inline-block', background: 'transparent', color: '#a1a1aa', fontWeight: 600, padding: '0.875rem 1.75rem', borderRadius: '8px', textDecoration: 'none', fontSize: '0.95rem', border: '1px solid #1e1e1e' }}>
                See live demo
              </Link>
            </div>
          </div>
          <div style={{ width: '100%' }}>
            <DashboardMockup
              abandoned={47}
              revenueAtRisk={131600}
              recovered={11}
              recoveredRevenue={30800}
              leads={SAMPLE_LEADS}
            />
          </div>
        </div>
      </section>

      {/* MAIN CONTENT BAND */}
      <div style={{ maxWidth: '720px', margin: '0 auto', padding: '2rem' }}>

        {/* Section 01, The problem */}
        <section className="reveal" style={{ marginBottom: '3rem' }}>
          <p style={{ fontSize: '0.7rem', fontWeight: 700, color: '#ff6b35', letterSpacing: '0.15em', textTransform: 'uppercase', marginBottom: '0.75rem' }}>
            01 / The problem
          </p>
          <h2 style={{ fontSize: '1.75rem', fontWeight: 700, color: '#fff', marginBottom: '1.25rem', lineHeight: 1.25, letterSpacing: '-0.02em' }}>
            Form abandonment is the silent leak in every med spa ad budget.
          </h2>
          <div style={{ color: '#a1a1aa', lineHeight: 1.8, fontSize: '1rem' }}>
            <p>
              You spent $4,000 on Meta ads last month. Drove 2,000 visitors to your Botox consultation page. Your analytics dashboard reported 60 form submissions. You felt fine about the spend.
            </p>
            <p>
              The number you did not see: 180 more people started filling out the form. They typed a name. Some typed an email. A handful even typed a phone number. None of them submitted.
            </p>
            <p>
              Your CRM never registered them. Your marketing reports never showed them. Your front desk never called them. They walked out of your funnel completely invisible to the only people in your business equipped to bring them back.
            </p>
          </div>
        </section>

      </div>

      {/* SECTION 02, Full-width architectural stat scene */}
      <section className="reveal stat-band" style={{ background: '#0d0d0d', borderTop: '1px solid #1a1a1a', borderBottom: '1px solid #1a1a1a', padding: '5rem 2rem', margin: '2rem 0' }}>
        <div style={{ maxWidth: '1100px', margin: '0 auto' }}>
          <p style={{ fontSize: '0.7rem', fontWeight: 700, color: '#ff6b35', letterSpacing: '0.15em', textTransform: 'uppercase', marginBottom: '0.75rem' }}>
            02 / The math
          </p>
          <h2 style={{ fontSize: '1.75rem', fontWeight: 700, color: '#fff', marginBottom: '3rem', lineHeight: 1.25, letterSpacing: '-0.02em', maxWidth: '720px' }}>
            $2,800 per recovered patient. Five recoveries pays for the year.
          </h2>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.5fr', gap: '4rem', alignItems: 'center' }} className="math-grid">
            <div>
              <div style={{ fontSize: 'clamp(4rem, 10vw, 7rem)', fontWeight: 800, color: '#ff6b35', letterSpacing: '-0.04em', lineHeight: 0.9, marginBottom: '1rem' }}>
                67%
              </div>
              <div style={{ fontSize: '0.85rem', color: '#91919a', textTransform: 'uppercase', letterSpacing: '0.1em', fontWeight: 600 }}>
                Industry-average form abandonment rate
              </div>
              <div style={{ height: '1px', background: '#1a1a1a', margin: '2rem 0' }} />
              <div style={{ fontSize: 'clamp(2.5rem, 5vw, 3.5rem)', fontWeight: 800, color: '#fff', letterSpacing: '-0.03em', lineHeight: 0.9, marginBottom: '0.75rem' }}>
                $60K+
              </div>
              <div style={{ fontSize: '0.85rem', color: '#91919a', textTransform: 'uppercase', letterSpacing: '0.1em', fontWeight: 600 }}>
                Monthly unrealized revenue
              </div>
            </div>
            <div style={{ color: '#a1a1aa', lineHeight: 1.8, fontSize: '1rem' }}>
              <p>
                The average med spa client lifetime value is <strong style={{ color: '#fff' }}>$2,800</strong> across Botox, fillers, laser, and skin care touchpoints. The Pro plan of ReCapture costs <strong style={{ color: '#fff' }}>$397</strong> per month. Five recovered patients in a year, total, covers the entire annual subscription.
              </p>
              <p>
                The realistic recovery rate for tracked partial submissions sits between <strong style={{ color: '#fff' }}>8% and 22%</strong> depending on follow-up speed. On 180 monthly form starters, that is between <strong style={{ color: '#fff' }}>14 and 40 additional patients per month</strong>, patients who already showed buying intent on your site and would otherwise have been forgotten.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* MAIN CONTENT BAND continues */}
      <div style={{ maxWidth: '720px', margin: '0 auto', padding: '2rem' }}>

        {/* Section 03: The recovery layer */}
        <section className="reveal" style={{ marginBottom: '3rem', paddingTop: '2rem' }}>
          <p style={{ fontSize: '0.7rem', fontWeight: 700, color: '#ff6b35', letterSpacing: '0.15em', textTransform: 'uppercase', marginBottom: '0.75rem' }}>
            03 / The recovery layer
          </p>
          <h2 style={{ fontSize: '1.75rem', fontWeight: 700, color: '#fff', marginBottom: '1.25rem', lineHeight: 1.25, letterSpacing: '-0.02em' }}>
            Capture every visitor who started typing. Recover them in under five minutes.
          </h2>
          <div style={{ color: '#a1a1aa', lineHeight: 1.8, fontSize: '1rem', marginBottom: '2.5rem' }}>
            <p>
              ReCapture is a single line of JavaScript on your site. The moment a visitor types into your form, we capture the field. If they leave without submitting, we send the lead to your dashboard with a value estimate based on the service they were inquiring about.
            </p>
            <p>
              Your front desk gets an SMS within seconds. Your AI voice concierge, Marissa, places a callback within five minutes if the lead is high-value and the prospect provided a phone number. Here is what that scene actually looks like.
            </p>
          </div>

          {/* The Marissa scene, editorial chat transcript */}
          <div style={{ background: '#0f0f0f', border: '1px solid #1a1a1a', borderRadius: '12px', overflow: 'hidden' }}>
            <div style={{ padding: '0.875rem 1.25rem', borderBottom: '1px solid #1a1a1a', display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: '#0a0a0a' }}>
              <div style={{ fontSize: '0.7rem', color: '#91919a', textTransform: 'uppercase', letterSpacing: '0.1em', fontWeight: 600 }}>
                Recovery scene · 3 min 12 sec
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                <div className="recovered-dot-pulse" style={{ width: 7, height: 7, borderRadius: '50%', background: '#3fa96b', boxShadow: '0 0 8px rgba(63,169,107,0.6)' }} />
                <span className="dm-caption" style={{ fontSize: '0.6rem', color: '#3fa96b', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em' }}>Recovered</span>
              </div>
            </div>

            <div style={{ padding: '1.5rem' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '60px 1fr', gap: '0.75rem', marginBottom: '1.25rem' }}>
                <div style={{ fontSize: '0.7rem', color: '#91919a', fontFamily: 'Menlo, Monaco, monospace', paddingTop: '0.15rem' }}>2:47 PM</div>
                <div style={{ color: '#a1a1aa', fontSize: '0.95rem', lineHeight: 1.7 }}>
                  Sarah lands on Bella Med Spa\'s Botox consultation page. Types &ldquo;Sarah&rdquo; into the name field. Types her email. Then her phone rings.
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '60px 1fr', gap: '0.75rem', marginBottom: '1.25rem' }}>
                <div style={{ fontSize: '0.7rem', color: '#91919a', fontFamily: 'Menlo, Monaco, monospace', paddingTop: '0.15rem' }}>2:47 PM</div>
                <div style={{ color: '#a1a1aa', fontSize: '0.95rem', lineHeight: 1.7 }}>
                  Sarah closes the tab without submitting. ReCapture captures the lead instantly. Front desk SMS fires. Marissa is queued.
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '60px 1fr', gap: '0.75rem', marginBottom: '1.25rem', padding: '1rem', background: '#0a0a0a', borderRadius: '8px', border: '1px solid #1a1a1a' }}>
                <div style={{ fontSize: '0.7rem', color: '#ff6b35', fontFamily: 'Menlo, Monaco, monospace', paddingTop: '0.15rem', fontWeight: 700 }}>2:48 PM</div>
                <div>
                  <div style={{ fontSize: '0.7rem', color: '#ff6b35', textTransform: 'uppercase', letterSpacing: '0.1em', fontWeight: 700, marginBottom: '0.5rem' }}>Marissa, AI voice concierge</div>
                  <div style={{ color: '#e4e4e7', fontSize: '0.95rem', lineHeight: 1.7, fontStyle: 'italic' }}>
                    &ldquo;Hi there, this is Marissa, an AI concierge with Bella Med Spa. I noticed you were just looking at our Botox consultation. Would you like me to find a time that works for you this week?&rdquo;
                  </div>
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '60px 1fr', gap: '0.75rem', marginBottom: '1.25rem' }}>
                <div style={{ fontSize: '0.7rem', color: '#91919a', fontFamily: 'Menlo, Monaco, monospace', paddingTop: '0.15rem' }}>2:50 PM</div>
                <div style={{ color: '#a1a1aa', fontSize: '0.95rem', lineHeight: 1.7 }}>
                  Sarah confirms Tuesday at 4:00 PM. Marissa logs the appointment, sends a confirmation text, and updates the dashboard.
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '60px 1fr', gap: '0.75rem' }}>
                <div style={{ fontSize: '0.7rem', color: '#3fa96b', fontFamily: 'Menlo, Monaco, monospace', paddingTop: '0.15rem', fontWeight: 700 }}>2:51 PM</div>
                <div style={{ color: '#3fa96b', fontSize: '0.95rem', lineHeight: 1.7, fontWeight: 600 }}>
                  Lead status: Recovered. Estimated value: $850.
                </div>
              </div>
            </div>
          </div>

          <p style={{ color: '#91919a', fontSize: '0.85rem', lineHeight: 1.6, marginTop: '1rem', fontStyle: 'italic', textAlign: 'center' }}>
            No form migration. No platform replacement. Drop the script tag, configure your services and call hours, and the recovery layer activates on top of every contact form on your site.
          </p>
        </section>

      </div>

      {/* SECTION 04: Specifics 2x2 grid, full-width band */}
      <section className="reveal specs-band" style={{ background: '#0d0d0d', borderTop: '1px solid #1a1a1a', borderBottom: '1px solid #1a1a1a', padding: '5rem 2rem', margin: '2rem 0' }}>
        <div style={{ maxWidth: '1100px', margin: '0 auto' }}>
          <p style={{ fontSize: '0.7rem', fontWeight: 700, color: '#ff6b35', letterSpacing: '0.15em', textTransform: 'uppercase', marginBottom: '0.75rem' }}>
            04 / Built for med spa specifics
          </p>
          <h2 style={{ fontSize: '1.75rem', fontWeight: 700, color: '#fff', marginBottom: '3rem', lineHeight: 1.25, letterSpacing: '-0.02em', maxWidth: '720px' }}>
            Mobile-first, multi-location, healthcare-adjacent.
          </h2>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '0', border: '1px solid #1a1a1a', borderRadius: '12px', overflow: 'hidden' }} className="specs-grid">
            <div style={{ padding: '2rem', borderRight: '1px solid #1a1a1a', borderBottom: '1px solid #1a1a1a' }}>
              <p style={{ fontSize: '0.7rem', fontWeight: 700, color: '#ff6b35', letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: '0.75rem' }}>
                Mobile-first
              </p>
              <h3 style={{ fontSize: '1.125rem', fontWeight: 700, color: '#fff', marginBottom: '0.875rem', letterSpacing: '-0.01em', lineHeight: 1.3 }}>
                65% of med spa traffic comes from mobile.
              </h3>
              <p style={{ color: '#a1a1aa', fontSize: '0.9rem', lineHeight: 1.7, margin: 0 }}>
                Our tracker is built to capture partial form data on touch keyboards where dropoff is highest, including the autocomplete and autofill paths that other recovery tools miss.
              </p>
            </div>

            <div style={{ padding: '2rem', borderBottom: '1px solid #1a1a1a' }}>
              <p style={{ fontSize: '0.7rem', fontWeight: 700, color: '#ff6b35', letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: '0.75rem' }}>
                Multi-location
              </p>
              <h3 style={{ fontSize: '1.125rem', fontWeight: 700, color: '#fff', marginBottom: '0.875rem', letterSpacing: '-0.01em', lineHeight: 1.3 }}>
                Group practice support, built in.
              </h3>
              <p style={{ color: '#a1a1aa', fontSize: '0.9rem', lineHeight: 1.7, margin: 0 }}>
                Run multiple locations under one dashboard with per-site lead segmentation. Each location can have its own front desk SMS recipient and call hours configuration.
              </p>
            </div>

            <div style={{ padding: '2rem', borderRight: '1px solid #1a1a1a' }}>
              <p style={{ fontSize: '0.7rem', fontWeight: 700, color: '#ff6b35', letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: '0.75rem' }}>
                Healthcare compliance
              </p>
              <h3 style={{ fontSize: '1.125rem', fontWeight: 700, color: '#fff', marginBottom: '0.875rem', letterSpacing: '-0.01em', lineHeight: 1.3 }}>
                HIPAA-ready by design.
              </h3>
              <p style={{ color: '#a1a1aa', fontSize: '0.9rem', lineHeight: 1.7, margin: 0 }}>
                Architecture, subprocessor stack, and BAA template are in place. For practices handling Protected Health Information, BAA execution is available on Enterprise plans, activated upon signed contract. See our <Link href="/trust" style={{ color: '#ff6b35' }}>trust page</Link> for the full posture.
              </p>
            </div>

            <div style={{ padding: '2rem' }}>
              <p style={{ fontSize: '0.7rem', fontWeight: 700, color: '#ff6b35', letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: '0.75rem' }}>
                AI voice compliance
              </p>
              <h3 style={{ fontSize: '1.125rem', fontWeight: 700, color: '#fff', marginBottom: '0.875rem', letterSpacing: '-0.01em', lineHeight: 1.3 }}>
                TCPA + Texas SB 140 compliant.
              </h3>
              <p style={{ color: '#a1a1aa', fontSize: '0.9rem', lineHeight: 1.7, margin: 0 }}>
                Marissa identifies herself as automated within the first 15 seconds of every call, satisfying federal and state requirements. Voice callback is optional and disabled by default.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* MAIN CONTENT BAND continues, Pricing + closing */}
      <div style={{ maxWidth: '720px', margin: '0 auto', padding: '2rem' }}>

        {/* Section 05, Pricing */}
        <section className="reveal" style={{ marginTop: '2rem', marginBottom: '3rem' }}>
          <p style={{ fontSize: '0.7rem', fontWeight: 700, color: '#ff6b35', letterSpacing: '0.15em', textTransform: 'uppercase', marginBottom: '0.75rem' }}>
            05 / Pricing
          </p>
          <h2 style={{ fontSize: '1.75rem', fontWeight: 700, color: '#fff', marginBottom: '1.25rem', lineHeight: 1.25, letterSpacing: '-0.02em' }}>
            Plans start at $397/mo. 7-day free trial.
          </h2>
          <div style={{ color: '#a1a1aa', lineHeight: 1.8, fontSize: '1rem' }}>
            <p>
              <strong style={{ color: '#e4e4e7' }}>Pro</strong> at $397/mo for single-location med spas. Includes recovery dashboard, tracker, automated follow-up emails, AI voice callback within 60 seconds (beta), and instant SMS/Slack alerts.
            </p>
            <p>
              <strong style={{ color: '#e4e4e7' }}>Group</strong> at $897/mo for two to four locations. Everything in Pro across every location, plus one rolled-up dashboard, per-location reporting, and recovery emails branded to each spa.
            </p>
            <p>
              <strong style={{ color: '#e4e4e7' }}>Enterprise</strong> for multi-location groups, BAA-required healthcare practices, and sites with high lead volume. Custom pricing, dedicated account manager.
            </p>
          </div>
        </section>

        {/* Closing CTA */}
        <section className="reveal" style={{ marginTop: '4rem', paddingTop: '3rem', borderTop: '1px solid #1a1a1a', marginBottom: '4rem' }}>
          <h2 style={{ fontSize: '2rem', fontWeight: 800, color: '#fff', marginBottom: '1rem', lineHeight: 1.2, letterSpacing: '-0.03em' }}>
            See your invisible leads.
          </h2>
          <p style={{ color: '#a1a1aa', lineHeight: 1.7, fontSize: '1rem', marginBottom: '2rem', maxWidth: '560px' }}>
            Drop the tracker. Watch your first abandoned consultation come through within an hour. 7-day free trial. Card required, not charged until day 8.
          </p>
          <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
            <Link href="/signup?plan=pro" style={{ display: 'inline-block', background: '#ff6b35', color: '#0a0a0a', fontWeight: 700, padding: '1rem 2rem', borderRadius: '8px', textDecoration: 'none', fontSize: '0.95rem' }}>
              Start your 7-day free trial
            </Link>
            <Link href="/pricing" style={{ display: 'inline-block', background: 'transparent', color: '#a1a1aa', fontWeight: 600, padding: '1rem 2rem', borderRadius: '8px', textDecoration: 'none', fontSize: '0.95rem', border: '1px solid #1e1e1e' }}>
              See full pricing
            </Link>
          </div>
        </section>

      </div>


      {/* Mobile responsive overrides */}
      <style dangerouslySetInnerHTML={{ __html: `
        @keyframes recovered-pulse {
          0%, 100% { box-shadow: 0 0 0 0 rgba(63,169,107,0.5); }
          50% { box-shadow: 0 0 0 6px rgba(63,169,107,0); }
        }
        .recovered-dot-pulse {
          animation: recovered-pulse 2s ease-in-out infinite;
        }
        @media (max-width: 900px) {
          .hero-grid {
            grid-template-columns: 1fr !important;
            gap: 2.5rem !important;
          }
          .math-grid {
            grid-template-columns: 1fr !important;
            gap: 1.5rem !important;
          }
          .specs-grid {
            grid-template-columns: 1fr !important;
          }
          .specs-grid > div {
            border-right: none !important;
          }
          .specs-grid > div:last-child {
            border-bottom: none !important;
          }
        }
        @media (max-width: 640px) {
          .hero-section {
            padding: 6rem 1.25rem 2.5rem !important;
          }
          .hero-h1 {
            font-size: 1.75rem !important;
            line-height: 1.15 !important;
          }
          .hero-sub {
            font-size: 1rem !important;
          }
          .content-band {
            padding: 1.25rem !important;
          }
          .stat-band, .specs-band {
            padding: 3.5rem 1.25rem !important;
          }
          .section-h2 {
            font-size: 1.375rem !important;
          }
          .stat-big {
            font-size: 4rem !important;
          }
          .stat-secondary {
            font-size: 2rem !important;
          }
          .closing-h2 {
            font-size: 1.625rem !important;
          }
          .marissa-timeline-row {
            grid-template-columns: 50px 1fr !important;
            gap: 0.5rem !important;
          }
          .marissa-quote-block {
            padding: 0.75rem !important;
          }
          .specs-cell {
            padding: 1.5rem !important;
          }
        }
      ` }} />

      <FAQSection faqs={FAQS} />
      <RelatedPages page="for-med-spas" />

      <Footer />

    </div>
  )
}
