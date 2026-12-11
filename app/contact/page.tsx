'use client'

import { useState } from 'react'
import Link from 'next/link'
import '../landing.css'
import MobileNav from '../components/MobileNav'
import Footer from '../components/Footer'
import GSAPAnimations from '../components/GSAPAnimations'
import ScrollReveal from '../components/ScrollReveal'
import RelatedPages from '../components/RelatedPages'
import Logo from '../components/Logo'

const INQUIRY_TYPES = [
  {
    value: 'sales',
    label: 'Sales inquiry',
    desc: 'Pricing, fit, and your lead flow',
    icon: 'M3 17l6-6 4 4 7-7M14 8h7v7',
    placeholder: 'Tell us about your business and what you are hoping ReCapture can help with. Industry, locations, current lead flow: whatever is useful.',
  },
  {
    value: 'demo',
    label: 'Demo request',
    desc: 'See it running on a real form',
    icon: 'M8 5v14l11-7z',
    placeholder: 'What does your current form flow look like? Any specific scenarios you want to see ReCapture handle?',
  },
  {
    value: 'partnership',
    label: 'Partnership',
    desc: 'Agencies, integrations, co-marketing',
    icon: 'M9 12a3 3 0 100-6 3 3 0 000 6zM15 18a3 3 0 100-6 3 3 0 000 6zM11 10l2 4',
    placeholder: 'What kind of partnership are you imagining? Agency, integration, co-marketing: give us the picture.',
  },
  {
    value: 'support',
    label: 'Support',
    desc: 'Something broken or behaving oddly',
    icon: 'M12 22a10 10 0 100-20 10 10 0 000 20zM12 17v.01M12 14a2 2 0 011-1.7 2.5 2.5 0 10-3-3.9',
    placeholder: 'What is the issue? Include error messages, screenshots, or anything else that helps us dig in fast.',
  },
  {
    value: 'other',
    label: 'Other',
    desc: 'Anything that does not fit above',
    icon: 'M5 12h.01M12 12h.01M19 12h.01',
    placeholder: 'What is on your mind?',
  },
]

