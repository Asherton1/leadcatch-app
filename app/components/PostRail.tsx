'use client'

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
 * The section rail that lives in the empty left margin of a post.
 *
 * Desktop only, by design. Below 1240px there is no margin to put it in,
 * and a collapsed table of contents stacked above the article on a phone
 * is one more thing to scroll past before reading starts. The existing
 * .scroll-progress bar already tells a phone reader where they are, so
 * the rail is additive on desktop rather than squeezed down.
 *
 * It reads headings out of the DOM at runtime instead of being handed a
 * list, so all 19 existing posts get it without their markup changing.
 */
export default function PostRail() {
  const [sections, setSections] = useState<Section[]>([])
  const [active, setActive] = useState<string>('')
  const [shown, setShown] = useState(true)

  useEffect(() => {
    const body = document.querySelector('.blog-post-body')
    if (!body) return

    const heads = Array.from(body.querySelectorAll('h2'))
    if (heads.length < 3) return

    const found: Section[] = []
    const seen = new Set<string>()
    heads.forEach((h) => {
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

    setSections(found)
    setActive(found[0]?.id ?? '')

    // A heading is current once it has passed under the nav and until the
    // next one does. Tracking the last heading above the line is steadier
    // than an intersection ratio, which flickers when two short sections
    // share the viewport.
    const NAV = 110
    const onScroll = () => {
      let current = found[0]?.id ?? ''
      for (const s of found) {
        const el = document.getElementById(s.id)
        if (!el) continue
        if (el.getBoundingClientRect().top <= NAV) current = s.id
        else break
      }
      setActive(current)

      // Once the end of the article is on screen the rail has nothing left
      // to point at, so it goes before it can sit beside the footer. The
      // threshold is a fraction of the viewport rather than a fixed pixel
      // count so it behaves the same on a short laptop and a tall monitor.
      const end = body.getBoundingClientRect().bottom
      setShown(end > window.innerHeight * 0.75)
    }

    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  if (sections.length < 3) return null

  const go = (e: React.MouseEvent<HTMLAnchorElement>, id: string) => {
    e.preventDefault()
    const el = document.getElementById(id)
    if (!el) return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const y = el.getBoundingClientRect().top + window.scrollY - 110
    window.scrollTo({ top: y, behavior: reduce ? 'auto' : 'smooth' })
  }

  return (
    <nav
      className={'post-rail' + (shown ? '' : ' is-gone')}
      aria-label="Sections in this article"
      aria-hidden={shown ? undefined : true}
    >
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
  )
}
