'use client'
import { useEffect, useState, useRef } from 'react'
const chapters = [
  ['Visit', 'Google Ads', 'Contact details entered'],
  ['Exit', 'Form closed', 'No submission'],
  ['Capture', 'ReCapture', 'Lead saved'],
  ['Feedback', 'Meta + Google', 'Conversion signal sent'],
]
const feeds = Array.from(
  { length: 9 },
  (_, i) =>
    'M-70 ' +
    (190 + i * 20) +
    ' H' +
    (48 + i * 8) +
    ' Q' +
    (78 + i * 8) +
    ' ' +
    (190 + i * 20) +
    ' ' +
    (96 + i * 8) +
    ' ' +
    (202 + i * 20) +
    ' L350 390',
)
const glass = [
  '#fff9ed',
  '#73645b',
  '#201e20',
  '#333238',
  '#100f12',
  '#79442d',
  '#ffb078',
  '#fff1d7',
  '#935435',
  '#291c19',
  '#100f11',
  '#383337',
  '#110d0a',
  '#e6ae89',
]
const copper = [
  '#fff3b0',
  '#ff9745',
  '#c32900',
  '#ff6822',
  '#ff9f4e',
  '#ff6314',
  '#ffaf44',
  '#fffbd8',
  '#ffbf5a',
  '#ff6717',
  '#b42200',
  '#ff7630',
  '#ff4a00',
  '#ffdf91',
]
const stops = [
  0, 0.025, 0.07, 0.24, 0.39, 0.462, 0.485, 0.5, 0.514, 0.54, 0.69, 0.86, 0.97,
  1,
]