export default function ContactPage() {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [company, setCompany] = useState('')
  const [phone, setPhone] = useState('')
  const [inquiryType, setInquiryType] = useState('sales')
  const [message, setMessage] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const [submittedName, setSubmittedName] = useState('')
  const [submittedEmail, setSubmittedEmail] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  const currentType = INQUIRY_TYPES.find(t => t.value === inquiryType) || INQUIRY_TYPES[0]

  const handleSubmit = async () => {
    // Browser autofill writes directly to the DOM without firing React's
    // onChange, so controlled state can be stale. Pull live values from
    // the DOM with state as fallback.
    const getDomValue = (id: string, fallback: string): string => {
      if (typeof document === 'undefined') return fallback
      const el = document.getElementById(id) as HTMLInputElement | HTMLTextAreaElement | null
      return (el?.value || fallback).trim()
    }

    const nameVal = getDomValue('contact-name', name)
    const emailVal = getDomValue('contact-email', email)
    const companyVal = getDomValue('contact-company', company)
    const phoneVal = getDomValue('contact-phone', phone)
    const messageVal = getDomValue('contact-message', message)

    // Sync React state so the form visually reflects what was submitted
    if (nameVal !== name) setName(nameVal)
    if (emailVal !== email) setEmail(emailVal)
    if (companyVal !== company) setCompany(companyVal)
    if (phoneVal !== phone) setPhone(phoneVal)
    if (messageVal !== message) setMessage(messageVal)

    if (!nameVal || !emailVal || !messageVal) {
      setError('Name, email, and message are required.')
      return
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailVal)) {
      setError('Please enter a valid email address.')
      return
    }
    if (messageVal.length < 10) {
      setError('Please add a bit more detail to your message.')
      return
    }
    setSubmitting(true)
    setError('')
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: nameVal,
          email: emailVal,
          company: companyVal,
          phone: phoneVal,
          inquiryType,
          message: messageVal,
        }),
      })
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        throw new Error(data.error || 'Submission failed')
      }
      setSubmittedName(nameVal)
      setSubmittedEmail(emailVal)
      setSubmitted(true)
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'Something went wrong'
      setError(msg + '. Try again or email hello@userecapture.com.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="landing">
      <div className="ambient-bg" />
      <GSAPAnimations />
      <ScrollReveal />

      <nav className="lc-nav">
        <Link href="/" style={{ display: 'flex', alignItems: 'center', textDecoration: 'none' }}>
          <Logo />
        </Link>
        <MobileNav />
      </nav>

      {/* HERO */}
      <section className="contact-hero">
        <p className="contact-eyebrow">Contact</p>
        <h1 className="contact-headline">
          Skip the maze.<br />
          Talk to a <span className="contact-headline-accent">real human</span>.
        </h1>
        <p className="contact-sub">
          Every message is read and answered by a person who works on the product.
        </p>
      </section>

      {/* REACH: the two direct routes, promoted out of a sidebar */}
      <section className="contact-reach">
        <div className="contact-reach-cell">
          <span className="contact-reach-key">Call</span>
          <a href="tel:+18886060630" className="contact-reach-value">(888) 606-0630</a>
          <div className="contact-reach-meta">
            <span className="contact-availability-dot" />
            <span>Marissa, our AI concierge, answers this line</span>
          </div>
        </div>
        <div className="contact-reach-cell">
          <span className="contact-reach-key">Email</span>
          <a href="mailto:hello@userecapture.com" className="contact-reach-value">hello@userecapture.com</a>
          <div className="contact-reach-meta">
            <span>Reply within 24 hours</span>
          </div>
        </div>
      </section>

      {/* INTENT: the routing choice, made before a word is typed */}
      {!submitted && (
        <section className="contact-intent">
          <p className="contact-section-label">What can we help with?</p>
          <div className="contact-intent-grid" role="group" aria-label="What can we help with?">
            {INQUIRY_TYPES.map((t) => (
              <button
                key={t.value}
                type="button"
                className={`contact-intent-card${inquiryType === t.value ? ' is-on' : ''}`}
                aria-pressed={inquiryType === t.value}
                onClick={() => setInquiryType(t.value)}
              >
                <svg className="contact-intent-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d={t.icon} /></svg>
                <span className="contact-intent-name">{t.label}</span>
                <span className="contact-intent-desc">{t.desc}</span>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* MAIN: the form, on its own */}
      <section className="contact-main">
        <div className="contact-form-wrap">
          <p className="contact-section-label">{submitted ? 'Send a message' : currentType.label}</p>

          {submitted ? (
            <div className="contact-success">
              <svg className="contact-success-icon" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#ff6b35" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6L9 17l-5-5"/></svg>
              <h2 className="contact-success-headline">Message received.</h2>
              <p className="contact-success-body">
                Thanks <strong>{submittedName}</strong>, we got it.
              </p>
              <p className="contact-success-body contact-success-body-secondary">
                Confirmation email on its way to <strong>{submittedEmail}</strong>. We&rsquo;ll review your inquiry today and respond within 24 hours: from a real human, not an SDR.
              </p>

              <div className="contact-success-divider" />

              <p className="contact-success-label">While you wait</p>
              <div className="contact-success-actions">
                <a href="/demo" className="contact-success-action">
                  <span className="contact-success-action-arrow">&rarr;</span>
                  <span>See ReCapture in action</span>
                </a>
                <a href="/blog" className="contact-success-action">
                  <span className="contact-success-action-arrow">&rarr;</span>
                  <span>Browse the blog</span>
                </a>
                <a href="/form-audit" className="contact-success-action">
                  <span className="contact-success-action-arrow">&rarr;</span>
                  <span>Run a free form audit on your site</span>
                </a>
              </div>
            </div>
          ) : (
            <div className="audit-form-block">
              <div className="audit-form-inputs">
                <div className="audit-form-field">
                  <label className="audit-form-label" htmlFor="contact-name">Name *</label>
                  <input
                    id="contact-name"
                    type="text"
                    className="audit-form-input"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Your full name"
                    disabled={submitting}
                    autoComplete="name"
                  />
                </div>

                <div className="audit-form-field">
                  <label className="audit-form-label" htmlFor="contact-email">Email *</label>
                  <input
                    id="contact-email"
                    type="email"
                    className="audit-form-input"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@company.com"
                    disabled={submitting}
                    autoComplete="email"
                  />
                </div>

                <div className="audit-form-field">
                  <label className="audit-form-label" htmlFor="contact-company">Company</label>
                  <input
                    id="contact-company"
                    type="text"
                    className="audit-form-input"
                    value={company}
                    onChange={(e) => setCompany(e.target.value)}
                    placeholder="Optional"
                    disabled={submitting}
                    autoComplete="organization"
                  />
                </div>

                <div className="audit-form-field">
                  <label className="audit-form-label" htmlFor="contact-phone">Phone</label>
                  <input
                    id="contact-phone"
                    type="tel"
                    className="audit-form-input"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="Optional"
                    disabled={submitting}
                    autoComplete="tel"
                  />
                </div>

                <div className="audit-form-field">
                  <label className="audit-form-label" htmlFor="contact-message">Message *</label>
                  <textarea
                    id="contact-message"
                    className="audit-form-input"
                    rows={5}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder={currentType.placeholder}
                    disabled={submitting}
                  />
                </div>

                <p className="contact-consent">
                  By giving your phone number you agree ReCapture may text you about your inquiry.
                  Message and data rates may apply. Reply STOP to opt out, HELP for help. See our{' '}
                  <a href="/terms">Terms</a> and <a href="/privacy">Privacy Policy</a>.
                </p>

                {error && <div className="audit-form-error">{error}</div>}

                <button
                  type="button"
                  className="audit-form-submit"
                  onClick={handleSubmit}
                  disabled={submitting}
                >
                  {submitting ? 'Sending...' : 'Send message'}
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="contact-promises">
          <div className="contact-stat">
            <div className="contact-stat-value">24 hours</div>
            <div className="contact-stat-label">The reply window we hold ourselves to</div>
          </div>
          <div className="contact-stat">
            <div className="contact-stat-value">A person</div>
            <div className="contact-stat-label">Writes every reply. No bot, no SDR script</div>
          </div>
        </div>
      </section>

      {/* WHO RESPONDS */}
      <section className="contact-who">
        <div className="contact-who-inner">
          <p className="contact-eyebrow">Who responds</p>
          <h2 className="contact-who-headline">
            Real humans. <span className="contact-who-headline-muted">No funnel.</span>
          </h2>
          <div className="contact-who-split">
            <div>
              <p className="contact-who-collabel">What you will not get</p>
              <ul className="contact-who-list is-not">
                <li>An SDR funnel</li>
                <li>A chatbot pretending to be a person</li>
                <li>An auto-reply saying someone will be in touch</li>
              </ul>
            </div>
            <div>
              <p className="contact-who-collabel">What happens instead</p>
              <ul className="contact-who-list is-yes">
                <li>Your message is read by a person who works on the product</li>
                <li>The reply is written for you, not picked from a template</li>
                <li>It arrives within 24 hours. Weekends may run slower</li>
              </ul>
            </div>
          </div>
          <div className="contact-who-meta">
            <span className="contact-who-meta-bar" />
            Based in the Harwood District, Dallas, TX
          </div>
        </div>
      </section>

      <RelatedPages page="contact" />
      <Footer />
    </div>
  )
}
