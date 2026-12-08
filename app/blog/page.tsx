import Link from 'next/link'
import Image from 'next/image'
import BlogNav from '../components/BlogNav'
import ScrollReveal from '../components/ScrollReveal'
import BlogCardEffects from '../components/BlogCardEffects'
import BlogIndexList from './BlogIndex'
import { FEATURED, REST } from './posts'
import Footer from '../components/Footer'
import './blog.css'
import '../landing.css'

export const metadata = {
  title: 'ReCapture Blog | Form Abandonment Recovery, Lead Strategy',
  description: 'Strategy, data, and tactics on form abandonment recovery, AI voice callbacks, and lead conversion for high-ticket service businesses.',
  alternates: { canonical: '/blog' },
  openGraph: {
    title: 'ReCapture Blog | Form Abandonment Recovery, Lead Strategy',
    description: 'Strategy, data, and tactics on form abandonment recovery, AI voice callbacks, and lead conversion for high-ticket service businesses.',
    url: 'https://www.userecapture.com/blog',
    siteName: 'ReCapture',
    type: 'website',
    images: [{
      url: 'https://www.userecapture.com/api/og?title=ReCapture%20Blog%3A%20Insights%20on%20Lead%20Recovery&eyebrow=Insights',
      width: 1200,
      height: 630,
      alt: 'ReCapture',
    }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'ReCapture Blog | Form Abandonment Recovery, Lead Strategy',
    description: 'Strategy, data, and tactics on form abandonment recovery, AI voice callbacks, and lead conversion.',
    images: ['https://www.userecapture.com/api/og?title=ReCapture%20Blog%3A%20Insights%20on%20Lead%20Recovery&eyebrow=Insights'],
  },
}

export default function BlogPage() {
  return (
    <div className="blog-page">
      <BlogNav />
      <ScrollReveal />
      <BlogCardEffects />

      <section className="canon-hero">
        <div className="canon-hero-inner">
          <p className="canon-hero-eyebrow">Insights</p>
          <h1 className="canon-hero-headline">Straight talk on lead recovery.</h1>
          <p className="canon-hero-sub">Form abandonment, revenue optimization, and the leads most businesses don&apos;t know they&apos;re losing.</p>
        </div>
      </section>

      {/* The lead story is the one thing on this page with size. Everything
          below it is a list, so that this reads as the thing to open. */}
      <div className="blog-lead-wrap reveal">
        <Link href={`/blog/${FEATURED.slug}`} className="blog-lead">
          <div className="blog-lead-text">
            <span className="blog-lead-kicker">
              <span className="blog-lead-cat">{FEATURED.category}</span>
              <span className="blog-lead-when">{FEATURED.date} &nbsp;&middot;&nbsp; {FEATURED.read}</span>
            </span>
            <h2 className="blog-lead-title">{FEATURED.title}</h2>
            <p className="blog-lead-excerpt">{FEATURED.excerpt}</p>
            <span className="blog-lead-cta">Read article</span>
          </div>
          <div className="blog-lead-visual">
            <Image
              src={FEATURED.image}
              alt={FEATURED.alt}
              fill
              priority
              sizes="(max-width: 900px) 100vw, 46vw"
              style={{ objectFit: 'cover' }}
            />
          </div>
        </Link>
      </div>

      <BlogIndexList posts={REST} />

      <Footer />
    </div>
  )
}
