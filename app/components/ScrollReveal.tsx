'use client'

import { useEffect } from 'react'

/**
 * Adds .revealed to .reveal and .word-reveal blocks as they come into
 * view, which is what un-hides them.
 *
 * The first version scanned the DOM once on mount. Anything rendered
 * after that, by a client component mounting later or by content that
 * arrives in a second pass, was never observed and so was never
 * revealed. On /why-us that left a whole section permanently invisible
 * on desktop: it had no .revealed class however far you scrolled.
 *
 * It now keeps watching for new ones. There is also a three second
 * failsafe in the root layout if the observer fails to mount, but
 * that is a safety net, not a substitute for revealing on time.
 */
export default function ScrollReveal() {
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('revealed')
            observer.unobserve(entry.target)
          }
        })
      },
      { threshold: 0.05, rootMargin: '0px' }
    )

    const seen = new WeakSet<Element>()

    const scan = () => {
      document.querySelectorAll('.reveal, .word-reveal, .reveal-stagger').forEach((el) => {
        if (seen.has(el) || el.classList.contains('revealed')) return
        seen.add(el)
        const rect = el.getBoundingClientRect()
        // Already on screen when we found it: reveal now rather than
        // waiting for a scroll that may never come on a short page.
        if (rect.top < window.innerHeight && rect.bottom > 0) {
          el.classList.add('revealed')
        } else {
          observer.observe(el)
        }
      })
    }

    scan()

    // Catch anything that mounts after this effect ran.
    let queued = false
    const mo = new MutationObserver(() => {
      if (queued) return
      queued = true
      requestAnimationFrame(() => {
        queued = false
        scan()
      })
    })
    mo.observe(document.body, { childList: true, subtree: true })
    document.documentElement.classList.add('rc-reveal-ready')

    return () => {
      document.documentElement.classList.remove('rc-reveal-ready')
      mo.disconnect()
      observer.disconnect()
    }
  }, [])

  return null
}
