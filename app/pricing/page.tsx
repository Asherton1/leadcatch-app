'use client'

import BlogNav from '../components/BlogNav'
import ScrollReveal from '../components/ScrollReveal'
import Footer from '../components/Footer'
import RelatedPages from '../components/RelatedPages'
import PlanResolver from '../components/PlanResolver'
import PricingFAQ from '../components/PricingFAQ'
import Link from 'next/link'
import '../blog/blog.css'
import '../landing.css'
import './pricing-rebuild.css'

const PROMISES = [
  ['7-day free trial', 'Full access for seven days. No card gymnastics.'],
  ['No setup fees', 'Nothing to pay before the trial ends.'],
  ['Cancel anytime', 'No long-term contract on any plan.'],
  ['HIPAA-ready data handling', 'Contact fields only. Sensitive fields excluded at the code level.'],
  ['BAA on request', 'Available on any plan, included on Enterprise.'],
  ['US-based support', 'Real people, same-day on anything blocking.'],
]

export default function PricingPage() {
  return (
    <div className="pricing-page pr2">
      <BlogNav />
      <ScrollReveal />

      <section className="pr2-hero">
        <div className="pr2-wrap">
          <p className="pr2-eyebrow">Pricing</p>
          <h1 className="pr2-headline">
            Plans that pay <span className="pr2-muted">for themselves.</span>
          </h1>
          <p className="pr2-sub">
            A single recovered lead from a med spa, dental practice, or property
            management company can be worth $1,500 to $10,000. Pricing runs on one
            number: how many locations you have.
          </p>
        </div>
      </section>

      <section className="pr2-plans">
        <PlanResolver />
      </section>

      <section className="pr2-math reveal">
        <div className="pr2-wrap">
          <p className="pr2-eyebrow">The math</p>
          <h2 className="pr2-h2">
            One recovered inquiry <span className="pr2-muted">covers the month.</span>
          </h2>
          <p className="pr2-lede">
            Pro costs $397 a month. Here is what a single inquiry is worth in the
            categories we work in most.
          </p>

          <dl className="pr2-figures">
            <div className="pr2-figure">
              <dt className="pr2-figure-num">$2,800</dt>
              <dd className="pr2-figure-label">Average med spa client</dd>
            </div>
            <div className="pr2-figure">
              <dt className="pr2-figure-num">$1,900</dt>
              <dd className="pr2-figure-label">Average dental patient</dd>
            </div>
            <div className="pr2-figure">
              <dt className="pr2-figure-num">$3,200</dt>
              <dd className="pr2-figure-label">Average property management lease, per year</dd>
            </div>
          </dl>
        </div>
      </section>

      <section className="pr2-promises reveal">
        <div className="pr2-wrap">
          <p className="pr2-eyebrow">Included in every plan</p>
          <h2 className="pr2-h2">
            Real things, in writing. <span className="pr2-muted">No asterisks.</span>
          </h2>

          <div className="pr2-promise-grid">
            {PROMISES.map(([title, desc]) => (
              <div className="pr2-promise" key={title}>
                <h3 className="pr2-promise-title">{title}</h3>
                <p className="pr2-promise-desc">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <PricingFAQ />

      <section className="pr2-faq reveal">
        <div className="pr2-wrap">
          <h2 className="pr2-h2">Still have questions?</h2>
          <p className="pr2-lede">
            Billing, data handling, what happens at the end of the trial. It is all
            written down.
          </p>
          <Link href="/faq" className="pr2-faq-link">
            Browse the full FAQ <span aria-hidden="true">&rarr;</span>
          </Link>
        </div>
      </section>

      <RelatedPages page="pricing" />
      <Footer />
    </div>
  )
}
