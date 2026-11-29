'use client'

import { useState } from 'react'
import Link from 'next/link'
import { FEATURE_INFO, PRO_FEATURES, GROUP_FEATURES } from './plan-data'
import './plan-resolver.css'

/**
 * Pricing, resolved from the one number the buyer already knows.
 *
 * The page used to show plans side by side and leave you to work out
 * which one you were. Every plan here is priced on location count, so
 * the page asks for that and answers with a single plan. Above four
 * locations it stops selling and hands you to /enterprise, which owns
 * the rest of the ladder.
 */

const PRO_MONTHLY = 397
const PRO_ANNUAL = 337 // 15% off, billed annually
const GROUP_MONTHLY = 897

type Resolved = {
  kind: 'plan' | 'handoff'
  name: string
  scope: string
  price: string
  period: string
  note: string
  desc: string
  features: string[]
  cta: { label: string; href: string }
}

function resolve(locations: number, annual: boolean): Resolved {
  if (locations === 1) {
    return {
      kind: 'plan',
      name: 'Pro',
      scope: 'One website',
      price: '$' + (annual ? PRO_ANNUAL : PRO_MONTHLY),
      period: '/ mo',
      note: annual ? 'Billed annually. 15% below the monthly rate.' : 'Billed monthly. Cancel anytime.',
      desc: 'Everything you need on one website. Partial inquiries captured the moment someone abandons your form, scored by intent, with recovery running automatically and every lead attributed back to the campaign that produced it.',
      features: PRO_FEATURES,
      cta: { label: 'Start your 7-day free trial', href: '/signup?plan=pro' },
    }
  }
  if (locations <= 4) {
    return {
      kind: 'plan',
      name: 'Group',
      scope: locations + ' locations',
      price: '$' + GROUP_MONTHLY,
      period: '/ mo',
      // Group is one rate. Saying otherwise under a "save 15%" toggle
      // would be a promise the checkout does not keep.
      note: 'One rate for two to four locations, monthly or annual.',
      desc: 'Every location on one account, with a rolled-up dashboard across all of them and reporting broken out per site. Recovery emails send under each location’s own name.',
      features: GROUP_FEATURES,
      cta: { label: 'Start your 7-day free trial', href: '/signup?plan=group' },
    }
  }
  return {
    kind: 'handoff',
    name: 'Enterprise',
    scope: 'Five or more locations',
    price: 'from $1,997',
    period: '/ mo',
    note: 'Priced by footprint, from five locations up to franchise systems.',
    desc: 'Past four locations the deployment stops being a plan and starts being a rollout: installation across every site, a BAA executed up front, and a named person on your account. Pricing is set by how many locations you run.',
    features: [],
    cta: { label: 'See the enterprise ladder', href: '/enterprise' },
  }
}

const CHOICES = [1, 2, 3, 4, 5]

export default function PlanResolver() {
  const [locations, setLocations] = useState(1)
  const [annual, setAnnual] = useState(false)
  const [openFeature, setOpenFeature] = useState<string | null>(null)

  const plan = resolve(locations, annual)
  const isHandoff = plan.kind === 'handoff'

  return (
    <div className="pr">
      {/* ---- the one question ---- */}
      <div className="pr-ask">
        <p className="pr-ask-label" id="pr-ask-label">How many locations do you run?</p>
        <div
          className="pr-choices"
          role="radiogroup"
          aria-labelledby="pr-ask-label"
          style={{ '--n': CHOICES.length, '--i': locations - 1 } as React.CSSProperties}
        >
          <span className="pr-thumb" aria-hidden="true" />
          {CHOICES.map(n => (
            <button
              key={n}
              type="button"
              role="radio"
              aria-checked={locations === n}
              className={'pr-choice' + (locations === n ? ' is-on' : '')}
              onClick={() => setLocations(n)}
            >
              {n === 5 ? '5+' : n}
            </button>
          ))}
        </div>
      </div>

      {/* ---- the answer ---- */}
      <div className={'pr-plan' + (isHandoff ? ' is-handoff' : '')}>
        <div className="pr-plan-head">
          <div className="pr-plan-id">
            <span className="pr-plan-name">{plan.name}</span>
            <span className="pr-plan-scope">{plan.scope}</span>
          </div>

          {!isHandoff && locations === 1 && (
            <div className="pr-billing" role="radiogroup" aria-label="Billing period">
              <button
                type="button"
                role="radio"
                aria-checked={!annual}
                className={'pr-bill' + (!annual ? ' is-on' : '')}
                onClick={() => setAnnual(false)}
              >
                Monthly
              </button>
              <button
                type="button"
                role="radio"
                aria-checked={annual}
                className={'pr-bill' + (annual ? ' is-on' : '')}
                onClick={() => setAnnual(true)}
              >
                Annual <span className="pr-save">save 15%</span>
              </button>
            </div>
          )}
        </div>

        <div className="pr-price">
          <span className="pr-price-num">{plan.price}</span>
          <span className="pr-price-period">{plan.period}</span>
        </div>
        <p className="pr-note">{plan.note}</p>

        <p className="pr-desc">{plan.desc}</p>

        <Link href={plan.cta.href} className={'pr-cta' + (isHandoff ? ' pr-cta-quiet' : '')}>
          {plan.cta.label} <span aria-hidden="true">&rarr;</span>
        </Link>
      </div>

      {/* ---- what that buys ---- */}
      {!isHandoff && (
        <div className="pr-included">
          <div className="pr-included-head">
            <span className="pr-included-label">What is included</span>
            <span className="pr-included-count">{plan.features.length}</span>
          </div>

          <ul className="pr-feats">
            {plan.features.map(f => {
              const info = FEATURE_INFO[f]
              const open = openFeature === f
              return (
                <li key={f} className={'pr-feat' + (info ? ' has-info' : '') + (open ? ' is-open' : '')}>
                  {info ? (
                    <button
                      type="button"
                      className="pr-feat-btn"
                      aria-expanded={open}
                      onClick={() => setOpenFeature(open ? null : f)}
                    >
                      <span className="pr-feat-name">{f}</span>
                      <span className="pr-feat-mark" aria-hidden="true" />
                    </button>
                  ) : (
                    <span className="pr-feat-name">{f}</span>
                  )}
                  {info && open && <p className="pr-feat-info">{info}</p>}
                </li>
              )
            })}
          </ul>
        </div>
      )}
    </div>
  )
}
