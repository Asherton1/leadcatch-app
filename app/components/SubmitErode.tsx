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
 * Phones only for now, and nothing at all under reduced motion.
 */

const MAX_PARTICLES = 240
const PAD = 90           // room above and to the right for drift

type P = { x: number; y: number; vx: number; vy: number; life: number; max: number; r: number }

export default function SubmitErode() {
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    if (!window.matchMedia('(max-width: 900px)').matches) return

    const h1 = document.querySelector<HTMLElement>('.dir-h1')
    const em = h1?.querySelector<HTMLElement>('em')
    if (!h1 || !em) return

    const canvas = document.createElement('canvas')
    canvas.className = 'dir-erode-canvas'
    canvas.setAttribute('aria-hidden', 'true')
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let origins: { x: number; y: number }[] = []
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
      origins = []
      const step = Math.max(2, Math.round(2 * dpr))
      for (let py = 0; py < off.height; py += step) {
        for (let px = 0; px < off.width; px += step) {
          if (img[(py * off.width + px) * 4 + 3] > 140) {
            origins.push({ x: px / dpr, y: py / dpr })
          }
        }
      }
      if (!origins.length) return false

      // Weight toward the trailing edge so the word erodes from its end.
      const minX = Math.min(...origins.map(o => o.x))
      const maxX = Math.max(...origins.map(o => o.x))
      const span = Math.max(1, maxX - minX)
      origins = origins.flatMap(o => {
        const bias = (o.x - minX) / span
        return Math.random() < 0.18 + bias * 0.82 ? [o] : []
      })

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      return origins.length > 0
    }

    const spawn = (p: P) => {
      const o = origins[(Math.random() * origins.length) | 0]
      p.x = o.x
      p.y = o.y
      p.vx = 0.08 + Math.random() * 0.5
      p.vy = -(0.12 + Math.random() * 0.46)
      p.max = 70 + Math.random() * 90
      p.life = Math.random() * p.max
      p.r = 0.5 + Math.random() * 1.3
    }

    if (!build()) return
    h1.appendChild(canvas)
    for (let i = 0; i < MAX_PARTICLES; i++) {
      const p: P = { x: 0, y: 0, vx: 0, vy: 0, life: 0, max: 1, r: 1 }
      spawn(p)
      parts.push(p)
    }

    let visible = true
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting }, { threshold: 0 })
    io.observe(h1)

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
        ctx.globalAlpha = Math.max(0, a) * 0.85
        ctx.fillStyle = t > 0.55 ? '#ff8c5a' : '#ff6b35'
        ctx.beginPath()
        ctx.arc(p.x, p.y, p.r, 0, 6.283)
        ctx.fill()
      }
      ctx.globalAlpha = 1
    }
    tick()

    let rt: ReturnType<typeof setTimeout>
    const onResize = () => {
      clearTimeout(rt)
      rt = setTimeout(() => { if (build()) parts.forEach(spawn) }, 220)
    }
    window.addEventListener('resize', onResize)

    return () => {
      cancelAnimationFrame(raf)
      clearTimeout(rt)
      io.disconnect()
      window.removeEventListener('resize', onResize)
      if (canvas.parentNode === h1) h1.removeChild(canvas)
    }
  }, [])

  return null
}
