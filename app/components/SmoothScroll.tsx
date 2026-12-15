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

  // Keep the selection background in sync with clicks and timed changes alike.
  useEffect(() => {
    const selector = 'button[aria-pressed], [role="tab"][aria-selected]'
    const selected =
      ':scope > button[aria-pressed="true"], :scope > [role="tab"][aria-selected="true"]'
    const rails = new Set<HTMLElement>()
    const modes: [string, string][] = [
      ['.rcm-networks', 'orange'],
      ['.rc-weekcopy nav,.ps-chapters,.sv-track', 'timeline'],
      ['.st-nav,.rcm-index', 'row'],
      ['.cm-rack,.ev-leads', 'panel'],
    ]
    const update = (rail: HTMLElement) => {
      const item = rail.querySelector<HTMLElement>(selected)
      if (!item || !item.offsetWidth) {
        rail.removeAttribute('data-rc-glide')
        return
      }
      if (getComputedStyle(rail).position === 'static')
        rail.setAttribute('data-rc-local', '')
      rail.style.setProperty('--gx', item.offsetLeft + 'px')
      rail.style.setProperty('--gy', item.offsetTop + 'px')
      rail.style.setProperty('--gw', item.offsetWidth + 'px')
      rail.style.setProperty('--gh', item.offsetHeight + 'px')
      rail.setAttribute(
        'data-rc-glide',
        modes.find(([sel]) => rail.matches(sel))?.[1] ?? 'segment',
      )
    }
    const sizes = new ResizeObserver((entries) => {
      const changed = new Set<HTMLElement>()
      for (const { target } of entries) {
        const el = target as HTMLElement
        const rail = rails.has(el) ? el : el.parentElement
        if (rail && rails.has(rail)) changed.add(rail)
      }
      changed.forEach(update)
    })
    const clear = (rail: HTMLElement) => {
      sizes.unobserve(rail)
      rail.querySelectorAll(selector).forEach((el) => sizes.unobserve(el))
      rail.removeAttribute('data-rc-glide')
      rail.removeAttribute('data-rc-local')
      for (const name of ['--gx', '--gy', '--gw', '--gh'])
        rail.style.removeProperty(name)
      rails.delete(rail)
    }
    const register = (item: Element) => {
      const rail = item.parentElement
      if (
        !rail ||
        rails.has(rail) ||
        rail.closest('.lc-nav,footer,.fq-cats') ||
        !document.querySelector('.lc-nav')
      )
        return
      const items = Array.from(rail.children).filter((c) => c.matches(selector))
      if (items.length < 2 || rail.querySelectorAll(selected).length > 1) return
      rails.add(rail)
      sizes.observe(rail)
      items.forEach((c) => sizes.observe(c))
      update(rail)
    }
    const scan = (node: Element) => {
      if (node.matches(selector)) register(node)
      node.querySelectorAll(selector).forEach(register)
    }
    scan(document.body)
    const changes = new MutationObserver((records) => {
      const changed = new Set<HTMLElement>()
      for (const record of records) {
        const el = record.target as HTMLElement
        if (record.type === 'attributes') {
          const rail = el.parentElement
          if (rail && rails.has(rail)) changed.add(rail)
          else register(el)
        } else {
          record.addedNodes.forEach((n) => {
            if (n instanceof Element) scan(n)
          })
          if (rails.has(el)) changed.add(el)
        }
      }
      rails.forEach((rail) => {
        if (!rail.isConnected) clear(rail)
      })
      changed.forEach((rail) => {
        if (rails.has(rail)) update(rail)
      })
    })
    changes.observe(document.body, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ['aria-selected', 'aria-pressed'],
    })
    return () => {
      changes.disconnect()
      sizes.disconnect()
      rails.forEach(clear)
    }
  }, [pathname])
  
  useEffect(() => {
    if (!document.querySelector('.lc-nav')) return
    const reduce = matchMedia('(prefers-reduced-motion: reduce)')
    const selector =
      '.signal-label, .lcd-status, .rcm-toast, .rcm-network, .rcm-output>div, .rcm-input em, .ps-passbody, .ps-pass .ps-ident b, .ps-toast'
    const active = new WeakMap<Element, Animation>()
    const animate = (el: Element, frames: Keyframe[], duration: number) => {
      active.get(el)?.cancel()
      active.set(
        el,
        el.animate(frames, { duration, easing: 'cubic-bezier(.22,1,.36,1)' }),
      )
    }
    const watch = new MutationObserver((records) => {
      if (document.hidden || reduce.matches) return
      const changed = new Set<Element>()
      for (const record of records) {
        const target =
          record.target instanceof Element
            ? record.target
            : record.target.parentElement
        const source = target?.closest(selector)
        if (source) changed.add(source)
        for (const node of Array.from(record.addedNodes))
          if (node instanceof Element && node.matches(selector))
            changed.add(node)
      }
      for (const el of changed) {
        if (!el.isConnected || !el.getClientRects().length) continue
        const icon = el.querySelector('i, .ps-plus')
        if (icon)
          animate(
            icon,
            [
              { scale: '.68', rotate: '-18deg' },
              { scale: '1.16', rotate: '4deg', offset: 0.58 },
              { scale: '1', rotate: '0deg' },
            ],
            620,
          )
        if (el.matches('.ps-toast')) continue
        const label =
          el.querySelector(':scope > div, :scope > span small') ?? el
        animate(
          label,
          [
            { opacity: 0.12, translate: '0 7px', scale: '.97' },
            { opacity: 1, translate: '0 -1px', scale: '1.006', offset: 0.68 },
            { opacity: 1, translate: '0 0', scale: '1' },
          ],
          520,
        )
      }
    })
    document
      .querySelectorAll(
        '.signal-art,.lcd-panel-head,.rcm-scene,.rcm-machine,.ps-orbit,.ps-device',
      )
      .forEach((el) =>
        watch.observe(el, {
          childList: true,
          characterData: true,
          subtree: true,
        }),
      )
    return () => watch.disconnect()
  }, [pathname])

  return (
    <style>{`
  [data-rc-local]{position:relative}
  [data-rc-glide]{isolation:isolate}
  [data-rc-glide]::after{
   content:"";position:absolute;top:0;left:0;pointer-events:none;z-index:-1;
   width:var(--gw);height:var(--gh);transform:translate3d(var(--gx),var(--gy),0);
   transition:transform .46s cubic-bezier(.22,1,.36,1),width .46s cubic-bezier(.22,1,.36,1),height .46s cubic-bezier(.22,1,.36,1);
   border-radius:5px;background:linear-gradient(160deg,#423c39,#2b292a);
   box-shadow:inset 0 1px 1px #ffffff26,inset 0 0 0 1px #ffffff0d,0 3px 7px #0005
  }
  html body [data-rc-glide]>:is(button[aria-pressed],[role=tab][aria-selected]){
   background:transparent!important;box-shadow:none!important
  }
  [data-rc-glide=orange]::after{background:linear-gradient(130deg,#ff9357,#ff6e2f)}
  [data-rc-glide=timeline]::after{border-radius:6px 6px 0 0;background:linear-gradient(transparent,#ff762b27);box-shadow:inset 0 -1px #ff874b8c}
  [data-rc-glide=row]::after{border-radius:5px;background:linear-gradient(95deg,#ff70232b,transparent);box-shadow:inset 2px 0 #ff7c36}
  [data-rc-glide=panel]::after{border-radius:5px;background:linear-gradient(140deg,#46271b,#281b16);box-shadow:inset 0 0 0 1px #ff904547,inset 0 1px #ffb16b2b}

  html body:has(.lc-nav) :is(button,[role=button],[role=tab],input[type=submit],input[type=button],a[class*="btn"],a[class*="cta"],a[class*="button"],.ps-end a,.ps-world a,.fq-cat-pill):not(.ts-dot){
    border-radius:6px!important
  }
  html body:has(.lc-nav) :is([data-rc-glide],.ps-switch,.rcm-tabs,.rcm-softnav,.rcm-rail>div,.bench-line>div,.fq-cats,[role=tablist]){border-radius:8px!important}
  html body:has(.lc-nav) :is([data-rc-glide],.fq-cats)>button{border-radius:5px!important}
  html body:has(.lc-nav) :is(.vl-rail,.ps-chapters,.sv-track,.cm-rack,.st-nav,.rcm-index,.ps-choices){border-radius:0!important}
  html body:has(.lc-nav) .ps-choices>button{border-radius:5px!important;border-color:#ffffff26}
  html body:has(.lc-nav) .ps-choices[data-rc-glide]::after{background:linear-gradient(130deg,#4a2c1d,#291a14);box-shadow:inset 0 0 0 1px #ff90455c,inset 0 1px #ffb16b2b}
  html body:has(.lc-nav) .ps-choices>button[aria-pressed=true]{color:#ffbc91;border-color:transparent}
  @media(prefers-reduced-motion:reduce){[data-rc-glide]::after{transition:none}}
  `}</style>
  )
}
