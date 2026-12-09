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
  title: 'Form Abandonment Recovery for Luxury Real Estate | ReCapture',
  description: '74% of homebuyers interview only one agent before choosing one. The average first response to an online lead takes 42 hours. ReCapture captures every visitor who started typing on your inquiry form and gets you on the phone in five minutes.',
  keywords: 'form abandonment real estate, luxury real estate lead recovery, real estate lead generation',
  alternates: { canonical: '/for-luxury-real-estate' },
  openGraph: {
    title: 'Form Abandonment Recovery for Luxury Real Estate | ReCapture',
    description: '74% of buyers interview only one agent. Average first response to an online lead: 42 hours. ReCapture gets you on the phone in five minutes.',
    url: 'https://www.userecapture.com/for-luxury-real-estate',
    siteName: 'ReCapture',
    type: 'website',
    images: [{
      url: 'https://www.userecapture.com/api/og?title=Form%20Recovery%20for%20Luxury%20Real%20Estate&eyebrow=Luxury%20Real%20Estate',
      width: 1200,
      height: 630,
      alt: 'ReCapture',
    }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Form Abandonment Recovery for Luxury Real Estate | ReCapture',
    description: '74% of buyers interview only one agent. ReCapture cuts response time to five minutes.',
    images: ['https://www.userecapture.com/api/og?title=Form%20Recovery%20for%20Luxury%20Real%20Estate&eyebrow=Luxury%20Real%20Estate'],
  },
}

const SAMPLE_LEADS = [
  { name: 'Margaret D.', initials: 'MD', email: 'm.davies@gmail.com', service: '$2.4M Highland Park inquiry', value: 72000, status: 'Recovered' as const },
  { name: 'James P.', initials: 'JP', email: 'j.park@outlook.com', service: '$1.8M Preston Hollow', value: 54000, status: 'Contacted' as const },
  { name: 'Vivian C.', initials: 'VC', email: 'v.c@yahoo.com', service: '$3.6M University Park', value: 108000, status: 'Open' as const },
]

const FAQS: { question: string; answer: string }[] = [
  { question: "How does ReCapture work for luxury real estate inquiry forms?", answer: "Buyer inquiry forms (property tour requests, showing schedules, listing alerts) typically see the 65% abandonment Zuko measured in property, the lowest-converting sector in its 2025 benchmarks. ReCapture captures the name, email, phone, and property of interest from anyone who starts typing, and triggers immediate recovery within 60 seconds via email, SMS, or AI voice callback (beta)." },
  { question: "Why does the 5-minute response window matter for luxury real estate?", answer: "74% of homebuyers interview only one agent before choosing one. The average first response to an online lead takes 42 hours. ReCapture closes that gap to under 5 minutes: your team can be on the phone with the prospect while they are still on the listing site of your competitor." },
  { question: "Does ReCapture integrate with Follow Up Boss, Compass, or kvCORE?", answer: "Yes. Follow Up Boss, Compass and kvCORE all connect by webhook, which pushes each captured lead into your pipeline in real time with the property metadata included. Setup usually takes under ten minutes." },
]

