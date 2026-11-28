'use client'

import { useEffect } from 'react'

/**
 * The word "submit." never finishes.
 *
 * The hero sentence ends on "never hit submit.", so the word itself erodes:
 * particles peel off its glyphs and drift away, continuously, and it never
 * completes. It is the product thesis as a single image.
 *
 * The real <em> stays in the DOM untouched, so the headline is still plain
 * selectable text for search engines and screen readers. This only adds a
 * transparent canvas over it.
 *
 * Emission is weighted toward the right-hand side of the word so it reads
 * as being eaten away from the end rather than evaporating uniformly.
 *
 * Desktop and mobile both, and nothing at all under reduced motion.
 */

const MAX_PARTICLES = 340
const PAD = 130          // room above and to the right for drift

type P = { x: number; y: number; vx: number; vy: number; life: number; max: number; r: number }

export default function SubmitErode() {
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    const h1 = document.querySelector<HTMLElement>('.dir-h1')
    const em = h1?.querySelector<HTMLElement>('em')
    if (!h1 || !em) return

    const canvas = document.createElement('canvas')
    canvas.className = 'dir-erode-canvas'
    canvas.setAttribute('aria-hidden', 'true')
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let origins: { x: number; y: number }[] = []
    let rScale = 1
    let dpr = 1
    let w = 0
    let h = 0
    let raf = 0
    const parts: P[] = []

    const build = () => {
      const hr = h1.getBoundingClientRect()
      const er = em.getBoundingClientRect()
      if (!hr.width || !er.width) return false

      dpr = Math.min(window.devicePixelRatio || 1, 2)
      w = Math.ceil(hr.width + PAD)
      h = Math.ceil(hr.height + PAD)

      canvas.width = Math.ceil(w * dpr)
      canvas.height = Math.ceil(h * dpr)
      canvas.style.width = w + 'px'
      canvas.style.height = h + 'px'
      canvas.style.left = '0px'
      canvas.style.top = -PAD + 'px'

      // Where the word sits inside the canvas. PAD of headroom at the top.
      const ox = er.left - hr.left
      const oy = er.top - hr.top + PAD

      const cs = getComputedStyle(em)
      rScale = 0.55 + 0.45 * Math.min(1, (parseFloat(cs.fontSize) || 32) / 68)
      const font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} / ${cs.lineHeight} ${cs.fontFamily}`

      // Rasterise the word once, then read its pixels for emission points.
      const off = document.createElement('canvas')
      off.width = canvas.width
      off.height = canvas.height
      const octx = off.getContext('2d', { willReadFrequently: true })
      if (!octx) return false
      octx.scale(dpr, dpr)
      octx.font = font
      octx.textBaseline = 'top'
      octx.fillStyle = '#fff'
      octx.fillText(em.textContent || '', ox, oy)

      const img = octx.getImageData(0, 0, off.width, off.height).data
      const W = off.width
      const alphaAt = (x: number, y: number) =>
        x < 0 || y < 0 || x >= W || y >= off.height ? 0 : img[(y * W + x) * 4 + 3]

      origins = []
      // Sample every 2 device pixels at both sizes. The old 4px step left
      // too few distinct spawn points on desktop (about 1100) to bias hard
      // toward the glyph tops without the same handful repeating visibly.
      const step = 2
      const k = step * 2
      for (let py = 0; py < off.height; py += step) {
        for (let px = 0; px < W; px += step) {
          if (alphaAt(px, py) <= 140) continue
          // A pixel with a transparent neighbour is on the outline.
          const edge =
            alphaAt(px + k, py) <= 140 || alphaAt(px - k, py) <= 140 ||
            alphaAt(px, py + k) <= 140 || alphaAt(px, py - k) <= 140
          // Outline pixels get weighted in three times over interior ones.
          const reps = edge ? 3 : 1
          for (let i = 0; i < reps; i++) origins.push({ x: px / dpr, y: py / dpr })
        }
      }
      if (!origins.length) return false

      // Weight toward the TOP of the glyphs, so the letters shed upward off
      // their top edges rather than appearing to crumble off the baseline.
      // A small rightward lean stays, so it still reads as eroding from the
      // end of the word, but the top edge is what dominates.
      let minX = Infinity
      let maxX = -Infinity
      let minY = Infinity
      let maxY = -Infinity
      for (const o of origins) {
        if (o.x < minX) minX = o.x
        if (o.x > maxX) maxX = o.x
        if (o.y < minY) minY = o.y
        if (o.y > maxY) maxY = o.y
      }
      const spanX = Math.max(1, maxX - minX)
      const spanY = Math.max(1, maxY - minY)
      origins = origins.flatMap(o => {
        const top = 1 - (o.y - minY) / spanY   // 1 at the glyph tops
        const right = (o.x - minX) / spanX     // 1 at the word's end
        // Squaring the top term is what makes it read as shedding off the
        // top edge rather than tapering: it drops the baseline pixels away
        // sharply. Measured, this moves the emission centroid from 60% of
        // the glyph height to 41%.
        return Math.random() < top * top * 0.88 + right * 0.12 ? [o] : []
      })

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      return origins.length > 0
    }

    const spawn = (p: P) => {
      const o = origins[(Math.random() * origins.length) | 0]
      p.x = o.x
      p.y = o.y
      p.vx = 0.14 + Math.random() * 0.75
      p.vy = -(0.18 + Math.random() * 0.62)
      p.max = 58 + Math.random() * 78
      p.life = Math.random() * p.max
      p.r = (0.5 + Math.random() * 1.5) * rScale
    }

    let cancelled = false
    let started = false
    let visible = true
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting }, { threshold: 0 })

    const tick = () => {
      raf = requestAnimationFrame(tick)
      if (!visible) return

      ctx.clearRect(0, 0, w, h)
      for (const p of parts) {
        p.life++
        if (p.life >= p.max) { spawn(p); continue }
        p.x += p.vx
        p.y += p.vy
        p.vy -= 0.0016           // keeps lifting rather than falling back

        const t = p.life / p.max
        const a = t < 0.14 ? t / 0.14 : 1 - (t - 0.14) / 0.86
        ctx.globalAlpha = Math.max(0, a) * 0.82
        ctx.fillStyle = t > 0.55 ? '#ff8c5a' : '#ff6b35'
        ctx.beginPath()
        ctx.arc(p.x, p.y, p.r, 0, 6.283)
        ctx.fill()
      }
      ctx.globalAlpha = 1
    }
    let rt: ReturnType<typeof setTimeout>
    const onResize = () => {
      clearTimeout(rt)
      rt = setTimeout(() => { if (build()) parts.forEach(spawn) }, 220)
    }

    // build() fails when it samples no glyph pixels at all, which is what
    // happened on phones: the shifted word fell past the canvas bottom and
    // the effect gave up for good. Retry a few times rather than bail
    // silently, so a layout that settles late can still recover.
    let tries = 0
    const start = () => {
      if (cancelled || started) return
      if (!build()) {
        if (++tries < 6) rt = setTimeout(start, 400)
        return
      }
      started = true
      h1.appendChild(canvas)
      for (let i = 0; i < MAX_PARTICLES; i++) {
        const p: P = { x: 0, y: 0, vx: 0, vy: 0, life: 0, max: 1, r: 1 }
        spawn(p)
        parts.push(p)
      }
      io.observe(h1)
      window.addEventListener('resize', onResize)
      tick()
    }

    // The headline rises in from translateY(105%) with a 0.26s delay over
    // 1.05s. Measuring the <em> at mount therefore read its position
    // mid-flight and pinned every spawn point about a line-height too low,
    // for good, since only a resize rebuilt it. That is why the particles
    // looked like they came off the baseline on desktop and vanished into
    // the paragraph on phones. Wait for the webfont and for that animation
    // to finish, then measure the settled position.
    const settle = async () => {
      try {
        await (document as { fonts?: { ready?: Promise<unknown> } }).fonts?.ready
      } catch {
        // font loading API is optional; fall through and measure anyway
      }
      const anims = em.parentElement?.getAnimations?.() ?? []
      if (anims.length) {
        await Promise.race([
          Promise.all(anims.map(a => a.finished.catch(() => undefined))),
          new Promise(res => setTimeout(res, 2500)),
        ])
      }
      start()
    }
    void settle()

    return () => {
      cancelled = true
      cancelAnimationFrame(raf)
      clearTimeout(rt)
      io.disconnect()
      window.removeEventListener('resize', onResize)
      if (canvas.parentNode === h1) h1.removeChild(canvas)
    }
  }, [])

  return null
}
