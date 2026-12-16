'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'

type Section = { id: string; text: string }

function slugify(s: string) {
  return s
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .slice(0, 60)
}

export default function PostRail() {
  const [sections, setSections] = useState<Section[]>([])
  const [active, setActive] = useState('')
  const [open, toggle] = useState(false)
  const [pct, progress] = useState(0)
  useEffect(() => {
    const body = document.querySelector('.blog-post-body')
    if (!body) return
    const seen = new Set<string>()
    const title = document.querySelector<HTMLElement>('.blog-post-header h1')
    if (title && (title.textContent || '').length > 59)
      title.dataset.long = 'true'
    const heads = Array.from(body.querySelectorAll('h2'))
    const entries = heads.map((h, i) => {
      const text = (h.textContent || '').trim()
      const base = h.id || slugify(text) || 'chapter'
      let id = base,
        n = 2
      while (seen.has(id)) id = base + '-' + n++
      seen.add(id)
      h.id = id
      h.dataset.chapter = String(i + 1).padStart(2, '0')
      return { id, text }
    })
    setSections(entries)
    let frame = 0
    const refresh = () => {
      frame = 0
      const rect = body.getBoundingClientRect()
      const y = window.innerWidth <= 960 ? 155 : 130
      const ratio =
        (y - rect.top) / Math.max(1, rect.height - window.innerHeight + y)
      progress(Math.round(100 * Math.max(0, Math.min(1, ratio))))
      let id = ''
      for (const h of heads) {
        if (h.getBoundingClientRect().top > y + 25) break
        id = h.id
      }
      setActive(id)
    }
    const watch = () => {
      if (!frame) frame = requestAnimationFrame(refresh)
    }
    refresh()
    window.addEventListener('scroll', watch, { passive: true })
    window.addEventListener('resize', watch)
    const ro = new ResizeObserver(watch)
    ro.observe(body)
    return () => {
      ro.disconnect()
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', watch)
      window.removeEventListener('resize', watch)
    }
  }, [])
  const go = (id: string) => {
    toggle(false)
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
    const el = document.getElementById(id)
    if (id && !el) return
    const y = el
      ? el.getBoundingClientRect().top +
        scrollY -
        (innerWidth <= 960 ? 145 : 115)
      : 0
    window.scrollTo({ top: y, behavior: reduced ? 'instant' : 'smooth' })
    if (el) history.replaceState(history.state, '', '#' + id)
    else
      history.replaceState(
        history.state,
        '',
        location.pathname + location.search,
      )
  }
  return (
    <>
      {' '}
      <style>{`body :is(.blog-post,.blog-post-page):has(.read8){
--paper:#09090b;--copper:#ff9058;--measure:min(89vw,1230px);
display:grid;grid-template-columns:minmax(0,1fr) calc(var(--measure)*.245) calc(var(--measure)*.285) calc(var(--measure)*.47) minmax(0,1fr);
background:radial-gradient(ellipse 53% 450px at 76% 260px,#ad451623,transparent),var(--paper);overflow:clip;color:#fafafa;letter-spacing:-.017em}
:is(.blog-post,.blog-post-page):has(.read8)>*{grid-column:1/-1;min-width:0}
:is(.blog-post,.blog-post-page):has(.read8)>.lc-nav{grid-row:1;align-self:start}
:is(.blog-post,.blog-post-page):has(.read8)>.blog-post-header{grid-area:2/2/3/4;align-self:center;display:flex;flex-direction:column;align-items:flex-start;max-width:none;width:auto;margin:0;padding:clamp(130px,10.2vw,162px) 8% 68px 0}
:is(.blog-post,.blog-post-page):has(.read8) .blog-post-back{display:inline-block;color:#bbbcc2;margin:0 0 25px;padding:10px 0;font-size:14px}
:is(.blog-post,.blog-post-page):has(.read8) .blog-post-back:hover{color:#ff9c67}
:is(.blog-post,.blog-post-page):has(.read8) .blog-post-tag{padding:0;margin:0 0 16px;background:none;border:0;font-size:11px;letter-spacing:.16em;color:var(--copper)}
:is(.blog-post,.blog-post-page):has(.read8) .blog-post-header h1{font-size:clamp(40px,4.2vw,63px);font-weight:630;line-height:1.035;letter-spacing:-.059em;text-wrap:balance;margin:0;overflow-wrap:anywhere}
:is(.blog-post,.blog-post-page):has(.read8) .blog-post-header .post-subtitle{font-size:clamp(17px,1.28vw,20px);font-weight:420;color:#c1c0c5;letter-spacing:-.016em;line-height:1.56;margin:22px 0 0;text-wrap:pretty}
:is(.blog-post,.blog-post-page):has(.read8) .blog-post-meta{order:5;display:flex;gap:14px;align-items:center;flex-wrap:wrap;margin:25px 0 0;padding:0}
:is(.blog-post,.blog-post-page):has(.read8) .blog-post-meta span{font-size:14px;color:#b3b2ba}
:is(.blog-post,.blog-post-page):has(.read8) .blog-post-dot{background:#ff884a}
:is(.blog-post,.blog-post-page):has(.read8)>.blog-post-hero{position:relative;align-self:stretch;grid-area:2/4/3/5;margin:clamp(146px,11vw,183px) 0 70px;isolation:isolate;overflow:hidden;border-radius:18px;width:100%;max-width:none;height:auto;min-height:340px;background:#131315}
:is(.blog-post,.blog-post-page):has(.read8) .blog-post-hero img{object-fit:cover;animation:read-pan 24s ease-in-out infinite alternate}
:is(.blog-post,.blog-post-page):has(.read8) .blog-post-hero:after{content:'';position:absolute;inset:0;border-radius:inherit;box-shadow:inset 0 0 0 1px #ffffff26,inset 0 -50px 60px -45px #0008;pointer-events:none}
:is(.blog-post,.blog-post-page):has(.read8)>.blog-post-divider{display:none}
:is(.blog-post,.blog-post-page):has(.read8)>div:not([class]){grid-area:3/2/4/5;align-self:center}
:is(.blog-post,.blog-post-page):has(.read8)>.blog-post-body{grid-area:5/3/6/5;max-width:770px;width:100%;margin:0 auto;padding:0 0 65px;overflow-wrap:anywhere}
:is(.blog-post,.blog-post-page):has(.read8) .blog-post-body :is(p,li){font-size:clamp(17px,1.37vw,20px);line-height:1.77;color:#cbcad1;font-weight:410;letter-spacing:-.011em}
:is(.blog-post,.blog-post-page):has(.read8) .blog-post-body>p:first-of-type{font-size:clamp(21px,1.74vw,27px);color:#faf9f7;letter-spacing:-.033em;line-height:1.51;text-wrap:pretty}
:is(.blog-post,.blog-post-page):has(.read8) .blog-post-body h2{margin:clamp(56px,6vw,89px) 0 22px;line-height:1.1;color:#f9f9fa;font-weight:625;font-size:clamp(31px,3vw,43px);letter-spacing:-.052em;scroll-margin-top:117px;text-wrap:balance}
:is(.blog-post,.blog-post-page):has(.read8) .blog-post-body h2:before{content:attr(data-chapter);position:static;display:block;width:100%;height:auto;margin:0 0 18px;padding-top:20px;border-top:1px solid #ffffff20;background:none;color:#ff9158;font:600 12px var(--font-geist-sans),sans-serif;letter-spacing:.13em}
:is(.blog-post,.blog-post-page):has(.read8) .blog-post-body h3{line-height:1.22;letter-spacing:-.035em}
:is(.blog-post,.blog-post-page):has(.read8) .blog-post-body blockquote{margin:40px 0;padding:22px 0 22px 26px;border-left:2px solid var(--copper);font-size:1.35em;line-height:1.5;color:white}
:is(.blog-post,.blog-post-page):has(.read8) .blog-post-body a:not([class]){color:#ffab78;text-underline-offset:4px}
:is(.blog-post,.blog-post-page):has(.read8) .blog-post-body>div[style*="border-left"]{border:0!important;border-block:1px solid #ffffff22!important;background:linear-gradient(100deg,#ff772211,transparent)!important;border-radius:0!important}
:is(.blog-post,.blog-post-page):has(.read8) .blog-post-body img{max-width:100%;border-radius:12px}
:is(.blog-post,.blog-post-page):has(.read8) .blog-post-body table{display:block;overflow:auto;max-width:100%}
:is(.blog-post,.blog-post-page):has(.read8)>.blog-post-author,:is(.blog-post,.blog-post-page):has(.read8)>.post-byline{grid-column:3/5;max-width:770px;width:100%;margin:0 auto;padding:28px 0;border-top:1px solid #ffffff20}
:is(.blog-post,.blog-post-page):has(.read8)>.post-byline{display:flex;align-items:center;gap:16px}
.post-byline .post-byline-mark{font-weight:600;color:#ff9958;font-size:21px;letter-spacing:-.05em}
.post-byline .post-byline-role{font-size:14px;color:#aaa9b1}
:is(.blog-post,.blog-post-page):has(.read8) .blog-post-cta{grid-column:2/5;width:100%!important;max-width:100%!important;text-align:center;margin:40px auto;padding:clamp(45px,6vw,90px) 6%!important;border:0!important;border-radius:0!important;background:radial-gradient(ellipse at 50% 128%,#ff622341,transparent 68%)!important;border-block:1px solid #ffffff17!important}
:is(.blog-post,.blog-post-page):has(.read8) .blog-post-cta-box{padding:0;border:0;background:none}
:is(.blog-post,.blog-post-page):has(.read8) .blog-post-cta h3{font-size:clamp(29px,3.1vw,48px)!important;color:white;line-height:1.08;font-weight:620;letter-spacing:-.05em;text-wrap:balance;max-width:24ch;margin:0 auto 18px}
:is(.blog-post,.blog-post-page):has(.read8) .blog-post-cta p{font-size:17px;line-height:1.6;max-width:56ch;margin:0 auto 25px}
:is(.blog-post,.blog-post-page):has(.read8) .blog-post-cta a{display:inline-flex;align-items:center;justify-content:center;padding:15px 20px;border-radius:6px!important;color:#160d08!important;background:#ff793b;font-size:15px;font-weight:620;text-decoration:none}
:is(.blog-post,.blog-post-page)>.read8{grid-area:5/2/6/3;position:sticky;top:115px;align-self:start;max-height:calc(100svh - 144px);overflow:auto;scrollbar-width:thin;padding-right:20px}
.read8 button{font:inherit;background:none;border:0;color:#bdbdc3;text-align:left;cursor:pointer}
.read8 .contents8{pointer-events:none;display:flex;align-items:center;justify-content:space-between;width:100%;padding:0 0 17px;letter-spacing:.11em;text-transform:uppercase;font-size:11px;font-weight:600;color:#f4f3f4}
.contents8 b{color:var(--copper);font-weight:600;font-variant-numeric:tabular-nums}
.read8 .meter8{height:2px;background:#ffffff20;overflow:hidden}
.meter8 div{height:100%;background:linear-gradient(90deg,#ff6732,#ffbb83);transform-origin:left}
.list8{padding-top:14px}
.list8 a{display:grid;grid-template-columns:24px 1fr;text-decoration:none;gap:5px;color:#a2a1aa;font-size:14px;line-height:1.38;padding:10px 0;transition:color .35s,transform .35s;letter-spacing:-.014em}
.list8 a span{font-size:11px;padding-top:2px;font-variant-numeric:tabular-nums}
.list8 a:is(:hover,[aria-current]){color:white;transform:translateX(3px)}
.list8 a[aria-current] span{color:var(--copper)}
.read8 .top8{display:block;margin-top:14px;padding:12px 0;font-size:14px;color:#ff9c68}
:is(.blog-post,.blog-post-page)>.loom8{grid-area:4/1/5/-1;position:relative;height:clamp(68px,8vw,138px);margin:0 0 clamp(42px,5vw,80px);overflow:hidden}
.loom8 svg{width:100%;height:100%}
.loom8 g{transform-origin:center;animation:read-tide 7s ease-in-out infinite alternate}
.loom8 .thread8{animation:read-thread 6s linear infinite}
@keyframes read-thread{to{stroke-dashoffset:-110}}
@keyframes read-tide{to{transform:translateY(12%) scaleY(.55)}}
@keyframes read-pan{to{transform:scale(1.068)}}
@media(min-width:961px){:is(.blog-post,.blog-post-page):has(.read8)>.lc-footer{grid-row:12}}
@media(max-width:960px){
body :is(.blog-post,.blog-post-page):has(.read8){display:flex;flex-direction:column}
:is(.blog-post,.blog-post-page):has(.read8)>.lc-nav{order:-6;align-self:stretch}
:is(.blog-post,.blog-post-page):has(.read8)>.blog-post-header{order:-5;padding:clamp(35px,6vw,64px) 0 0;width:88%;max-width:720px;margin:auto}
:is(.blog-post,.blog-post-page):has(.read8) .blog-post-header h1{font-size:clamp(37px,7.6vw,56px)}
:is(.blog-post,.blog-post-page):has(.read8) .blog-post-back{margin-bottom:19px}
:is(.blog-post,.blog-post-page):has(.read8)>.blog-post-hero{order:-4;width:88%;max-width:720px;aspect-ratio:1.58;min-height:0;margin:30px auto 0;border-radius:12px}
:is(.blog-post,.blog-post-page)>.loom8{order:-3;margin:25px 0}
:is(.blog-post,.blog-post-page)>.read8{order:-2;top:65px;z-index:15;width:100%;max-height:65svh;padding:0 6%;background:#09090bf5;backdrop-filter:blur(15px);margin-bottom:32px}
.read8 .contents8{pointer-events:auto;padding:17px 0;cursor:pointer}
.contents8 b:after{content:' +';font-size:15px;margin-left:8px}
.contents8[aria-expanded=true] b:after{content:' −'}
.read8 .list8{display:grid;grid-template-rows:0fr;padding:0;transition:grid-template-rows .48s cubic-bezier(.22,.8,.2,1),visibility .48s;visibility:hidden}
.list8>div{overflow:hidden}
.read8 .list8.open8{grid-template-rows:1fr;visibility:visible}
.list8 a{font-size:15px;padding:12px 0}
:is(.blog-post,.blog-post-page):has(.read8)>:is(.blog-post-body,.post-byline,.blog-post-author){width:88%;max-width:700px;margin-inline:auto}
:is(.blog-post,.blog-post-page):has(.read8) .blog-post-body h2{scroll-margin-top:140px}
:is(.blog-post,.blog-post-page):has(.read8) .blog-post-body p{margin-bottom:1.35em}
}
@media(prefers-reduced-motion:reduce){:is(.blog-post,.blog-post-page):has(.read8) *{animation:none!important;transition:none!important}}
:is(.blog-post,.blog-post-page):has(.read8)>.blog-post-author{grid-row:6}
:is(.blog-post,.blog-post-page):has(.read8)>.blog-post-cta{grid-row:7}
:is(.blog-post,.blog-post-page):has(.read8)>.post-byline{grid-row:8}
:is(.blog-post,.blog-post-page):has(.read8)>.lc-footer{grid-row:12}
@media(min-width:961px){.read8 .contents8{display:none}.read8 .desk8{pointer-events:auto;display:flex}}
@media(max-width:960px){.read8 .desk8{display:none}:is(.blog-post,.blog-post-page):has(.read8)>.lc-nav{width:100%}}
@media(min-width:769px) and (max-width:960px){:is(.blog-post,.blog-post-page):has(.read8)>.blog-post-header{padding-top:130px}}
@media(min-width:961px){
:is(.blog-post,.blog-post-page):has(.read8) .blog-post-header h1{font-size:clamp(43px,4.05vw,62px)!important;line-height:1.045!important}
:is(.blog-post,.blog-post-page):has(.read8) .blog-post-header h1[data-long]{font-size:clamp(37px,3.35vw,52px)!important}
:is(.blog-post,.blog-post-page):has(.read8)>.blog-post-hero{max-height:570px;align-self:center}
}
@media(max-width:960px){
:is(.blog-post,.blog-post-page)>.read8{overflow:visible;max-height:none}
.read8 .list8{position:absolute;top:100%;left:0;width:100%;background:#101013;box-shadow:0 20px 35px #0008}
.read8 .list8>div{max-height:54svh;min-height:0;padding-inline:6%;overflow:auto;overscroll-behavior:contain}
.read8 .list8:not(.open8)>div{overflow:hidden}
}
`}</style>
      <div className="loom8" aria-hidden="true">
        <svg viewBox="0 0 1400 140" preserveAspectRatio="none">
          {Array.from({ length: 32 }, (_, i) => (
            <g key={i} fill="none" style={{ animationDelay: -i * 0.18 + 's' }}>
              <path
                id={'line8-' + i}
                pathLength="100"
                d={
                  'M-10 ' +
                  (15 + i * 3.5) +
                  ' C 235 ' +
                  (225 - i * 6) +
                  ' 370 ' +
                  (i * 6 - 75) +
                  ' 660 69 S 1100 ' +
                  (192 - i * 8) +
                  ' 1410 ' +
                  (12 + i * 3.6)
                }
                stroke="#ff8644"
                opacity={0.14 + i * 0.006}
                strokeWidth=".8"
              />
              {i % 5 === 0 && (
                <use
                  href={'#line8-' + i}
                  stroke="#ffbf87"
                  className="thread8"
                  strokeDasharray="3 107"
                  style={{ animationDelay: -i * 0.45 + 's' }}
                />
              )}
            </g>
          ))}
        </svg>
      </div>
      <aside
        className="read8"
        aria-label="Article guide"
        onKeyDown={(e) => {
          if (e.key === 'Escape') toggle(false)
        }}
      >
        <div className="contents8 desk8">
          In this article <b>{pct}%</b>
        </div>
        <button
          aria-expanded={open}
          aria-controls="chapters8"
          className="contents8"
          onClick={() => toggle(!open)}
        >
          In this article <b>{pct}%</b>
        </button>
        <div className="meter8">
          <div style={{ transform: 'scaleX(' + pct / 100 + ')' }} />
        </div>
        <div className={'list8' + (open ? ' open8' : '')} id="chapters8">
          <div>
            {sections.map((s, i) => (
              <a
                key={s.id}
                href={'#' + s.id}
                aria-current={s.id === active ? 'location' : undefined}
                onClick={(e) => {
                  if (!e.metaKey && !e.ctrlKey && !e.shiftKey) {
                    e.preventDefault()
                    go(s.id)
                  }
                }}
              >
                <span>{String(i + 1).padStart(2, '0')}</span>
                {s.text.replace(/^(one|two|three|four|five|six|seven|eight|nine|ten):\s+/i, '')}
              </a>
            ))}
            <button className="top8" onClick={() => go('')}>
              Back to top ↑
            </button>
            <Link
              href="/blog"
              style={{ display: 'block', paddingBottom: '18px' }}
            >
              ← All Insights
            </Link>
          </div>
        </div>
      </aside>
    </>
  )
}
