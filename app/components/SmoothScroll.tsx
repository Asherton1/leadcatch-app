'use client'

import { useEffect, useRef } from 'react'
import { usePathname } from 'next/navigation'
import Lenis from 'lenis'
import 'lenis/dist/lenis.css'

export default function SmoothScroll() {
  const lenisRef = useRef<Lenis | null>(null)
  const pathname = usePathname()

  // Initialize Lenis once on mount
  useEffect(() => {
    // Respect visitors who've asked their device to reduce motion , 
    // they keep plain native scroll, no smoothing forced on them.
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    const lenis = new Lenis({
      lerp: 0.1,          // smoothing: lower = snappier, higher = floatier. 0.1 is a subtle, premium glide.
      smoothWheel: true,  // smooth the mouse wheel / trackpad
      // smoothTouch is left OFF (default) so phones keep fast, native momentum scroll
    })
    lenisRef.current = lenis

    let rafId = 0
    const raf = (time: number) => {
      lenis.raf(time)
      rafId = requestAnimationFrame(raf)
    }
    rafId = requestAnimationFrame(raf)

    return () => {
      cancelAnimationFrame(rafId)
      lenis.destroy()
      lenisRef.current = null
    }
  }, [])

  useEffect(() => {
    const follow = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey ||
          e.altKey || e.shiftKey || !(e.target instanceof Element)) return
      const link = e.target.closest<HTMLAnchorElement>('a[href]')
      if (!link || !link.hash || link.hasAttribute('download') ||
          (link.target && link.target !== '_self') || link.origin !== location.origin ||
          link.pathname !== location.pathname || link.search !== location.search) return
      let id: string
      try { id = decodeURIComponent(link.hash.slice(1)) } catch { return }
      const el = document.getElementById(id)
      if (!el) return

      e.preventDefault()
      if (location.hash !== link.hash) history.pushState(null, '', link.href)
      const margin = parseFloat(getComputedStyle(el).scrollMarginTop) || 0
      const nav = document.querySelector('.lc-nav')?.getBoundingClientRect().height || 0
      const top = Math.max(0, window.scrollY + el.getBoundingClientRect().top - Math.max(margin, nav))
      if (el.tabIndex < 0 && !el.hasAttribute('tabindex')) {
        el.setAttribute('tabindex', '-1')
        el.addEventListener('blur', () => el.removeAttribute('tabindex'), { once: true })
      }
      el.focus({ preventScroll: true })
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      if (lenisRef.current) {
        lenisRef.current.scrollTo(top, {
          immediate: reduce, duration: 1.05, easing: (t: number) => 1 - (1 - t) ** 4
        })
      } else window.scrollTo({ top, behavior: reduce ? 'instant' : 'smooth' })
    }
    document.addEventListener('click', follow, true)
    return () => document.removeEventListener('click', follow, true)
  }, [])

  useEffect(() => {
    if (!location.hash) lenisRef.current?.scrollTo(0, { immediate: true })
  }, [pathname])

  return null
}
