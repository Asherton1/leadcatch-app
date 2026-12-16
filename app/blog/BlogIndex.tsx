'use client'

import Link from 'next/link'
import { useMemo, useState } from 'react'
import Image from 'next/image'
import { GROUPS, GROUP_SLUG, type Group, type Post } from './posts'

export default function BlogIndex({ posts }: { posts: Post[] }) {
  const [group, setGroup] = useState<string>('All')

  const counts = useMemo(() => {
    const c: Record<string, number> = { All: posts.length }
    for (const p of posts) c[p.group] = (c[p.group] ?? 0) + 1
    return c
  }, [posts])

  const [term, search] = useState('')
  const q = term.trim().toLowerCase()
  const tabs = ['All', ...GROUPS.filter((g) => counts[g])]
  const shown = posts.filter(
    (post) =>
      (group === 'All' || group === post.group) &&
      [post.title, post.category, post.excerpt, post.group]
        .join(' ')
        .toLowerCase()
        .includes(q),
  )
  return (
    <section aria-labelledby="archive-heading" className="r5 b5-index r5-wrap">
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
.b5-image{position:relative;aspect-ratio:1.26;overflow:hidden;border-radius:18px;background:#171719;box-shadow:0 20px 45px #0005}
.b5-image img,.b5-thumb img{object-fit:cover;transition:transform 1.1s cubic-bezier(.22,.84,.29,1)}
.b5-cover:hover img,.b5-story:hover img{transform:scale(1.055)}
.b5-cover small,.b5-story small{font-size:13px;color:#bab9bf;display:block;margin-top:20px}
.b5-cover b{margin-top:28px;color:var(--heat);display:inline-block;font-weight:540}
.b5-index{border-top:1px solid #ffffff24;padding:53px 0 10px}
.b5-tools{display:flex;align-items:center;justify-content:space-between;gap:20px;margin-bottom:30px}
.b5-tools h2{font-size:clamp(34px,3.5vw,48px)}
.b5-tools input{background:#121215;border:1px solid #ffffff26;height:48px;width:min(350px,100%);padding:0 16px;font-size:16px;color:white;border-radius:6px}
.b5-filter{display:flex;gap:4px;flex-wrap:wrap;position:relative;padding-bottom:15px}
.b5-filter button{font-size:15px;min-height:46px;border:0;background:none;padding:0 15px;font-weight:510}
.b5-filter button[aria-pressed=true]{color:#ffb17e}
.b5-filter button span{color:#b5b1b0;font-size:12px;margin-left:9px}
.b5-grid{display:grid;grid-template-columns:1fr 1fr;column-gap:5%}
.b5-story{display:grid;grid-template-columns:32% 1fr;align-items:center;gap:5%;border-top:1px solid #ffffff20;padding:29px 0;animation:r5-rise .6s cubic-bezier(.22,.87,.32,1) both}
.b5-thumb{aspect-ratio:1.22;position:relative;overflow:hidden;border-radius:9px;background:#201b19}
.b5-story h3{font-size:clamp(21px,1.87vw,28px);letter-spacing:-.04em;line-height:1.13;transition:color .3s}
.b5-story small{margin-top:13px}
.b5-story .r5-k{font-size:10px;margin-bottom:10px}
.b5-hubs{display:flex;flex-wrap:wrap;gap:16px 28px;border-top:1px solid var(--line5);padding:32px 0}
.b5-hubs a{color:#ff9a5d;font-size:15px}
@media(max-width:980px){.b5-grid{grid-template-columns:1fr}.b5-story{grid-template-columns:minmax(106px,25%) 1fr}.b5-thumb{aspect-ratio:1.5}}
@media(max-width:800px){.b5-title,.b5-tools{display:grid;gap:22px}.b5-title .r5-trace{left:47%;top:-10%;width:70%;height:70%}.b5-cover{grid-template-columns:1fr;gap:27px;padding:26px 0 48px}.b5-image{aspect-ratio:1.5}.b5-tools input{width:100%}.b5-filter{display:grid;grid-template-columns:1fr 1fr;gap:3px}.b5-filter button{text-align:left;padding:0 8px;font-size:13px;display:flex;justify-content:space-between;align-items:center;line-height:1.2}.b5-index{padding-top:36px}.b5-story{grid-template-columns:27% 1fr;padding:22px 0}.b5-thumb{aspect-ratio:.88}.b5-story h3{font-size:19px}.b5-story small{font-size:12px}.b5-story .r5-k{font-size:9px;letter-spacing:.08em}}
`}</style>
      <div className="b5-tools">
        <h2 id="archive-heading">The archive.</h2>
        <input
          aria-label="Search the archive"
          placeholder="Search the archive"
          type="search"
          value={term}
          onChange={(e) => search(e.target.value)}
        />
      </div>
      <div className="b5-filter" role="group" aria-label="Filter by subject">
        {tabs.map((t) => (
          <button
            aria-pressed={group === t}
            key={t}
            onClick={() => setGroup(t)}
          >
            {t}
            <span>{counts[t]}</span>
          </button>
        ))}
      </div>
      <div className="b5-grid" key={group}>
        {shown.map((p, i) => (
          <Link
            key={p.slug}
            href={'/blog/' + p.slug}
            className="b5-story"
            style={{ animationDelay: Math.min(i, 5) * 0.055 + 's' }}
          >
            <div className="b5-thumb">
              <Image
                src={p.image}
                alt={p.alt}
                fill
                sizes="(max-width:800px) 27vw,180px"
              />
            </div>
            <div>
              <p className="r5-k">{p.category}</p>
              <h3>{p.title}</h3>
              <small>
                {p.date} · {p.read}
              </small>
            </div>
          </Link>
        ))}
      </div>
      {!shown.length && (
        <div style={{ marginBlock: '36px' }}>
          <p>No articles match that combination.</p>
          <button
            className="r5-btn"
            style={{ marginTop: 15 }}
            onClick={() => {
              search('')
              setGroup('All')
            }}
          >
            Clear search and filters
          </button>
        </div>
      )}
      <nav className="b5-hubs" aria-label="Topic collections">
        {GROUPS.filter((g) => counts[g]).map((g) => (
          <Link key={g} href={'/blog/topic/' + GROUP_SLUG[g as Group]}>
            {g} ↗
          </Link>
        ))}
      </nav>
    </section>
  )
}
