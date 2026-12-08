'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'

type Section = { id: string; text: string }

function slugify(s: string) {
  return s
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .slice(0, 60)
}

/**
 * The rail that lives in the empty left margin of a post: the way back to
 * the index, and the sections of this article.
 *
 * Desktop only, above 1240px. Below that there is no margin to put it in,
 * and a collapsed contents list stacked on top of a phone article is one
 * more thing to scroll past before reading starts. Phones keep the back
 * link in the header and the progress bar that is already there.
 *
 * Headings are read out of the DOM at runtime rather than passed in, so
 * every existing post gets this without its markup being rewritten.
 */
export default function PostRail() {
  const [sections, setSections] = useState<Section[]>([])
  const [active, setActive] = useState<string>('')
  const [shown, setShown] = useState(true)

  useEffect(() => {
    const body = document.querySelector('.blog-post-body')
    if (!body) return

    const found: Section[] = []
    const seen = new Set<string>()
    Array.from(body.querySelectorAll('h2')).forEach((h) => {
      const text = (h.textContent || '').trim()
      if (!text) return
      const base = slugify(text)
      let id = h.id || base
      let n = 2
      while (seen.has(id)) id = base + '-' + n++
      seen.add(id)
      h.id = id
      found.push({ id, text })
    })

    // A list of one or two is not worth the column, but the rail still
    // renders for the back link, so this only governs the list.
    if (found.length >= 3) {
      setSections(found)
      setActive(found[0].id)
    }

    // Slightly below the 89px nav rather than flush to it: a heading
    // sitting just under the bar is the one being read, and waiting
    // for it to touch the bar leaves the rail a section behind.
    const NAV = 180
    const onScroll = () => {
      // A heading is current once it has passed under the nav and until
      // the next one does. Tracking the last heading above the line is
      // steadier than an intersection ratio, which flickers when two
      // short sections share the viewport.
      let current = found[0]?.id ?? ''
      for (const s of found) {
        const el = document.getElementById(s.id)
        if (!el) continue
        if (el.getBoundingClientRect().top <= NAV) current = s.id
        else break
      }
      setActive(current)

      // Once the end of the article is on screen the rail has nothing
      // left to point at, so it goes before it can sit beside the
      // footer. A fraction of the viewport rather than a fixed pixel
      // count, so it behaves the same on a laptop and a tall monitor.
      setShown(body.getBoundingClientRect().bottom > window.innerHeight * 0.75)
    }

    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  const go = (e: React.MouseEvent<HTMLAnchorElement>, id: string) => {
    e.preventDefault()
    const el = document.getElementById(id)
    if (!el) return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const y = el.getBoundingClientRect().top + window.scrollY - 110
    window.scrollTo({ top: y, behavior: reduce ? 'auto' : 'smooth' })
  }

  return (
    <div
      className={'post-rail' + (shown ? '' : ' is-gone')}
      aria-hidden={shown ? undefined : true}
    >
      <Link href="/blog" className="post-rail-back">
        Back to Insights
      </Link>

      {sections.length >= 3 && (
        <nav className="post-rail-toc" aria-label="Sections in this article">
          <p className="post-rail-head">On this page</p>
          <ul>
            {sections.map((s) => (
              <li key={s.id}>
                <a
                  href={'#' + s.id}
                  onClick={(e) => go(e, s.id)}
                  className={active === s.id ? 'is-current' : undefined}
                  aria-current={active === s.id ? 'true' : undefined}
                >
                  {s.text}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </div>
  )
}
