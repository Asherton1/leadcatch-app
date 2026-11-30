'use client'

import { useState, useEffect, useRef, useMemo } from 'react'
import Link from 'next/link'
import BlogNav from '../components/BlogNav'
import Footer from '../components/Footer'
import RelatedPages from '../components/RelatedPages'
import ScrollReveal from '../components/ScrollReveal'
import '../blog/blog.css'
import '../landing.css'
import './faq-rebuild.css'
import { faqCategories } from './faqs'

/**
 * The FAQ, reset in the same language as the rest of the site.
 *
 * The content and the behaviour were already right: 68 answers in nine
 * categories, a search that filters as you type, and a rail that keeps
 * up with where you are. What was wrong was everything around them. A
 * graph-paper grid ran behind the whole page, giant ghost numerals sat
 * behind each category heading and collided with its own label, and
 * the hero was centred while every other page on the site is set left.
 *
 * All of that is gone. The accordion now uses the same plus mark the
 * pricing page uses for its feature list, so opening a thing to read
 * more about it looks the same everywhere.
 */

function Highlight({ text, term }: { text: string; term: string }) {
  if (!term) return <>{text}</>
  const esc = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const parts = text.split(new RegExp(`(${esc})`, 'gi'))
  return (
    <>
      {parts.map((p, i) =>
        p.toLowerCase() === term.toLowerCase()
          ? <mark key={i} className="fq-mark">{p}</mark>
          : <span key={i}>{p}</span>
      )}
    </>
  )
}

const TOTAL = faqCategories.reduce((n, c) => n + c.faqs.length, 0)

