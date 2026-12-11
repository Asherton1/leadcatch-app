'use client'

import { useState } from 'react'
import BlogNav from '../components/BlogNav'
import ScrollReveal from '../components/ScrollReveal'
import Footer from '../components/Footer'
import RelatedPages from '../components/RelatedPages'
import '../blog/blog.css'
import '../landing.css'
import './enterprise.css'
import EnterpriseLadder from '../components/EnterpriseLadder'
import { TIERS } from './tier-data'
import './enterprise-rebuild.css'


type TierFlags = [boolean, boolean, boolean, boolean]
interface FeatureGroup {
  name: string
  features: Array<{ feature: string; tiers: TierFlags }>
}

const FEATURE_GROUPS: FeatureGroup[] = [
  {
    name: 'Foundation',
    features: [
      { feature: 'Multi-location dashboard',         tiers: [true, true, true, true] },
      { feature: 'BAA & HIPAA compliance',           tiers: [true, true, true, true] },
      { feature: 'White-glove onboarding',           tiers: [true, true, true, true] },
      { feature: 'Dedicated account manager',        tiers: [true, true, true, true] },
      { feature: 'Unlimited websites & locations',   tiers: [true, true, true, true] },
    ],
  },
  {
    name: 'Reporting & Analytics',
    features: [
      { feature: 'Per-location reporting',           tiers: [true, true, true, true] },
      { feature: 'Quarterly executive reviews',      tiers: [false, false, true, true] },
      { feature: 'Executive roll-up reports',        tiers: [false, false, true, true] },
    ],
  },
  {
    name: 'AI & Automation',
    features: [
      { feature: 'AI voice callback (beta)',         tiers: [true, true, true, true] },
      { feature: 'Custom AI agent per location',     tiers: [false, false, true, true] },
      { feature: 'Custom-branded recovery emails',   tiers: [true, true, true, true] },
      { feature: 'Priority API access',              tiers: [false, false, true, true] },
      { feature: 'Custom integration builds',        tiers: [false, false, true, true] },
    ],
  },
  {
    name: 'White-Glove Service',
    features: [
      { feature: 'Dedicated success engineer',       tiers: [false, false, true, true] },
      { feature: 'Slack Connect with our team',      tiers: [false, false, true, true] },
      { feature: 'Monthly strategy calls',           tiers: [false, false, true, true] },
      { feature: 'White-label dashboard',            tiers: [false, false, false, true] },
      { feature: 'Executive SLA with named contacts',tiers: [false, false, false, true] },
    ],
  },
]

