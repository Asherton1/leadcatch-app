import Link from 'next/link'
import Image from 'next/image'
import type { Post } from './posts'

const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']

/** "2026-09-14" -> "Sep 14, 2026". Built from the string rather than Date,
 *  so it cannot shift by a day depending on the reader's zone. */
export function shortDate(published: string) {
  const [y, m, d] = published.split('-')
  const mi = Number(m) - 1
  if (!MONTHS[mi] || !d) return published
  return `${MONTHS[mi]} ${Number(d)}, ${y}`
}

/**
 * The archive rows, shared by /blog and every topic hub.
 *
 * Pulled out of BlogIndex when the hubs were added, so the list is written
 * once. The hubs are server rendered and the index filters on the client,
 * and before this they would have been two copies of the same markup
 * drifting apart.
 */
export default function BlogRows({ posts }: { posts: Post[] }) {
  return (
    <ul className="blog-list">
      {posts.map((p) => (
        <li key={p.slug}>
          <Link href={`/blog/${p.slug}`} className="blog-row">
            <span className="blog-row-thumb">
              <Image src={p.image} alt="" fill sizes="132px" style={{ objectFit: 'cover' }} />
            </span>
            <span className="blog-row-body">
              <span className="blog-row-meta">
                <span className="blog-row-cat">{p.category}</span>
                {/* The full date does not fit beside the category and the
                    read time at phone width; it clipped to "7 min r...".
                    Both are rendered and CSS picks. */}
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
  )
}
