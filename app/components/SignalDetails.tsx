'use client'
import { useState, useEffect, useRef } from 'react'

export function Benchmark() {
  const [mobile, choose] = useState(false)
  const lost = mobile ? 52 : 48
  const root = useRef<HTMLDivElement>(null)
  const [count, setCount] = useState(48)
  const [started, start] = useState(false)
  const current = useRef(0)
  useEffect(() => {
    const el = root.current!
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) setCount(0)
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          start(true)
          observer.disconnect()
        }
      },
      { threshold: 0.32 },
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [])
  useEffect(() => {
    if (!started) return
    const media = matchMedia('(prefers-reduced-motion: reduce)')
    const from = current.current
    const duration = from === 0 ? 1650 : 780
    let id = 0
    function update(value: number) {
      current.current = value
      setCount(value)
    }
    function run() {
      cancelAnimationFrame(id)
      if (media.matches || current.current === lost) {
        update(lost)
        return
      }
      const begin = performance.now()
      function step(now: number) {
        const t = Math.min(1, Math.max(0, (now - begin) / duration))
        const ease =
          from === 0
            ? 1 - Math.pow(1 - t, 1.65)
            : 0.5 - 0.5 * Math.cos(Math.PI * t)
        update(Math.round(from + (lost - from) * ease))
        if (t < 1) id = requestAnimationFrame(step)
      }
      step(begin)
    }
    run()
    media.addEventListener('change', run)
    return () => {
      cancelAnimationFrame(id)
      media.removeEventListener('change', run)
    }
  }, [started, lost])
  return (
    <div className="bench-graphic" ref={root}>
      <style>{`
   .bench-graphic{container-type:inline-size}
   .bench-graphic .bench-line strong,.bench-graphic .bench-key{font-variant-numeric:tabular-nums}
   .bench-graphic .bench-line strong{display:inline-block;letter-spacing:-.045em;transform-origin:left center}
   .bench-graphic .bench-line button{transition:color .25s,background .3s}
   .bench-graphic .hundred i{position:relative;background:linear-gradient(140deg,#515156,#343437);box-shadow:inset 0 1px #ffffff18;transform:none}
   .bench-graphic .hundred i:before{content:'';position:absolute;inset:0;border-radius:inherit;background:linear-gradient(135deg,#ffab67,#ff692c 58%,#f34b12);box-shadow:inset 0 1px #ffcf9e99,0 0 10px #ff6c352b;opacity:0}
   .bench-graphic .hundred i.miss:before{opacity:1}
   @media(prefers-reduced-motion:no-preference){
    .bench-graphic .rc-roll{animation:rc-roll .65s cubic-bezier(.2,.7,.2,1)}
    .bench-graphic .rc-grid i{animation:rc-tile .6s var(--lag) cubic-bezier(.23,.8,.28,1) both}
    .bench-graphic .rc-grid i.miss:before{animation:rc-on .44s ease-out}
    .bench-graphic .rc-grid i:before{transition:opacity .15s}
   }
   @keyframes rc-roll{0%{transform:translateY(7px) scale(.95);opacity:.55}45%{color:#ffa36d;text-shadow:0 0 25px #ff6b353d}100%{transform:none}}
   @keyframes rc-tile{0%,100%{transform:none}42%{transform:perspective(110px) translateY(-3px) rotateX(22deg) scale(1.09);filter:brightness(1.5)}}
   @keyframes rc-on{0%{transform:scale(.82);opacity:.84}35%{transform:scale(1.06);filter:brightness(1.38)}100%{transform:none}}
   @container(max-width:335px){.bench-graphic .bench-line strong{font-size:15cqw}.bench-graphic .bench-line button{padding:8px 7px;white-space:nowrap;font-size:11px}}
   `}</style>
      <div className="bench-line">
        <strong
          key={String(started) + lost}
          aria-label={lost + '%'}
          className={started ? 'rc-roll' : ''}
        >
          <span aria-hidden="true">{count}%</span>
        </strong>
        <div role="group" aria-label="Form benchmark">
          {[false, true].map((v) => (
            <button
              type="button"
              key={String(v)}
              onClick={() => {
                start(true)
                choose(v)
              }}
              aria-pressed={mobile === v}
            >
              {v ? 'Mobile' : 'All devices'}
            </button>
          ))}
        </div>
      </div>
      <p>of form starters leave before submitting.</p>
      <div
        key={String(started) + lost}
        className={'hundred' + (started ? ' rc-grid' : '')}
        aria-hidden="true"
      >
        {Array.from({ length: 100 }, (_, i) => (
          <i
            key={i}
            className={i < count ? 'miss' : ''}
            style={
              {
                '--lag':
                  (mobile ? 19 - (i % 20) : i % 20) * 24 +
                  Math.floor(i / 20) * 45 +
                  'ms',
              } as React.CSSProperties
            }
          />
        ))}
      </div>
      <div className="bench-key" aria-hidden="true">
        <span>{count} left</span>
        <span>{100 - count} submitted</span>
      </div>
      <span
        style={{
          position: 'absolute',
          clipPath: 'inset(50%)',
          width: 1,
          height: 1,
          overflow: 'hidden',
        }}
        aria-live="polite"
      >
        {lost} left, {100 - lost} submitted
      </span>
    </div>
  )
}
export function BreakEven() {
  const [value, change] = useState(1000)
  const wins = Math.ceil(397 / value)
  return (
    <div className="wins">
      <label htmlFor="perwin">
        Profit per new customer <b>{'$' + value.toLocaleString('en-US')}</b>
      </label>
      <input
        id="perwin"
        type="range"
        min="50"
        max="5000"
        step="50"
        value={value}
        onChange={(e) => change(+e.target.value)}
        style={{
          background:
            'linear-gradient(90deg,#ff7236 ' +
            (value - 50) / 49.5 +
            '%,#38383a 0)',
        }}
      />
      <div className="wins-scale">
        <span>$50</span>
        <span>$5,000</span>
      </div>
      <p aria-live="polite">
        <strong key={wins}>{wins}</strong>
        <span>
          {wins === 1 ? 'extra customer covers' : 'extra customers cover'} the
          monthly fee.
        </span>
      </p>
      <small>
        Illustration based on your profit per sale before the subscription fee.
      </small>
    </div>
  )
}
export function Threads() {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = ref.current!
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const motion = matchMedia('(prefers-reduced-motion: reduce)')
    let visible = false,
      id = 0,
      prev = 0,
      time = 0,
      w = 0,
      h = 0
    const { sin, cos, PI } = Math
    function draw(c: CanvasRenderingContext2D) {
      if (!w || !h) return
      const narrow = w < 760,
        t = time
      c.clearRect(0, 0, w, h)
      c.globalCompositeOperation = 'lighter'
      c.lineCap = 'round'
      const steps = narrow ? 72 : 144,
        lines = narrow ? 23 : 39
      const dx = w / steps
      const y = new Float32Array(steps + 1)
      const width = new Float32Array(steps + 1)
      const bend = new Float32Array(steps + 1)
      const strand = new Float32Array(steps + 1)
      function band(top: boolean) {
        for (let j = 0; j <= steps; j++) {
          const x = j / steps,
            angle = x * PI * 2 + (top ? 1.7 : 0)
          const envelope = Math.pow(Math.abs(2 * x - 1), 1.6)
          const twist =
            angle * 1.35 - 0.94 + 0.78 * sin(0.55 * t + angle * 0.44) + 0.33 * t
          const side =
            sin(1.4 * angle - 0.72 * t) + 0.42 * cos(0.4 * t + angle * 2.2)
          y[j] =
            h *
            (narrow
              ? (top ? 0.063 : 0.93) +
                0.025 * side +
                0.017 * cos(angle - 0.68 * t)
              : 0.87 -
                0.35 * envelope +
                0.05 * sin(angle + 0.79 * t) +
                (0.054 + 0.089 * envelope) * side)
          width[j] =
            h *
            (narrow ? 0.038 + 0.061 * envelope : 0.079 + 0.245 * envelope) *
            sin(twist)
          bend[j] =
            h *
            (narrow ? 0.012 : 0.027) *
            cos(twist + 0.72) *
            cos(angle - 0.6 * t)
        }
        for (let i = 0; i < lines; i++) {
          const u = (i / (lines - 1)) * 2 - 1
          c.beginPath()
          for (let j = 0; j <= steps; j++) {
            const v = y[j] + width[j] * u + bend[j] * (1 - u * u)
            strand[j] = v
            if (j === 0) c.moveTo(0, v)
            else c.lineTo(j * dx, v)
          }
          const rim = Math.abs(u) ** 7
          c.lineWidth = 0.68 + rim * 0.55
          c.strokeStyle =
            'rgba(255,110,47,' +
            (0.12 + 0.1 * (0.5 + 0.5 * cos(u * 4 + t)) + 0.32 * rim) +
            ')'
          c.stroke()
          if (i % 4 !== 0) continue
          const p =
            ((t * (0.088 + 0.024 * cos(i * 3)) +
              (0.618 * i) / 4 +
              (top ? 0.33 : 0)) %
              1) *
              1.22 -
            0.03
          const head = top ? 1 - p : p
          const tail = head + (top ? 0.13 : -0.13)
          const start = Math.max(0, Math.min(head, tail) * steps)
          const end = Math.min(steps, Math.max(head, tail) * steps)
          if (end <= start) continue
          const light = c.createLinearGradient(tail * w, 0, head * w, 0)
          light.addColorStop(0, 'rgba(255,98,31,0)')
          light.addColorStop(0.7, 'rgba(255,119,45,.42)')
          light.addColorStop(1, 'rgba(255,210,150,.95)')
          c.beginPath()
          const sample = (j: number) => {
            const k = Math.min(steps - 1, Math.floor(j))
            return strand[k] + (strand[k + 1] - strand[k]) * (j - k)
          }
          c.moveTo(start * dx, sample(start))
          for (let j = Math.floor(start) + 1; j < end; j++)
            c.lineTo(j * dx, strand[j])
          c.lineTo(end * dx, sample(end))
          c.strokeStyle = light
          c.lineWidth = 1.35
          c.stroke()
          c.globalAlpha = 0.14
          c.lineWidth = 5
          c.stroke()
          c.globalAlpha = 1
        }
      }
      band(false)
      if (narrow) band(true)
    }
    function frame(now: number) {
      if (prev) time += Math.min(50, now - prev) / 1000
      prev = now
      draw(ctx!)
      id = requestAnimationFrame(frame)
    }
    function sync() {
      cancelAnimationFrame(id)
      prev = 0
      if (!visible || document.hidden) return
      draw(ctx!)
      if (!motion.matches) id = requestAnimationFrame(frame)
    }
    const resize = new ResizeObserver(([entry]) => {
      w = entry.contentRect.width
      h = entry.contentRect.height
      const scale = Math.min(
        window.devicePixelRatio || 1,
        2,
        2700 / Math.max(1, w),
      )
      canvas.width = Math.round(w * scale)
      canvas.height = Math.round(h * scale)
      ctx.setTransform(scale, 0, 0, scale, 0, 0)
      sync()
    })
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      sync()
    })
    resize.observe(canvas)
    observer.observe(canvas)
    motion.addEventListener('change', sync)
    document.addEventListener('visibilitychange', sync)
    return () => {
      cancelAnimationFrame(id)
      resize.disconnect()
      observer.disconnect()
      motion.removeEventListener('change', sync)
      document.removeEventListener('visibilitychange', sync)
    }
  }, [])
  return (
    <canvas
      ref={ref}
      className="threads"
      style={{
        opacity: 1,
        maskImage:
          'radial-gradient(ellipse at center, transparent 23%, #000 69%)',
      }}
      aria-hidden="true"
    />
  )
}