function EnterpriseInquirySection() {
  const [submitting, setSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    company: '',
    locations: '',
    industry: '',
    leadVolume: '',
    phone: '',
    bestTime: '',
    message: '',
  })
  const [website, setWebsite] = useState('') // honeypot

  const update = (field: keyof typeof formData) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setFormData(prev => ({ ...prev, [field]: e.target.value }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setSubmitting(true)
    try {
      const res = await fetch('/api/enterprise-inquiry', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          message: [
            formData.message,
            formData.industry && ('Industry: ' + formData.industry),
            formData.leadVolume && ('Estimated lead volume: ' + formData.leadVolume),
            formData.phone && ('Phone: ' + formData.phone),
            formData.bestTime && ('Best time to talk: ' + formData.bestTime),
          ].filter(Boolean).join('\n\n'),
          website,
        }),
      })
      if (!res.ok) throw new Error('Submission failed')
      setSubmitted(true)
    } catch (err) {
      console.error('Enterprise inquiry error:', err)
      setError('Something went wrong. Please email hello@userecapture.com directly.')
    } finally {
      setSubmitting(false)
    }
  }

  if (submitted) {
    return (
      <section className="enterprise-contact reveal">
        <div className="enterprise-contact-inner enterprise-contact-success">
          <div className="enterprise-contact-success-icon">
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#ff6b35" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="20 6 9 17 4 12"/>
            </svg>
          </div>
          <p className="enterprise-contact-eyebrow">Inquiry received</p>
          <h2 className="enterprise-contact-headline">Inquiry received.</h2>
          <p className="enterprise-contact-desc">
            Our enterprise team will respond within 24 hours with a tailored proposal and a kickoff call invitation. Keep an eye on your inbox.
          </p>
          <p className="enterprise-contact-fineprint">
            Concierge line: <a href="tel:+18886060630">(888) 606-0630</a>
          </p>
        </div>
      </section>
    )
  }

  return (
    <section className="enterprise-contact reveal">
      <div className="enterprise-contact-inner">
        <p className="enterprise-contact-eyebrow">Start the conversation</p>
        <h2 className="enterprise-contact-headline">Every enterprise deployment is custom-scoped.</h2>
        <p className="enterprise-contact-desc">
          Share your operational details, including number of locations, current tools, integration needs and timeline, and our enterprise team will respond within 24 hours with a tailored proposal.
        </p>

        <form onSubmit={handleSubmit} className="enterprise-form">
          {/* Honeypot: hidden, real users never fill */}
          <input
            type="text"
            name="website"
            value={website}
            onChange={e => setWebsite(e.target.value)}
            tabIndex={-1}
            autoComplete="off"
            style={{ position: 'absolute', left: '-9999px', opacity: 0, pointerEvents: 'none' }}
            aria-hidden="true"
          />

          <div className="enterprise-form-row">
            <div className="enterprise-form-field">
              <label className="enterprise-form-label">Your name *</label>
              <input type="text" required className="enterprise-form-input" value={formData.name} onChange={update('name')} placeholder="Jane Smith" />
            </div>
            <div className="enterprise-form-field">
              <label className="enterprise-form-label">Work email *</label>
              <input type="email" required className="enterprise-form-input" value={formData.email} onChange={update('email')} placeholder="jane@company.com" />
            </div>
          </div>

          <div className="enterprise-form-row">
            <div className="enterprise-form-field">
              <label className="enterprise-form-label">Company *</label>
              <input type="text" required className="enterprise-form-input" value={formData.company} onChange={update('company')} placeholder="Smith Dental Group" />
            </div>
            <div className="enterprise-form-field">
              <label className="enterprise-form-label">Number of locations *</label>
              <input type="text" required className="enterprise-form-input" value={formData.locations} onChange={update('locations')} placeholder="e.g. 25" />
            </div>
          </div>

          <div className="enterprise-form-row">
            <div className="enterprise-form-field">
              <label className="enterprise-form-label">Industry</label>
              <select className="enterprise-form-select" value={formData.industry} onChange={update('industry')}>
                <option value="">Select an industry</option>
                <option value="Med Spa">Med Spa</option>
                <option value="Dental">Dental</option>
                <option value="Plastic Surgery">Plastic Surgery</option>
                <option value="Luxury Real Estate">Luxury Real Estate</option>
                <option value="Property Management">Property Management</option>
                <option value="Luxury Auto">Luxury Auto</option>
                <option value="Other">Other</option>
              </select>
            </div>
            <div className="enterprise-form-field">
              <label className="enterprise-form-label">Estimated abandoned leads / month</label>
              <input type="text" className="enterprise-form-input" value={formData.leadVolume} onChange={update('leadVolume')} placeholder="e.g. 1,500" />
            </div>
          </div>

          <div className="enterprise-form-row">
            <div className="enterprise-form-field">
              <label className="enterprise-form-label">Phone</label>
              <input type="tel" className="enterprise-form-input" value={formData.phone} onChange={update('phone')} placeholder="(214) 555-1234" />
              <p style={{ fontSize: "0.75rem", color: "#9c9ca4", lineHeight: 1.55, marginTop: "0.45rem" }}>
                By providing your phone number you agree ReCapture may text you about your inquiry. Message and data rates may apply. Reply STOP to opt out, HELP for help. See our <a href="/terms" style={{ color: "#ff6b35" }}>Terms</a> and <a href="/privacy" style={{ color: "#ff6b35" }}>Privacy Policy</a>.
              </p>
            </div>
            <div className="enterprise-form-field">
              <label className="enterprise-form-label">Best time to talk</label>
              <input type="text" className="enterprise-form-input" value={formData.bestTime} onChange={update('bestTime')} placeholder="Weekday mornings CST" />
            </div>
          </div>

          <div className="enterprise-form-field enterprise-form-field-full">
            <label className="enterprise-form-label">Anything else we should know?</label>
            <textarea className="enterprise-form-textarea" rows={4} value={formData.message} onChange={update('message')} placeholder="Current tools, integration needs, timing, etc." />
          </div>

          {error && <div className="enterprise-form-error">{error}</div>}

          <button type="submit" className="enterprise-form-submit" disabled={submitting}>
            {submitting ? 'Sending...' : 'Submit inquiry'}
          </button>

          <p className="enterprise-form-fineprint">
            Or call our concierge line: <a href="tel:+18886060630">(888) 606-0630</a>
          </p>
        </form>
      </div>
    </section>
  )
}