export default function FAQClient() {
  const [openKey, setOpenKey] = useState<string | null>('0-0')
  const [active, setActive] = useState(0)
  const [query, setQuery] = useState('')
  const sectionRefs = useRef<(HTMLElement | null)[]>([])
  const searchRef = useRef<HTMLInputElement | null>(null)

  const q = query.trim().toLowerCase()
  const searching = q.length > 0

  const toggle = (key: string) => setOpenKey(openKey === key ? null : key)

  const filtered = useMemo(() => {
    if (!q) return faqCategories
    return faqCategories
      .map(cat => ({
        ...cat,
        faqs: cat.faqs.filter(
          f => f.q.toLowerCase().includes(q) || f.a.toLowerCase().includes(q)
        ),
      }))
      .filter(cat => cat.faqs.length > 0)
  }, [q])

  const resultCount = useMemo(
    () => filtered.reduce((n, c) => n + c.faqs.length, 0),
    [filtered]
  )

  // Rail keeps up with where you are, browse mode only.
  useEffect(() => {
    if (searching) return
    const obs = new IntersectionObserver(
      entries => {
        entries.forEach(e => {
          if (e.isIntersecting) {
            const idx = Number((e.target as HTMLElement).dataset.idx)
            if (!Number.isNaN(idx)) setActive(idx)
          }
        })
      },
      { rootMargin: '-25% 0px -65% 0px', threshold: 0 }
    )
    sectionRefs.current.forEach(el => el && obs.observe(el))
    return () => obs.disconnect()
  }, [searching])

  // "/" focuses the search, Esc clears it.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (document.activeElement as HTMLElement | null)?.tagName
      if (e.key === '/' && tag !== 'INPUT' && tag !== 'TEXTAREA') {
        e.preventDefault()
        searchRef.current?.focus()
      } else if (e.key === 'Escape' && tag === 'INPUT') {
        setQuery('')
        searchRef.current?.blur()
      }
    }
    addEventListener('keydown', onKey)
    return () => removeEventListener('keydown', onKey)
  }, [])

  const jump = (idx: number) => {
    setActive(idx)
    const el = sectionRefs.current[idx]
    if (!el) return
    // Clear the sticky nav so the heading lands below it, not under it.
    const NAV_OFFSET = 110
    scrollTo({ top: el.getBoundingClientRect().top + scrollY - NAV_OFFSET, behavior: 'smooth' })
  }

  const row = (
    faq: { q: string; a: string },
    key: string,
    isOpen: boolean,
    onToggle: (() => void) | null,
  ) => (
    <div className={'fq-row' + (isOpen ? ' is-open' : '')} key={key}>
      {onToggle ? (
        <button className="fq-q" onClick={onToggle} aria-expanded={isOpen}>
          <span className="fq-q-text">{faq.q}</span>
          <span className="fq-mark-icon" aria-hidden="true" />
        </button>
      ) : (
        <div className="fq-q fq-q-static">
          <span className="fq-q-text"><Highlight text={faq.q} term={query} /></span>
        </div>
      )}
      <div className="fq-a-wrap">
        <div className="fq-a-inner">
          <p>{onToggle ? faq.a : <Highlight text={faq.a} term={query} />}</p>
        </div>
      </div>
    </div>
  )

  return (
    <div className="faq-page fq">
      <BlogNav />
      <ScrollReveal />

      <section className="fq-hero">
        <div className="fq-wrap">
          <p className="fq-eyebrow">FAQ</p>
          <h1 className="fq-headline">
            Frequently asked. <span className="fq-muted">Honestly answered.</span>
          </h1>
          <p className="fq-sub">
            Setup, the AI voice callback, compliance, billing. {TOTAL} answers, and
            none of them dodge the question.
          </p>

          <div className="fq-search">
            <span className="fq-search-icon" aria-hidden="true">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
            </span>
            <input
              ref={searchRef}
              type="text"
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder={`Search ${TOTAL} questions`}
              aria-label="Search the FAQ"
            />
            {query ? (
              <button className="fq-search-clear" onClick={() => setQuery('')} aria-label="Clear search">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            ) : (
              <span className="fq-search-hint" aria-hidden="true">/</span>
            )}
          </div>
        </div>
      </section>

      {searching ? (
        <section className="fq-results">
          <div className="fq-wrap">
            <p className="fq-count">
              {resultCount === 0
                ? `Nothing matches “${query}”`
                : `${resultCount} answer${resultCount === 1 ? '' : 's'} for “${query}”`}
            </p>

            {resultCount === 0 ? (
              <div className="fq-empty">
                <p>
                  That one is not written down yet. It is probably quicker over a
                  call than over email.
                </p>
                <a
                  href="https://cal.com/userecapture"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="fq-cta-link"
                >
                  Book a 15-minute demo <span aria-hidden="true">&rarr;</span>
                </a>
              </div>
            ) : (
              filtered.map(cat => (
                <div className="fq-cat" key={cat.name}>
                  <h2 className="fq-cat-title">{cat.name}</h2>
                  <div className="fq-list">
                    {cat.faqs.map((faq, i) => row(faq, cat.name + i, true, null))}
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
      ) : (
        <section className="fq-browse">
          <div className="fq-wrap fq-layout">
            <aside className="fq-rail" aria-label="FAQ categories">
              <div className="fq-rail-sticky">
                {faqCategories.map((cat, i) => (
                  <button
                    key={cat.name}
                    className={'fq-rail-item' + (active === i ? ' is-active' : '')}
                    onClick={() => jump(i)}
                  >
                    <span className="fq-rail-name">{cat.name}</span>
                    <span className="fq-rail-count">{cat.faqs.length}</span>
                  </button>
                ))}
              </div>
            </aside>

            <div className="fq-content">
              {faqCategories.map((cat, catIdx) => (
                <section
                  key={cat.name}
                  className="fq-cat"
                  data-idx={catIdx}
                  ref={el => { sectionRefs.current[catIdx] = el }}
                >
                  <h2 className="fq-cat-title">{cat.name}</h2>
                  <div className="fq-list">
                    {cat.faqs.map((faq, faqIdx) => {
                      const key = `${catIdx}-${faqIdx}`
                      return row(faq, key, openKey === key, () => toggle(key))
                    })}
                  </div>
                </section>
              ))}
            </div>
          </div>
        </section>
      )}

      <section className="fq-cta">
        <div className="fq-wrap">
          <h2 className="fq-cta-h">Still have questions?</h2>
          <p className="fq-cta-sub">
            Fifteen minutes on a call and we will walk through your specific setup.
          </p>
          <div className="fq-cta-row">
            <a
              href="https://cal.com/userecapture"
              target="_blank"
              rel="noopener noreferrer"
              className="fq-cta-primary"
            >
              Book a demo
            </a>
            <Link href="/signup" className="fq-cta-link">
              Start your 7-day free trial <span aria-hidden="true">&rarr;</span>
            </Link>
          </div>
        </div>
      </section>

      <RelatedPages page="faq" />
      <Footer />
    </div>
  )
}
