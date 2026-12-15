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
 * The FAQ as a help centre, not a scroll.
 *
 * It used to stack all nine categories into one seven-screen page with
 * a rail that chased your scroll position. You had to travel past
 * sixty answers you did not want to reach the one you did, and the
 * rail existed only to make that survivable.
 *
 * Now the categories are a list and the panel beside them shows one
 * category at a time. Nothing scrolls past you, the rail has a job
 * (choosing, not tracking), and the page is about a screen and a half
 * instead of seven. Search cuts across all of them and takes over the
 * panel while you are typing.
 *
 * Every category stays in the DOM and inactive ones are hidden in CSS
 * rather than unmounted, so all 67 answers are still in the HTML for
 * crawlers. The FAQPage JSON-LD in page.tsx carries the full set too.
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
  const [cat, setCat] = useState(0)
  const [openKey, setOpenKey] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const searchRef = useRef<HTMLInputElement | null>(null)
  const panelRef = useRef<HTMLDivElement | null>(null)
  const catsRef = useRef<HTMLElement | null>(null)
  const [pill, setPill] = useState<{ x: number; y: number; w: number; h: number } | null>(null)

  const q = query.trim().toLowerCase()
  const searching = q.length > 0

  const matches = useMemo(() => {
    if (!q) return []
    return faqCategories.flatMap(c =>
      c.faqs
        .filter(f => f.q.toLowerCase().includes(q) || f.a.toLowerCase().includes(q))
        .map(f => ({ ...f, cat: c.name }))
    )
  }, [q])

  // Per-category hit counts, so the list tells you where the answer is
  // instead of making you check each one.
  const hits = useMemo(() => {
    if (!q) return null
    return faqCategories.map(
      c => c.faqs.filter(f => f.q.toLowerCase().includes(q) || f.a.toLowerCase().includes(q)).length
    )
  }, [q])

  /* The indicator behind the chosen category slides to it, the same
   * way the pricing picker's does. The items are not a uniform size
   * here (some names wrap, and the list turns into a sideways strip on
   * a phone), so this measures the real button instead of assuming a
   * step. scrollLeft puts it in the strip's own coordinates, since the
   * indicator scrolls with the content. */
  useEffect(() => {
    const nav = catsRef.current
    if (!nav) return

    let raf = 0
    const measure = () => {
      raf = 0
      const btn = nav.querySelectorAll<HTMLElement>('.fq-cat-btn')[cat]
      if (!btn) return
      const n = nav.getBoundingClientRect()
      const b = btn.getBoundingClientRect()
      setPill({
        x: Math.round(b.left - n.left + nav.scrollLeft),
        y: Math.round(b.top - n.top + nav.scrollTop),
        w: Math.round(b.width),
        h: Math.round(b.height),
      })
    }
    const schedule = () => { if (!raf) raf = requestAnimationFrame(measure) }

    measure()
    addEventListener('resize', schedule)
    const ro = new ResizeObserver(schedule)
    ro.observe(nav)
    // The names rewrap when the font lands, which moves every row.
    const settle = [120, 600].map(ms => setTimeout(schedule, ms))

    return () => {
      cancelAnimationFrame(raf)
      settle.forEach(clearTimeout)
      ro.disconnect()
      removeEventListener('resize', schedule)
    }
  }, [cat, searching])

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

  const pick = (i: number) => {
    setCat(i)
    setOpenKey(null)
    if (matchMedia('(max-width: 860px)').matches) {
      // The list is a sideways strip here, so a chip you tapped at the
      // edge should come into the middle rather than stay half cut off.
      const chip = catsRef.current?.children[i] as HTMLElement | undefined
      chip?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' })
      // And the answers are below the strip, so go to them.
      const el = panelRef.current
      if (el) scrollTo({ top: el.getBoundingClientRect().top + scrollY - 80, behavior: 'smooth' })
    }
  }

  const row = (
    faq: { q: string; a: string },
    key: string,
    isOpen: boolean,
    onToggle: (() => void) | null,
    label?: string,
  ) => (
    <div className={'fq-row' + (isOpen ? ' is-open' : '')} key={key}>
      {onToggle ? (
        <button className="fq-q" onClick={onToggle} aria-expanded={isOpen}>
          <span className="fq-q-text">{label ? <Highlight text={faq.q} term={query} /> : faq.q}</span>{label && <span className="fq-row-cat">{label}</span>}
          <span className="fq-mark-icon" aria-hidden="true" />
        </button>
      ) : (
        <div className="fq-q fq-q-static">
          <span className="fq-q-text"><Highlight text={faq.q} term={query} /></span>
          {label && <span className="fq-row-cat">{label}</span>}
        </div>
      )}
      <div className="fq-a-wrap">
        <div className="fq-a-inner">
          <p>{!label ? faq.a : <Highlight text={faq.a} term={query} />}</p>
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
              onChange={e => {setQuery(e.target.value); setOpenKey(null)}}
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

      <section className="fq-body">
        <div className="fq-wrap fq-layout">
          <nav className="fq-cats" aria-label="FAQ categories" ref={catsRef}>
            {/* sits behind the buttons and slides between them */}
            <span
              className={'fq-cat-pill' + (pill && !searching ? ' is-ready' : '')}
              aria-hidden="true"
              style={pill ? {
                transform: `translate3d(${pill.x}px, ${pill.y}px, 0)`,
                width: pill.w,
                height: pill.h,
              } : undefined}
            />
            {faqCategories.map((c, i) => {
              const n = hits ? hits[i] : c.faqs.length
              return (
                <button
                  key={c.name}
                  className={
                    'fq-cat-btn' +
                    (!searching && cat === i ? ' is-on' : '') +
                    (searching && n === 0 ? ' is-empty' : '')
                  }
                  onClick={() => { setQuery(''); pick(i) }}
                  aria-current={!searching && cat === i}
                >
                  <span className="fq-cat-name">{c.name}</span>
                  <span className="fq-cat-count">{n}</span>
                </button>
              )
            })}
          </nav>

          <div className="fq-panel" ref={panelRef}>
            {searching ? (
              <>
                <p className="fq-panel-head">
                  <span className="fq-panel-title">
                    {matches.length === 0
                      ? `Nothing matches “${query}”`
                      : `${matches.length} answer${matches.length === 1 ? '' : 's'} for “${query}”`}
                  </span>
                </p>

                {matches.length === 0 ? (
                  <div className="fq-empty">
                    <p>
                      That one is not written down yet. It is probably quicker over
                      a call than over email.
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
                  <div className="fq-list">
                    {matches.map((f, i) => row(f, 'm' + i, openKey === 'm'+i, () => setOpenKey(openKey === 'm'+i ? null : 'm'+i), f.cat))}
                  </div>
                )}
              </>
            ) : (
              faqCategories.map((c, ci) => (
                <div
                  className={'fq-pane' + (cat === ci ? ' is-on' : '')}
                  key={c.name}
                  /* kept in the DOM, hidden in CSS, so the answers stay
                     crawlable even when the pane is not the active one */
                  aria-hidden={cat !== ci}
                >
                  <p className="fq-panel-head">
                    <span className="fq-panel-title">{c.name}</span>
                    <span className="fq-panel-count">
                      {c.faqs.length} question{c.faqs.length === 1 ? '' : 's'}
                    </span>
                  </p>
                  <div className="fq-list">
                    {c.faqs.map((faq, fi) => {
                      const key = `${ci}-${fi}`
                      return row(faq, key, openKey === key, () =>
                        setOpenKey(openKey === key ? null : key))
                    })}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </section>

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
