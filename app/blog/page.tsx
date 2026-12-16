import Link from 'next/link'
import Image from 'next/image'
import BlogNav from '../components/BlogNav'

import BlogIndexList from './BlogIndex'
import { FEATURED, REST } from './posts'
import Footer from '../components/Footer'
import './blog.css'
import '../landing.css'

export const metadata = {
  title: 'ReCapture Blog | Form Abandonment Recovery, Lead Strategy',
  description:
    'Strategy, data, and tactics on form abandonment recovery, AI voice callbacks, and lead conversion for high-ticket service businesses.',
  alternates: { canonical: '/blog' },
  openGraph: {
    title: 'ReCapture Blog | Form Abandonment Recovery, Lead Strategy',
    description:
      'Strategy, data, and tactics on form abandonment recovery, AI voice callbacks, and lead conversion for high-ticket service businesses.',
    url: 'https://www.userecapture.com/blog',
    siteName: 'ReCapture',
    type: 'website',
    images: [
      {
        url: 'https://www.userecapture.com/api/og?title=ReCapture%20Blog%3A%20Insights%20on%20Lead%20Recovery&eyebrow=Insights',
        width: 1200,
        height: 630,
        alt: 'ReCapture',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'ReCapture Blog | Form Abandonment Recovery, Lead Strategy',
    description:
      'Strategy, data, and tactics on form abandonment recovery, AI voice callbacks, and lead conversion.',
    images: [
      'https://www.userecapture.com/api/og?title=ReCapture%20Blog%3A%20Insights%20on%20Lead%20Recovery&eyebrow=Insights',
    ],
  },
}

export default function BlogPage() {
  return (
    <>
      <BlogNav />
      <main className="r5 b5">
        <style>{`.r5{background:#080809;color:#fafafa;font-family:var(--font-geist-sans),sans-serif;overflow:clip;--heat:#ff8848;--line5:#ffffff20;--ash:#bdbcc4;letter-spacing:-.015em}
.r5 *{box-sizing:border-box}
.r5 :is(p,h1,h2,h3,h4){margin:0}
.r5 :is(h1,h2,h3,h4){text-wrap:balance;line-height:1.02;letter-spacing:-.059em;font-weight:630}
.r5 h1{font-size:clamp(48px,5.85vw,82px)}
.r5 h2{font-size:clamp(36px,4.2vw,61px)}
.r5 h3{font-size:clamp(23px,2.2vw,33px)}
.r5 :is(h1,h2) span{color:#97979f}
.r5 p{font-size:clamp(16px,1.3vw,19px);line-height:1.56;color:var(--ash);text-wrap:pretty}
.r5 a{text-decoration:none;color:inherit}
.r5 :is(button,input,textarea,select){font:inherit;color:inherit}
.r5 button{cursor:pointer}
.r5 :focus-visible{outline:2px solid var(--heat);outline-offset:4px}
.r5 .r5-wrap{width:min(1160px,89%);margin-inline:auto}
.r5 .r5-k{font-size:11px;text-transform:uppercase;letter-spacing:.16em;color:#ff965c;font-weight:630;margin-bottom:19px}
.r5-hero{display:grid;grid-template-columns:1.1fr 1fr;align-items:center;gap:4%;padding:clamp(120px,10vw,162px) 0 clamp(56px,6vw,94px)}
.r5-hero h1+p,.r5 :is(h2,h3)+p{margin-top:21px;max-width:49ch}
.r5 .r5-btn{display:inline-flex;align-items:center;gap:18px;padding:0 22px;min-height:50px;color:#1b0d04;font-weight:610;font-size:15px;letter-spacing:-.015em;border:0;border-radius:6px;background:#ff7938;box-shadow:inset 0 1px #ffbd92,0 7px 22px #fd511425;transition:background .35s,box-shadow .35s}
.r5 .r5-btn:hover{background:#ff965a;box-shadow:0 7px 30px #ff732c45}
.r5-hero .r5-btn,.r5-final .r5-btn{margin-top:28px}
.r5-part{padding:clamp(68px,7vw,114px) 0;border-top:1px solid var(--line5);scroll-margin-top:78px}
.r5-final{text-align:center;background:radial-gradient(ellipse at 50% 120%,#e9561445,transparent 68%);padding:clamp(90px,10vw,155px) 6%}
.r5-final p{margin-inline:auto}
.r5-final h2 span{background:linear-gradient(100deg,#ffbc87,#ff7035);color:transparent;background-clip:text}
.r5-art{width:100%;position:relative;aspect-ratio:1.31;display:grid;place-items:center;isolation:isolate;container-type:inline-size;perspective:900px}
.r5-art:before{content:'';position:absolute;inset:-24%;background:radial-gradient(ellipse closest-side,#ff701925,transparent);z-index:-2}
.r5-art svg{width:100%;overflow:visible}
.r5-art .r5-trace{position:absolute;width:150%;left:-25%;z-index:-1;mask-image:linear-gradient(90deg,transparent,black 28% 76%,transparent)}
.r5-trace g{transform-origin:center;animation:r5-sway 5s ease-in-out infinite alternate}
.r5-trace use{animation:r5-fly 4.7s linear infinite}
@keyframes r5-fly{to{stroke-dashoffset:-100}}
@keyframes r5-sway{from{transform:scaleY(.6) rotate(-3deg)}to{transform:scaleY(1.13) rotate(4deg)}}
@keyframes r5-drift{to{translate:0 -3%;rotate:3deg}}
@keyframes r5-rise{from{opacity:0;translate:0 12px}}
.r5-hero>div:first-child{animation:r5-rise .75s cubic-bezier(.22,.85,.26,1) both}
@media(max-width:800px){.r5-hero{grid-template-columns:1fr;gap:20px;text-align:center;padding:89px 0 54px}.r5-art{grid-row:1;max-width:398px;margin:auto}.r5-hero h1+p{margin-inline:auto}.r5 h1{font-size:clamp(40px,10.9vw,58px)}.r5-part{padding:52px 0}.r5-hero .r5-k{margin-bottom:12px}}
@media(prefers-reduced-motion:reduce){.r5 *,.r5 *:before,.r5 *:after{animation:none!important;transition:none!important}}
.b5{padding-top:clamp(116px,10vw,160px)}
.b5-title{position:relative;padding-bottom:30px;display:flex;align-items:end;justify-content:space-between;gap:5%;border-bottom:1px solid var(--line5);isolation:isolate}
.b5-title h1{font-size:clamp(65px,9.8vw,135px);line-height:.96;letter-spacing:-.08em}
.b5-title p:not(.r5-k){max-width:385px;margin:0 0 4px}
.b5-title .r5-trace{position:absolute;top:-20%;width:45%;height:130%;left:31%;mask-image:linear-gradient(90deg,transparent,black 50%,transparent 87%);z-index:-1;opacity:.7}
.b5-cover{display:grid;grid-template-columns:1.17fr 1fr;align-items:center;gap:6%;padding:48px 0 76px}
.b5-cover h2{font-size:clamp(37px,4vw,60px);transition:color .4s}
.b5-cover:hover h2,.b5-story:hover h3{color:#ffaf7d}
.b5-image{position:relative;aspect-ratio:1.26;overflow:hidden;border-radius:18px;background:#171719;box-shadow:0 20px 45px #0005}
.b5-image img,.b5-thumb img{object-fit:cover;transition:transform 1.1s cubic-bezier(.22,.84,.29,1)}
.b5-cover:hover img,.b5-story:hover img{transform:scale(1.055)}
.b5-cover small,.b5-story small{font-size:13px;color:#bab9bf;display:block;margin-top:20px}
.b5-cover b{margin-top:28px;color:var(--heat);display:inline-block;font-weight:540}
`}</style>
        <div className="r5-wrap">
          <div className="b5-title">
            <div>
              <p className="r5-k">The ReCapture journal</p>
              <h1>
                Insights<span>.</span>
              </h1>
            </div>
            <svg className="r5-trace" viewBox="0 0 800 360">
              {Array.from({ length: 25 }, (_, k) => (
                <g
                  key={k}
                  fill="none"
                  style={{ animationDelay: -k * 0.17 + 's' }}
                >
                  <path
                    id={'s5-' + k}
                    d={
                      'M0 ' +
                      (40 + k * 11) +
                      ' C 210 ' +
                      (380 - k * 14) +
                      ' 290 160 400 180 S 580 ' +
                      (10 + k * 14) +
                      ' 800 ' +
                      (330 - k * 11)
                    }
                    pathLength="100"
                    stroke="#ff914a"
                    opacity=".27"
                    strokeWidth=".8"
                  />
                  {k % 4 === 0 && (
                    <use
                      href={'#s5-' + k}
                      stroke="#ffb97d"
                      strokeDasharray="3 97"
                      style={{ animationDelay: -k * 0.62 + 's' }}
                    />
                  )}
                </g>
              ))}
            </svg>
            <p>
              Field notes on paid media, unfinished forms and the gap between a
              click and a customer.
            </p>
          </div>
          <Link href={'/blog/' + FEATURED.slug} className="b5-cover">
            <div className="b5-image">
              <Image
                src={FEATURED.image}
                alt={FEATURED.alt}
                fill
                priority
                sizes="(max-width:800px) 89vw,600px"
              />
            </div>
            <div>
              <p className="r5-k">Featured · {FEATURED.category}</p>
              <h2>{FEATURED.title}</h2>
              <p>{FEATURED.excerpt}</p>
              <small>
                {FEATURED.date} · {FEATURED.read}
              </small>
              <b>Read the story →</b>
            </div>
          </Link>
        </div>
        <BlogIndexList posts={REST} />
        <section className="r5-final">
          <h2>
            What’s happening on
            <br />
            <span>your own forms?</span>
          </h2>
          <p>
            Get a free audit of the page where your visitors start an inquiry.
          </p>
          <a href="/form-audit" className="r5-btn">
            Check your form →
          </a>
        </section>
      </main>
      <Footer />
    </>
  )
}
