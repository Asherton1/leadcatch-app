import BlogNav from '../components/BlogNav'
import Footer from '../components/Footer'
import ProductStory from '../components/ProductStory'
import '../blog/blog.css'
import '../landing.css'

export const metadata = {
  title: 'Why ReCapture vs Podium, GoHighLevel & CartStack',
  description:
    'How ReCapture compares to Podium, GoHighLevel, and CartStack for form abandonment recovery. Built for multi-location businesses where a recovered lead is worth $1,500 to $10,000.',
  keywords:
    'ReCapture vs Podium, ReCapture vs GoHighLevel, form abandonment recovery, multi-location lead recovery, enterprise form tracking',
  alternates: { canonical: '/why-us' },
  openGraph: {
    title: 'Why ReCapture vs Podium, GoHighLevel & CartStack',
    description:
      'How ReCapture compares for form abandonment recovery. Built for multi-location businesses where a recovered lead is worth $1,500 to $10,000.',
    url: 'https://www.userecapture.com/why-us',
    siteName: 'ReCapture',
    type: 'website',
    images: [
      {
        url: 'https://www.userecapture.com/api/og?title=Why%20ReCapture%20vs%20The%20Rest&eyebrow=Why%20ReCapture',
        width: 1200,
        height: 630,
        alt: 'ReCapture',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Why ReCapture vs Podium, GoHighLevel & CartStack',
    description:
      'Built for multi-location businesses where a recovered lead is worth $1,500-$10,000.',
    images: [
      'https://www.userecapture.com/api/og?title=Why%20ReCapture%20vs%20The%20Rest&eyebrow=Why%20ReCapture',
    ],
  },
}

const sections = [
  {
    category: 'Capture',
    rows: [
      {
        label: 'Partial form capture',
        values: [true, 'Surveys only', true, 'Cart fields only'],
      },
      { label: 'Exit-intent capture', values: [true, false, false, true] },
      { label: 'Mid-field data capture', values: [true, false, false, false] },
      {
        label: 'Lead scoring (hot/warm/cold)',
        values: [true, false, false, false],
      },
    ],
  },
  {
    category: 'Recovery & Alerts',
    rows: [
      { label: 'Auto-recovery emails', values: [true, false, true, true] },
      {
        label: 'Instant SMS lead alerts (to staff)',
        values: [true, false, false, false],
      },
      {
        label: 'AI voice callback (60 seconds, beta)',
        values: [true, false, false, false],
      },
    ],
  },
  {
    category: 'Intelligence',
    rows: [
      { label: 'Live visitor tracking', values: [true, false, false, false] },
      {
        label: 'Field-level drop-off analysis',
        values: [true, false, false, false],
      },
      {
        label: 'Inquiry timing breakdown',
        values: [true, false, false, false],
      },
      {
        label: 'Recovery funnel reporting',
        values: [true, false, false, false],
      },
      {
        label: 'Configurable comparison windows',
        values: [true, false, false, false],
      },
      {
        label: 'CSV export with filters applied',
        values: [true, false, false, false],
      },
    ],
  },
  {
    category: 'Built for Service Business',
    rows: [
      {
        label: 'Multi-location dashboard',
        values: [true, false, false, false],
      },
      {
        label: 'HIPAA-ready + BAA',
        values: ['All plans', '$297/mo add-on', false, false],
      },
      { label: 'Weekly client reports', values: [true, false, false, false] },
    ],
  },
  {
    category: 'Pricing & Setup',
    rows: [
      {
        label: 'Transparent pricing',
        values: ['$397-$1,997+/mo', 'Quote only', '$297-497/mo', '$39-169/mo'],
      },
      {
        label: 'Free trial',
        values: ['7 days', 'None listed', '14 days', '14 days'],
      },
    ],
  },
]

export default function WhyUsPage() {
  return (
    <div>
      <BlogNav />
      <ProductStory groups={sections} />
      <Footer />
    </div>
  )
}
