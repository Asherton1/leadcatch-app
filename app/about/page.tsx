import Link from 'next/link'
import Image from 'next/image'
import BlogNav from '../components/BlogNav'
import ScrollReveal from '../components/ScrollReveal'
import Footer from '../components/Footer'
import RelatedPages from '../components/RelatedPages'
import StatCounter from '../components/StatCounter'
import StoryChapters from '../components/StoryChapters'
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

const PRINCIPLES = [
  {
    n: '01',
    title: 'Every lead matters',
    desc: 'You paid for the click. You should know when someone starts your form, even if they never reach Submit.',
  },
  {
    n: '02',
    title: 'Simple beats complicated',
    desc: 'One script should work with the forms you already use. Your team should be able to keep its workflow.',
  },
  {
    n: '03',
    title: 'Built for real businesses',
    desc: 'I build for teams where one recovered inquiry can pay for a year of ReCapture.',
  },
]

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
          src="/founder.png"
          alt="Asherton Chraibi, founder of ReCapture"
          width={640}
          height={640}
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
  return (
    <svg
      className="ash-city"
      viewBox="0 0 560 300"
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="dusk" x2="0" y2="1">
          <stop stopColor="#ff8648" />
          <stop offset="1" stopColor="#371706" />
        </linearGradient>
        <pattern
          id="ash-windows"
          width="9"
          height="11"
          patternUnits="userSpaceOnUse"
        >
          <path
            d="M1 1h4M1 6h3"
            stroke="#ff9b66"
            strokeOpacity=".52"
            strokeWidth="1.5"
          />
        </pattern>
        <radialGradient id="ash-sky">
          <stop stopColor="#ff642e" stopOpacity=".37" />
          <stop offset="1" stopColor="#ff642e" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx="272" cy="176" rx="270" ry="120" fill="url(#ash-sky)" />
      <g stroke="url(#dusk)" strokeWidth="1.4" fill="#100e0e">
        {Array.from({ length: 36 }, (_, i) => {
          const y = 98 + ((i * 73) % 100) + Math.abs(18 - i) * 3
          return (
            <rect
              key={i}
              x={i * 15}
              y={y}
              width={14 + (i % 15)}
              height={254 - y}
              opacity=".4"
            />
          )
        })}
        <path d="M93 246l6-133h15l5 133M96 132h20M106 76V47" />
        <circle cx="106" cy="99" r="27" stroke="#ffa25f" />
        <g stroke="#ffad75" fill="none" className="ash-beacon">
          <ellipse cx="106" cy="99" rx="15" ry="27" />
          <ellipse cx="106" cy="99" rx="27" ry="13" />
          <path d="M79 99h54m-27-27v54m-19-46 38 38m0-38-38 38" />
        </g>
        <path d="M156 246V129l27-26v143M184 246V95l28-25v176M228 246V48l10-8h32l8 8v198M238 40v206m32-206v206M310 246V112l25-22 25 22v134M380 246V129l38-48v165M437 246V155h46v91" />
        <path
          fill="url(#ash-windows)"
          stroke="none"
          d="M240 49h28v196h-28zM319 116h33v130h-33zM388 137h24v106h-24zM194 102h14v140h-14z"
        />
        <path
          d="M241 246V50h26v196M387 240V132l26-35"
          stroke="#ff9154"
          className="ash-beacon"
          fill="none"
        />
        {Array.from({ length: 19 }, (_, i) => {
          const y = 166 + ((i * 23) % 72)
          return (
            <rect
              key={i}
              x={i * 29}
              y={y}
              width={26 + (i % 11)}
              height={254 - y}
            />
          )
        })}
      </g>
      {Array.from({ length: 8 }, (_, i) => (
        <path
          key={i}
          d={
            'M-5 ' +
            (222 + i * 6) +
            'Q150 ' +
            (303 - i * 7) +
            ' 288 244T565 ' +
            (208 + i * 8)
          }
          pathLength="100"
          stroke="#ff8549"
          opacity=".65"
          className="ash-car"
          style={{ animationDelay: -i * 1.81 + 's' }}
        />
      ))}
    </svg>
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
.ash .sc-block-title{letter-spacing:-.05em;font-weight:620}
.ash .sc-fig-svg{filter:drop-shadow(0 0 9px #ff743547)}
.ash .ab-person{background:linear-gradient(144deg,#080809,#141213)}
.ash-city{width:100%;display:block;mask-image:linear-gradient(90deg,transparent,#000 9% 90%,transparent)}
.ash-car{stroke-dasharray:7 93;animation:ash-road 4.6s linear infinite}
.ash-beacon{animation:ash-light 3s ease-in-out alternate infinite}
.ash .ab-principles-grid{gap:18px}
.ash .ab-principle{padding:30px;border:1px solid #ffffff17;border-radius:23px;background:linear-gradient(135deg,#1d1b1a,#101011 80%);transition:transform .4s,border-color .4s}
.ash .ab-principle:hover{transform:translateY(-5px);border-color:#ff753f77}
.ash .ab-principle-num{color:#ff995d}
.ash .ab-principle-desc{color:#b9b9c0;font-size:16px;line-height:1.55}
.ash .ab-principle-title{font-weight:590;letter-spacing:-.038em}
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
.ash .ab-principles-grid{grid-template-columns:1fr}
.ash .ab-principle{padding:23px}
.ash .ash-glyph{height:76px;margin-bottom:22px}
.ash .ash-city{max-width:500px;margin:auto}
}
@media(prefers-reduced-motion:reduce){.ash :is(.ash-turn,.ash-orbit,.ash-car,.ash-beacon,.ash-glyph g,.ash-hero-copy,.ash-portrait){animation:none}.ash .ab-principle:hover{transform:none}}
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
      {/* 5. PRINCIPLES. */}
      <section className="ab-principles reveal">
        <div className="ab-wrap">
          <p className="ab-eyebrow">The principles</p>
          <h2 className="ab-principles-headline">What I believe.</h2>
          <div className="ab-principles-grid">
            {PRINCIPLES.map((p) => (
              <div className="ab-principle" key={p.n}>
                <span className="ab-principle-num" aria-hidden="true">
                  {p.n}
                </span>
                <svg
                  className="ash-glyph"
                  viewBox="0 0 200 104"
                  fill="none"
                  stroke="#ff814b"
                  strokeWidth="1.6"
                  aria-hidden="true"
                >
                  {Array.from({ length: 7 }, (_, i) => (
                    <g key={i} style={{ animationDelay: -i * 0.31 + 's' }}>
                      {p.n === '01' ? (
                        <ellipse
                          cx="100"
                          cy="52"
                          rx={12 + i * 12}
                          ry={7 + i * 6}
                        />
                      ) : p.n === '02' ? (
                        <path
                          d={
                            'M34 ' +
                            (15 + i * 12) +
                            'Q73 ' +
                            (15 + i * 12) +
                            ' 91 50T166 52'
                          }
                        />
                      ) : (
                        <rect
                          x={25 + i * 22}
                          y={73 - i * 9}
                          width="13"
                          height={20 + i * 9}
                          rx="4"
                          fill="#ff6b353b"
                        />
                      )}
                    </g>
                  ))}
                </svg>
                <h3 className="ab-principle-title">{p.title}</h3>
                <p className="ab-principle-desc">{p.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 6. CTA. */}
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

      <RelatedPages page="about" />
      <Footer />
    </div>
  )
}