// The feature matrix describes the four tiers above Group, so the
// mobile cards must walk the same four in the same order as the
// columns. Walking all five shifted every card by one.
const MATRIX_TIERS = TIERS.slice(1)

export default function EnterprisePage() {
  return (
    <div className="enterprise-page ent2">
      <BlogNav />
      <ScrollReveal />

      <section className="ent2-hero">
        <div className="ent2-wrap">
          <p className="ent2-eyebrow">Enterprise</p>
          <h1 className="ent2-headline">
            Recovery across <span className="ent2-muted">every location you run.</span>
          </h1>
          <p className="ent2-sub">
            Past four locations a deployment stops being a plan and starts being a
            rollout. Pricing is set by footprint, installation is done for you, and
            the BAA is executed up front rather than on request.
          </p>
        </div>
      </section>

      <section className="ent2-ladder">
        <EnterpriseLadder />
      </section>

      {/* ROI ANCHOR */}
      <section className="ent2-roi reveal">
        <div className="ent2-wrap">
          <p className="ent2-eyebrow">The ROI math at scale</p>
          <h2 className="ent2-h2">
            Run the arithmetic <span className="ent2-muted">on your own numbers.</span>
          </h2>
          <p className="ent2-lede">
            Here is the shape of it for a thirty-location group. Swap in what you
            know about your own business and the method holds.
          </p>

          <dl className="ent2-figures">
            <div className="ent2-figure">
              <dt className="ent2-figure-num">30</dt>
              <dd className="ent2-figure-label">Locations</dd>
            </div>
            <div className="ent2-figure">
              <dt className="ent2-figure-num">60</dt>
              <dd className="ent2-figure-label">Abandoned inquiries per location each month</dd>
            </div>
            <div className="ent2-figure">
              <dt className="ent2-figure-num">$4,000</dt>
              <dd className="ent2-figure-label">Average case value for this example</dd>
            </div>
            <div className="ent2-figure ent2-figure-sum">
              <dt className="ent2-figure-num">$8.64M</dt>
              <dd className="ent2-figure-label">At a 10% recovery rate, annually</dd>
            </div>
          </dl>

          <p className="ent2-fineprint">
            30 locations &times; 60 inquiries &times; 12 months &times; 10% recovered
            &times; $4,000 = $8,640,000. The recovery rate is the one number we cannot
            know for you, and it depends on your follow-up more than on our software.
            We have used ten percent here because it is conservative, not because it
            is a result we are claiming.
          </p>
        </div>
      </section>

      {/* TIER CARDS */}
      {/* CONCIERGE LINE, Pre-tier authority builder */}
      <section className="ent2-concierge reveal">
        <div className="ent2-wrap">
          <p className="ent2-eyebrow">Talk it through directly</p>
          <h2 className="ent2-h2">
            Want to scope a deployment? <span className="ent2-muted">Call the concierge.</span>
          </h2>
          <p className="ent2-lede">
            Marissa, our AI concierge, answers this line. She will text you a custom
            proposal in 60 seconds based on your locations, integrations and timeline.
          </p>
          <a href="tel:+18886060630" className="ent2-phone">(888) 606-0630</a>
        </div>
      </section>


      {/* TESTIMONIALS, Trust signals before deep-dive matrix */}
      <section className="ent2-voices reveal">
        <div className="ent2-wrap">
          <p className="ent2-eyebrow">From operations teams like yours</p>
          <h2 className="ent2-h2">From the people <span className="ent2-muted">using it.</span></h2>

          <div className="ent2-quotes">
            <blockquote className="ent2-quote">
              <p>As a healthcare practice, every qualified lead matters. ReCapture showed us exactly who was falling through the cracks on our intake forms. The dashboard is clean, the data is actionable, and the setup took less than two minutes.</p>
              <footer>
                <strong>David M.</strong>
                <span>ESD Health</span>
              </footer>
            </blockquote>
            <blockquote className="ent2-quote">
              <p>We were leaving real money on the table every month, high-intent prospects starting forms and disappearing before submitting. ReCapture gave us visibility we never had, and the recovery emails started landing leads back in our pipeline within the first week. The ROI math was obvious by week two.</p>
              <footer>
                <strong>Sarah K.</strong>
                <span>Practice Director, DFW</span>
              </footer>
            </blockquote>
            <blockquote className="ent2-quote">
              <p>We run lead gen across multiple verticals and the drop-off between form views and submissions was always a black box. ReCapture opened that box. Now we see every lead that touches a form, and the ROI data makes reporting to stakeholders effortless.</p>
              <footer>
                <strong>Michael T.</strong>
                <span>3Con Partners</span>
              </footer>
            </blockquote>
          </div>
        </div>
      </section>

      {/* FEATURE MATRIX */}
      <section className="enterprise-matrix reveal">
        <div className="enterprise-matrix-inner">
          <p className="enterprise-matrix-eyebrow">Feature breakdown</p>
          <h2 className="enterprise-matrix-headline">What is included at each tier.</h2>

          {/* Desktop: grouped table */}
          <div className="enterprise-matrix-desktop">
            <div className="enterprise-matrix-header">
              <div className="enterprise-matrix-header-feature">Feature</div>
              <div className="enterprise-matrix-header-tier">Multi</div>
              <div className="enterprise-matrix-header-tier">Network</div>
              <div className="enterprise-matrix-header-tier">Scale</div>
              <div className="enterprise-matrix-header-tier">Custom</div>
            </div>
            {FEATURE_GROUPS.map(group => (
              <div key={group.name} className="enterprise-matrix-group">
                <div className="enterprise-matrix-group-name">{group.name}</div>
                {group.features.map(row => (
                  <div key={row.feature} className="enterprise-matrix-row">
                    <div className="enterprise-matrix-row-feature">{row.feature}</div>
                    {row.tiers.map((on, i) => (
                      <div key={i} className="enterprise-matrix-row-cell">
                        {on ? (
                          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#ff6b35" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-label="Included">
                            <polyline points="20 6 9 17 4 12"/>
                          </svg>
                        ) : (
                          <span className="enterprise-matrix-row-dash">None</span>
                        )}
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            ))}
          </div>

          {/* Mobile: per-tier stacked cards */}
          <div className="enterprise-matrix-mobile">
            {MATRIX_TIERS.map((tier, ti) => (
              <div key={tier.key} className={`enterprise-matrix-mcard ${tier.featured ? 'enterprise-matrix-mcard-featured' : ''}`}>
                <div className="enterprise-matrix-mcard-name">{tier.name}</div>
                <div className="enterprise-matrix-mcard-locations">{tier.locations}</div>
                {FEATURE_GROUPS.map(group => {
                  const includedFeatures = group.features.filter(f => f.tiers[ti])
                  if (includedFeatures.length === 0) return null
                  return (
                    <div key={group.name} className="enterprise-matrix-mcard-group">
                      <div className="enterprise-matrix-mcard-group-name">{group.name}</div>
                      <ul className="enterprise-matrix-mcard-list">
                        {includedFeatures.map(f => (
                          <li key={f.feature}>
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#ff6b35" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                              <polyline points="20 6 9 17 4 12"/>
                            </svg>
                            <span>{f.feature}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )
                })}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CONTACT CTA, Enterprise Inquiry Form */}
      <div id="enterprise-inquiry"></div>
      <EnterpriseInquirySection />

      <RelatedPages page="enterprise" />
      <Footer />
    </div>
  )
}
