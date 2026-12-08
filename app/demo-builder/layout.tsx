import type { Metadata } from 'next'

/* This page is a sample site used to demonstrate ReCapture on a
 * pretend business, not a page about ReCapture. Left indexable it
 * inherited the homepage's title, so Google could list a furniture
 * showroom under "ReCapture: Catch the Inquiries That Never Get
 * Submitted", and anyone who found it would land on a company that
 * does not exist.
 *
 * The page is a client component and cannot export metadata itself,
 * which is how it ended up with the root layout's instead.
 */
export const metadata: Metadata = {
  title: 'ReCapture demo environment',
  robots: { index: false, follow: false, nocache: true },
}

export default function DemoLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>
}
