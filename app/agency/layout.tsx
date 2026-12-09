import type { Metadata } from 'next'

/* /agency is the signed-in agency portal, not a marketing page: it is a
 * client component that talks to Supabase and renders AdminNav. It has
 * never had metadata of its own, so it inherited the root layout's and
 * wore the homepage title, "ReCapture: Catch the Inquiries That Never
 * Get Submitted". Same fault the demo sites had.
 *
 * It is also out of the sitemap, and tests/contracts.test.mjs lists it
 * as private so the every-public-page-is-in-the-sitemap check does not
 * ask for it back.
 */
export const metadata: Metadata = {
  title: 'Agency portal | ReCapture',
  robots: { index: false, follow: false, nocache: true },
}

export default function AgencyLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>
}
