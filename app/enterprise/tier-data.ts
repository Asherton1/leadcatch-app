/**
 * The enterprise ladder.
 *
 * Three of these tiers used to all be called "Enterprise" and differed
 * only by the location count printed underneath, so a buyer had no way
 * to say which one they were on. They now have names.
 *
 * `href` is the one place the buying route is decided. Today Scale
 * goes straight to Stripe and the rest go to the inquiry form; moving
 * any tier from one to the other is a one-line change here.
 */

export const INQUIRY = '#enterprise-inquiry'

export type Tier = {
  key: string
  name: string
  price: string
  locations: string
  min: number
  headline: string
  featured?: boolean
  href: string
  bullets: string[]
}

export const TIERS: Tier[] = [
  {
    key: 'group',
    name: 'Group',
    price: '$897',
    locations: '2 to 4 locations',
    min: 2,
    headline: 'For practices that outgrew a single site.',
    href: '/signup?plan=group',
    bullets: [
      'Everything in Pro, across every location',
      'One rolled-up dashboard across all sites',
      'Per-location reporting and analytics',
      'Custom-branded recovery emails per site',
      'White-glove onboarding and installation',
      'BAA included',
      'Dedicated account manager',
    ],
  },
  {
    key: 'starter',
    name: 'Multi',
    price: '$1,997',
    locations: '5 to 8 locations',
    min: 5,
    headline: 'For groups stepping into multi-location.',
    href: INQUIRY,
    bullets: [
      'Everything in Group',
      'Priority support',
      'AI voice callback across all locations (beta)',
      'Free Form Audit reports for your clients',
    ],
  },
  {
    key: 'growth',
    name: 'Network',
    price: '$3,997',
    locations: '9 to 16 locations',
    min: 9,
    headline: 'For established multi-location practices.',
    featured: true,
    href: INQUIRY,
    bullets: [
      'Everything in Multi',
      'Quarterly executive review with founder',
      'Custom AI agent voice per region',
      'Priority API access',
      'Slack Connect channel with our team',
    ],
  },
  {
    key: 'scale',
    name: 'Scale',
    price: '$6,997',
    locations: '17 to 30 locations',
    min: 17,
    headline: 'For franchise systems and large groups.',
    href: 'https://buy.stripe.com/5kQaEZ3I13CX8wtfDzd7q08',
    bullets: [
      'Everything in Network',
      'Custom AI voice agent per location',
      'Executive roll-up reports',
      'Dedicated success engineer',
      'Custom integration builds',
      'Monthly strategy calls with founder',
      'Multi-region call routing',
    ],
  },
  {
    key: 'custom',
    name: 'Custom',
    price: 'Custom',
    locations: '31+ locations',
    min: 31,
    headline: 'For enterprise systems and franchises with national reach.',
    href: INQUIRY,
    bullets: [
      'Everything in Scale',
      'White-label dashboard with your branding',
      'Custom integrations (any platform)',
      'Executive SLA with named contacts',
      'Quarterly business reviews',
    ],
  },
]
