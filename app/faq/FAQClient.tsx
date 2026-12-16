'use client'

import { useState, useEffect, useRef, useMemo } from 'react'
import Link from 'next/link'
import BlogNav from '../components/BlogNav'
import Footer from '../components/Footer'
import '../blog/blog.css'
import '../landing.css'

import { faqCategories } from './faqs'

/**
 * The FAQ as a help centre, not a scroll.
 *
 * It used to stack all nine categories into one seven-screen page with
 * a rail that chased your scroll position. You had to travel past
 * sixty answers you did not want to reach the one you did, and the
 * rail existed only to make that survivable.
 *
 * Now the categories are a list and the panel beside them shows one
 * category at a time. Nothing scrolls past you, the rail has a job
 * (choosing, not tracking), and the page is about a screen and a half
 * instead of seven. Search cuts across all of them and takes over the
 * panel while you are typing.
 *
 * Every category stays in the DOM and inactive ones are hidden in CSS
 * rather than unmounted, so all 67 answers are still in the HTML for
 * crawlers. The FAQPage JSON-LD in page.tsx carries the full set too.
 */

function Highlight({ text, term }: { text: string; term: string }) {
  if (!term) return <>{text}</>
  const esc = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const parts = text.split(new RegExp(`(${esc})`, 'gi'))
  return (
    <>
      {parts.map((p, i) =>
        p.toLowerCase() === term.toLowerCase() ? (
          <mark key={i} className="fq-mark">
            {p}
          </mark>
        ) : (
          <span key={i}>{p}</span>
        ),
      )}
    </>
  )
}

const TOTAL = faqCategories.reduce((n, c) => n + c.faqs.length, 0)

function Conversation() {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!ref.current || !('IntersectionObserver' in window)) return
    const observer = new IntersectionObserver(([entry]) => {
      ref.current?.classList.toggle('playing', entry.isIntersecting)
    })
    observer.observe(ref.current)
    return () => observer.disconnect()
  }, [])

  return (
    <div id="conversation" className="fq-signal" aria-hidden="true" ref={ref}>
      {['left','right'].map(side => (
        <svg key={side} className={'fq-wire '+side} viewBox="0 0 600 140" preserveAspectRatio="none" fill="none">
          {[-2,-1,0,1,2].map(i => {
            const path = 'M0 '+(70+i*13)+' C170 '+(70+i*50)+' 195 '+(70-i*34)+' 345 '+(70-i*9)+' S497 '+(70+i*19)+' 600 '+(70+i*4)
            return <g key={i} strokeLinecap="round">
              <path d={path} stroke="#ff874c" strokeOpacity={0.5-Math.abs(i)*.13} />
              <path className="fq-pulse" d={path} pathLength="100" stroke="#ffb378" strokeWidth="2"
                strokeDasharray="4 108" style={{animationDelay:(i*.93-(side==='left'?3:4.4))+'s'}}/>
            </g>
          })}
        </svg>
      ))}
      <svg className="fq-core" viewBox="0 0 140 140">
        <defs>
          <linearGradient id="fq-rim" x2=".4" y2="1">
            <stop stopColor="#fff3da"/><stop offset=".32" stopColor="#ffac67"/>
            <stop offset=".7" stopColor="#e75c1e"/><stop offset="1" stopColor="#ffba79"/>
          </linearGradient>
          <linearGradient id="fq-glass" x2=".28" y2="1">
            <stop stopColor="#a14b22"/><stop offset=".42" stopColor="#401c11"/><stop offset="1" stopColor="#1d100c"/>
          </linearGradient>
        </defs>
        <circle cx="70" cy="70" r="63" fill="none" stroke="#ff9858" strokeOpacity=".42" strokeDasharray="1 5.6" strokeWidth="4"/>
        <circle cx="70" cy="70" r="54" fill="none" stroke="#ff985843"/>
        <path className="fq-shell" fill="url(#fq-glass)" stroke="url(#fq-rim)" strokeWidth="2.4" strokeLinejoin="round"
          d="M70 28 C94 28 112 46 112 70 C112 93 94 112 70 112 L60 111 L51 108 L44 103 C34 95 28 84 28 70 C28 46 46 28 70 28 Z"/>
        <g className="fq-query" fill="#ffddae">
          <path d="M56 59 C57 41 86 42 84 60 C83 70 70 69 70 80" stroke="url(#fq-rim)" strokeWidth="8" strokeLinecap="round" fill="none"/>
          <circle cx="70" cy="94" r="4.5"/>
        </g>
        <g className="fq-reply" fill="#ffe2be">
          {[54,70,86].map((x,i)=><circle key={x} cx={x} cy="67" r="4.6" style={{animationDelay:i*.15+'s'}}/>)}
        </g>
      </svg>
    </div>
  )
}

