import Link from 'next/link'
import BlogNav from '../components/BlogNav'
import ScrollReveal from '../components/ScrollReveal'
import '../landing.css'
// dir-primary and dir-ghost live here. The CTA uses the site's own button
// classes rather than hardcoding white on orange, which fails contrast at
// 2.84:1, so whatever the site settles on, this page follows it.
import '../direction.css'
import './why-us-rebuild.css'
import Footer from '../components/Footer'
import Knowables from '../components/Knowables'
import RelatedPages from '../components/RelatedPages'
import WhyUsAccordion from '../components/WhyUsAccordion'
import TakedownCards from '../components/TakedownCards'
import CompareMatrix, { type CompareSection } from '../components/CompareMatrix'

export const metadata = {
  title: 'Why ReCapture vs Podium, GoHighLevel & CartStack',
  description: 'How ReCapture compares to Podium, GoHighLevel, and CartStack for form abandonment recovery. Built for multi-location businesses where a recovered lead is worth $1,500 to $10,000.',
  keywords: 'ReCapture vs Podium, ReCapture vs GoHighLevel, form abandonment recovery, multi-location lead recovery, enterprise form tracking',
  alternates: { canonical: '/why-us' },
  openGraph: {
    title: 'Why ReCapture vs Podium, GoHighLevel & CartStack',
    description: 'How ReCapture compares for form abandonment recovery. Built for multi-location businesses where a recovered lead is worth $1,500 to $10,000.',
    url: 'https://www.userecapture.com/why-us',
    siteName: 'ReCapture',
    type: 'website',
    images: [{
      url: 'https://www.userecapture.com/api/og?title=Why%20ReCapture%20vs%20The%20Rest&eyebrow=Why%20ReCapture',
      width: 1200,
      height: 630,
      alt: 'ReCapture',
    }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Why ReCapture vs Podium, GoHighLevel & CartStack',
    description: 'Built for multi-location businesses where a recovered lead is worth $1,500-$10,000.',
    images: ['https://www.userecapture.com/api/og?title=Why%20ReCapture%20vs%20The%20Rest&eyebrow=Why%20ReCapture'],
  },
}

const COLUMNS = ['ReCapture', 'Podium', 'GoHighLevel', 'CartStack']

// values are in COLUMNS order, ours first.
const sections: CompareSection[] = [
  {
    category: 'Capture',
    rows: [
      { label: 'Partial form capture', values: [true, 'Surveys only', true, 'Cart fields only'] },
      { label: 'Exit-intent capture', values: [true, false, false, true] },
      { label: 'Mid-field data capture', values: [true, false, false, false] },
      { label: 'Lead scoring (hot/warm/cold)', values: [true, false, false, false] },
    ],
  },
  {
    category: 'Recovery & Alerts',
    rows: [
      { label: 'Auto-recovery emails', values: [true, false, true, true] },
      { label: 'Instant SMS lead alerts (to staff)', values: [true, false, false, false] },
      { label: 'AI voice callback (60 seconds, beta)', values: [true, false, false, false] },
    ],
  },
  {
    category: 'Intelligence',
    rows: [
      { label: 'Live visitor tracking', values: [true, false, false, false] },
      { label: 'Field-level drop-off analysis', values: [true, false, false, false] },
      { label: 'Inquiry timing breakdown', values: [true, false, false, false] },
      { label: 'Recovery funnel reporting', values: [true, false, false, false] },
      { label: 'Configurable comparison windows', values: [true, false, false, false] },
      { label: 'CSV export with filters applied', values: [true, false, false, false] },
    ],
  },
  {
    category: 'Built for Service Business',
    rows: [
      { label: 'Multi-location dashboard', values: [true, false, false, false] },
      { label: 'HIPAA-ready + BAA', values: ['All plans', '$297/mo add-on', false, false] },
      { label: 'Weekly client reports', values: [true, false, false, false] },
    ],
  },
  {
    category: 'Pricing & Setup',
    rows: [
      { label: 'Transparent pricing', values: ['$397-$1,997+/mo', 'Quote only', '$297-497/mo', '$39-169/mo'] },
      { label: 'Free trial', values: ['7 days', 'None listed', '14 days', '14 days'] },
    ],
  },
]

export default function WhyUsPage() {
  return (
    <div className="wu">
      <BlogNav />
      <ScrollReveal />

      <section className="wu-hero">
        <div className="wu-wrap wu-hero-grid">
          <div className="wu-hero-copy">
            <p className="wu-eyebrow">Why us</p>
            <h1 className="wu-h1">
              Everything else starts at <span className="wu-muted">submit.</span>
            </h1>
            <p className="wu-sub">
              Podium tells you who messaged you. GoHighLevel follows up with the leads
              that arrived. CartStack recovers shopping carts. All three begin at the same
              instant, the moment somebody presses the button, which is the one moment
              that tells you nothing at all about the people who did not.
            </p>
          </div>

          {/* The argument, drawn. Six moments in one person filling a form,
              with the span each tool can actually see laid over them. Runs
              left to right on a desktop, where there is width to spend, and
              top to bottom on a phone, where there is not. */}
          <figure className="wu-axis" aria-hidden="true">
            <div className="wu-axis-span wu-axis-us">
              <b>ReCapture</b>
            </div>
            <ol className="wu-axis-steps">
              <li><span>Lands on your page</span></li>
              <li><span>Types a name</span></li>
              <li><span>Types an email</span></li>
              <li><span>Types a phone number</span></li>
              <li><span>Stops</span></li>
              <li><span>Presses submit</span></li>
            </ol>
            <div className="wu-axis-span wu-axis-them">
              <b>Podium, GoHighLevel and CartStack start here</b>
            </div>
            <figcaption className="wu-axis-note">
              Four of those six people never press the button.
            </figcaption>
          </figure>
        </div>
      </section>

      <section className="wu-sec">
        <div className="wu-wrap">
          <h2 className="wu-h2">Most of your demand never reaches a tool.</h2>
          <div className="wu-prose">
            <p>
              A CRM records the people who finished. Analytics counts the ones who
              arrived. Your ad platforms only ever learn from the ones who converted. So
              most of the people who wanted what you sell are, to every system you own,
              indistinguishable from somebody who landed on the wrong page and left.
            </p>
            <p>
              ReCapture starts one step earlier, and{' '}
              <strong>
                the capture is only half of it. Starting earlier is what the other tools
                are missing. What the ad platforms then learn from it is what none of
                them do at all.
              </strong>
            </p>
          </div>
          <div className="wu-exhibit"><Knowables /></div>
        </div>
      </section>

      <section className="wu-sec">
        <div className="wu-wrap">
          <h2 className="wu-h2">Where each of them stops.</h2>
          <div className="wu-exhibit"><TakedownCards /></div>
          <div className="wu-exhibit"><WhyUsAccordion /></div>
        </div>
      </section>

      <section className="wu-sec">
        <div className="wu-wrap">
          <h2 className="wu-h2">How we compare.</h2>
          <div className="wu-prose">
            <p>The tools you are most likely to be evaluating us against, line by line.</p>
          </div>
          <CompareMatrix columns={COLUMNS} sections={sections} />
          <p className="wu-fine">
            Competitor details come from each company&apos;s own published pricing and
            feature pages and were accurate when this page was last reviewed. If
            anything here is out of date, tell us and it gets corrected.
          </p>
        </div>
      </section>

      <section className="wu-sec">
        <div className="wu-wrap wu-who">
          <div className="wu-who-copy">
            <h2 className="wu-h2">Who this is built for.</h2>
            <div className="wu-prose">
              <p>
                Any business with a contact form and more than one location losing
                leads every day.
              </p>
              <p>
                The common thread is high-ticket services where one recovered lead is
                worth $1,500 to $10,000, and where Baymard Institute puts form
                abandonment at 60 to 70 percent.
              </p>
            </div>
          </div>

          {/* The four examples were a sentence listing four things with
              four numbers in it, which is a table written as prose. */}
          <dl className="wu-who-list">
            <div><dt>A dental group</dt><dd>8 offices</dd></div>
            <div><dt>A med spa franchise</dt><dd>15 locations</dd></div>
            <div><dt>A property management company</dt><dd>200 units</dd></div>
            <div><dt>A luxury real estate team</dt><dd>3 markets</dd></div>
          </dl>
        </div>
      </section>

      <section className="wu-sec">
        {/* The eyebrow is gone. A tracked-out "THE DIFFERENCE" above the
            quote labelled what the quote already says, and the figure
            now carries the claim instead. */}
        <div className="wu-wrap wu-diff">
          <blockquote className="wu-pull">
            Every tool in this category sends the platforms its wins. Not one of them
            sends the junk.
          </blockquote>

          <figure className="wu-diff-fig">
            <div className="wu-sig-row">
              <p className="wu-sig-label">Every other tool</p>
              <div className="wu-sig-track" aria-hidden="true">
                {Array.from({ length: 6 }, (_, i) => <i key={i} />)}
              </div>
            </div>
            <div className="wu-sig-row is-us">
              <p className="wu-sig-label">ReCapture</p>
              <div className="wu-sig-track" aria-hidden="true">
                {Array.from({ length: 6 }, (_, i) => <i key={i} />)}
                {Array.from({ length: 12 }, (_, i) => <i key={`j${i}`} className="is-junk" />)}
              </div>
            </div>
            <figcaption className="wu-sig-key">
              <span><b aria-hidden="true" />Conversions sent back</span>
              <span><b aria-hidden="true" className="is-junk" />Junk sent back</span>
            </figcaption>
          </figure>

          <div className="wu-prose wu-after">
            <p>
              Which is why your campaigns keep finding you more bad leads. An ad platform
              learns from what you feed it, and if the only thing it ever receives is
              your successes it has no idea what failure looks like.
            </p>
            <p>
              Bots, four-second bounces and anything your team marks as junk go back to
              Meta and Google as a negative signal, so they stop hunting for more people
              like that. Ask any tool on the list above whether it does that. None of
              them do.
            </p>
          </div>
        </div>
      </section>

      <section className="wu-cta">
        <div className="wu-wrap">
          <h2 className="wu-cta-h">See it run on your own form.</h2>
          <p className="wu-cta-sub">
            Full access from day one. No setup fees, and you can cancel whenever you
            like.
          </p>
          <div className="wu-actions">
            <Link href="/start-trial" className="dir-primary">Start your 7-day free trial</Link>
            <Link href="/demo" className="dir-ghost">See the live demo</Link>
          </div>
        </div>
      </section>

      <RelatedPages page="why-us" />
      <Footer />
    </div>
  )
}
