import BlogNav from '../components/BlogNav'
import FlowConsole from '../components/FlowConsole'
import FunnelField from '../components/FunnelField'
import Footer from '../components/Footer'
import RelatedPages from '../components/RelatedPages'
import ScrollReveal from '../components/ScrollReveal'
import Link from 'next/link'
import '../blog/blog.css'
import '../landing.css'
import './how-it-works.css'
import './hiw-rebuild.css'

export const metadata = {
  title: 'How ReCapture Works: Form Abandonment Recovery in 3 Steps',
  description: 'See exactly how ReCapture captures abandoned form data, scores leads, and recovers lost revenue, all from one script tag. No dev team required.',
  alternates: { canonical: '/how-it-works' },
  openGraph: {
    title: 'How ReCapture Works: Form Abandonment Recovery in 3 Steps',
    description: 'See exactly how ReCapture captures abandoned form data, scores leads, and recovers lost revenue, all from one script tag. No dev team required.',
    url: 'https://www.userecapture.com/how-it-works',
    siteName: 'ReCapture',
    type: 'website',
    images: [{
      url: 'https://www.userecapture.com/api/og?title=How%20ReCapture%20Works%20%E2%80%94%20Recovery%20in%203%20Steps&eyebrow=How%20It%20Works',
      width: 1200,
      height: 630,
      alt: 'ReCapture',
    }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'How ReCapture Works: Form Abandonment Recovery in 3 Steps',
    description: 'See exactly how ReCapture captures abandoned form data, scores leads, and recovers lost revenue.',
    images: ['https://www.userecapture.com/api/og?title=How%20ReCapture%20Works%20%E2%80%94%20Recovery%20in%203%20Steps&eyebrow=How%20It%20Works'],
  },
}

export default function HowItWorksPage() {
  return (
    <div className="hiw-page hiw2">
      <BlogNav />
      <ScrollReveal />

      {/* Same engine as the mark on the home page and the field on
          /paid-media: points seeded onto an extruded shape, scattered and
          rebuilt by a shader, orange in patches. Only the shape differs,
          so it belongs to the same family by construction.

          The shape is a funnel with its upper left wall missing, which is
          the one picture this audience reads without a caption, and the
          gap is where the demand goes. The fifth that comes home is
          redistributed across the whole shape, so a fifth rebuilds the
          entire funnel.

          It reads the page's own scroll rather than a sticky stage. The
          stage the scroll driven heroes needed is what caused every
          layering fault this page had, and it is not coming back. */}
      <section className="hiw2-hero">
        <div className="hiw2-wrap hiw2-herogrid">
          <div className="hiw2-herocopy">
            <p className="hiw2-eyebrow">How it works</p>
            <h1 className="hiw2-headline">
              From abandoned form <span className="hiw2-muted">to recovered revenue.</span>
            </h1>
            <p className="hiw2-sub">
              Most form tools only see completed submissions. ReCapture sees everything: the
              moment a visitor starts typing, we capture their data, score the lead, alert
              your team, and send recovery emails automatically.
            </p>
          </div>
          <div className="hiw2-herodemo"><FunnelField /></div>
        </div>
      </section>

      <section className="hiw2-flow">
        <FlowConsole />
      </section>

      <section className="hiw2-setup reveal">
        <div className="hiw2-wrap">
          <p className="hiw2-eyebrow">Setup</p>
          <h2 className="hiw2-h2">
            One line of code. <span className="hiw2-muted">Under two minutes.</span>
          </h2>
          <p className="hiw2-lede">
            No form changes, no developer, nothing to migrate. Paste it once and it runs on
            every form on the site.
          </p>

          <div className="hiw2-code">
            <div className="hiw2-code-head">
              <span className="hiw2-dot" />
              <span className="hiw2-dot" />
              <span className="hiw2-dot" />
              <span className="hiw2-code-file">your-website.html</span>
            </div>
            <code>&lt;script src=&quot;https://www.userecapture.com/track.js?key=YOUR_API_KEY&quot;&gt;&lt;/script&gt;</code>
          </div>

          <p className="hiw2-compat">
            Works on WordPress, Webflow, Wix, Squarespace, Shopify, and any custom-built
            website.
          </p>
        </div>
      </section>

      <section className="hiw2-cta reveal">
        <div className="hiw2-wrap">
          <h2 className="hiw2-cta-h">Ready to see what you are missing?</h2>
          <p className="hiw2-cta-sub">
            Start your 7-day free trial. If you are losing leads, you will know within 48
            hours.
          </p>
          <div className="hiw2-cta-row">
            <Link href="/start-trial" className="hiw2-cta-primary">
              Start your 7-day free trial
            </Link>
            <Link href="/demo" className="hiw2-cta-link">
              Try the live demo <span aria-hidden="true">&rarr;</span>
            </Link>
          </div>
        </div>
      </section>

      <RelatedPages page="how-it-works" />
      <Footer />
    </div>
  )
}
