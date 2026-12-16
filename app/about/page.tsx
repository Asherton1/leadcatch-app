import Link from 'next/link'
import Image from 'next/image'
import BlogNav from '../components/BlogNav'
import ScrollReveal from '../components/ScrollReveal'
import Footer from '../components/Footer'
import StatCounter from '../components/StatCounter'
import StoryChapters, { Principles } from './AboutStudio'
import '../blog/blog.css'
import '../landing.css'
import './about.css'
import './about-rebuild.css'

export const metadata = {
  title: 'About ReCapture | Form Abandonment Recovery Built in Dallas, TX',
  description:
    'The story behind ReCapture, built by a digital marketing veteran in Dallas who spent a decade watching high-value leads slip through the cracks.',
  alternates: { canonical: '/about' },
  openGraph: {
    title: 'About ReCapture | Form Abandonment Recovery Built in Dallas, TX',
    description:
      'The story behind ReCapture, built by a digital marketing veteran in Dallas who spent a decade watching high-value leads slip through the cracks.',
    url: 'https://www.userecapture.com/about',
    siteName: 'ReCapture',
    type: 'website',
    images: [
      {
        url: 'https://www.userecapture.com/api/og?title=The%20leads%20were%20always%20there&eyebrow=About',
        width: 1200,
        height: 630,
        alt: 'ReCapture',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'About ReCapture | Built in Dallas, TX',
    description:
      'The story behind ReCapture, a decade of watching high-value leads slip through the cracks.',
    images: [
      'https://www.userecapture.com/api/og?title=The%20leads%20were%20always%20there&eyebrow=About',
    ],
  },
}

function Portrait() {
  return (
    <figure className="ash-portrait">
      <div className="ash-lens">
        <svg viewBox="0 0 500 500" aria-hidden="true">
          <defs>
            <linearGradient id="ash-metal" x2=".76" y2="1">
              <stop stopColor="#3e241a" />
              <stop offset=".26" stopColor="#ffc5a7" />
              <stop offset=".45" stopColor="#50382f" />
              <stop offset=".64" stopColor="#261915" />
              <stop offset=".84" stopColor="#ec9162" />
              <stop offset="1" stopColor="#281810" />
            </linearGradient>
            <linearGradient id="ash-light">
              <stop stopColor="#ff722a" stopOpacity="0" />
              <stop offset=".25" stopColor="#ff813a" />
              <stop offset=".5" stopColor="#ffce8e" />
              <stop offset="1" stopColor="#ff541c" stopOpacity="0" />
            </linearGradient>
          </defs>
          <g fill="none" stroke="url(#ash-metal)">
            <circle cx="250" cy="250" r="168" strokeWidth="9" />
            <circle cx="250" cy="250" r="177" strokeWidth="1.4" />
            <circle
              cx="250"
              cy="250"
              r="191"
              strokeWidth="8"
              strokeDasharray="1 5"
              opacity=".76"
              className="ash-turn"
            />
            <circle
              cx="250"
              cy="250"
              r="207"
              strokeDasharray="2 24"
              strokeWidth="5"
            />
            <circle cx="250" cy="250" r="225" opacity=".4" />
            <g className="ash-turn ash-reverse">
              <circle
                cx="250"
                cy="250"
                r="225"
                stroke="url(#ash-light)"
                strokeWidth="2"
                strokeDasharray="230 477"
              />
              <circle
                cx="475"
                cy="250"
                r="4"
                fill="#fff3cd"
                className="ash-hot"
              />
              <circle
                cx="25"
                cy="250"
                r="4"
                fill="#ffe0ad"
                className="ash-hot"
              />
            </g>
            {Array.from({ length: 11 }, (_, i) => (
              <ellipse
                key={i}
                cx="250"
                cy="250"
                rx={214 + i * 3.5}
                ry={154 + i * 5}
                stroke="url(#ash-light)"
                opacity={0.24 + i * 0.035}
                className="ash-orbit"
                style={{ animationDelay: -0.18 * i + 's' }}
              />
            ))}
          </g>
        </svg>
        <Image
          src="/asherton-chraibi.webp"
          alt="Asherton Chraibi, founder of ReCapture"
          width={1312}
          height={1199}
          sizes="(max-width: 480px) 51vw, (max-width: 900px) 245px, 350px"
          priority
          className="ash-image"
        />
      </div>
      <figcaption>
        Asherton Chraibi
        <span>
          Founder, ReCapture <i /> Dallas, Texas
        </span>
      </figcaption>
    </figure>
  )
}
function Dallas() {
  const times = (n: number) => Array.from({ length: n }, (_, i) => i)
  const buildings = [
    [28, 237, 46, 22],
    [83, 210, 41, 21],
    [136, 268, 32, 20],
    [195, 206, 48, 18],
    [243, 152, 46, 23],
    [288, 112, 48, 24],
    [363, 55, 56, 28],
    [420, 182, 51, 19],
    [475, 128, 48, 23],
    [534, 175, 39, 15],
    [610, 205, 51, 23],
    [682, 230, 62, 26],
  ]
  function tower(x: number, y: number, w: number, d: number, i: number) {
    const h = 342 - y,
      crown = i === 6
    return (
      <g key={x} transform={'translate(' + x + ' ' + y + ')'}>
        <path
          d={`M${-w} 8L0 0L${d} 6L${d - w} 14Z`}
          transform={`translate(0 8) scale(1 -1)`}
          fill="url(#df-roof)"
          stroke="#ffaf7877"
          strokeWidth=".8"
        />
        <g transform={'matrix(1 ' + -8 / w + ' 0 1 0 8)'}>
          <rect x={-w} y="-8" width={w} height={h} fill="url(#df-face)" />
          <rect
            x={-w}
            y="-8"
            width={w}
            height={h}
            fill={i % 2 ? 'url(#df-glass)' : 'url(#df-grid)'}
          />
          <path
            d={`M${-w} ${h - 12}V-8H0V${h - 12}`}
            fill="none"
            stroke={crown ? '#ffb475' : '#ffd6a555'}
            strokeWidth={crown ? 2 : 0.8}
          />
          {crown && (
            <path
              d={'M-51 249V-3H-5V249'}
              fill="none"
              stroke="#ff6c2c"
              strokeWidth="1.5"
            />
          )}
        </g>
        <g transform={'skewY(' + (Math.atan(6 / d) * 180) / Math.PI + ')'}>
          <rect width={d} height={h} fill="#100f18" />
          <rect width={d} height={h} fill="url(#df-grid)" opacity=".42" />
          <path
            d={`M0 0H${d}V${h}`}
            fill="none"
            stroke={crown ? '#ff8d48' : '#b4907777'}
            strokeWidth={crown ? 2 : 0.8}
          />
        </g>
        {crown && (
          <g>
            <path
              d="M-47 6V-10L-6 -16L18 -12V4L-6 -1Z"
              fill="#2b2021"
              stroke="#ff9354"
              strokeWidth="2"
            />
            <path d="M-6 -16V0M7 -14V2M-37 -11V4" stroke="#ffa463" />
            <circle
              className="df-spark"
              cx="-6"
              cy="-17"
              r="2.6"
              fill="#fff3cd"
            />
          </g>
        )}
      </g>
    )
  }
  return (
    <figure className="dfw">
      <style>{`
.dfw{position:relative;margin:20px -4% 0;isolation:isolate;mask-image:linear-gradient(90deg,transparent,#000 8% 92%,transparent);perspective:950px}
.dfw svg{display:block;width:100%;mask-image:linear-gradient(transparent,#000 12% 87%,transparent);transition:transform 1.2s cubic-bezier(.2,.8,.25,1)}
.dfw:hover svg{transform:rotateY(-5deg) rotateX(3deg) scale(1.045)}
.dfw .df-far{animation:df-pan 19s ease-in-out infinite alternate}
.dfw .df-near{animation:df-pan 14s ease-in-out infinite alternate-reverse}
.df-spark{animation:df-pulse 2.8s ease-in-out infinite alternate;filter:drop-shadow(0 0 4px #ff6622)}
.df-drive{stroke-dasharray:5 95;animation:df-run 4.5s linear infinite;filter:drop-shadow(0 0 3px #ff8233)}
.df-flight{animation:df-flight 24s linear infinite}
@keyframes df-run{to{stroke-dashoffset:-100}}
@keyframes df-pulse{to{opacity:.22}}
@keyframes df-pan{from{transform:translateX(-7px)}to{transform:translateX(7px)}}
@keyframes df-flight{from{transform:translate(-70px,155px)}to{transform:translate(810px,12px)}}
@media(prefers-reduced-motion:reduce){.dfw *{animation:none!important;transition:none!important;transform:none!important}}
`}</style>
      <svg
        viewBox="0 0 740 430"
        role="img"
        aria-label="Dallas at dusk with Reunion Tower, downtown glass towers and the Margaret Hunt Hill Bridge"
      >
        <defs>
          <radialGradient id="df-sky" cx=".41" cy=".72" r=".69">
            <stop stopColor="#ff984a" />
            <stop offset=".38" stopColor="#a23e1a" />
            <stop offset=".74" stopColor="#31202a" />
            <stop offset="1" stopColor="#101014" />
          </radialGradient>
          <linearGradient id="df-roof">
            <stop stopColor="#ffc48a" />
            <stop offset="1" stopColor="#513734" />
          </linearGradient>
          <linearGradient id="df-face" x2="1" y2=".25">
            <stop stopColor="#a95733" />
            <stop offset=".11" stopColor="#4e3230" />
            <stop offset=".7" stopColor="#241e27" />
            <stop offset="1" stopColor="#443035" />
          </linearGradient>
          <linearGradient id="df-rail" x2=".9" y2=".1">
            <stop stopColor="#fc8850" />
            <stop offset=".28" stopColor="#fff3cc" />
            <stop offset=".63" stopColor="#b25d37" />
            <stop offset="1" stopColor="#44251e" />
          </linearGradient>
          <linearGradient id="df-haze" x2="0" y2="1">
            <stop stopColor="#120f15" stopOpacity="0" />
            <stop offset=".66" stopColor="#110f14" />
            <stop offset="1" stopColor="#0b0a0d" />
          </linearGradient>
          <radialGradient id="df-ball" cx=".28" cy=".24" r=".74">
            <stop stopColor="#ffcc88" />
            <stop offset=".26" stopColor="#a7461f" />
            <stop offset=".63" stopColor="#412127" />
            <stop offset="1" stopColor="#171320" />
          </radialGradient>
          <pattern
            id="df-grid"
            width="24"
            height="42"
            patternUnits="userSpaceOnUse"
          >
            {times(28).map((n) => (
              <rect
                key={n}
                x={(n % 4) * 6}
                y={Math.floor(n / 4) * 6}
                width="3.6"
                height="3"
                fill={
                  n % 7 === 1 ? '#ffbc72' : n % 5 === 4 ? '#ffe5c2' : '#0c0c15'
                }
                opacity={n % 5 === 4 ? 0.85 : 0.62}
              />
            ))}
          </pattern>
          <pattern
            id="df-glass"
            width="35"
            height="32"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M0 0H35M0 8H35M0 16H35M0 24H35"
              stroke="#100e17"
              strokeWidth="3"
            />
            <path
              d="M0 8H12M20 24H32M12 16H18"
              stroke="#ffa35d"
              strokeWidth="1.6"
            />
          </pattern>
          <path
            id="df-road"
            d="M-40 361C186 320 424 339 775 363"
            pathLength="100"
          />
        </defs>
        <rect width="740" height="430" fill="url(#df-sky)" />
        {times(55).map((i) => (
          <circle
            key={i}
            cx={(i * 131) % 740}
            cy={(i * i * 17) % 182}
            r={i % 4 === 1 ? 1 : 0.6}
            opacity=".55"
            fill="#ffdebc"
          />
        ))}
        <g className="df-flight">
          <path d="M-56 9L0 0" stroke="#ffb889" strokeOpacity=".35" />
          <circle className="df-spark" r="2" fill="white" />
        </g>
        <g className="df-far">
          {times(35).map((n) => (
            <rect
              key={n}
              x={24 * n - 20}
              y={194 + ((n * n * 27) % 86)}
              width="32"
              height="140"
              fill="#391e24"
              opacity=".65"
            />
          ))}
        </g>
        {buildings.map(([x, y, w, d], i) => tower(x, y, w, d, i))}
        <path
          d="M530 304V152L563 80L592 154V303Z"
          fill="url(#df-face)"
          stroke="#f29b68"
        />
        <path d="M530 152L563 80L549 206Z" fill="#ffa964" />
        <path d="M563 80L592 154V305L549 206Z" fill="#191824" />
        <path
          d="M530 152L563 80L592 154V305H530Z"
          fill="url(#df-glass)"
          opacity=".48"
        />
        <g transform="translate(133 139)">
          <path d="M-14 198L-8 17H8L13 198Z" fill="url(#df-rail)" />
          <path d="M-3 23V198M6 23V198" stroke="#432124" strokeWidth="4" />
          <ellipse
            cy="23"
            rx="26"
            ry="8"
            fill="#2a1718"
            stroke="#ffac68"
            strokeWidth="3"
          />
          <circle
            r="38"
            fill="url(#df-ball)"
            stroke="#ffb873"
            strokeWidth="1.8"
          />
          {times(6).map((i) => (
            <ellipse
              key={i}
              rx="38"
              ry="15"
              transform={'rotate(' + i * 30 + ')'}
              fill="none"
              stroke="#ffb878"
              strokeWidth=".85"
            />
          ))}
          {times(7).map((j) => (
            <g
              key={j}
              className="df-spark"
              style={{ animationDelay: -j * 0.42 + 's' }}
            >
              {times(9).map((i) => (
                <circle
                  key={i}
                  cy={j * 10 - 30}
                  cx={((i - 4) * Math.sqrt(38 ** 2 - (j * 10 - 30) ** 2)) / 4}
                  r="1.8"
                  fill="#fff0be"
                />
              ))}
            </g>
          ))}
        </g>
        <rect y="258" width="740" height="172" fill="url(#df-haze)" />
        <g className="df-near">
          <path
            d="M-10 371Q400 327 790 375"
            stroke="#050507"
            fill="none"
            strokeWidth="29"
          />
          {times(24).map((i) => (
            <path
              key={i}
              d={`M${198 + i * 3.4} ${307 - 116 * Math.sin((Math.PI * i) / 23)}L${-80 + i * 29} ${352 - 14 * Math.sin((Math.PI * i) / 23)}`}
              stroke="#ffbe85"
              strokeWidth="1.1"
              opacity=".7"
            />
          ))}
          <path
            d="M192 349C192 146 286 122 286 340"
            fill="none"
            stroke="#341f20"
            strokeWidth="13"
          />
          <path
            d="M189 349C189 146 283 122 283 340"
            fill="none"
            stroke="url(#df-rail)"
            strokeWidth="8"
          />
          <use href="#df-road" fill="none" stroke="#392126" strokeWidth="13" />
          <use href="#df-road" fill="none" stroke="#f97a39" strokeWidth="2" />
          {times(5).map((i) => (
            <use
              key={i}
              href="#df-road"
              fill="none"
              stroke={i % 2 ? '#ff5620' : '#ffeebf'}
              strokeWidth="3"
              className="df-drive"
              y={i % 2 ? 4 : -3}
              style={{
                animationDelay: -i * 1.78 + 's',
                animationDirection: i % 2 ? 'reverse' : 'normal',
              }}
            />
          ))}
        </g>
        {times(52).map((i) => (
          <rect
            key={i}
            x={i * 14}
            y={378 + ((i * i) % 39)}
            width={(i % 4) * 7 + 2}
            height="1.8"
            fill="#ff8d4b"
            opacity={0.12 + 0.12 * (i % 3)}
          />
        ))}
      </svg>
    </figure>
  )
}

function FounderClose() {
  return (
    <figure className="ash-close" id="founder-note">
      <style>{`
.ash-close{position:relative;margin:0;text-align:center;overflow:hidden;padding:clamp(56px,6vw,96px) 0 clamp(72px,8vw,128px);background:radial-gradient(ellipse 42% 30% at 50% 25%,#ff591017,transparent),#080809}
.ash-close .ash-sparks{width:100%;height:clamp(96px,11vw,166px);display:block;mask-image:linear-gradient(90deg,transparent,#000 28% 72%,transparent)}
.ash-close .ash-core{position:absolute;width:clamp(40px,4.3vw,68px);left:50%;top:50%;transform:translate(-50%,-50%);filter:drop-shadow(0 0 15px #ff5706)}
.ash-close blockquote{font-size:clamp(30px,4.45vw,65px);line-height:1.065;font-weight:615;letter-spacing:-.058em;color:#faf9f7;max-width:16.5em;margin:clamp(14px,2vw,36px) auto 0;width:89%;padding:0;text-wrap:balance;border:none}
.ash-close strong{display:block;margin-top:.54em;line-height:1.15;padding-bottom:.09em;background:linear-gradient(104deg,#ff6323 18%,#ffbb84 49%,#ff6829 78%);background-clip:text;color:transparent;font-weight:645}
.ash-close figcaption{font-size:15px;line-height:1.5;font-weight:540;letter-spacing:-.015em;color:#fff}
.ash-close figcaption span{display:block;color:#aaa9af;font-size:13px;font-weight:400}
.ash-close .ash-ink{width:132px;display:block;margin:32px auto 10px}
@media(prefers-reduced-motion:no-preference){
.ash-close .ash-sparks path{animation:ash-inward 5.8s linear infinite}
.ash-close .revealed .ash-ink path{animation:ash-write 1.45s ease-in-out .88s backwards}
.ash-close .revealed strong{animation:ash-rise .8s .4s backwards}
.ash-close .revealed .ash-core path{animation:ash-rise .65s backwards}
@keyframes ash-write{from{stroke-dasharray:1;stroke-dashoffset:1}to{stroke-dasharray:1;stroke-dashoffset:0}}
@keyframes ash-rise{from{opacity:0;translate:0 8px;filter:blur(6px)}}
@keyframes ash-inward{to{stroke-dashoffset:-100}}
@supports(animation-timeline:view()){
.ash-close .ash-words{animation:ash-illuminate linear both;animation-timeline:view();animation-range:entry 0% cover 47%}
@keyframes ash-illuminate{from{color:#76767a}to{color:#faf9f7}}
}}
@media(forced-colors:active){.ash-close strong{color:CanvasText}}
`}</style>
      <div className="reveal">
        <div style={{ position: 'relative' }} aria-hidden="true">
          <svg
            className="ash-sparks"
            viewBox="0 0 1200 180"
            preserveAspectRatio="none"
            fill="none"
            strokeLinecap="round"
          >
            {[-1, 1].map((side) => (
              <g
                key={side}
                transform={'translate(600 90) scale(' + side + ' 1)'}
              >
                {Array.from({ length: 28 }, (_, i) => {
                  const y = i * 6 - 81
                  return (
                    <path
                      key={i}
                      d={`M610 ${y} C430 ${-y * 0.9} 200 ${y * 1.3} 38 ${y * 0.035}`}
                      pathLength="100"
                      stroke={i % 4 === 0 ? '#ffdfaa' : '#ff782f'}
                      strokeWidth={i % 4 === 0 ? 2 : 1.3}
                      strokeDasharray=".1 14 .13 21 .1 24 .1 16 .2 24.37"
                      opacity={0.28 + (i % 6) * 0.12}
                      style={{ animationDelay: -i * 0.753 + 's' }}
                    />
                  )
                })}
              </g>
            ))}
          </svg>
          <svg viewBox="0 0 24 24" className="ash-core">
            <path
              d="M12 4v16M4 12h16"
              stroke="#ff7339"
              strokeWidth="3.5"
              strokeLinecap="round"
            />
          </svg>
        </div>
        <blockquote>
          <span className="ash-words">
            I spent a decade watching businesses pay for opportunities they
            never knew they had.
          </span>
          <strong>So I built ReCapture.</strong>
        </blockquote>
      </div>
      <figcaption className="reveal">
        <svg
          className="ash-ink"
          viewBox="0 0 170 74"
          fill="none"
          aria-hidden="true"
        >
          <path
            stroke="#ff975f"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            pathLength="1"
            d="M10 66Q47 26 65 12C75 3 66 30 60 56C58 66 54 59 56 53M12 48Q35 39 88 35C101 33 87 28 78 37C67 47 98 44 79 52C60 61 99 43 112 22C135 -13 106 11 95 50Q115 25 113 41T158 33M33 67Q77 54 150 54"
          />
        </svg>
        Asherton Chraibi<span>Founder, ReCapture</span>
      </figcaption>
    </figure>
  )
}

export default function AboutPage() {
  return (
    <div className="about-page ab ash">
      <style>{`.ab.ash{background:#080809;font-family:var(--font-geist-sans),sans-serif}
body:has(.ab.ash) .scroll-progress{display:block}
.ash .ab-wrap{max-width:1240px;padding:0 48px}
.ash .ab-hero{padding:clamp(142px,12vw,184px) 0 94px;overflow:hidden;background:radial-gradient(ellipse at 80% 40%,#331a0f77,transparent 49%),linear-gradient(135deg,#0e0e10,#080809 64%)}
.ash .ash-grid{display:grid;grid-template-columns:1.12fr 1fr;gap:4%;align-items:center}
.ash .ab-eyebrow,.ash .sc-eyebrow{font-size:11px;letter-spacing:.16em;font-weight:620;color:#ff905c}
.ash .ab-hero-headline{max-width:none;font-size:clamp(48px,5.65vw,79px);letter-spacing:-.066em;font-weight:645;line-height:1.015;text-wrap:initial;margin:0 0 26px}
.ash .ab-muted{display:block;color:#939398}
.ash .ab-hero-sub,.ash .ab-proof-lede,.ash .ab-person-body p{font-size:clamp(16px,1.37vw,19px);line-height:1.58;color:#bfc0c5;max-width:48ch;letter-spacing:-.015em}
.ash .ash-read{display:inline-flex;align-items:center;gap:12px;margin-top:29px;text-decoration:none;color:#fff;font-weight:540;font-size:15px}
.ash .ash-read span{display:grid;place-items:center;width:35px;height:35px;background:#21130e;border:1px solid #ff743378;color:#ff9863;border-radius:50%;transition:.32s}
.ash .ash-read:hover span{background:#ff7433;color:#13100f;transform:translateY(4px)}
.ash-portrait{margin:0;text-align:center}
.ash-lens{position:relative;aspect-ratio:1;width:100%;isolation:isolate}
.ash-lens:before{content:'';position:absolute;inset:-10%;background:radial-gradient(circle,#ff5d1444 0 32%,#ff682313 44%,transparent 61%);z-index:-1}
.ash-lens svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}
.ash-lens .ash-image{position:absolute;inset:17%;width:66%;height:66%;border-radius:50%;object-fit:cover;box-shadow:0 0 0 3px #101013,0 0 26px #000b}
.ash-turn{animation:ash-turn 65s linear infinite;transform-origin:250px 250px}
.ash-reverse{animation:ash-turn 16s linear reverse infinite}
.ash-hot,.ash-beacon{filter:drop-shadow(0 0 5px #ff661d)}
.ash-orbit{rotate:-42deg;animation:ash-breathe 6s ease-in-out alternate infinite;transform-origin:250px 250px}
.ash-portrait figcaption{font-size:22px;font-weight:590;letter-spacing:-.035em;line-height:1.35}
.ash-portrait figcaption span{display:block;font-size:14px;color:#b9b7b6;font-weight:430;letter-spacing:0;margin-top:5px}
.ash-portrait i{display:inline-block;width:4px;height:4px;background:#ff733b;vertical-align:middle;border-radius:50%;margin:0 6px}
.ash :is(.ab-proof,.ab-person,.ab-principles,.ab-cta){padding-block:clamp(76px,8vw,125px)}
.ash :is(.ab-proof-headline,.ab-principles-headline,.ab-cta-headline){font-size:clamp(38px,4.5vw,65px);letter-spacing:-.058em;line-height:1.04;font-weight:630;max-width:none;text-wrap:balance}
.ash .ab-proof{background:#101012}
.ash .ash-intro{display:grid;grid-template-columns:1fr 1fr;gap:7%;margin-bottom:56px}
.ash .ab-proof-lede{margin:0}
.ash .about-stat-grid{gap:2rem;margin:0}
.ash .about-stat-cell{padding-top:24px;border-color:#ffffff26}
.ash .about-stat-num{font-size:clamp(42px,5vw,68px);letter-spacing:-.06em;font-weight:580;color:#ff783e;-webkit-text-fill-color:currentColor}
.ash .about-stat-label{color:#c3c3c8}
.ash .ab-story{background:radial-gradient(ellipse at 30% 40%,#21150e,transparent 61%);scroll-margin-top:72px}
.ash .rcstory{overflow-x:clip}
.ash .rcstory .pin-spacer,.ash .rcstory .rs-pin{max-width:100%!important}
.ash .rs-exhibit{overflow:clip}
.ash .ab-person{background:linear-gradient(144deg,#080809,#141213)}
.ash-city{width:100%;display:block;mask-image:linear-gradient(90deg,transparent,#000 9% 90%,transparent)}
.ash-car{stroke-dasharray:7 93;animation:ash-road 4.6s linear infinite}
.ash-beacon{animation:ash-light 3s ease-in-out alternate infinite}
.ash .ash-glyph{display:block;width:100%;height:99px;margin:0 auto 26px;overflow:visible;filter:drop-shadow(0 0 6px #ff5a1244)}
.ash-glyph g{animation:ash-glint 2.2s ease-in-out alternate infinite}
.ash .ab-cta{text-align:center;background:radial-gradient(ellipse at 50% 115%,#5d260f,#140f0d 51%,transparent 73%)}
.ash .ab-cta-sub{margin:0 auto 28px;color:#c4c1c0;max-width:40ch}
.ash .ab-cta-link{padding:15px 24px;border-radius:13px;background:#ff7236;color:#110e0a;font-size:16px;box-shadow:0 8px 35px #ff6b3522;transition:background .3s}
.ash .ab-cta-link:hover{background:#ff9058;gap:.6rem}
@keyframes ash-turn{to{transform:rotate(360deg)}}
@keyframes ash-road{to{stroke-dashoffset:-100}}
@keyframes ash-breathe{to{rotate:-12deg;scale:1.035}}
@keyframes ash-light{to{opacity:.45}}
@keyframes ash-glint{from{opacity:.26;transform:translateY(3px)}to{opacity:1;transform:translateY(-3px)}}
@keyframes ash-in{from{opacity:0;transform:translateY(15px)}}
.ash .ash-hero-copy,.ash .ash-portrait{animation:ash-in .85s ease-out}
@media(max-width:900px){
.ash .ab-wrap{padding:0 6vw}
.ash .ab-hero{padding:19px 0 57px}
.ash .ash-grid,.ash .ash-intro{grid-template-columns:1fr;gap:26px}
.ash .ash-portrait{grid-row:1;width:min(77vw,370px);margin:auto}
.ash .ash-portrait figcaption{font-size:19px}
.ash .ash-portrait figcaption span{font-size:13px}
.ash .ash-hero-copy{text-align:center}
.ash .ab-hero-headline{font-size:clamp(37px,9.7vw,66px);margin-bottom:18px}
.ash .ab-hero-sub{margin:auto}
.ash .ab-eyebrow{margin-bottom:14px}
.ash .ash-hero-copy .ab-eyebrow{display:none}
.ash .about-stat-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:24px 14px;margin-top:35px}
.ash .ab-proof-headline{margin:0;max-width:16ch}
.ash .ash-glyph{height:76px;margin-bottom:22px}
.ash .ash-city{max-width:500px;margin:auto}
}
@media(prefers-reduced-motion:reduce){.ash :is(.ash-turn,.ash-orbit,.ash-car,.ash-beacon,.ash-glyph g,.ash-hero-copy,.ash-portrait){animation:none}}
`}</style>
      <BlogNav />
      <ScrollReveal />
      <section className="ab-hero">
        <div className="ab-wrap ash-grid">
          <div className="ash-hero-copy">
            <p className="ab-eyebrow">About ReCapture</p>
            <h1 className="ab-hero-headline">
              The leads were
              <br />
              always there.
              <span className="ab-muted">
                Nobody was
                <br />
                watching.
              </span>
            </h1>
            <p className="ab-hero-sub">
              I spent a decade buying ads. I could tell a client what every
              click cost. I couldn’t tell them who started a form and walked
              away. That’s why I built ReCapture.
            </p>
            <a className="ash-read" href="#origin">
              <span aria-hidden="true">↓</span> Read the story
            </a>
          </div>
          <Portrait />
        </div>
      </section>
      <section className="ab-proof reveal">
        <div className="ab-wrap">
          <div className="ash-intro">
            <div>
              <p className="ab-eyebrow">The work</p>
              <h2 className="ab-proof-headline">
                A decade inside ad accounts.
              </h2>
            </div>
            <p className="ab-proof-lede">
              I’ve managed paid media for dental groups, med spas, luxury real
              estate and high-end services. A single inquiry can be worth
              thousands. I keep my client list small so I can stay in the
              accounts myself.
            </p>
          </div>
          <StatCounter />
        </div>
      </section>
      <section id="origin" className="ab-story">
        <StoryChapters />
      </section>
      <section className="ab-person reveal">
        <div className="ab-wrap ash-grid">
          <div>
            <p className="ab-eyebrow">Outside the product</p>
            <h2 className="ab-principles-headline">At home in Dallas.</h2>
            <Dallas />
          </div>
          <div className="ab-person-body">
            <p>
              I started in art and design, with a minor in marketing and
              business. I still look at a form from both sides. What does it
              feel like to fill out, and where do the numbers say people are
              leaving?
            </p>
            <p>
              Most mornings start on the Katy Trail. Every other weekend, I try
              a new restaurant or get caught up in a conversation that runs
              longer than planned. Somewhere along the way, Dallas became home.
            </p>
          </div>
        </div>
      </section>
      <Principles />

      <FounderClose />
      <section className="ab-cta reveal">
        <div className="ab-wrap">
          <h2 className="ab-cta-headline">See it work on your forms.</h2>
          <p className="ab-cta-sub">
            7-day free trial. About five minutes to set up. Card required, not
            charged until day 8.
          </p>
          <Link href="/signup" className="ab-cta-link">
            Begin your trial <span aria-hidden="true">&rarr;</span>
          </Link>
        </div>
      </section>

      <Footer />
    </div>
  )
}
