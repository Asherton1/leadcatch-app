'use client'

import Link from 'next/link'
import { useMemo, useState } from 'react'
import BlogRows from './BlogRows'
import { GROUPS, GROUP_SLUG, type Group, type Post } from './posts'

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

      {/* The chips filter here, which is right for somebody browsing. They
          are also the only way to reach a subject, and client state has no
          address, so a search engine never saw "everything on paid media".
          These link to the hubs that do. */}
      <p className="blog-hubs">
        <span className="blog-hubs-label">Or read a subject end to end</span>
        {GROUPS.filter(g => counts[g]).map((g) => (
          <Link key={g} href={`/blog/topic/${GROUP_SLUG[g as Group]}`} className="blog-hub-link">
            {g}
          </Link>
        ))}
      </p>

      <BlogRows posts={shown} />

      {shown.length === 0 && (
        <p className="blog-empty">Nothing filed under {group} yet.</p>
      )}
    </section>
  )
}
