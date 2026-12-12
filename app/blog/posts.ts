/**
 * The index of everything on /blog.
 *
 * This file exists because the index page used to be 303 lines of
 * copy-pasted inline styles: eighteen near-identical blocks, each
 * restating the same ten style objects. Adding a post meant duplicating
 * a block and hoping you changed every field. The content lives here
 * now and the page renders it.
 *
 * `category` is the specific tag shown on the article itself and is
 * deliberately granular, which is good for the reader and for search.
 * `group` is the coarse bucket the index filters by, because nineteen
 * posts across seventeen categories gives a filter where almost every
 * option returns one result.
 */

export type Post = {
  slug: string
  title: string
  excerpt: string
  category: string
  group: Group
  date: string
  published: string
  read: string
  image: string
  alt: string
}

export const GROUPS = [
  'Paid media',
  'Recovery',
  'Industries',
  'Agencies',
  'Privacy & compliance',
] as const

export type Group = (typeof GROUPS)[number]

/**
 * Topic hubs.
 *
 * The index filters by group in client state, which is good for a reader
 * already on the page and invisible to a search engine: there was no
 * address for "everything we have written about paid media", so there was
 * nothing for Google to rank and nothing for /paid-media to link to.
 * Each group now has a real page, and these are its words.
 */
export const GROUP_SLUG: Record<Group, string> = {
  'Paid media': 'paid-media',
  'Recovery': 'lead-recovery',
  'Industries': 'industries',
  'Agencies': 'agencies',
  'Privacy & compliance': 'privacy-and-compliance',
}

export const GROUP_META: Record<Group, { title: string; blurb: string; description: string }> = {
  'Paid media': {
    title: 'Paid media',
    blurb: 'Measurement, attribution and what the ad platforms can and cannot see. Most accounts are optimised against a number that is wrong, and the gap between cost per lead and cost per client is where budgets quietly disappear.',
    description: 'Writing on Google Ads and Meta measurement: conversion tracking, attribution, offline conversions, and the difference between cost per lead and cost per client.',
  },
  'Recovery': {
    title: 'Lead recovery',
    blurb: 'What happens to the people who start a form and never finish it, why nothing in a normal stack records them, and what it is worth to reach them.',
    description: 'Writing on form abandonment: why visitors leave mid-form, what it costs, and how abandoned inquiries get recovered.',
  },
  'Industries': {
    title: 'Industries',
    blurb: 'How this plays out in businesses where a single customer is worth four or five figures, from law firms to med spas to luxury property.',
    description: 'Form abandonment and lead recovery in high-ticket service businesses: legal, med spa, plastic surgery, luxury real estate and property management.',
  },
  'Agencies': {
    title: 'Agencies',
    blurb: 'Running paid media for other people, at the scale where logins, reporting and attribution stop being somebody else\u2019s problem.',
    description: 'Writing for agencies on lead recovery, client reporting, attribution and partnership models.',
  },
  'Privacy & compliance': {
    title: 'Privacy and compliance',
    blurb: 'Consent, TCPA, what counts as capture and what does not. The boring half that decides whether any of the rest is usable.',
    description: 'Writing on consent, TCPA, data capture and compliance for lead recovery and outbound follow-up.',
  },
}

export function postsInGroup(g: Group) {
  return POSTS.filter(p => p.group === g)
}

