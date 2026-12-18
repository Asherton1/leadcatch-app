'use client'

import { useLayoutEffect } from 'react'
import { usePathname } from 'next/navigation'

// CSS-only illustrations have no React clock. Hold their keyframes at the
// beginning until the artwork enters view. Keep all layers of an SVG together.
// CSS owns the play state again on entry (including any user pause).
export default function ViewportMotion() {
  const path = usePathname()
  useLayoutEffect(() => {
    if (
      /^\/(admin|agency|api|auth|dashboard|settings|demo-builder)(\/|$)/.test(
        path,
      )
    )
      return
    if (
      !window.IntersectionObserver ||
      !window.CSSAnimation ||
      !document.getAnimations
    )
      return
    const groups = new Map<Element, Set<Element>>()
    const known = new WeakSet<Animation>()
    const inView = new Set<Element>()
    const update = (group: Element) => {
      const wait = document.hidden || !inView.has(group)
      groups
        .get(group)
        ?.forEach((el) => el.toggleAttribute('data-rc-wait', wait))
    }
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (
            entry.isIntersecting &&
            entry.intersectionRect.height > 0 &&
            entry.intersectionRect.width > 0
          )
            inView.add(entry.target)
          else inView.delete(entry.target)
          update(entry.target)
        }
      },
      { rootMargin: '-48px 0px -6% 0px', threshold: [0, 0.01] },
    )
    const register = (animation: Animation) => {
      if (!(animation instanceof CSSAnimation) || known.has(animation)) return
      const el = (animation.effect as KeyframeEffect | null)?.target
      if (
        !el ||
        !el.isConnected ||
        el.closest('nav,header,[role="dialog"],[data-rc-independent]')
      )
        return
      if (
        !el.closest('main,section,article,#rc-home,footer,.dir,.r5,.blog-page')
      )
        return
      known.add(animation)
      const group =
        el.closest(
          '.journey9,.call9,.chartDeck8,.rpMovie,.st-stage,.jStage,.mesh9,.nCard,svg',
        ) || el
      // A keyframe can start at zero scale. Watch the stable parent in that case.
      const anchor = group.getBoundingClientRect().height
        ? group
        : group.parentElement || group
      if (!groups.has(anchor)) {
        groups.set(anchor, new Set())
        io.observe(anchor)
      }
      groups.get(anchor)!.add(el)
      if (inView.has(anchor) && !document.hidden) return
      const rect = anchor.getBoundingClientRect()
      if (!document.hidden && rect.top < innerHeight && rect.bottom > 48) return
      el.setAttribute('data-rc-wait', '')
      // Rewind time spent waiting for hydration, including stagger delays.
      if (animation.currentTime !== null) animation.currentTime = 0
    }
    const scan = () => document.getAnimations().forEach(register)
    const onStart = (event: AnimationEvent) => {
      if (event.target instanceof Element)
        event.target.getAnimations().forEach(register)
    }
    const sync = () => groups.forEach((_, group) => update(group))
    // Replaced slides must not accumulate observers during long sessions.
    const prune = new MutationObserver((records) => {
      if (
        !records.some((r) =>
          Array.from(r.removedNodes).some((node) => node.nodeType === 1),
        )
      )
        return
      groups.forEach((els, group) => {
        for (const el of els) if (!el.isConnected) els.delete(el)
        if (!els.size) {
          groups.delete(group)
          inView.delete(group)
          io.unobserve(group)
        }
      })
    })
    scan()
    prune.observe(document.body, { childList: true, subtree: true })
    document.addEventListener('animationstart', onStart)
    document.addEventListener('visibilitychange', sync)
    return () => {
      io.disconnect()
      prune.disconnect()
      document.removeEventListener('animationstart', onStart)
      document.removeEventListener('visibilitychange', sync)
      groups.forEach((els) =>
        els.forEach((el) => el.removeAttribute('data-rc-wait')),
      )
    }
  }, [path])
  return null
}
