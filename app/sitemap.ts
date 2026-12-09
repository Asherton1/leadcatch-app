import type { MetadataRoute } from 'next'
import { POSTS } from './blog/posts'

/**
 * The sitemap, generated.
 *
 * It used to be a hand-maintained public/sitemap.xml and it had drifted
 * badly: nine of nineteen blog posts were missing, one was listed twice,
 * and three public pages were absent entirely, including /paid-media.
 * Posts now come from the same file the blog renders from, so a new post
 * cannot be missing from here. Static pages are still a list, but it is a
 * list in code next to the routes rather than in a file nobody opens.
 */

const BASE = 'https://www.userecapture.com'

type Entry = { path: string; priority: number; changeFrequency: MetadataRoute.Sitemap[number]['changeFrequency']; lastModified: string }

const PAGES: Entry[] = [
  { path: '/', priority: 1.0, changeFrequency: 'weekly', lastModified: '2026-05-27' },

  // Top funnel
  { path: '/pricing', priority: 0.9, changeFrequency: 'monthly', lastModified: '2026-05-13' },
  { path: '/how-it-works', priority: 0.9, changeFrequency: 'monthly', lastModified: '2026-05-13' },
  { path: '/integrations', priority: 0.9, changeFrequency: 'monthly', lastModified: '2026-05-13' },

  { path: '/demo', priority: 0.8, changeFrequency: 'monthly', lastModified: '2026-05-13' },
  { path: '/calculator', priority: 0.8, changeFrequency: 'monthly', lastModified: '2026-05-13' },
  { path: '/faq', priority: 0.8, changeFrequency: 'monthly', lastModified: '2026-05-13' },
  { path: '/form-audit', priority: 0.8, changeFrequency: 'monthly', lastModified: '2026-05-13' },
  { path: '/start-trial', priority: 0.8, changeFrequency: 'monthly', lastModified: '2026-05-27' },
  { path: '/trust', priority: 0.8, changeFrequency: 'monthly', lastModified: '2026-05-27' },

  // Verticals
  { path: '/for-med-spas', priority: 0.8, changeFrequency: 'monthly', lastModified: '2026-05-27' },
  { path: '/for-dental', priority: 0.8, changeFrequency: 'monthly', lastModified: '2026-05-27' },
  { path: '/for-plastic-surgery', priority: 0.8, changeFrequency: 'monthly', lastModified: '2026-05-27' },
  { path: '/for-luxury-real-estate', priority: 0.8, changeFrequency: 'monthly', lastModified: '2026-05-27' },
  { path: '/for-property-management', priority: 0.8, changeFrequency: 'monthly', lastModified: '2026-05-27' },
  { path: '/for-luxury-auto', priority: 0.8, changeFrequency: 'monthly', lastModified: '2026-05-27' },
  // Was never in the hand-written sitemap at all.
  { path: '/for-legal', priority: 0.8, changeFrequency: 'monthly', lastModified: '2026-12-09' },

  // Integrations
  { path: '/for-gohighlevel', priority: 0.8, changeFrequency: 'monthly', lastModified: '2026-05-27' },
  { path: '/for-hubspot', priority: 0.8, changeFrequency: 'monthly', lastModified: '2026-05-27' },
  { path: '/for-followupboss', priority: 0.8, changeFrequency: 'monthly', lastModified: '2026-05-27' },
  { path: '/for-appfolio', priority: 0.8, changeFrequency: 'monthly', lastModified: '2026-05-27' },
  { path: '/for-boulevard', priority: 0.8, changeFrequency: 'monthly', lastModified: '2026-05-27' },

  // Company
  { path: '/blog', priority: 0.7, changeFrequency: 'weekly', lastModified: '2026-12-09' },
  { path: '/about', priority: 0.7, changeFrequency: 'monthly', lastModified: '2026-05-27' },
  { path: '/why-us', priority: 0.7, changeFrequency: 'monthly', lastModified: '2026-05-27' },
  { path: '/contact', priority: 0.7, changeFrequency: 'monthly', lastModified: '2026-05-27' },
  { path: '/enterprise', priority: 0.7, changeFrequency: 'monthly', lastModified: '2026-05-13' },
  { path: '/baa', priority: 0.7, changeFrequency: 'monthly', lastModified: '2026-05-27' },
  { path: '/legal/client-privacy-template', priority: 0.7, changeFrequency: 'monthly', lastModified: '2026-05-27' },
  // Both missing before. /paid-media is the consulting side of the business.
  { path: '/paid-media', priority: 0.7, changeFrequency: 'monthly', lastModified: '2026-12-09' },
  { path: '/agency', priority: 0.6, changeFrequency: 'monthly', lastModified: '2026-12-09' },

  { path: '/partners', priority: 0.6, changeFrequency: 'monthly', lastModified: '2026-05-27' },
  { path: '/docs/api', priority: 0.6, changeFrequency: 'monthly', lastModified: '2026-05-27' },
  { path: '/privacy', priority: 0.6, changeFrequency: 'monthly', lastModified: '2026-08-14' },
  { path: '/terms', priority: 0.5, changeFrequency: 'monthly', lastModified: '2026-08-14' },
  { path: '/login', priority: 0.5, changeFrequency: 'monthly', lastModified: '2026-05-13' },
]

export default function sitemap(): MetadataRoute.Sitemap {
  const pages = PAGES.map((p) => ({
    url: p.path === '/' ? BASE : BASE + p.path,
    lastModified: p.lastModified,
    changeFrequency: p.changeFrequency,
    priority: p.priority,
  }))

  const posts = POSTS.map((p) => ({
    url: `${BASE}/blog/${p.slug}`,
    lastModified: p.published,
    changeFrequency: 'monthly' as const,
    priority: 0.6,
  }))

  return [...pages, ...posts]
}
