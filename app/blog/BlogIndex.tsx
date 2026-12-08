'use client'

import Link from 'next/link'
import Image from 'next/image'
import { useMemo, useState } from 'react'
import { GROUPS, type Post } from './posts'

const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']

/** "2026-09-14" -> "Sep 14, 2026". Built from the string rather than
 *  Date, so it cannot shift by a day depending on the reader's zone. */
function shortDate(published: string) {
  const [y, m, d] = published.split('-')
  const mi = Number(m) - 1
  if (!MONTHS[mi] || !d) return published
  return `${MONTHS[mi]} ${Number(d)}, ${y}`
}

/**
 * The archive: a filter and a list.
 *
 * Deliberately a list and not a third row of cards. Nineteen posts in
 * identical photo cards gives every article the same weight, so nothing
 * reads as worth opening first and the page runs to four thousand
 * pixels. Rows are scannable, and the lead story above is left as the
 * one thing with size.
 */
export default function BlogIndex({ posts }: { posts: Post[] }) {
  const [group, setGroup] = useState<string>('All')

  const counts = useMemo(() => {
    const c: Record<string, number> = { All: posts.length }
    for (const p of posts) c[p.group] = (c[p.group] ?? 0) + 1
    return c
  }, [posts])

  const shown = group === 'All' ? posts : posts.filter((p) => p.group === group)
  const tabs = ['All', ...GROUPS.filter((g) => counts[g])]

  return (
    <section className="blog-archive" aria-labelledby="archive-heading">
      <div className="blog-archive-top">
        <h2 id="archive-heading" className="blog-archive-head">
          Everything else
        </h2>

        <div className="blog-filter" role="group" aria-label="Filter by subject">
          {tabs.map((t) => (
            <button
              key={t}
              type="button"
              className={'blog-chip' + (group === t ? ' is-on' : '')}
              aria-pressed={group === t}
              onClick={() => setGroup(t)}
            >
              {t}
              <span className="blog-chip-n">{counts[t]}</span>
            </button>
          ))}
        </div>
      </div>

      <ul className="blog-list">
        {shown.map((p) => (
          <li key={p.slug}>
            <Link href={`/blog/${p.slug}`} className="blog-row">
              <span className="blog-row-thumb">
                <Image src={p.image} alt="" fill sizes="132px" style={{ objectFit: 'cover' }} />
              </span>
              <span className="blog-row-body">
                <span className="blog-row-meta">
                  <span className="blog-row-cat">{p.category}</span>
                  {/* The full date does not fit beside the category and
                      the read time at phone width; it clipped to
                      "7 min r...". Both are rendered and CSS picks. */}
                  <span className="blog-row-when is-long">
                    {p.date} &nbsp;&middot;&nbsp; {p.read}
                  </span>
                  <span className="blog-row-when is-short">
                    {shortDate(p.published)} &nbsp;&middot;&nbsp; {p.read}
                  </span>
                </span>
                <span className="blog-row-title">{p.title}</span>
                <span className="blog-row-excerpt">{p.excerpt}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>

      {/* The filter can empty the list, and a list that just vanishes
          reads as a broken page rather than an answer. */}
      {shown.length === 0 && (
        <p className="blog-empty">Nothing filed under {group} yet.</p>
      )}
    </section>
  )
}