export default function ForLuxuryRealEstate() {
  return (
    <div style={{ minHeight: '100vh', background: '#0a0a0a', fontFamily: "var(--font-geist-sans), -apple-system, BlinkMacSystemFont, sans-serif", color: '#e4e4e7' }}>
      <BlogNav />
      <ScrollReveal />

      {/* HERO, two-column editorial. Text left, dashboard mockup right. */}
      <section className="hero-section" style={{ maxWidth: '1240px', margin: '0 auto', padding: '7rem 2rem 4rem' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1.1fr)', gap: '4rem', alignItems: 'center' }} className="hero-grid">
          <div>
            <p style={{ fontSize: '0.7rem', fontWeight: 700, color: '#ff6b35', letterSpacing: '0.2em', textTransform: 'uppercase', marginBottom: '1.5rem' }}>
              Luxury Real Estate
            </p>
            <h1 className="hero-h1" style={{ fontSize: 'clamp(2rem, 4.5vw, 3rem)', fontWeight: 800, letterSpacing: '-0.03em', lineHeight: 1.1, marginBottom: '1.5rem', color: '#fff' }}>
              74% of buyers interview only one agent. The average first response takes 42 hours.
            </h1>
            <p className="hero-sub" style={{ fontSize: '1.0625rem', color: '#a1a1aa', lineHeight: 1.7, marginBottom: '2rem' }}>
              Harvard Business Review's audit of 2,241 US companies found the average first response to an online lead took 42 hours, and 23% never responded at all. NAR's 2025 Profile of Home Buyers and Sellers reports 74% of buyers interviewed only one agent. There is usually no second interview, so whoever gets the conversation gets the client.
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
              abandoned={24}
              revenueAtRisk={1620000}
              recovered={7}
              recoveredRevenue={472500}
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
            Speed-to-lead is the only metric that matters in luxury real estate.
          </h2>
          <div style={{ color: '#a1a1aa', lineHeight: 1.8, fontSize: '1rem' }}>
            <p>
              NAR's 2025 Profile of Home Buyers and Sellers is blunt about it: 74% of buyers interviewed only one agent before choosing one. That number has been remarkably consistent for five straight years.
            </p>
            <p>
              Harvard Business Review's audit of 2,241 US companies found the average first response to an online lead took 42 hours, only 37% replied within an hour, and 23% never replied at all. Firms that made contact inside the first hour were about seven times more likely to have a qualifying conversation. In a market where decisions happen in days rather than weeks, and where the inquiry that matters often lands long after the office has emptied, that gap is fatal.
            </p>
            <p>
              For luxury real estate, where one side of a $1.5M sale is $45,000 in gross commission at the 3% this page assumes, every abandoned form on your inquiry page is a transaction that walks down the street to whoever answered first. Use your own rate if it differs. Since the NAR settlement there is no standard one, and we are not going to pretend otherwise.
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
            $45,000 a side on a $1.5M sale. One recovery pays for nine years of subscription.
          </h2>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.5fr', gap: '4rem', alignItems: 'center' }} className="math-grid">
            <div>
              <div style={{ fontSize: 'clamp(4rem, 10vw, 7rem)', fontWeight: 800, color: '#ff6b35', letterSpacing: '-0.04em', lineHeight: 0.9, marginBottom: '1rem' }}>
                74%
              </div>
              <div style={{ fontSize: '0.85rem', color: '#91919a', textTransform: 'uppercase', letterSpacing: '0.1em', fontWeight: 600 }}>
                Of buyers interview only one agent (NAR, 2025)
              </div>
              <div style={{ height: '1px', background: '#1a1a1a', margin: '2rem 0' }} />
              <div style={{ fontSize: 'clamp(2.5rem, 5vw, 3.5rem)', fontWeight: 800, color: '#fff', letterSpacing: '-0.03em', lineHeight: 0.9, marginBottom: '0.75rem' }}>
                42 hrs
              </div>
              <div style={{ fontSize: '0.85rem', color: '#91919a', textTransform: 'uppercase', letterSpacing: '0.1em', fontWeight: 600 }}>
                Average first response to an online lead (HBR)
              </div>
            </div>
            <div style={{ color: '#a1a1aa', lineHeight: 1.8, fontSize: '1rem' }}>
              <p>
                We are not going to quote you an internet lead conversion rate. Every figure in circulation traces back to vendor blogs citing each other, and the only honest source for yours is your own CRM. What the research does support is the direction of travel: in the HBR audit, firms that made contact inside the first hour were about seven times more likely to reach a qualifying conversation.
              </p>
              <p>
                For a luxury brokerage generating 100 monthly inquiry-form starters, even a 10% recovery rate translates to <strong style={{ color: '#fff' }}>10 additional buyer touchpoints per month</strong>. At a 5% close rate and a $1.5M average price point, that's roughly <strong style={{ color: '#fff' }}>$22,500 in additional monthly commission</strong> from leads that were already paying for clicks to your site.
              </p>
              <p style={{ fontSize: '0.75rem', color: '#85858d', marginTop: '1.5rem', fontStyle: 'italic' }}>
                Sources: NAR 2025 Profile of Home Buyers and Sellers, Exhibit 4-8; Harvard Business Review, The Short Life of Online Sales Leads (2011), an audit of 2,241 US companies.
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
              ReCapture is a single line of JavaScript on your luxury real estate site. The moment a buyer types into your inquiry form, we capture the field. If they leave without submitting, you get an SMS within seconds, and Marissa (our AI voice concierge) places a callback within five minutes.
            </p>
            <p>
              For luxury real estate, the tone is concierge, not pushy. Marissa references the property they viewed and offers a private showing or a follow-up call from you directly.
            </p>
          </div>

          {/* The Marissa scene, editorial chat transcript */}
          <div style={{ background: '#0f0f0f', border: '1px solid #1a1a1a', borderRadius: '12px', overflow: 'hidden' }}>
            <div style={{ padding: '0.875rem 1.25rem', borderBottom: '1px solid #1a1a1a', display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: '#0a0a0a' }}>
              <div style={{ fontSize: '0.7rem', color: '#91919a', textTransform: 'uppercase', letterSpacing: '0.1em', fontWeight: 600 }}>
                Recovery scene · 2 min 41 sec
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                <div className="recovered-dot-pulse" style={{ width: 7, height: 7, borderRadius: '50%', background: '#3fa96b', boxShadow: '0 0 8px rgba(63,169,107,0.6)' }} />
                <span className="dm-caption" style={{ fontSize: '0.6rem', color: '#3fa96b', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em' }}>Recovered</span>
              </div>
            </div>

            <div style={{ padding: '1.5rem' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '60px 1fr', gap: '0.75rem', marginBottom: '1.25rem' }}>
                <div style={{ fontSize: '0.7rem', color: '#91919a', fontFamily: 'Menlo, Monaco, monospace', paddingTop: '0.15rem' }}>7:42 PM</div>
                <div style={{ color: '#a1a1aa', fontSize: '0.95rem', lineHeight: 1.7 }}>
                  Margaret is browsing your Highland Park listings. Lands on the inquiry form for a $2.4M property. Types her name. Gets a phone call from her contractor. Closes the tab.
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '60px 1fr', gap: '0.75rem', marginBottom: '1.25rem' }}>
                <div style={{ fontSize: '0.7rem', color: '#91919a', fontFamily: 'Menlo, Monaco, monospace', paddingTop: '0.15rem' }}>7:42 PM</div>
                <div style={{ color: '#a1a1aa', fontSize: '0.95rem', lineHeight: 1.7 }}>
                  Your phone buzzes with an SMS: &lsquo;Margaret D. abandoned the inquiry form on the Highland Park listing.&rsquo;
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '60px 1fr', gap: '0.75rem', marginBottom: '1.25rem', padding: '1rem', background: '#0a0a0a', borderRadius: '8px', border: '1px solid #1a1a1a' }}>
                <div style={{ fontSize: '0.7rem', color: '#ff6b35', fontFamily: 'Menlo, Monaco, monospace', paddingTop: '0.15rem', fontWeight: 700 }}>7:46 PM</div>
                <div>
                  <div style={{ fontSize: '0.7rem', color: '#ff6b35', textTransform: 'uppercase', letterSpacing: '0.1em', fontWeight: 700, marginBottom: '0.5rem' }}>Marissa, AI voice concierge</div>
                  <div style={{ color: '#e4e4e7', fontSize: '0.95rem', lineHeight: 1.7, fontStyle: 'italic' }}>
                    &ldquo;Hi Margaret, this is Marissa, an AI concierge with Hartfield Properties. I saw you were just looking at our Highland Park listing. Would you like me to schedule a private showing this weekend, or have one of our agents call you back tonight?&rdquo;
                  </div>
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '60px 1fr', gap: '0.75rem', marginBottom: '1.25rem' }}>
                <div style={{ fontSize: '0.7rem', color: '#91919a', fontFamily: 'Menlo, Monaco, monospace', paddingTop: '0.15rem' }}>7:49 PM</div>
                <div style={{ color: '#a1a1aa', fontSize: '0.95rem', lineHeight: 1.7 }}>
                  Margaret asks for a callback. Marissa transfers the lead to your phone with full context. You're calling her back at 7:52 PM, while she's still thinking about the property.
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '60px 1fr', gap: '0.75rem' }}>
                <div style={{ fontSize: '0.7rem', color: '#3fa96b', fontFamily: 'Menlo, Monaco, monospace', paddingTop: '0.15rem', fontWeight: 700 }}>7:52 PM</div>
                <div style={{ color: '#3fa96b', fontSize: '0.95rem', lineHeight: 1.7, fontWeight: 600 }}>
                  Lead status: Recovered. Estimated commission: $72,000.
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
            04 / Built for luxury real estate specifics
          </p>
          <h2 style={{ fontSize: '1.75rem', fontWeight: 700, color: '#fff', marginBottom: '3rem', lineHeight: 1.25, letterSpacing: '-0.02em', maxWidth: '720px' }}>
            Concierge tone, multi-listing, high-net-worth.
          </h2>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '0', border: '1px solid #1a1a1a', borderRadius: '12px', overflow: 'hidden' }} className="specs-grid">
            <div style={{ padding: '2rem', borderRight: '1px solid #1a1a1a', borderBottom: '1px solid #1a1a1a' }}>
              <p style={{ fontSize: '0.7rem', fontWeight: 700, color: '#ff6b35', letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: '0.75rem' }}>
                Concierge messaging
              </p>
              <h3 style={{ fontSize: '1.125rem', fontWeight: 700, color: '#fff', marginBottom: '0.875rem', letterSpacing: '-0.01em', lineHeight: 1.3 }}>
                Marissa speaks the way your buyers expect.
              </h3>
              <p style={{ color: '#a1a1aa', fontSize: '0.9rem', lineHeight: 1.7, margin: 0 }}>
                Recovery scripts are configured for high-net-worth tone. No high-pressure tactics, no over-promising. Marissa offers private showings, agent callbacks, or written follow-ups based on prospect preference.
              </p>
            </div>

            <div style={{ padding: '2rem', borderBottom: '1px solid #1a1a1a' }}>
              <p style={{ fontSize: '0.7rem', fontWeight: 700, color: '#ff6b35', letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: '0.75rem' }}>
                Multi-listing dashboard
              </p>
              <h3 style={{ fontSize: '1.125rem', fontWeight: 700, color: '#fff', marginBottom: '0.875rem', letterSpacing: '-0.01em', lineHeight: 1.3 }}>
                Track abandonment by property.
              </h3>
              <p style={{ color: '#a1a1aa', fontSize: '0.9rem', lineHeight: 1.7, margin: 0 }}>
                If you list 30+ properties at once, our dashboard segments abandoned leads by listing. Know which property is generating the most invisible traffic.
              </p>
            </div>

            <div style={{ padding: '2rem', borderRight: '1px solid #1a1a1a' }}>
              <p style={{ fontSize: '0.7rem', fontWeight: 700, color: '#ff6b35', letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: '0.75rem' }}>
                After-hours coverage
              </p>
              <h3 style={{ fontSize: '1.125rem', fontWeight: 700, color: '#fff', marginBottom: '0.875rem', letterSpacing: '-0.01em', lineHeight: 1.3 }}>
                Buyers research at night. Nobody is staffed at night.
              </h3>
              <p style={{ color: '#a1a1aa', fontSize: '0.9rem', lineHeight: 1.7, margin: 0 }}>
                The inquiry window that matters most is usually the one with no one in the office. Marissa works around the clock inside your configured call hours and quiet windows.
              </p>
            </div>

            <div style={{ padding: '2rem' }}>
              <p style={{ fontSize: '0.7rem', fontWeight: 700, color: '#ff6b35', letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: '0.75rem' }}>
                Privacy-first
              </p>
              <h3 style={{ fontSize: '1.125rem', fontWeight: 700, color: '#fff', marginBottom: '0.875rem', letterSpacing: '-0.01em', lineHeight: 1.3 }}>
                High-net-worth clients expect discretion.
              </h3>
              <p style={{ color: '#a1a1aa', fontSize: '0.9rem', lineHeight: 1.7, margin: 0 }}>
                Recovery messaging never references property prices or specifics in SMS subject lines. Marissa offers private follow-ups rather than discussing details on first contact.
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
              <strong style={{ color: '#e4e4e7' }}>Pro</strong> at $397/mo for solo agents and small teams. Includes recovery dashboard, tracker, automated follow-up emails, AI voice callback within 60 seconds (beta), and instant SMS/Slack alerts.
            </p>
            <p>
              <strong style={{ color: '#e4e4e7' }}>Enterprise</strong> for boutique brokerages, multi-agent teams, and high listing-volume sites. Custom pricing, dedicated account manager, per-agent dashboards.
            </p>
          </div>
        </section>

        {/* Closing CTA */}
        <section className="reveal" style={{ marginTop: '4rem', paddingTop: '3rem', borderTop: '1px solid #1a1a1a', marginBottom: '4rem' }}>
          <h2 style={{ fontSize: '2rem', fontWeight: 800, color: '#fff', marginBottom: '1rem', lineHeight: 1.2, letterSpacing: '-0.03em' }}>
            Be the first agent to call.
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
      <RelatedPages page="for-luxury-real-estate" />

      <Footer />

    </div>
  )
}