// Orthographic projection of a rounded slab. Sample the visible half of the
// perimeter, including the tangents at the two silhouette edges.
function project(angle: number, tilt: number) {
  const a = Math.cos(angle) * 1.26,
    b = Math.sin(angle) * 1.26
  const face = 'matrix(' + [a, b * tilt, -b, a * tilt, 0, 0].join(' ') + ')'
  const path: string[] = []
  const point = (x: number, y: number) =>
    path.push(
      (a * x - b * y).toFixed(2) + ' ' + ((b * x + a * y) * tilt).toFixed(2),
    )
  for (const [x, y, lo, hi] of [
    [121, -121, -angle, 0],
    [121, 121, 0, Math.PI / 2],
    [-121, 121, Math.PI / 2, Math.PI - angle],
  ]) {
    for (let i = 0; i <= 12; i++) {
      const r = lo + ((hi - lo) * i) / 12
      point(x + 34 * Math.cos(r), y + 34 * Math.sin(r))
    }
  }
  const edge = 'M' + path.join('L')
  const wall =
    edge +
    'v24L' +
    path
      .reverse()
      .map((p) => {
        const [x, y] = p.split(' ')
        return x + ' ' + (+y + 24).toFixed(2)
      })
      .join('L') +
    'Z'
  return { face, wall, edge, center: 121 * (a - b) }
}
const initial = project(Math.PI / 4, 0.45)
function Optics() {
  return (
    <>
      {['smoke', 'molten'].map((id, i) => (
        <linearGradient
          key={id}
          id={id}
          data-wall-light=""
          gradientUnits="userSpaceOnUse"
          x1="-251"
          x2="251"
        >
          {(i ? copper : glass).map((color, j) => (
            <stop key={j} offset={stops[j]} stopColor={color} />
          ))}
        </linearGradient>
      ))}
      <linearGradient id="lens" x1="0" y1="1" x2="1" y2="0">
        {[
          '#fff3dd',
          '#9e9b9b',
          '#332e31',
          '#121217',
          '#202124',
          '#101013',
          '#6a6a70',
          '#cc9774',
          '#302420',
        ].map((c, i) => (
          <stop
            key={i}
            offset={[0, 0.08, 0.19, 0.38, 0.55, 0.79, 0.91, 0.98, 1][i]}
            stopColor={c}
          />
        ))}
      </linearGradient>
      <linearGradient id="polish" x2=".48" y2="1">
        {['#4f515f', '#f4f5ff', '#686976', '#1b1819', '#ff8a48', '#fff5db'].map(
          (c, i) => (
            <stop
              key={i}
              offset={[0, 0.21, 0.285, 0.72, 0.94, 1][i]}
              stopColor={c}
            />
          ),
        )}
      </linearGradient>
      <radialGradient id="engine" cx=".52" cy=".62" r=".67">
        <stop stopColor="#501101" />
        <stop offset=".47" stopColor="#ad2400" />
        <stop offset=".84" stopColor="#ff5e0f" />
        <stop offset="1" stopColor="#ffb760" />
      </radialGradient>
      <linearGradient id="cast" x2="1" y2="1">
        <stop stopColor="#050306" stopOpacity=".9" />
        <stop offset=".6" stopColor="#100606" stopOpacity=".46" />
        <stop offset="1" stopColor="#fa5100" stopOpacity=".02" />
      </linearGradient>
      <linearGradient id="reflection" x1="0" x2="1" y1="0" y2=".35">
        <stop stopColor="#fff" stopOpacity="0" />
        <stop offset=".38" stopColor="#fff" stopOpacity="0" />
        <stop offset=".42" stopColor="#fff" stopOpacity=".16" />
        <stop offset=".54" stopColor="#ffe3cc" stopOpacity=".035" />
        <stop offset=".55" stopColor="#fff" stopOpacity=".16" />
        <stop offset=".57" stopColor="#fff" stopOpacity="0" />
        <stop offset="1" stopColor="#fff" stopOpacity="0" />
      </linearGradient>
      <linearGradient id="edgeGlow">
        <stop stopColor="#ff6615" stopOpacity=".25" />
        <stop offset=".25" stopColor="#ffac57" />
        <stop offset=".5" stopColor="#fff1ca" />
        <stop offset=".75" stopColor="#ff761f" />
        <stop offset="1" stopColor="#ff6622" stopOpacity=".45" />
      </linearGradient>
      <radialGradient id="glint">
        <stop stopColor="#fff" />
        <stop offset=".16" stopColor="#ffe2a1" />
        <stop offset=".42" stopColor="#ff8d38" stopOpacity=".52" />
        <stop offset="1" stopColor="#ff5500" stopOpacity="0" />
      </radialGradient>
    </>
  )
}
function Plate({ n, stage }: { n: number; stage: number }) {
  const core = n === 1
  return (
    <g transform={'translate(350 ' + [146, 296, 444][n] + ')'}>
      <g className={'optic-plate optic-' + n}>
        <ellipse
          cy={core ? 32 : 46}
          rx="259"
          ry="118"
          fill="url(#fire)"
          opacity={core ? 0.92 : 0.24}
        />
        <g data-face="" transform={initial.face}>
          <use href="#sheet" fill="#09080b" />
        </g>
        <path
          data-wall=""
          d={initial.wall}
          fill={core ? 'url(#molten)' : 'url(#smoke)'}
        />
        {[1, 4, 17, 21, 24].map((h, i) => (
          <use
            key={h}
            href="#lip"
            transform={'translate(0 ' + h + ')'}
            fill="none"
            stroke={
              i === 2
                ? '#090609'
                : core || i === 3
                  ? 'url(#edgeGlow)'
                  : 'url(#polish)'
            }
            strokeOpacity={i === 2 ? 0.61 : 0.9}
            strokeWidth={[2, 1, 1.3, 2.2, 1][i]}
          />
        ))}
        {core && (
          <use
            href="#lip"
            transform="translate(0 11)"
            fill="none"
            stroke="#ffec9b"
            strokeWidth="3"
            strokeOpacity=".82"
          />
        )}
        <g data-face="" transform={initial.face}>
          <use
            href="#sheet"
            fill={core ? 'url(#engine)' : 'url(#lens)'}
            stroke={core ? 'url(#rim)' : 'url(#polish)'}
            strokeWidth="3"
          />
          <use
            href="#sheet"
            transform="scale(.96)"
            fill="none"
            stroke={core ? '#fff1a8' : '#fff'}
            strokeOpacity=".62"
            strokeWidth="1"
          />
          <use
            href="#sheet"
            transform="scale(.93)"
            fill={core ? 'url(#engine)' : '#0c0d11'}
            fillOpacity=".84"
            stroke={core ? '#fc7e24' : '#09080c'}
            strokeWidth="3"
          />
          <use
            href="#sheet"
            className="rim-run"
            fill="none"
            stroke="url(#rim)"
            strokeWidth="2.7"
            strokeDasharray="78 1097"
          />
          {n !== 0 && (
            <>
              <use href="#sheet" transform="scale(.92)" fill="url(#sdots)" />
              <use
                href="#sheet"
                transform="scale(.93)"
                fill="url(#cast)"
                className="slab-shadow"
                opacity={stage === 0 ? 0.88 : 0.42}
              />
            </>
          )}
          {n === 0 ? (
            <g>
              <circle
                cx="-98"
                cy="-97"
                r="22"
                fill="#ff6a25"
                stroke="#ffa869"
                strokeWidth="2"
              />
              <g fill="white" transform="rotate(-45 -98 -97)">
                <circle cx="-98" cy="-104" r="6" />
                <path d="M-110 -87q12-18 24 0z" />
              </g>
              <path
                d="M-56 -102h115"
                stroke="#fff"
                strokeWidth="8"
                strokeLinecap="round"
              />
              <path
                d="M-56 -85h71"
                stroke="#a3a3af"
                strokeWidth="5"
                strokeLinecap="round"
              />
              {[0, 1, 2].map((i) => (
                <circle
                  key={i}
                  cx={86 + i * 12}
                  cy="-98"
                  r="3.3"
                  fill={i === 0 ? '#ff7438' : '#77767b'}
                />
              ))}
              {['Sarah Mitchell', 'sarah.m@gmail.com', '(214) 555-0188'].map(
                (name, i) => (
                  <g
                    key={name}
                    transform={'translate(-118 ' + (-58 + i * 48) + ')'}
                  >
                    <rect
                      width="236"
                      height="39"
                      rx="9"
                      fill="#070709"
                      stroke="#49464a"
                      strokeWidth="1.3"
                    />
                    <text
                      x="13"
                      y="26"
                      fill="#fff"
                      fontSize="19"
                      fontWeight="560"
                      className={'typed row' + i}
                    >
                      {name}
                    </text>
                  </g>
                ),
              )}
              <rect
                x="-118"
                y="93"
                width="236"
                height="24"
                rx="8"
                fill="#ff6b28"
                stroke="#ffad6a"
              />
              <path
                d="M-12 105h24m-5-5 5 5-5 5"
                stroke="white"
                strokeWidth="2.5"
                fill="none"
                strokeLinecap="round"
              />
            </g>
          ) : core ? (
            <g transform="translate(28 28)">
              {[65, 83, 99].map((r, i) => (
                <circle
                  key={r}
                  r={r}
                  fill="none"
                  stroke="#ffb862"
                  strokeWidth={i === 1 ? 3 : 1.4}
                  strokeDasharray={i === 1 ? '1 6' : '80 7'}
                  opacity=".8"
                />
              ))}
              <circle r="62" fill="#ff7523" stroke="#ffc079" strokeWidth="2" />
              <circle
                r="54"
                fill="url(#engine)"
                stroke="#ffdfa0"
                strokeWidth="2"
              />
              <path
                className="hero-check"
                transform="rotate(-45) scale(.92 1.16)"
                d="M-30 0l21 21 41-47"
                stroke="white"
                strokeWidth="14"
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
              />
            </g>
          ) : (
            <g>
              {[18, 47, 76, 105].map((v) => (
                <path key={v} d={'M-115 ' + v + 'h230'} stroke="#ffffff38" />
              ))}
              {Array.from({ length: 18 }, (_, j) => (
                <g key={j} transform={'translate(' + (j * 13 - 110) + ' 98)'}>
                  <rect
                    className="optic-bar"
                    style={{ animationDelay: j * 0.04 + 's' }}
                    width="8"
                    x="-4"
                    y={-(18 + j * 5 + ((j * 19) % 37))}
                    height={18 + j * 5 + ((j * 19) % 37)}
                    fill={j > 12 ? '#ffb461' : '#ff6724'}
                    rx="3"
                  />
                </g>
              ))}
            </g>
          )}
          <g clipPath="url(#face)">
            <rect
              width="590"
              height="580"
              x="-295"
              y="-290"
              fill="url(#reflection)"
              className="optic-flash"
              style={{ animationDelay: -n * 1.4 + 's' }}
            />
          </g>
        </g>
        <g data-light="" transform="translate(0 136)">
          <ellipse rx="30" ry="12" fill="url(#glint)" opacity=".9" />
          <ellipse rx="51" ry="1.3" fill="url(#glint)" />
        </g>
        {n !== 0 &&
          Array.from({ length: 15 }, (_, j) => (
            <g
              key={j}
              transform={
                'translate(' +
                (j - 7) * 28 +
                ' ' +
                (99 - Math.abs(j - 7) * 8) +
                ')'
              }
            >
              <path
                d="M0 0v-125"
                stroke="#ff9b56"
                opacity=".28"
                strokeDasharray="1 5"
              />
              <path
                className="drop"
                d="M0 0v-125"
                stroke="#ffcb83"
                strokeWidth={j % 3 === 1 ? 2 : 1}
                strokeDasharray="11 145"
                style={{ animationDelay: -j * 0.39 + 's' }}
              />
            </g>
          ))}
      </g>
    </g>
  )
}

