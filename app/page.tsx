import Link from 'next/link'
import SignalStack from './components/SignalStack'
import EveningReplay from './components/EveningReplay'
import {Benchmark,BreakEven,Threads} from './components/SignalDetails'
import Logo from './components/Logo'
import MobileNav from './components/MobileNav'
import ScrollReveal from './components/ScrollReveal'
import Spotlight from './components/Spotlight'
import RecoverySequence from './components/RecoverySequence'
import LiveCaptureDemo from './components/LiveCaptureDemo'
import LedgerFeed from './components/LedgerFeed'
import RecoveryShowcase from './RecoveryShowcase'
import FeatureStudio from './components/FeatureStudio'
import StepsFlow from './components/StepsFlow'
import IndustryDrawers from './components/IndustryDrawers'
import IntegrationMarquee from './components/IntegrationMarquee'
import TestimonialSpotlight from './components/TestimonialSpotlight'
import Footer from './components/Footer'
import './landing.css'
import './landing-polish.css'
import './direction.css'
import './direction-components.css'
import './signal-home.css'

export const metadata = {
  title: 'ReCapture | Catch the Inquiries That Never Get Submitted',
  description: 'Recapture every high-value lead that almost got away. The recovery layer for high-ticket service businesses.',
}

export default function LandingPage() {
  return (
    <div className="landing dir">
      <ScrollReveal />
      <Spotlight />

      <nav className="lc-nav">
        <Link href="/" style={{ display: 'flex', alignItems: 'center', textDecoration: 'none' }}>
          <Logo />
        </Link>
        <MobileNav />
      </nav>

      <div className="dir-stage signal-home">

      {/* ---------- Hero ---------- */}
      <section className="dir-hero">
        <SignalStack />
        <div className="dir-hero-inner">
          <p className="dir-eyebrow dir-fade">Form recovery &amp; revenue tracking</p>
          <h1 className="dir-h1">
            <span className="ln"><span>Recover lost leads.</span></span>
            <span className="ln"><span>See <em>who paid.</em></span></span>
          </h1>
          <p className="dir-sub dir-fade d1">
            ReCapture saves contact details from unfinished forms. See which ad brought someone in, follow up, and track what they paid.
          </p>
          <div className="dir-actions dir-fade d2">
            <Link href="/start-trial" className="dir-primary">Start your 7-day free trial</Link>
            <a href="#recovery-proof" className="dir-ghost">Explore Recovery Proof</a>
          </div>
          <div className="dir-legend dir-fade d3">
            <span><i className="kept" /> One script · 60-second setup</span>
            <span><i className="kept" /> Contact fields only, never keystrokes</span>
          </div>
        </div>
      </section>

      <RecoveryShowcase />

      <RecoverySequence />

      {/* ---------- What it does ---------- */}
      <section className="dir-sec alt fs-sec">
        <div className="dir-wrap">
          <div className="dir-head">
            <p className="dir-eyebrow">Capture, follow-up &amp; ad attribution</p>
            <h2 className="dir-h2">
              <span className="q">Which leads need attention?</span><br />
              Give your team the next step.
            </h2>
          </div>
          <FeatureStudio />
        </div>
      </section>

      {/* ---------- The ledger ---------- */}
      <section className="dir-sec alt">
        <div className="dir-wrap">
          <div className="bench-pair">
          <div className="dir-head">
            <p className="dir-eyebrow">Form abandonment benchmarks</p>
            <h2 className="dir-h2">
              What happens before submit?<br />
              <span className="q">Nearly half walk away.</span>
            </h2>
            <p className="dir-lede">
              Zuko’s 2025 form benchmarks cover 93 million sessions. Across all devices, 48% of people who start a form leave it unfinished. On mobile, that rises to 52%.
            </p>
          </div>

          <Benchmark />
          </div>
          <div className="dir-window">
            <div className="dir-window-bar">
              <i /><i /><i />
              <span className="dir-window-label">Your dashboard, tonight</span>
            </div>
            <EveningReplay />
            <LedgerFeed />
          </div>
        </div>
      </section>

      {/* ---------- Prove it on the reader ---------- */}
      <section className="dir-sec lcd">
        <div className="dir-wrap">
          <div className="dir-head center">
            <p className="dir-eyebrow">Try it on yourself</p>
            <h2 className="dir-h2">
              <span className="q">Start the form.</span><br />
              Leave before you hit submit.
            </h2>
            <p className="dir-lede">
              Use sample details or fill in a contact field. Leave the form to see
              what your team would have received.
            </p>
          </div>
          <LiveCaptureDemo />
        </div>
      </section>

      {/* ---------- Setup ---------- */}
      <section className="dir-sec how-it-works-section">
        <div className="dir-wrap">
          <div className="dir-head center">
            <p className="dir-eyebrow">Setup</p>
            <h2 className="dir-h2">From install to first capture.</h2>
            <p className="dir-lede">Three steps. No development team required.</p>
          </div>
          <StepsFlow />
        </div>
      </section>

      <hr className="dir-rule" />

      {/* ---------- Industries ---------- */}
      <section className="dir-sec">
        <div className="dir-wrap">
          <div className="dir-head">
            <p className="dir-eyebrow">Who it is for</p>
            <h2 className="dir-h2">What’s one more client worth to you?</h2>
            <p className="dir-lede">
              ReCapture is not a generic form tool. Every feature was designed around
              high-ticket enquiries.
            </p>
          </div>
          <IndustryDrawers />
        </div>
      </section>

      {/* ---------- Integrations ---------- */}
      <section className="dir-sec alt tight">
        <div className="dir-wrap">
          <div className="dir-head center">
            <p className="dir-eyebrow">Integrations</p>
            <h2 className="dir-h2">Works with the tools you already use.</h2>
            <p className="dir-lede">
              Recovered leads flow straight into your existing stack. No rip and replace,
              no manual imports.
            </p>
          </div>
          <IntegrationMarquee />
          <div style={{ textAlign: 'center', marginTop: '2rem' }}>
            <Link href="/integrations" className="dir-ghost">See all integrations</Link>
          </div>
        </div>
      </section>

      {/* ---------- Proof ---------- */}
      <section className="dir-sec">
        <div className="dir-wrap">
          <div className="dir-head center">
            <p className="dir-eyebrow">Proof</p>
            <h2 className="dir-h2">In our customers’ words.</h2>
          </div>
          <TestimonialSpotlight />
        </div>
      </section>

      {/* ---------- Pricing ---------- */}
      <section className="dir-sec dir-pricing">
        <div className="dir-wrap">
          <div>
          <p className="dir-eyebrow">Simple, transparent pricing</p>
          <p className="dir-price">$397<small> / month</small></p>
          <p className="dir-price-note">
            One website, every page and form included. 7-day free trial. Cancel anytime.
          </p>
          <div className="dir-actions" style={{ justifyContent: 'center' }}>
            <Link href="/start-trial" className="dir-primary">Start your 7-day free trial</Link>
            <Link href="/pricing" className="dir-ghost">See all plans</Link>
          </div>
          </div>
          <BreakEven />
        </div>
      </section>

      {/* ---------- Concierge ---------- */}
      <section className="dir-sec alt">
        <div className="dir-wrap">
          <div className="dir-concierge-grid">
            <div>
              <p className="dir-eyebrow">Or skip the form entirely</p>
              <a href="tel:+18886060630" className="dir-phone">(888) 606-0630</a>
              <p className="dir-lede">
                Talk to Marissa, our AI concierge. No hold music, no queue, and nobody
                will call you back unless you ask.
              </p>
            </div>
            <ul className="dir-list">
              <li>Answers what ReCapture does, how it installs, and what it will and will not do</li>
              <li>Works out which plan fits your number of locations, and quotes that one</li>
              <li>Texts you a page built around what you told her, before you hang up</li>
            </ul>
          </div>
        </div>
      </section>

      {/* ---------- Final ---------- */}
      <section className="dir-sec dir-final">
        <Threads />
        <div className="dir-wrap">
          <h2>Stop losing revenue.<br />Start recovering leads.</h2>
          <p>7-day free trial. If you&apos;re losing leads, you&apos;ll know within 48 hours.</p>
          <div className="dir-actions" style={{ justifyContent: 'center' }}>
            <Link href="/start-trial" className="dir-primary">Start your 7-day free trial</Link>
          </div>
          <div className="dir-sublinks">
            <Link href="/demo">Try the live demo</Link>
            <Link href="/pricing">See pricing</Link>
            <Link href="/how-it-works">How it works</Link>
          </div>
        </div>
      </section>

      <Footer />
      </div>{/* /dir-stage */}
    </div>
  )
}
