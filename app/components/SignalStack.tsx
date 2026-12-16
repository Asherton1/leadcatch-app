'use client'
import { useEffect, useState, useRef } from 'react'
const chapters = [
  ['Visit', 'Google Ads', 'Contact details entered'],
  ['Exit', 'Form closed', 'No submission'],
  ['Capture', 'ReCapture', 'Lead saved'],
  ['Feedback', 'Meta + Google', 'Conversion signal sent'],
]
// Reproducible starting positions for server rendering. Each fiber has its own phase and speed.
function seed(index:number) {
  const v = Math.sin(index * 123.45 + 4.9) * 9831.38
  return v - Math.floor(v)
}
function fiberPath(id:number, t:number) {
  const level = Math.floor(id/12), lane=id%6-2.5
  const phase = seed(id)*6.28, rate = .56 + seed(id+79)*.78
  const drift = (x:number) => Math.sin(t*rate+x+phase)*23 + Math.sin(t*.69+phase*2+x)*13
  const bias = [-65,-24,26,77][level]
  const y = bias + lane*19 + drift(1.7)
  const mid = bias*.63 + lane*12 + drift(0)
  const near = 8 + lane*5 + drift(-1.4)*.15
  const end = 10 + lane*4
  return `M-2900 ${y} C-2250 ${mid} -2110 ${y+drift(3)} -1740 ${mid} S-1350 ${y+drift(2)} -1000 ${y} C-850 ${y} -755 ${mid} -635 ${mid} S-510 ${y} -443 ${y} C-365 ${y} -343 ${near} -255 ${near} L-190 ${end}`
}
function Wires({level, active}: {level:number; active:boolean}) {
  return (
    <g className={active ? 'rc-fibers energized' : 'rc-fibers'} fill="none" strokeLinecap="round">
      {[-1,1].map((side,j) => (
        <g key={side} transform={'scale('+side+' 1)'}>
          {Array.from({length:6},(_,k)=>{
            const id=level*12+j*6+k
            const d=fiberPath(id,0)
            return (
              <g key={k} data-fiber={id} style={{animationDelay: (-6-seed(id+99)*9)+'s',animationDuration:(1.65+seed(id+31)*2.3)+'s'}}>
                <path d={d} stroke={k%2 ? '#ff782c':'#ffb575'} strokeOpacity={.38+seed(id+6)*.39} strokeWidth={k%2 ? 1.55:1.15}/>
                <path d={d} className="rc-flow trail" stroke="#ff601c" strokeWidth="9"/>
                <path d={d} className="rc-flow beam" stroke="#ff8b31" strokeWidth="3"/>
                <path d={d} className="rc-flow tip" stroke="#fff1c6" strokeWidth="2.7"/>
              </g>
            )
          })}
        </g>
      ))}
    </g>
  )
}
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
const initial = project(Math.PI / 4, 0.413)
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
  const core = n === 2 && stage >= 2
  return (
    <g transform={'translate(350 ' + [119, 276, 433, 561][n] + ') scale(.84)'}>
      <g className={'optic-plate optic-' + n}>
        <Wires level={n} active={stage === n} />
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
          {n !== 0 && n !== 2 && (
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
              <g fill="white">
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
                      className="field-text"
                    >
                      {name}
                    </text>
                    {stage === 0 && <g className="entry-cover" style={{animationDelay: (.15+i*.82)+'s'}}>
                      <rect x="6" y="4" width="221" height="31" fill="#070709"/>
                      <path d="M9 9V30" stroke="#ff9853" strokeWidth="3"/>
                    </g>}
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
           ) : n === 1 ? (
            <g className="exit-window" transform="scale(.84)" strokeLinejoin="round" strokeLinecap="round">
              <rect x="-85" y="-67" width="170" height="134" rx="18" fill="#131317" stroke="#ffac73" strokeWidth="4"/>
              <path d="M-83 -12H83" stroke="#885032" strokeWidth="3"/>
              {[-65,-50,-35].map(x=><circle key={x} cx={x} cy="-39" r="4.5" fill="#ff9958"/>)}
              <path d="M-61 13H52M-61 38H10" stroke="#e3d6cc" strokeWidth="8"/>
              <g transform="translate(56 -39)">
                <g className="exit-close">
                  <circle r="21" fill="#ff6924" stroke="#ffd6b1" strokeWidth="2"/>
                  <path transform="rotate(-45)" d="M-9 -9L9 9M9 -9L-9 9" stroke="white" strokeWidth="5"/>
                </g>
              </g>
            </g>
          ) : n === 2 ? (
            core ? (
              <g>
                <circle className="save-wave" r="72" fill="none" stroke="#fff3d2" strokeWidth="4" opacity="0" />
                <g className="saved-light">
                  <defs>
                    <linearGradient id="rc-panel" x1="0" y1="0" x2=".2" y2="1">
                      <stop stopColor="#7e340e"/><stop offset=".38" stopColor="#281009"/>
                      <stop offset=".73" stopColor="#120b0c"/><stop offset="1" stopColor="#54200c"/>
                    </linearGradient>
                    <linearGradient id="rc-read">
                      <stop stopColor="#ff8932" stopOpacity="0"/><stop offset=".87" stopColor="#ff9a3a" stopOpacity=".32"/>
                      <stop offset=".96" stopColor="#fff7bd" stopOpacity=".85"/><stop offset="1" stopColor="#fff" stopOpacity="0"/>
                    </linearGradient>
                    <path id="rc-display" d="M-124 -45H105L124 -26V45H-105L-124 26Z"/>
                    <clipPath id="rc-screen"><use href="#rc-display"/></clipPath>
                  </defs>
                  <use href="#rc-display" fill="url(#rc-panel)" stroke="#ffac62" strokeWidth="3"/>
                  <path d="M-124 -20V-45H-86M85 -45H105L124 -26V-17M124 19V45H88M-86 45H-105L-124 26V17" stroke="#fff3c1" strokeWidth="4" fill="none"/>
                  <g stroke="#ff8c39" strokeWidth="5" strokeLinecap="round">
                    {[6,15,10].map((h,k)=><path className="rc-sig" key={k} style={{animationDelay:(.43+k*.12)+'s'}} d={`M${-108+k*9} ${-h}v${2*h}`}/>)}
                  </g>
                  <text x="18" y="11" textAnchor="middle" fill="#fff9e6" fontFamily="var(--font-geist-sans, Geist), sans-serif" fontSize="34" fontWeight="720" letterSpacing="-.75">CAPTURED</text>
                  <g fill="#ff9847">{Array.from({length:21},(_,k)=><rect className="rc-data" key={k} x={-82+k*8} y="30" height="4" width="6" style={{animationDelay:(.32+k*.033)+'s'}}/>)}</g>
                  <g clipPath="url(#rc-screen)"><rect className="rc-scan" x="-200" y="-48" width="72" height="96" fill="url(#rc-read)"/></g>
                </g>
              </g>
            ) : null
          ) : (
            <g className="feedback-chart">
              {[18, 47, 76, 105].map((v) => (
                <path key={v} d={'M-115 ' + v + 'h230'} stroke="#ffffff38" />
              ))}
              {Array.from({ length: 18 }, (_, j) => (
                <g key={j} transform={'translate(' + (j * 13 - 110) + ' 98)'}>
                  <rect
                    className="feedback-column"
                    style={{ animationDelay: .13 + j * 0.064 + 's' }}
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
          {(n !== 2 || core) && <g clipPath="url(#face)">
            <rect
              width="590"
              height="580"
              x="-295"
              y="-290"
              fill="url(#reflection)"
              className="optic-flash"
              style={{ animationDelay: -n * 1.4 + 's' }}
            />
          </g>}
        </g>
        <g data-light="" transform="translate(0 126)">
          <ellipse rx="30" ry="12" fill="url(#glint)" opacity=".9" />
          <ellipse rx="51" ry="1.3" fill="url(#glint)" />
        </g>
        {n !== 0 && n !== 2 &&
          Array.from({ length: 15 }, (_, j) => (
            <g
              key={j}
              opacity={(n === 1 || core) && Math.abs(j - 7) < 5 ? 0 : 1}
              transform={
                'translate(' +
                ((j - 7) * 28) +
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
    const fibers = all('[data-fiber]').map(g=>({id:Number(g.dataset.fiber), paths:Array.from(g.children)}))
    // Desktop keeps the fine background strands still. Only update paths that paint.
    const wide = matchMedia('(min-width: 901px)')
    const desktopFibers = fibers.filter(f => f.id % 2 === 0)
      .map(f => ({id: f.id, paths: f.paths.filter(path => !path.classList.contains('trail'))}))
    const edge = el.querySelector('[data-edge]')
    let id = 0,
      last = 0
    function render(now: number) {
      if (now - last >= 30) {
        if (last) time.current += Math.min(80, now - last) / 1000
        last = now
        const t = time.current,
          tilt = 0.413 + 0.009 * Math.sin(t * 0.62)
        const p = project(Math.PI / 4 + 0.102 * Math.sin(t * 0.47), tilt)
        const moving = wide.matches ? desktopFibers : fibers
        moving.forEach(({id,paths})=>{
          const d=fiberPath(id,t)
          paths.forEach(path=>path.setAttribute('d',d))
        })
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
      <svg viewBox="0 0 700 690" aria-hidden="true" className="stack-art">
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
        <style>{`
 @media(max-width:900px){
   .signal-home .dir-hero .dir-hero-inner .dir-eyebrow{display:block;text-align:left;margin-inline:0;padding-inline:0;font-size:11px!important;letter-spacing:.16em!important;line-height:1.35!important;-webkit-text-size-adjust:100%;text-size-adjust:100%}
   .signal-home .dir-hero .dir-hero-inner .dir-eyebrow::before{content:none;display:none}
 }
 @media(min-width:901px){
   .prism [data-fiber]:nth-child(even) .rc-flow,.prism .rc-flow.trail{display:none;animation:none}
   .prism [data-fiber]:nth-child(even){opacity:.64}
 }
 .signal-home .prism::before,.signal-home .prism::after{content:none}
 .signal-home .prism .stack-art{mask-image:none;overflow:visible}
 @media(min-width:901px){.dir .signal-home .dir-hero::after{content:"";position:absolute;inset:0;pointer-events:none;background:linear-gradient(90deg,#080809a6 0%,#080809ed 11%,#080809f2 38%,#080809bf 48%,transparent 59%);z-index:1}}
 .rc-fibers{opacity:.72;transition:opacity .65s ease}
 .rc-fibers.energized{opacity:1}
 .rc-flow{animation:rc-current linear infinite;animation-delay:inherit;animation-duration:inherit}
 .rc-flow.trail{stroke-dasharray:86 374;opacity:.21;--run:86px}
 .rc-flow.beam{stroke-dasharray:49 411;opacity:.94;--run:49px}
 .rc-flow.tip{stroke-dasharray:14 446;--run:14px}
 @keyframes rc-current{from{stroke-dashoffset:var(--run)}to{stroke-dashoffset:calc(var(--run) - 460px)}}
 @media(prefers-reduced-motion:reduce){.rc-fibers{transition:none}.rc-flow{display:none}}
 .signal-home .prism .sv-track{grid-column:1 / -1} .optic-plate{transition:transform 1s cubic-bezier(.24,.8,.22,1),opacity .9s}
 .prism .optic-plate{opacity:1}
 .prism.p0 .optic-0{transform:translateY(-9px)}
 .prism.p0 :is(.optic-1,.optic-2,.optic-3){transform:translateY(9px)}
 .prism.p1 .optic-0,.prism.p2 .optic-0,.prism.p3 .optic-0{transform:translateY(-14px)}
 .prism.p1 :is(.optic-2,.optic-3),.prism.p2 .optic-3{transform:translateY(12px)}
 .prism.p2 .optic-1,.prism.p3 .optic-1{transform:translateY(-16px)}
 .prism.p3 .optic-2{transform:translateY(-17px)}
 .prism .feedback-column{transform:scaleY(.14);opacity:.5}
 .prism.p3 .feedback-column{transform:scaleY(1);opacity:1}
 .prism .exit-window{opacity:1}
 .prism.p1 .exit-window{opacity:1}

 .entry-cover{opacity:0}
 .prism.p0 .optic-0 .rim-run,.prism.p1 .optic-1 .rim-run,.prism.p2 .optic-2 .rim-run,.prism.p3 .optic-3 .rim-run{stroke:#ff9953;stroke-width:4;stroke-dasharray:none}
 @media(prefers-reduced-motion:no-preference){
 .p0 .entry-cover{transform-origin:227px 0;animation:fill-field .66s steps(15,end) both}
 @keyframes fill-field{0%{transform:scaleX(1);opacity:1}99%{opacity:1}100%{transform:scaleX(0);opacity:0}}
 .prism.p1 .exit-window{animation:close-window 2.25s both;transform-origin:0 0}
 @keyframes close-window{0%,100%{transform:scale(.84)}40%,66%{transform:scale(.93)}78%{transform:scale(.8)}}
 .prism.p1 .exit-close{transform-origin:0 0;animation:close-press 1.6s both}
 @keyframes close-press{0%,40%{transform:scale(1)}70%{transform:scale(1.55)}85%{transform:scale(.8)}100%{transform:scale(1)}}
 .rc-scan{animation:rc-sweep .91s .27s ease-in-out both}
 @keyframes rc-sweep{from{transform:translateX(0)}to{transform:translateX(330px)}}
 .rc-data{animation:rc-load .34s both}
 @keyframes rc-load{from{opacity:.08}55%{fill:#fffbd7}to{opacity:1}}
 .rc-sig{animation:rc-level 1.34s ease-in-out infinite}
 @keyframes rc-level{0%,100%{transform:scaleY(.62)}50%{transform:scaleY(1.15);stroke:#ffdb91}}
 .saved-light{animation:saved-in .56s cubic-bezier(.2,.8,.24,1) both}
 @keyframes saved-in{0%{opacity:0;transform:scale(.65)}70%{opacity:1;transform:scale(1.04)}100%{opacity:1;transform:scale(1)}}
 .save-wave{animation:confirm-wave 1.2s .64s ease-out both}
 @keyframes confirm-wave{from{opacity:.85;transform:scale(1)}to{opacity:0;transform:scale(2)}}
 .prism.p3 .feedback-column{animation:report-wave 1.1s cubic-bezier(.24,.8,.25,1) both}
 @keyframes report-wave{0%{transform:scaleY(.14);opacity:.5}62%{transform:scaleY(1.12);opacity:1}100%{transform:scaleY(1);opacity:1}}
 }
 .optic-flash{animation:hero-gleam 8s ease-in-out infinite}
 .slab-shadow{transition:opacity .8s}

 @media(prefers-reduced-motion:reduce){.optic-plate,.slab-shadow{transition:none}.optic-flash{animation:none!important}}
        `}</style>
        <g className="levitate">
          {[3, 2, 1, 0].map((n) => (
            <Plate key={n} n={n} stage={stage} />
          ))}
        </g>
      </svg>
      <div key={stage} className="signal-label">
        <span>{chapters[stage][1]}</span>
        <strong>{chapters[stage][2]}</strong>
      </div>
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
