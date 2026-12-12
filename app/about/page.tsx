import Link from 'next/link'
import Image from 'next/image'
import BlogNav from '../components/BlogNav'
import ScrollReveal from '../components/ScrollReveal'
import Footer from '../components/Footer'
import RelatedPages from '../components/RelatedPages'
import StatCounter from '../components/StatCounter'
import StoryChapters from '../components/StoryChapters'
import StoryThread from '../components/StoryThread'
import '../blog/blog.css'
import '../landing.css'
import './about.css'
import './about-rebuild.css'

export const metadata = {
  title: 'About ReCapture | Form Abandonment Recovery Built in Dallas, TX',
  description: 'The story behind ReCapture, built by a digital marketing veteran in Dallas who spent a decade watching high-value leads slip through the cracks.',
  alternates: { canonical: '/about' },
  openGraph: {
    title: 'About ReCapture | Form Abandonment Recovery Built in Dallas, TX',
    description: 'The story behind ReCapture, built by a digital marketing veteran in Dallas who spent a decade watching high-value leads slip through the cracks.',
    url: 'https://www.userecapture.com/about',
    siteName: 'ReCapture',
    type: 'website',
    images: [{
      url: 'https://www.userecapture.com/api/og?title=The%20leads%20were%20always%20there&eyebrow=About',
      width: 1200,
      height: 630,
      alt: 'ReCapture',
    }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'About ReCapture | Built in Dallas, TX',
    description: 'The story behind ReCapture, a decade of watching high-value leads slip through the cracks.',
    images: ['https://www.userecapture.com/api/og?title=The%20leads%20were%20always%20there&eyebrow=About'],
  },
}

const PRINCIPLES = [
  {
    n: '01',
    title: 'Every lead matters',
    desc: 'You paid for that click. If someone starts your form, you deserve to know about it, whether they finish or not.',
  },
  {
    n: '02',
    title: 'Simple beats complicated',
    desc: 'One script tag. No migration, no developer. If it takes more than sixty seconds to install, it is too complicated.',
  },
  {
    n: '03',
    title: 'Built for real businesses',
    desc: 'Not for startups chasing vanity metrics. For businesses where a single recovered lead pays for the entire year.',
  },
]

/*
 * Type led, on purpose.
 *
 * The particle field belongs to the homepage. Running it here made both
 * pages make the same gesture, and this one lost, because it was the
 * same device with less reason to exist. So this page has no canvas at
 * all: typography at real scale carries it, and StoryThread draws a
 * single line down the margin that maps the page as you move through it.
 */
export default function AboutPage() {
  return (
    <div className="about-page ab">
      <BlogNav />
      <ScrollReveal />
      <StoryThread />

      {/* 1. WHO. The statement, then the person who makes it. */}
      <section className="ab-hero">
        <div className="ab-wrap">
          <p className="ab-eyebrow">About</p>
          <h1 className="ab-hero-headline">
            The leads were always there.{' '}
            <span className="ab-muted">Nobody was watching.</span>
          </h1>
          <p className="ab-hero-sub">
            I spent over a decade running ad campaigns for high-ticket businesses, and
            got tired of watching good money disappear into the gap between the moment
            someone starts a form and the moment they submit it.
          </p>

          <div className="ab-founder">
            <span className="ab-founder-photo">
              <Image
                src="/founder.png"
                alt="Asherton Chraibi, founder of ReCapture"
                width={160}
                height={160}
                className="ab-founder-img"
                priority
              />
            </span>
            <span className="ab-founder-text">
              <p className="ab-founder-name">Asherton Chraibi</p>
              <p className="ab-founder-meta">Founder, ReCapture &middot; Dallas, Texas</p>
            </span>
          </div>

          <p className="ab-founder-line">
            A decade running paid acquisition for high-ticket businesses, and roughly $1M
            in managed ad spend across 38+ long-term client relationships. A deliberately
            short client list, and whoever is in your account today is still in it a year
            from now.
          </p>
        </div>
      </section>

      {/* 2. PROOF. */}
      <section className="ab-proof reveal">
        <div className="ab-wrap">
          <p className="ab-eyebrow">The work</p>
          <h2 className="ab-proof-headline">A decade in the trenches.</h2>
          <p className="ab-proof-lede">
            Before ReCapture I spent ten years running paid acquisition for businesses
            where a single lead is worth thousands. Med spas, dental groups, luxury real
            estate, high-end services. I watched the money go in and the leads come out,
            and I watched a large share of them vanish in the gap nobody measured.
          </p>
          <StatCounter />
        </div>
      </section>

      {/* 3. THE STORY, pinned and scrubbed. */}
      <section className="ab-story">
        <StoryChapters />
      </section>

      {/* 4. THE PERSON. */}
      <section className="ab-person reveal">
        <div className="ab-wrap">
          <p className="ab-eyebrow">Outside the product</p>
          <div className="ab-person-body">
            <p>
              I started in art and design with a minor in marketing and business, then
              spent the next decade running campaigns for high-ticket businesses. I am
              equal parts creative and analytical, the kind of person who watches most of
              a form&rsquo;s traffic vanish before submit and cannot sleep until he
              understands why, then builds the thing that fixes it.
            </p>
            <p>
              Dallas became home, not because it was planned but because the city matched
              the energy. Most mornings start on the Katy Trail. Every other weekend I
              will try a restaurant I have not been to yet, or get lost in a conversation
              that runs longer than it should. The rest of the time I am building.
            </p>
          </div>
        </div>
      </section>

      {/* 5. PRINCIPLES. */}
      <section className="ab-principles reveal">
        <div className="ab-wrap">
          <p className="ab-eyebrow">The principles</p>
          <h2 className="ab-principles-headline">What I believe.</h2>
          <div className="ab-principles-grid">
            {PRINCIPLES.map(p => (
              <div className="ab-principle" key={p.n}>
                <span className="ab-principle-num" aria-hidden="true">{p.n}</span>
                <h3 className="ab-principle-title">{p.title}</h3>
                <p className="ab-principle-desc">{p.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 6. CTA. */}
      <section className="ab-cta reveal">
        <div className="ab-wrap">
          <h2 className="ab-cta-headline">See it work on your forms.</h2>
          <p className="ab-cta-sub">
            7-day free trial. About five minutes to set up. Card required, not charged
            until day 8.
          </p>
          <Link href="/signup" className="ab-cta-link">
            Begin your trial <span aria-hidden="true">&rarr;</span>
          </Link>
        </div>
      </section>

      <RelatedPages page="about" />
      <Footer />
    </div>
  )
}