/* Newest first. */
export const POSTS: Post[] = [
  {
    slug: 'four-fields-that-break-forms',
    title: 'The Four Fields That Quietly Break Forms',
    excerpt: 'Most contact forms are not badly designed. They have one field on them that behaves differently than the person building it expects, usually on a phone, and it costs more than anything else on the page.',
    category: 'Product',
    group: 'Recovery',
    date: 'December 8, 2026',
    published: '2026-12-08',
    read: '8 min read',
    image: '/blog-four-fields.webp',
    alt: 'A hand holding a phone in near darkness, thumb paused over the screen',
  },
  {
    slug: 'one-field-doing-most-of-the-damage',
    title: 'There Is One Field on Your Form Doing Most of the Damage',
    excerpt: 'Analytics stops at the pageview. Your CRM starts at the submission. The part in between, where people give up and leave, is invisible to every tool you own. We built something that looks at it.',
    category: 'Product',
    group: 'Recovery',
    date: 'October 4, 2026',
    published: '2026-10-04',
    read: '7 min read',
    image: '/blog-breakpoint.webp',
    alt: 'A form with one field lit in the dark',
  },
  {
    slug: 'cheapest-leads-most-expensive-clients',
    title: 'Your Cheapest Leads Are Probably Your Most Expensive Clients',
    excerpt: 'Almost every ad account reports cost per lead. Almost none report cost per client. For a business where one customer is worth thousands, those two numbers routinely point in opposite directions, and the reporting makes the wrong one look like success.',
    category: 'Paid Media',
    group: 'Paid media',
    date: 'September 14, 2026',
    published: '2026-09-14',
    read: '7 min read',
    image: '/blog-cheapest-leads.webp',
    alt: 'Cost per lead and cost per client point in opposite directions',
  },
  {
    slug: 'your-best-channel-looks-like-your-worst',
    title: 'Your Best Channel Might Look Like Your Worst One',
    excerpt: 'Every attribution report you have ever read counts submissions. That sounds neutral until you notice what it does to channels that attract careful, expensive, slow-moving buyers: the ones who think before they type, and often stop halfway.',
    category: 'Attribution',
    group: 'Paid media',
    date: 'September 3, 2026',
    published: '2026-09-03',
    read: '6 min read',
    image: '/blog-best-channel.webp',
    alt: 'A crowd in near darkness, only a few faces catching the light',
  },
  {
    slug: 'thirty-clients-thirty-logins',
    title: 'Thirty Clients, Thirty Logins',
    excerpt: 'Most agency owners would happily add a recurring revenue line to a book they already service. What stops them usually is not margin, and it is not interest. It is the quiet operational weight of running one more tool across thirty separate client accounts.',
    category: 'Agencies',
    group: 'Agencies',
    date: 'August 27, 2026',
    published: '2026-08-27',
    read: '6 min read',
    image: '/blog-thirty-clients.webp',
    alt: 'A board of dozens of numbered keys',
  },
  {
    slug: 'ad-platforms-optimizing-on-a-fraction',
    title: 'Your Ad Platforms Are Optimizing on a Fraction of Your Demand',
    excerpt: 'Meta and Google only find out that someone wanted what you sell when that person presses submit. Everyone who started your form and walked away is invisible to them. That gap is not a reporting problem: it is a training-data problem, and it compounds every day your campaigns keep running.',
    category: 'Paid Media',
    group: 'Paid media',
    date: 'August 20, 2026',
    published: '2026-08-20',
    read: '7 min read',
    image: '/blog-ad-platforms-fraction.webp',
    alt: 'Aerial view of a housing development at dusk with only a few lights on',
  },
  {
    slug: 'lead-recovery-or-keylogger',
    title: 'Is It Lead Recovery, or Is It a Keylogger? How to Tell the Difference',
    excerpt: 'Form-abandonment recovery and keystroke logging can look identical in a demo. They are not the same thing, and the difference is where your legal exposure lives. Here are four questions that get a straight answer from any vendor.',
    category: 'Privacy',
    group: 'Privacy & compliance',
    date: 'August 14, 2026',
    published: '2026-08-14',
    read: '6 min read',
    image: '/blog-lead-recovery-keylogger.webp',
    alt: 'How to tell honest form-abandonment recovery from keystroke logging',
  },
  {
    slug: 'can-a-law-firm-follow-up-on-an-abandoned-intake-form',
    title: 'Can a Law Firm Follow Up on an Intake Form Nobody Submitted?',
    excerpt: 'Someone started your intake form at nine on a Sunday night and left halfway through. You have their name and their email. The marketing answer is obvious. The ethics answer is the one that matters, so before deploying to a Texas firm, we went and read the rule.',
    category: 'Compliance & Legal',
    group: 'Privacy & compliance',
    date: 'August 9, 2026',
    published: '2026-08-09',
    read: '8 min read',
    image: '/blog-rule-703.webp',
    alt: 'A single lit window at night',
  },
  {
    slug: 'why-law-firms-leak-their-best-cases',
    title: 'The $2M Intake Form: Why Law Firms Leak Their Best Cases Before the First Call',
    excerpt: 'Legal is the highest-stakes form-abandonment vertical in America. A single case is worth fifty thousand to five million dollars. And the intake form is exactly where firms lose their most valuable prospects, before the first phone call ever happens.',
    category: 'Legal Marketing',
    group: 'Industries',
    date: 'July 30, 2026',
    published: '2026-07-30',
    read: '8 min read',
    image: '/blog-law-firms-intake.webp',
    alt: 'Why law firms leak their best cases at the intake form',
  },
  {
    slug: 'agency-partnership-revenue-recovery',
    title: 'Why the Best Agencies Are Adding Revenue Recovery to Their Retainer Structures',
    excerpt: 'There is a quiet shift happening at the top of the boutique agency market. The shops that used to compete on creative are now competing on measurable revenue outcomes their clients can attribute directly to the partnership, and form-abandonment recovery is the layer making it possible.',
    category: 'Agency Partnerships',
    group: 'Agencies',
    date: 'July 17, 2026',
    published: '2026-07-17',
    read: '8 min read',
    image: '/blog-agency-partnership.webp',
    alt: 'Marketing agency partnership revenue recovery',
  },
  {
    slug: 'why-pre-construction-condo-inquiries-leak',
    title: 'Why Pre-Construction Condo Inquiries Leak at the Sales Gallery Level',
    excerpt: 'The buyer researched your tower for six months, walked through three comparable projects, submitted a reservation form at 9:47 PM on a Sunday, and never heard back before Monday morning\'s meeting with your competitor down the street.',
    category: 'Pre-Construction Condo',
    group: 'Industries',
    date: 'July 14, 2026',
    published: '2026-07-14',
    read: '8 min read',
    image: '/blog-preconstruction-condos.webp',
    alt: 'Pre-construction luxury condominium tower at dusk',
  },
  {
    slug: 'why-luxury-real-estate-leads-disappear',
    title: 'Why Luxury Real Estate Leads Disappear Before the First Showing',
    excerpt: 'The buyer who spent three weeks researching your listing submitted an inquiry at 8 PM on a Sunday. By Monday morning, they were already touring with someone else.',
    category: 'Luxury Real Estate',
    group: 'Industries',
    date: 'July 6, 2026',
    published: '2026-07-06',
    read: '7 min read',
    image: '/blog-luxury-real-estate.webp',
    alt: 'Luxury real estate property at dusk',
  },
  {
    slug: 'why-med-spa-leads-vanish-after-hours',
    title: 'Why Med Spa Leads Vanish After Hours, and What It Costs You',
    excerpt: 'The aesthetics inquiry that arrives at 9 PM on a Saturday is the most valuable you\'ll get, and the most likely to disappear before you ever see it.',
    category: 'Med Spa & Aesthetics',
    group: 'Industries',
    date: 'June 11, 2026',
    published: '2026-06-11',
    read: '7 min read',
    image: '/blog-medspa-after-hours.jpg',
    alt: 'Med spa treatment room at dusk',
  },
  {
    slug: 'form-abandonment-at-scale',
    title: 'Form Abandonment at Scale: The Math Changes at 10, 100, and 500 Locations',
    excerpt: 'Every multi-location operator knows how many leads come in. Almost none have a number for how many never show up.',
    category: 'Revenue Recovery',
    group: 'Recovery',
    date: 'June 2, 2026',
    published: '2026-06-02',
    read: '8 min read',
    image: '/blog-form-abandonment-at-scale.jpg',
    alt: 'Form abandonment at scale visualization',
  },
  {
    slug: 'mobile-form-abandonment-is-different',
    title: 'Why Mobile Form Abandonment Is Different (And Why Most Recovery Tools Miss It)',
    excerpt: 'Mobile drives the majority of inbound inquiries for most service businesses. The form recovery tools they use were built for desktop browsers and miss how mobile users actually leave.',
    category: 'Mobile UX',
    group: 'Recovery',
    date: 'May 18, 2026',
    published: '2026-05-18',
    read: '8 min read',
    image: '/blog-mobile-abandonment.webp',
    alt: 'Mobile form abandonment is different',
  },
  {
    slug: 'the-form-abandonment-compliance-problem',
    title: 'The Form Abandonment Compliance Problem (and How We Solved It)',
    excerpt: 'Most form abandonment tools were built before the laws caught up. Here is what changed in 2025, what it means for your business, and how ReCapture handles compliance differently from the competitors who pretend the problem does not exist.',
    category: 'Compliance & Legal',
    group: 'Privacy & compliance',
    date: 'May 8, 2026',
    published: '2026-05-08',
    read: '8 min read',
    image: '/blog-compliance-problem.webp',
    alt: 'Compliance and legal infrastructure for form abandonment recovery',
  },
  {
    slug: 'ai-voice-callbacks-form-abandonment',
    title: 'The First Minute Is Worth More Than the Next Hour',
    excerpt: 'Your leads are abandoning forms right now. By the time your team follows up, they have already booked with someone else. What if you could call them back in 60 seconds, automatically?',
    category: 'AI Voice Technology',
    group: 'Recovery',
    date: 'April 22, 2026',
    published: '2026-04-22',
    read: '6 min read',
    image: '/blog-ai-voice-callbacks.webp',
    alt: 'AI voice callback: phone ringing on desk',
  },
  {
    slug: 'five-minute-follow-up-rule',
    title: 'The 5-Minute Follow-Up Rule: Speed to Lead Wins Every Time',
    excerpt: 'A lead that fills out your contact form is at peak interest the moment they hit submit. Every minute you wait, that interest cools. Here is what the data says, and what you can do about it.',
    category: 'Lead Recovery',
    group: 'Recovery',
    date: 'April 17, 2026',
    published: '2026-04-17',
    read: '6 min read',
    image: '/blog-speed-to-lead.webp',
    alt: 'Speed to lead follow up',
  },
  {
    slug: 'google-analytics-form-conversions',
    title: 'Why Google Analytics Is Lying About Your Form Conversions',
    excerpt: 'You\'re measuring traffic in and submissions out. But nobody is measuring what happens in between, and that\'s where the money is.',
    category: 'Analytics',
    group: 'Paid media',
    date: 'April 10, 2026',
    published: '2026-04-10',
    read: '6 min read',
    image: '/blog-ga-lying.webp',
    alt: 'Broken analytics dashboard',
  },
  {
    slug: 'hidden-cost-of-form-abandonment',
    title: 'The Hidden Cost of Form Abandonment',
    excerpt: 'You\'re spending thousands driving traffic to your website. But what happens after someone clicks your contact form?',
    category: 'Revenue Recovery',
    group: 'Recovery',
    date: 'April 7, 2026',
    published: '2026-04-01',
    read: '7 min read',
    image: '/blog-form-abandonment.webp',
    alt: 'Form abandonment visualization',
  },
]

export const FEATURED = POSTS[0]
export const REST = POSTS.slice(1)
