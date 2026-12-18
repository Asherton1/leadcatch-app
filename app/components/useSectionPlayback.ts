'use client'
import { useEffect, useState, type RefObject } from 'react'

// Observe the actual player, not the page or an entire chapter. A small
// intersection (including the first callback at ratio 0) cannot start a clock.
// Tall players only need to fill half the usable viewport.
export function useSectionPlayback(ref: RefObject<Element | null>) {
  const [visible, setVisible] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    let observer: IntersectionObserver | undefined
    let disposed = false
    const measure = () => {
      observer?.disconnect()
      if (document.hidden) {
        setVisible(false)
        return
      }
      if (!window.IntersectionObserver) {
        setVisible(true)
        return
      }
      const height = Math.max(1, el.getBoundingClientRect().height)
      const top = Math.min(80, Math.round(innerHeight * 0.12))
      const threshold = Math.min(0.5, ((innerHeight - top) * 0.5) / height)
      const next = new IntersectionObserver(
        (entries) => {
          if (disposed || observer !== next || document.hidden) return
          const e = entries[entries.length - 1]
          setVisible(
            e.isIntersecting &&
              e.intersectionRatio >= threshold &&
              e.intersectionRect.height > 0,
          )
        },
        { threshold, rootMargin: '-' + top + 'px 0px 0px' },
      )
      observer = next
      next.observe(el)
    }
    measure()
    const resize = window.ResizeObserver ? new ResizeObserver(measure) : null
    resize?.observe(el)
    window.addEventListener('resize', measure)
    document.addEventListener('visibilitychange', measure)
    return () => {
      disposed = true
      observer?.disconnect()
      resize?.disconnect()
      window.removeEventListener('resize', measure)
      document.removeEventListener('visibilitychange', measure)
    }
  }, [ref])
  return visible
}

export function useAutoplay(ref: RefObject<Element | null>) {
  const visible = useSectionPlayback(ref)
  const [motion, setMotion] = useState(false)
  useEffect(() => {
    const m = matchMedia('(prefers-reduced-motion: reduce)')
    const sync = () => setMotion(!m.matches)
    sync()
    m.addEventListener('change', sync)
    return () => m.removeEventListener('change', sync)
  }, [])
  return visible && motion
}

// One-shot reveals must stay revealed when the visitor scrolls back.
export function useReached(ref: RefObject<Element | null>) {
  const visible = useSectionPlayback(ref)
  const [started, start] = useState(false)
  useEffect(() => {
    if (visible) start(true)
  }, [visible])
  return started
}
