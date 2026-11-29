'use client'

import { useState } from 'react'
import Link from 'next/link'
import { TIERS, INQUIRY } from '../enterprise/tier-data'
// Same stylesheet the pricing page's resolver uses, so the two pages
// are the same control rather than two things that look similar.
import './plan-resolver.css'
import './enterprise-ladder.css'

/**
 * The enterprise ladder, resolved from location count.
 *
 * /pricing answers for one to four locations and hands off here. This
 * picks up at the same question so the buyer never has to re-read a
 * grid of five cards to work out which row they are on.
 */

const isExternal = (href: string) => href.startsWith('http')

export default function EnterpriseLadder() {
  // Opens on Multi, because /pricing sends people here at five.
  const [i, setI] = useState(1)
  const t = TIERS[i]
  const toForm = t.href === INQUIRY

  return (
    <div className="pr el">
      <div className="pr-ask">
        <p className="pr-ask-label" id="el-ask">How many locations do you run?</p>
        <div
          className="pr-choices"
          role="radiogroup"
          aria-labelledby="el-ask"
          style={{ '--n': TIERS.length, '--i': i } as React.CSSProperties}
        >
          <span className="pr-thumb" aria-hidden="true" />
          {TIERS.map((tier, n) => (
            <button
              key={tier.key}
              type="button"
              role="radio"
              aria-checked={i === n}
              className={'pr-choice el-choice' + (i === n ? ' is-on' : '')}
              onClick={() => setI(n)}
            >
              {tier.locations.replace(' locations', '').replace(' to ', '–')}
            </button>
          ))}
        </div>
      </div>

      <div className="pr-plan">
        <div className="pr-plan-head">
          <div className="pr-plan-id">
            <span className="pr-plan-name">{t.name}</span>
            <span className="pr-plan-scope">{t.locations}</span>
            {t.featured && <span className="el-tag">Most common</span>}
          </div>
        </div>

        <div className="pr-price">
          <span className="pr-price-num">{t.price}</span>
          {t.price !== 'Custom' && <span className="pr-price-period">/ mo</span>}
        </div>
        <p className="pr-note">
          {t.price === 'Custom'
            ? 'Scoped against your footprint, integrations and rollout timeline.'
            : 'Covers every location in this band. No per-site subscription.'}
        </p>

        <p className="pr-desc">{t.headline}</p>

        {isExternal(t.href) ? (
          <a className="pr-cta" href={t.href}>
            Start your 7-day free trial <span aria-hidden="true">&rarr;</span>
          </a>
        ) : toForm ? (
          <a className="pr-cta" href={INQUIRY}>
            Scope this deployment <span aria-hidden="true">&rarr;</span>
          </a>
        ) : (
          <Link className="pr-cta" href={t.href}>
            Start your 7-day free trial <span aria-hidden="true">&rarr;</span>
          </Link>
        )}

        {t.key === 'group' && (
          <p className="el-aside">
            Group is also on the <Link href="/pricing">main pricing page</Link>, where
            it sits alongside the single-site plan.
          </p>
        )}
      </div>

      <div className="pr-included">
        <div className="pr-included-head">
          <span className="pr-included-label">What {t.name} includes</span>
          <span className="pr-included-count">{t.bullets.length}</span>
        </div>
        <ul className="pr-feats el-feats">
          {t.bullets.map(b => (
            <li className="pr-feat" key={b}>
              <span className="pr-feat-name">{b}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