export default function FAQClient() {
  const [cat, setCat] = useState(0)
  const [openKey, setOpenKey] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const searchRef = useRef<HTMLInputElement | null>(null)
  const panelRef = useRef<HTMLDivElement | null>(null)
  const catsRef = useRef<HTMLElement | null>(null)
  const [pill, setPill] = useState<{
    x: number
    y: number
    w: number
    h: number
  } | null>(null)

  const q = query.trim().toLowerCase()
  const searching = q.length > 0

  const matches = useMemo(() => {
    if (!q) return []
    return faqCategories.flatMap((c) =>
      c.faqs
        .filter(
          (f) => f.q.toLowerCase().includes(q) || f.a.toLowerCase().includes(q),
        )
        .map((f) => ({ ...f, cat: c.name })),
    )
  }, [q])

  // Per-category hit counts, so the list tells you where the answer is
  // instead of making you check each one.
  const hits = useMemo(() => {
    if (!q) return null
    return faqCategories.map(
      (c) =>
        c.faqs.filter(
          (f) => f.q.toLowerCase().includes(q) || f.a.toLowerCase().includes(q),
        ).length,
    )
  }, [q])

  /* The indicator behind the chosen category slides to it, the same
   * way the pricing picker's does. The items are not a uniform size
   * here (some names wrap, and the list turns into a sideways strip on
   * a phone), so this measures the real button instead of assuming a
   * step. scrollLeft puts it in the strip's own coordinates, since the
   * indicator scrolls with the content. */
  useEffect(() => {
    const nav = catsRef.current
    if (!nav) return

    let raf = 0
    const measure = () => {
      raf = 0
      const btn = nav.querySelectorAll<HTMLElement>('.fq-cat-btn')[cat]
      if (!btn) return
      const n = nav.getBoundingClientRect()
      const b = btn.getBoundingClientRect()
      setPill({
        x: Math.round(b.left - n.left + nav.scrollLeft),
        y: Math.round(b.top - n.top + nav.scrollTop),
        w: Math.round(b.width),
        h: Math.round(b.height),
      })
    }
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(measure)
    }

    measure()
    addEventListener('resize', schedule)
    const ro = new ResizeObserver(schedule)
    ro.observe(nav)
    // The names rewrap when the font lands, which moves every row.
    const settle = [120, 600].map((ms) => setTimeout(schedule, ms))

    return () => {
      cancelAnimationFrame(raf)
      settle.forEach(clearTimeout)
      ro.disconnect()
      removeEventListener('resize', schedule)
    }
  }, [cat, searching])

  // "/" focuses the search, Esc clears it.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (document.activeElement as HTMLElement | null)?.tagName
      if (e.key === '/' && tag !== 'INPUT' && tag !== 'TEXTAREA') {
        e.preventDefault()
        searchRef.current?.focus()
      } else if (e.key === 'Escape' && tag === 'INPUT') {
        setQuery('')
        searchRef.current?.blur()
      }
    }
    addEventListener('keydown', onKey)
    return () => removeEventListener('keydown', onKey)
  }, [])

  const pick = (i: number) => {
    setCat(i)
    setOpenKey(null)
    if (matchMedia('(max-width: 860px)').matches) {
      // The list is a sideways strip here, so a chip you tapped at the
      // edge should come into the middle rather than stay half cut off.
      const chip = catsRef.current?.querySelectorAll('button')[i] as
        HTMLElement | undefined
      chip?.scrollIntoView({
        behavior: 'smooth',
        block: 'nearest',
        inline: 'center',
      })
      // And the answers are below the strip, so go to them.
      const el = panelRef.current
      if (el)
        scrollTo({
          top: el.getBoundingClientRect().top + scrollY - 80,
          behavior: 'smooth',
        })
    }
  }

  const row = (
    faq: { q: string; a: string },
    key: string,
    isOpen: boolean,
    onToggle: (() => void) | null,
    label?: string,
  ) => (
    <div className={'fq-row' + (isOpen ? ' is-open' : '')} key={key}>
      {onToggle ? (
        <button className="fq-q" onClick={onToggle} aria-expanded={isOpen}>
          <span className="fq-q-text">
            {label ? <Highlight text={faq.q} term={query} /> : faq.q}
          </span>
          {label && <span className="fq-row-cat">{label}</span>}
          <span className="fq-mark-icon" aria-hidden="true" />
        </button>
      ) : (
        <div className="fq-q fq-q-static">
          <span className="fq-q-text">
            <Highlight text={faq.q} term={query} />
          </span>
          {label && <span className="fq-row-cat">{label}</span>}
        </div>
      )}
      <div className="fq-a-wrap" aria-hidden={!isOpen}>
        <div className="fq-a-inner">
          <p>{!label ? faq.a : <Highlight text={faq.a} term={query} />}</p>
        </div>
      </div>
    </div>
  )

  return (
    <>
      <BlogNav />
      <main className="r5">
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

.q5-orbit{width:83%;aspect-ratio:1;display:grid;place-items:center;position:relative;animation:r5-drift 4s ease-in-out infinite alternate}
.q5-orbit i{position:absolute;width:96%;height:53%;border-radius:50%;border:1px solid #ff8d4f66;box-shadow:0 0 22px #ff670815;animation:q5-spin 6s ease-in-out infinite alternate}
@keyframes q5-spin{to{transform:rotate(52deg) scaleY(.63);border-color:#ffb47e99}}
.q5-orbit strong{font-size:42cqw;line-height:1;position:relative;color:#ff9453;text-shadow:0 1px #fdce96,1px 3px #98350d,2px 5px #ff955e,5px 10px #792709,5px 12px 42px #ff661767;transform:rotate(9deg)}
.fq-search{position:relative;margin:30px 0 0;display:flex;align-items:center;gap:14px;padding:0 18px;border-radius:9px;border:1px solid #ffffff37;background:#171719;text-align:left}
.fq-search:focus-within{border-color:#ff9655;box-shadow:0 4px 24px #ff661014}
.fq-search input{border:none;background:transparent;width:100%;min-width:0;height:61px;font-size:17px;outline:0!important}
.fq-search-icon{color:var(--heat);display:flex}.fq-search-hint,.fq-search-clear{background:none;border:1px solid #ffffff24;padding:3px 10px;color:#ccc;border-radius:5px}
.fq-layout{display:grid;grid-template-columns:29% 1fr;gap:6%;align-items:start}
.fq-cats{position:sticky;top:110px;display:grid;gap:4px;isolation:isolate}
.fq-cat-pill{position:absolute;left:0;top:0;background:linear-gradient(105deg,#4b291a,#241711);box-shadow:inset 2px 0 #ff8143;transition:transform .52s cubic-bezier(.22,.88,.27,1),height .5s,width .5s,opacity .3s;opacity:0;z-index:-1}
.fq-cat-pill.is-ready{opacity:1}
.fq-cat-btn,.fq-q,.fq-panel-head{display:flex;justify-content:space-between;align-items:center;gap:10px;background:none;border:none;text-align:left}
.fq-cat-btn{padding:14px 15px;min-height:48px;font-weight:520!important}.fq-cat-count{color:#aaa9b1;font-size:13px}
.fq-cat-btn.is-on,.fq-row.is-open .fq-q,.fq-cta-link{color:#ffac79!important}
.fq-cat-btn.is-empty{opacity:.57}
.fq-pane:not(.is-on){display:none}
.fq-pane.is-on,.fq-list,.fq-empty{animation:r5-rise .54s ease-out both}
.fq-panel{min-width:0}
.fq-panel-title{font-size:clamp(28px,3vw,42px);line-height:1.1;color:#fff;letter-spacing:-.05em;font-weight:610}
.fq-panel-head{padding-bottom:26px;flex-wrap:wrap}
.fq-panel-count,.fq-row-cat{color:#a6a5ad;font-size:13px}
.fq-row{border-top:1px solid var(--line5)}
.fq-q{padding:24px 0;width:100%;font-size:clamp(17px,1.6vw,22px)!important;font-weight:540!important;line-height:1.32;letter-spacing:-.03em;transition:color .35s}
.fq-mark-icon:after{content:'+';color:var(--heat);font-size:24px;font-weight:400}
.fq-mark-icon{transition:transform .42s}.is-open .fq-mark-icon{transform:rotate(45deg)}
.fq-a-wrap{display:grid;grid-template-rows:0fr;transition:grid-template-rows .48s cubic-bezier(.22,.83,.3,1),opacity .38s;opacity:0}
.is-open .fq-a-wrap{grid-template-rows:1fr;opacity:1}
.fq-a-inner{overflow:hidden}.fq-a-inner p{padding:0 5% 25px 0;font-size:16px}
.fq-mark{background:#f76f1b39;color:#ffb47c}
.fq-cta-link{display:inline-block;margin:20px}
@media(max-width:860px){.fq-layout{grid-template-columns:minmax(0,1fr);gap:30px}.fq-cats{position:relative;top:0;display:flex;overflow-x:auto;scrollbar-width:thin;scrollbar-color:#693d27 transparent}.fq-cat-btn{white-space:nowrap;font-size:14px!important}.fq-row-cat{display:none}.fq-search input{height:53px}.fq-panel-count{font-size:12px}.fq-q{padding:18px 0}}

.r5 #answers{padding-bottom:0}
.r5 .r5-final{padding-top:0}
.fq-signal{scroll-margin-top:24vh;pointer-events:none;display:flex;align-items:center;justify-content:center;height:clamp(142px,17vw,269px);background:radial-gradient(ellipse closest-side,#ff631518,transparent 85%)}
.fq-core{width:clamp(92px,10vw,140px);flex:none;filter:drop-shadow(0 0 12px #ff651452)}
.fq-wire{flex:1;min-width:0;height:66%;mask-image:linear-gradient(90deg,transparent,#000 73%)}
.fq-wire.right{order:1;transform:scaleX(-1)}
.fq-pulse,.fq-reply{opacity:0}
.fq-query,.fq-reply,.fq-reply circle{transform-box:fill-box;transform-origin:center}
@media(prefers-reduced-motion:no-preference){
  .fq-pulse{animation:fq-send 4.6s linear infinite}
  .fq-query{animation:fq-ask 7s ease-in-out infinite}
  .fq-reply{animation:fq-answer 7s ease-in-out infinite}
  .fq-reply circle{animation:fq-type 1.15s ease-in-out infinite}
  .fq-shell{animation:fq-chat 7s ease-in-out infinite}
  .fq-signal:not(.playing) *{animation-play-state:paused}
}
@keyframes fq-send{0%{stroke-dashoffset:5;opacity:0}20%,92%{opacity:1}100%{stroke-dashoffset:-102;opacity:0}}
@keyframes fq-ask{0%,34%,96%,100%{opacity:1;transform:scale(1)}43%,88%{opacity:0;transform:scale(.45)}}
@keyframes fq-answer{0%,40%,93%,100%{opacity:0;transform:scale(.4)}49%,84%{opacity:1;transform:scale(1)}}
@keyframes fq-type{0%,60%,100%{transform:translateY(0)}30%{transform:translateY(-5px)}}
@keyframes fq-chat{0%,34%,96%,100%{d:path("M70 28 C94 28 112 46 112 70 C112 93 94 112 70 112 L60 111 L51 108 L44 103 C34 95 28 84 28 70 C28 46 46 28 70 28 Z")}49%,84%{d:path("M70 33 C101 33 114 40 114 66 C114 90 103 99 73 99 L64 99 L43 112 L46 96 C32 93 26 83 26 66 C26 40 39 33 70 33 Z")}}
`}</style>
        <section className="r5-wrap r5-hero">
          <div>
            <p className="r5-k">Frequently asked questions</p>
            <h1>
              What do you <span>want to know?</span>
            </h1>
            <p>
              Search by question, feature or keyword. Or pick a topic to see how
              ReCapture works with your forms.
            </p>
            <div className="fq-search">
              <span className="fq-search-icon" aria-hidden="true">
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <circle cx="11" cy="11" r="8" />
                  <line x1="21" y1="21" x2="16.65" y2="16.65" />
                </svg>
              </span>
              <input
                ref={searchRef}
                type="text"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value)
                  setOpenKey(null)
                }}
                placeholder={`Search ${TOTAL} questions`}
                aria-label="Search the FAQ"
              />
              {query ? (
                <button
                  className="fq-search-clear"
                  onClick={() => setQuery('')}
                  aria-label="Clear search"
                >
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <line x1="18" y1="6" x2="6" y2="18" />
                    <line x1="6" y1="6" x2="18" y2="18" />
                  </svg>
                </button>
              ) : (
                <span className="fq-search-hint" aria-hidden="true">
                  /
                </span>
              )}
            </div>
          </div>
          <div className="r5-art" aria-hidden="true">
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
            <div className="q5-orbit">
              {Array.from({ length: 14 }, (_, i) => (
                <i
                  key={i}
                  style={{
                    rotate: i * 12 + 'deg',
                    animationDelay: -i * 0.23 + 's',
                  }}
                />
              ))}
              <strong>?</strong>
            </div>
          </div>
        </section>
        <section className="r5-part" id="answers">
          <div className="r5-wrap fq-layout">
            <nav className="fq-cats" aria-label="FAQ categories" ref={catsRef}>
              {/* sits behind the buttons and slides between them */}
              <span
                className={
                  'fq-cat-pill' + (pill && !searching ? ' is-ready' : '')
                }
                aria-hidden="true"
                style={
                  pill
                    ? {
                        transform: `translate3d(${pill.x}px, ${pill.y}px, 0)`,
                        width: pill.w,
                        height: pill.h,
                      }
                    : undefined
                }
              />
              {faqCategories.map((c, i) => {
                const n = hits ? hits[i] : c.faqs.length
                return (
                  <button
                    key={c.name}
                    className={
                      'fq-cat-btn' +
                      (!searching && cat === i ? ' is-on' : '') +
                      (searching && n === 0 ? ' is-empty' : '')
                    }
                    onClick={() => {
                      setQuery('')
                      pick(i)
                    }}
                    aria-current={!searching && cat === i}
                  >
                    <span className="fq-cat-name">{c.name}</span>
                    <span className="fq-cat-count">{n}</span>
                  </button>
                )
              })}
            </nav>

            <div className="fq-panel" ref={panelRef}>
              {searching ? (
                <>
                  <p className="fq-panel-head">
                    <span className="fq-panel-title">
                      {matches.length === 0
                        ? `Nothing matches “${query}”`
                        : `${matches.length} answer${matches.length === 1 ? '' : 's'} for “${query}”`}
                    </span>
                  </p>

                  {matches.length === 0 ? (
                    <div className="fq-empty">
                      <p>
                        That one is not written down yet. It is probably quicker
                        over a call than over email.
                      </p>
                      <a
                        href="https://cal.com/userecapture"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="fq-cta-link"
                      >
                        Book a 15-minute demo{' '}
                        <span aria-hidden="true">&rarr;</span>
                      </a>
                    </div>
                  ) : (
                    <div className="fq-list">
                      {matches.map((f, i) =>
                        row(
                          f,
                          'm' + i,
                          openKey === 'm' + i,
                          () =>
                            setOpenKey(openKey === 'm' + i ? null : 'm' + i),
                          f.cat,
                        ),
                      )}
                    </div>
                  )}
                </>
              ) : (
                faqCategories.map((c, ci) => (
                  <div
                    className={'fq-pane' + (cat === ci ? ' is-on' : '')}
                    key={c.name}
                    /* kept in the DOM, hidden in CSS, so the answers stay
                     crawlable even when the pane is not the active one */
                    aria-hidden={cat !== ci}
                  >
                    <p className="fq-panel-head">
                      <span className="fq-panel-title">{c.name}</span>
                      <span className="fq-panel-count">
                        {c.faqs.length} question{c.faqs.length === 1 ? '' : 's'}
                      </span>
                    </p>
                    <div className="fq-list">
                      {c.faqs.map((faq, fi) => {
                        const key = `${ci}-${fi}`
                        return row(faq, key, openKey === key, () =>
                          setOpenKey(openKey === key ? null : key),
                        )
                      })}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </section>

        <Conversation />
        <section className="r5-final">
          <div className="fq-wrap">
            <h2 className="fq-cta-h">Still have questions?</h2>
            <p className="fq-cta-sub">
              Fifteen minutes on a call and we will walk through your specific
              setup.
            </p>
            <div className="fq-cta-row">
              <a
                href="https://cal.com/userecapture"
                target="_blank"
                rel="noopener noreferrer"
                className="r5-btn"
              >
                Book a demo
              </a>
              <Link href="/signup" className="fq-cta-link">
                Start your 7-day free trial{' '}
                <span aria-hidden="true">&rarr;</span>
              </Link>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  )
}