export default function SignalStack() {
  const [revision, restart] = useState(0)
  const [stage, set] = useState(0),
    [paused, pause] = useState(false),
    [visible, show] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const media = matchMedia('(prefers-reduced-motion: reduce)')
    function sync() {
      pause(media.matches)
      if (media.matches) set(2)
    }
    sync()
    const observer = new IntersectionObserver(([e]) => show(e.isIntersecting))
    observer.observe(root.current!)
    media.addEventListener('change', sync)
    return () => {
      observer.disconnect()
      media.removeEventListener('change', sync)
    }
  }, [])
  useEffect(() => {
    if (paused || !visible) return
    const timer = setTimeout(() => set((stage + 1) % 4), 3400)
    return () => clearTimeout(timer)
  }, [paused, stage, visible, revision])
  const time = useRef(0)
  useEffect(() => {
    const el = root.current
    if (
      !el ||
      paused ||
      !visible ||
      matchMedia('(prefers-reduced-motion: reduce)').matches
    )
      return
    const all = (q: string) => Array.from(el.querySelectorAll<SVGElement>(q))
    const faces = all('[data-face]'),
      walls = all('[data-wall]'),
      lights = all('[data-light]'),
      gradients = all('[data-wall-light]')
    const edge = el.querySelector('[data-edge]')
    let id = 0,
      last = 0
    function render(now: number) {
      if (now - last >= 30) {
        if (last) time.current += Math.min(80, now - last) / 1000
        last = now
        const t = time.current,
          tilt = 0.45 + 0.017 * Math.sin(t * 0.62)
        const p = project(Math.PI / 4 + 0.102 * Math.sin(t * 0.47), tilt)
        faces.forEach((f) => f.setAttribute('transform', p.face))
        walls.forEach((w) => w.setAttribute('d', p.wall))
        edge?.setAttribute('d', p.edge)
        gradients.forEach((g) =>
          g.setAttribute('gradientTransform', 'translate(' + p.center + ' 0)'),
        )
        lights.forEach((g) =>
          g.setAttribute(
            'transform',
            'translate(' + p.center + ' ' + (tilt * 258 + 19) + ')',
          ),
        )
      }
      id = requestAnimationFrame(render)
    }
    id = requestAnimationFrame(render)
    return () => cancelAnimationFrame(id)
  }, [paused, visible])
  return (
    <div
      ref={root}
      className={
        'signal-art prism p' + stage + (paused || !visible ? ' still' : '')
      }
    >
      <svg viewBox="0 0 700 600" aria-hidden="true" className="stack-art">
        <defs>
          <Optics />
          <path id="lip" data-edge="" d={initial.edge} />
          <clipPath id="face">
            <use href="#sheet" />
          </clipPath>

          <linearGradient id="rim">
            <stop stopColor="#fff4db" />
            <stop offset=".19" stopColor="#ff8758" />
            <stop offset=".5" stopColor="#ff4300" />
            <stop offset=".74" stopColor="#ffbb74" />
            <stop offset="1" stopColor="#fff2cd" />
          </linearGradient>

          <radialGradient id="fire">
            <stop stopColor="#ff5808" stopOpacity=".75" />
            <stop offset="1" stopColor="#ff4000" stopOpacity="0" />
          </radialGradient>
          <pattern
            id="sdots"
            width="15"
            height="15"
            patternUnits="userSpaceOnUse"
          >
            <circle cx="2" cy="2" r="1" fill="#ffad74" opacity=".45" />
          </pattern>
          <rect id="sheet" x="-155" y="-155" width="310" height="310" rx="34" />
          <g id="wires">
            {feeds.map((d, i) => (
              <g key={i}>
                <path d={d} fill="none" stroke="#ff813b" strokeOpacity=".28" />
                <path
                  d={d}
                  className="spark"
                  fill="none"
                  pathLength="100"
                  stroke="url(#rim)"
                  strokeWidth={i % 3 === 0 ? 2 : 1}
                  style={{
                    animationDelay: -i * 0.67 + 's',
                    animationDuration: 2 + (i % 4) * 0.55 + 's',
                  }}
                />
              </g>
            ))}
          </g>
        </defs>
        <ellipse
          cx="350"
          cy="339"
          rx="314"
          ry="248"
          fill="url(#fire)"
          opacity=".4"
        />
        <g fill="#ff9b56" className="dust">
          {Array.from({ length: 112 }, (_, i) => (
            <circle
              key={i}
              cx={40 + ((i * 137) % 620)}
              cy={45 + ((i * 73) % 500)}
              r={i % 7 === 0 ? 1.45 : 0.7}
              opacity={0.15 + (i % 8) * 0.08}
            />
          ))}
        </g>
        <g className="outflow">
          <use href="#wires" transform="translate(700 76) scale(-1 1)" />
          <use href="#wires" transform="translate(0 76)" />
        </g>
        <style>{`
 .optic-plate{transition:transform 1s cubic-bezier(.24,.8,.22,1),opacity .9s}
 .p0 .optic-0{transform:translateY(-9px)}
 .p1 .optic-0{transform:translate(16px,-23px);opacity:.57}
 .p2 .optic-0,.p3 .optic-0{transform:translateY(-27px);opacity:.5}
 .p2 .optic-1{transform:translateY(-5px)}
 .p3 .optic-1{transform:translateY(-28px);opacity:.77}
 .p3 .optic-bar{animation:rise-bars .8s both}
 .optic-flash{animation:hero-gleam 8s ease-in-out infinite}
 .slab-shadow{transition:opacity .8s}
 .prism.still .optic-bar{animation:none}
 @keyframes rise-bars{from{transform:scaleY(.05)}}
 @media(prefers-reduced-motion:reduce){.optic-plate,.slab-shadow{transition:none}.optic-flash,.optic-bar{animation:none!important}}
        `}</style>
        <g className="levitate">
          {[2, 1, 0].map((n) => (
            <Plate key={n} n={n} stage={stage} />
          ))}
        </g>
      </svg>
      <div key={stage} className="signal-label">
        <span>{chapters[stage][1]}</span>
        <strong>{chapters[stage][2]}</strong>
      </div>
      <button
        type="button"
        aria-label={paused ? 'Play animation' : 'Pause animation'}
        onClick={() => pause(!paused)}
      >
        {paused ? '▷' : 'Ⅱ'}
      </button>
      <div
        className="sv-track"
        role="group"
        aria-label="Explore a sample lead journey"
      >
        {chapters.map(([name], i) => (
          <button
            type="button"
            key={name}
            aria-pressed={stage === i}
            onClick={() => {
              set(i)
              restart((x) => x + 1)
              pause(matchMedia('(prefers-reduced-motion: reduce)').matches)
            }}
          >
            <small>0{i + 1}</small>
            {name}
            <i key={revision} />
          </button>
        ))}
      </div>
    </div>
  )
}
