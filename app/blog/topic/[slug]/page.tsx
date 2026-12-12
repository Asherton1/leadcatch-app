import Link from 'next/link'
import { notFound } from 'next/navigation'
import BlogNav from '../../../components/BlogNav'
import Footer from '../../../components/Footer'
import ScrollReveal from '../../../components/ScrollReveal'
import BlogRows from '../../BlogRows'
import { GROUPS, GROUP_SLUG, GROUP_META, postsInGroup, type Group } from '../../posts'
import '../../blog.css'
import '../../../landing.css'
import '../topic.css'

/**
 * A page for everything written about one subject.
 *
 * The archive filtered by group in client state, so there was no address
 * for "everything on paid media": nothing for a search engine to rank,
 * and nothing for /paid-media to link to. These are static, in the
 * sitemap, and linked both ways.
 */

const BASE = 'https://www.userecapture.com'

function groupFor(slug: string): Group | null {
  return (GROUPS as readonly Group[]).find(g => GROUP_SLUG[g] === slug) ?? null
}

export function generateStaticParams() {
  return (GROUPS as readonly Group[]).map(g => ({ slug: GROUP_SLUG[g] }))
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const g = groupFor(slug)
  if (!g) return {}
  const m = GROUP_META[g]
  const title = `${m.title} | ReCapture`
  return {
    title,
    description: m.description,
    alternates: { canonical: `/blog/topic/${slug}` },
    openGraph: {
      title,
      description: m.description,
      url: `${BASE}/blog/topic/${slug}`,
      siteName: 'ReCapture',
      type: 'website',
    },
  }
}

export default async function TopicPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const g = groupFor(slug)
  if (!g) notFound()

  const m = GROUP_META[g]
  const posts = postsInGroup(g)
  const others = (GROUPS as readonly Group[]).filter(x => x !== g && postsInGroup(x).length > 0)

  return (
    <div className="landing">
      <BlogNav />
      <ScrollReveal />

      <header className="topic-head">
        <div className="topic-wrap">
          <p className="topic-eyebrow">
            <Link href="/blog" className="topic-back">Insights</Link>
            <span aria-hidden="true">/</span>
            <span>{m.title}</span>
          </p>
          <h1 className="topic-h1">{m.title}</h1>
          <p className="topic-blurb">{m.blurb}</p>
          <p className="topic-count">
            {posts.length} {posts.length === 1 ? 'piece' : 'pieces'}
          </p>
        </div>
      </header>

      <section className="topic-body">
        <div className="topic-wrap">
          <BlogRows posts={posts} />

          {g === 'Paid media' && (
            <aside className="topic-aside">
              <p className="topic-aside-label">The work behind the writing</p>
              <p className="topic-aside-text">
                All of this comes out of running accounts. If you want somebody to
                look at yours, that is what the consulting side does.
              </p>
              <Link href="/paid-media" className="topic-aside-link">
                How we run an account <span aria-hidden="true">&rarr;</span>
              </Link>
            </aside>
          )}

          <nav className="topic-more" aria-label="Other subjects">
            <p className="topic-more-label">Also written about</p>
            <ul className="topic-more-list">
              {others.map(x => (
                <li key={x}>
                  <Link href={`/blog/topic/${GROUP_SLUG[x]}`}>
                    {GROUP_META[x].title}
                    <span className="topic-more-n">{postsInGroup(x).length}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </section>

      <Footer />
    </div>
  )
}
