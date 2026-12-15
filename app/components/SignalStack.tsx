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
  return (
    <div
      ref={root}
      className={
        'signal-art prism p' + stage + (paused || !visible ? ' still' : '')
      }
    >
      <svg viewBox="0 0 700 600" aria-hidden="true" className="stack-art">
        <defs>
          <linearGradient id="depth" x1="0" y1="1" x2="1" y2="0">
            {[
              '#80716c',
              '#141519',
              '#3f3a39',
              '#9b6751',
              '#19181b',
              '#0a0a0e',
              '#685044',
            ].map((c, i) => (
              <stop
                key={i}
                offset={[0, 0.1, 0.44, 0.5, 0.54, 0.81, 1][i]}
                stopColor={c}
              />
            ))}
          </linearGradient>
          <linearGradient id="gleam" x1="0" y1="1" x2=".9" y2=".35">
            <stop stopColor="#fff" stopOpacity="0" />
            <stop offset=".41" stopColor="#fff" stopOpacity="0" />
            <stop offset=".5" stopColor="#fff" stopOpacity=".19" />
            <stop offset=".57" stopColor="#fff" stopOpacity=".02" />
            <stop offset="1" stopColor="#fff" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="pulse-edge">
            <stop stopColor="#ff782b" stopOpacity="0" />
            <stop offset=".48" stopColor="#ff9543" />
            <stop offset=".5" stopColor="#fffbdd" />
            <stop offset=".52" stopColor="#ff9543" />
            <stop offset="1" stopColor="#ff782b" stopOpacity="0" />
          </linearGradient>
          <clipPath id="face">
            <use href="#sheet" />
          </clipPath>
          <linearGradient id="slab" x1="0" y1="0" x2="1" y2="1">
            <stop stopColor="#ffffff" stopOpacity=".37" />
            <stop offset=".27" stopColor="#252528" stopOpacity=".98" />
            <stop offset=".68" stopColor="#0d0e10" stopOpacity=".96" />
            <stop offset="1" stopColor="#ad6241" stopOpacity=".63" />
          </linearGradient>
          <linearGradient id="rim">
            <stop stopColor="#fff4db" />
            <stop offset=".19" stopColor="#ff8758" />
            <stop offset=".5" stopColor="#ff4300" />
            <stop offset=".74" stopColor="#ffbb74" />
            <stop offset="1" stopColor="#fff2cd" />
          </linearGradient>
          <linearGradient id="amber" x2="1" y2="1">
            <stop stopColor="#fd6d29" stopOpacity=".72" />
            <stop offset=".48" stopColor="#ea3702" stopOpacity=".4" />
            <stop offset="1" stopColor="#ff8235" stopOpacity=".86" />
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
        <g className="levitate">
          {[2, 1, 0].map((n) => (
            <g key={n} className={'plate level' + n}>
              <g transform={'translate(350 ' + (154 + n * 142) + ')'}>
                {n === 1 && (
                  <>
                    <ellipse
                      rx="338"
                      ry="177"
                      fill="url(#fire)"
                      className="core-halo"
                    />
                    <ellipse
                      rx="304"
                      ry="145"
                      fill="url(#fire)"
                      opacity=".58"
                    />
                  </>
                )}
                <g transform="matrix(.88 .46 -.88 .46 0 0)">
                  {[15, 12, 8, 4].map((i) => (
                    <use
                      key={i}
                      href="#sheet"
                      transform={'translate(' + i + ' ' + i + ')'}
                      fill={n === 1 ? 'url(#rim)' : 'url(#depth)'}
                      stroke={
                        n === 1 ? '#ff690d' : i === 15 ? '#b09885' : '#383336'
                      }
                      strokeWidth={i === 15 ? 1 : 0.55}
                    />
                  ))}
                  <use
                    href="#sheet"
                    fill={n === 1 ? 'url(#amber)' : 'url(#slab)'}
                    stroke={n === 1 ? 'url(#rim)' : '#e6d7ca'}
                    strokeWidth="1.8"
                  />
                  <use
                    href="#sheet"
                    transform="scale(.95)"
                    fill={n === 0 ? 'none' : 'url(#sdots)'}
                    stroke="#fff"
                    strokeOpacity=".22"
                  />
                  <use
                    href="#sheet"
                    className="rim-run"
                    pathLength="100"
                    stroke="url(#rim)"
                    fill="none"
                    strokeWidth="3"
                    strokeDasharray="84 1091"
                  />
                  {n === 0 ? (
                    <g>
                      <circle cx="-94" cy="-95" r="23" fill="#ff6b35" />
                      <g transform="rotate(-45 -94 -95)">
                        <circle cx="-94" cy="-102" r="6" fill="white" />
                        <path
                          d="M-104 -85q10 -12 20 0"
                          fill="none"
                          stroke="white"
                          strokeWidth="6"
                          strokeLinecap="round"
                        />
                      </g>
                      <path
                        d="M-52 -101h126 M-52 -84h69"
                        stroke="#fff"
                        strokeOpacity=".86"
                        strokeWidth="8"
                        strokeLinecap="round"
                      />
                      {[
                        'Sarah Mitchell',
                        'sarah.m@gmail.com',
                        '(214) 555-0188',
                      ].map((name, i) => (
                        <g
                          key={name}
                          transform={'translate(-112 ' + (-53 + i * 48) + ')'}
                        >
                          <rect
                            width="224"
                            height="39"
                            rx="8"
                            stroke="#ffffff55"
                            fill="#09090b"
                            fillOpacity=".93"
                          />
                          <text
                            x="13"
                            y="26"
                            fill="white"
                            fontSize="19"
                            fontWeight="540"
                            className={'typed row' + i}
                          >
                            {name}
                          </text>
                        </g>
                      ))}
                      <rect
                        x="-112"
                        y="98"
                        width="224"
                        height="23"
                        rx="8"
                        fill="#ff743d"
                      />
                    </g>
                  ) : n === 1 ? (
                    <g
                      fill="none"
                      stroke="#ffd4a2"
                      strokeWidth="2"
                      transform="translate(24 24)"
                    >
                      <circle r="54" fill="#cc3705" stroke="#ffb77d" />
                      {[58, 77, 96, 115].map((r) => (
                        <circle
                          key={r}
                          r={r}
                          opacity=".8"
                          strokeDasharray="2 6"
                        />
                      ))}
                      <path
                        className="hero-check"
                        transform="rotate(-45) scale(.88 1.17)"
                        d="M-30 0l21 21 41-47"
                        strokeWidth="16"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        stroke="white"
                      />
                    </g>
                  ) : (
                    <g stroke="#ff9561" strokeWidth="8" strokeLinecap="round">
                      <path
                        d="M-113 111H114"
                        stroke="#ffffff48"
                        strokeWidth="1"
                      />
                      {Array.from({ length: 19 }, (_, j) => (
                        <path
                          key={j}
                          className="hero-bar"
                          style={{ animationDelay: j * 0.043 + 's' }}
                          d={
                            'M' +
                            (j * 12 - 108) +
                            ' 92v-' +
                            (16 + j * 3 + ((j * 31) % 37))
                          }
                        />
                      ))}
                    </g>
                  )}
                  <g clipPath="url(#face)">
                    <rect
                      className="glass-pass"
                      x="-265"
                      y="-310"
                      width="530"
                      height="620"
                      fill="url(#gleam)"
                      style={{ animationDelay: -n * 1.2 + 's' }}
                    />
                  </g>
                </g>
                <g transform="translate(0 142)">
                  <ellipse rx="37" ry="15" fill="url(#fire)" opacity=".8" />
                  <path
                    d="M-50 -17L-16 1Q0 9 16 1L50 -17"
                    stroke="url(#pulse-edge)"
                    strokeWidth="2"
                    fill="none"
                  />
                </g>
                {n !== 0 &&
                  Array.from({ length: 19 }, (_, j) => (
                    <g
                      key={j}
                      transform={
                        'translate(' +
                        (j - 9) * 22 +
                        ' ' +
                        (-Math.abs(j - 9) * 8 + 101) +
                        ')'
                      }
                    >
                      <path
                        d="M0 0v-134"
                        stroke="#ff9752"
                        opacity=".21"
                        strokeDasharray="2 5"
                      />
                      <path
                        className="drop"
                        d="M0 0v-134"
                        stroke="#ffcb83"
                        strokeWidth={j % 3 === 1 ? 2.3 : 1}
                        strokeDasharray="13 143"
                        style={{ animationDelay: -j * 0.39 + 's' }}
                      />
                    </g>
                  ))}
              </g>
            </g>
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
