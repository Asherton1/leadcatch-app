'use client'

import { useState } from 'react'
import './fit-slats.css'

/**
 * The verticals, as something only somebody who has run these accounts
 * could write.
 *
 * It was a two column list of seven industry names, which is the least
 * interesting thing a consultant can put on a page. Every line below is
 * about WHEN demand arrives and what that does to an account, because
 * that is the part a prospect recognises from their own business and
 * cannot get from a brochure.
 *
 * No results, no figures, no claims. Only the shape of the problem.
 */

type Fit = { name: string; when: string; so: string }

const FITS: Fit[] = [
  {
    name: 'Law firms',
    when: 'Inquiries arrive at night and on Sunday evenings, because the accident, the argument or the diagnosis happened then. Nobody schedules the worst day of their life for Tuesday at ten.',
    so: 'Which means the intake team is asleep for most of the demand, and the firm judges its campaigns on the fraction that waited until morning.',
  },
  {
    name: 'Med spas and aesthetics',
    when: 'Consultation requests come from a phone, after hours, usually on somebody’s second or third visit to the site rather than their first.',
    so: 'So the click that gets credited is almost never the click that did the work, and the budget follows the wrong one.',
  },
  {
    name: 'Plastic surgery',
    when: 'A long, quiet research period, then a form started and abandoned several times over weeks before anyone fills it in.',
    so: 'A platform that only ever hears about the final submission is learning from one moment in a decision that took a month.',
  },
  {
    name: 'Custom home builders',
    when: 'Two people decide, rarely at the same keyboard, and the inquiry is often started by one and finished by the other.',
    so: 'The journey looks like two unrelated visitors, and the half that never finished looks like a bounce.',
  },
  {
    name: 'Luxury real estate',
    when: 'Sunday evening after dinner, with the listing open on a large screen and the house quiet.',
    so: 'Weekend demand against a weekday response, and a cost per lead that looks fine right up until you count what signed.',
  },
  {
    name: 'Property management',
    when: 'Tour requests and leasing inquiries in bursts, tied to move-out dates rather than to anything you control.',
    so: 'Spend that is steady against demand that is not, so the account is overpaying in the quiet weeks and underfunded in the loud ones.',
  },
  {
    name: 'Dental and healthcare',
    when: 'Somebody in discomfort, on a phone, filling in a form they would rather not be filling in at all.',
    so: 'Every extra field is a reason to stop, and the ones who stop were often the ones in the most pain.',
  },
]

export default function FitSlats() {
  const [open, setOpen] = useState<number | null>(null)

  return (
    <div className="fit">
      {FITS.map((f, i) => {
        const isOpen = open === i
        return (
          <div className={'fit-row' + (isOpen ? ' is-open' : '')} key={f.name}>
            <button
              type="button"
              className="fit-head"
              aria-expanded={isOpen}
              onClick={() => setOpen(isOpen ? null : i)}
            >
              <span className="fit-n">{String(i + 1).padStart(2, '0')}</span>
              <span className="fit-name">{f.name}</span>
              <span className="fit-mark" aria-hidden="true" />
            </button>
            <div className="fit-body">
              <div>
                <div className="fit-copy">
                  <p className="fit-when">{f.when}</p>
                  <p className="fit-so">{f.so}</p>
                </div>
              </div>
            </div>
          </div>
        )
      })}
    </div>
  )
}
