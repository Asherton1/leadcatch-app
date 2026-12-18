'use client'
import { useAutoplay } from '../components/useSectionPlayback'

import { useState, useEffect, useRef } from 'react'
import BlogNav from '../components/BlogNav'
import Footer from '../components/Footer'
import Link from 'next/link'
import '../blog/blog.css'
import '../landing.css'

const integrations = [
  {
    category: 'Alerts & Notifications',
    items: [
      {
        name: 'Slack',
        desc: 'Instant lead alerts in your team channels with one-click actions',
        status: 'live',
        icon: 'slack',
      },
      {
        name: 'SMS Alerts',
        desc: 'Text alerts the moment a high-value lead abandons',
        status: 'live',
        icon: 'sms',
      },
      {
        name: 'Email (Resend)',
        desc: 'Automated branded recovery emails on your behalf',
        status: 'live',
        icon: 'email',
      },
      {
        name: 'AI Voice Callback', status: 'beta',
        desc: 'AI calls abandoned leads back within 60 seconds on your behalf. Built and tested, not yet run on live traffic.',
        icon: 'callrail',
      },
      {
        name: 'Microsoft Teams',
        desc: 'Instant lead alerts in your Teams channels',
        status: 'live',
        icon: 'teams',
      },
      {
        name: 'WhatsApp Business',
        desc: 'Recovery messages for international luxury buyers',
        status: 'coming',
        icon: 'whatsapp',
      },
      {
        name: 'Telegram',
        desc: 'Direct alerts for international and high-net-worth client base',
        status: 'coming',
        icon: 'telegram',
      },
    ],
  },
  {
    category: 'CRM & Sales',
    items: [
      {
        name: 'Any CRM via Webhook',
        desc: 'Push leads to any CRM in real time using Zapier, Make, or your own endpoint',
        status: 'live',
        icon: 'webhook',
      },
      {
        name: 'HubSpot',
        desc: 'Push abandoned leads into your HubSpot pipeline',
        status: 'webhook',
        icon: 'hubspot',
      },
      {
        name: 'Salesforce',
        desc: 'Push leads to Salesforce with custom field mapping',
        status: 'webhook',
        icon: 'salesforce',
      },
      {
        name: 'GoHighLevel',
        desc: 'Push abandoned leads directly into GHL workflows',
        status: 'live',
        icon: 'ghl',
      },
      {
        name: 'Follow Up Boss',
        desc: 'Auto-create Follow Up Boss contacts for real estate teams',
        status: 'webhook',
        icon: 'fub',
      },
      {
        name: 'Pipedrive',
        desc: 'Push abandoned leads into your Pipedrive sales pipeline',
        status: 'webhook',
        icon: 'pipedrive',
      },
      {
        name: 'Zoho CRM',
        desc: 'Push leads into Zoho CRM for international sales teams',
        status: 'webhook',
        icon: 'zoho',
      },
    ],
  },
  {
    category: 'Scheduling & Booking',
    items: [
      {
        name: 'Calendly',
        desc: 'Recovery emails link straight to your Calendly booking page',
        status: 'live',
        icon: 'calendly',
      },
      {
        name: 'Cal.com',
        desc: 'Recovery emails link straight to your Cal.com booking page',
        status: 'live',
        icon: 'cal',
      },
    ],
  },
  {
    category: 'Ad Platforms',
    items: [
      {
        name: 'Google Ads',
        desc: 'Feed recovered leads back as offline conversions for smarter bidding',
        status: 'live',
        icon: 'google',
      },
      {
        name: 'Meta Ads',
        desc: 'Conversions API integration for optimized ad spend',
        status: 'live',
        icon: 'meta',
      },
      {
        name: 'CallRail',
        desc: 'Track calls from recovered leads back to campaigns',
        status: 'coming',
        icon: 'callrail',
      },
    ],
  },
  {
    category: 'Practice Management',
    items: [
      {
        name: 'Boulevard',
        desc: 'Push abandoned leads into your Boulevard client database for med spa, plastic surgery, and dermatology practices',
        status: 'webhook',
        icon: 'boulevard',
      },
      {
        name: 'Open Dental',
        desc: 'Push recovered patients into your dental PMS',
        status: 'coming',
        icon: 'dental',
      },
      {
        name: 'Dentrix',
        desc: 'Enterprise dental practice management integration',
        status: 'coming',
        icon: 'dentrix',
      },
      {
        name: 'AppFolio',
        desc: 'Push abandoned leasing inquiries into your AppFolio prospect pipeline for multifamily property managers',
        status: 'webhook',
        icon: 'appfolio',
      },
      {
        name: 'Nextech',
        desc: 'Plastic surgery and LASIK practice management',
        status: 'coming',
        icon: 'nextech',
      },
      {
        name: 'Mindbody',
        desc: 'The standard for med spa, fitness, and wellness booking',
        status: 'coming',
        icon: 'mindbody',
      },
      {
        name: 'Vagaro',
        desc: 'Salon, spa, and beauty booking platform integration',
        status: 'coming',
        icon: 'vagaro',
      },
      {
        name: 'Phreesia',
        desc: 'Patient intake and engagement for healthcare practices',
        status: 'coming',
        icon: 'phreesia',
      },
    ],
  },
  {
    category: 'Automation',
    items: [
      {
        name: 'Zapier',
        desc: 'Connect ReCapture to 6,000+ apps with no code',
        status: 'live',
        icon: 'zapier',
      },
      {
        name: 'Make (Integromat)',
        desc: 'Advanced workflow automation via webhooks: fires in real time',
        status: 'live',
        icon: 'make',
      },
      {
        name: 'Webhooks',
        desc: 'Send lead data to any endpoint in real time',
        status: 'live',
        icon: 'webhook',
      },
      {
        name: 'REST API',
        desc: 'Full API access for custom integrations',
        status: 'live',
        icon: 'api',
      },
      {
        name: 'AI Voice Callback', status: 'beta',
        desc: 'Trigger automated AI callbacks via API when leads abandon forms. Built and tested, not yet run on live traffic.',
        icon: 'callrail',
      },
    ],
  },
]

const routes = [
  ['Slack', 'Sales alert', 'A new inquiry reaches your team’s Slack channel.'],
  [
    'HubSpot',
    'CRM via webhook',
    'Send the contact into your sales pipeline through a webhook.',
  ],
  [
    'Calendly',
    'Booking link',
    'Give the visitor a direct path back to your calendar in the recovery email.',
  ],
  [
    'Google Ads',
    'Ad feedback',
    'Return a conversion signal to the campaign that brought the visitor in.',
  ],
]
const states: Record<string, string> = {
  live: 'Available',
  webhook: 'Via webhook',
  beta: 'Beta',
  coming: 'Planned',
}
function Network() {
  const panel = useRef<HTMLDivElement>(null)
  const playing = useAutoplay(panel)
  const [step, set] = useState(0),
    [rev, restart] = useState(0)
  useEffect(() => {
    if (!playing) return
    const interval = setInterval(
      () => set((k) => (k + 1) % routes.length),
      4100,
    )
    return () => clearInterval(interval)
  }, [rev, playing])
  return (
    <div ref={panel} className="network9">
      <div className="mesh9">
        <svg aria-hidden="true" viewBox="0 0 600 380">
          <defs>
            <radialGradient id="hot9">
              <stop stopColor="#ff6c20" stopOpacity=".44" />
              <stop offset="1" stopColor="#ff5500" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="metal9" x2=".8" y2="1">
              <stop stopColor="#ffddaf" />
              <stop offset=".38" stopColor="#ff7b35" />
              <stop offset=".8" stopColor="#db4208" />
              <stop offset="1" stopColor="#ffb15c" />
            </linearGradient>
          </defs>
          <ellipse cx="298" cy="190" rx="260" ry="186" fill="url(#hot9)" />
          {Array.from({ length: 58 }, (_, i) => (
            <circle
              key={i}
              cx={16 + ((i * 127) % 560)}
              cy={20 + ((i * 73) % 333)}
              fill="#ffbf87"
              r={i % 4 === 0 ? 1.5 : 0.8}
              opacity=".52"
            />
          ))}
          {routes.map((r, k) => (
            <g
              key={r[0]}
              transform={
                'translate(' +
                (k % 2 ? 600 : 0) +
                ' ' +
                (k >= 2 ? 380 : 0) +
                ') scale(' +
                (k % 2 ? -1 : 1) +
                ' ' +
                (k >= 2 ? -1 : 1) +
                ')'
              }
              style={{
                opacity: step === k ? 1 : 0.28,
                transition: 'opacity 1s',
              }}
            >
              {Array.from({ length: 12 }, (_, i) => (
                <g key={i}>
                  <path
                    id={'wire9-' + k + '-' + i}
                    d={
                      'M300 190 C ' +
                      (172 - i * 6) +
                      ' ' +
                      (84 + i * 16) +
                      ' ' +
                      (274 - i * 11) +
                      ' ' +
                      (10 + i * 8) +
                      ' 91 68'
                    }
                    pathLength="100"
                    stroke="#ff8840"
                    strokeOpacity=".64"
                    strokeWidth="1"
                    fill="none"
                  />
                  {i % 3 === 0 && (
                    <use
                      className="trav9"
                      href={'#wire9-' + k + '-' + i}
                      strokeDasharray="6 94"
                      style={{ animationDelay: -i * 0.28 + 's' }}
                      stroke="#fff4d6"
                      strokeWidth="2.4"
                      fill="none"
                    />
                  )}
                </g>
              ))}
            </g>
          ))}
          <g transform="translate(300 190)">
            {[0, 1, 2].map((i) => (
              <ellipse
                key={i}
                rx="94"
                ry="94"
                stroke="#ff9452"
                strokeWidth="1.2"
                fill="none"
                className="pulse9"
                style={{ animationDelay: -i * 1.25 + 's' }}
              />
            ))}
            <g className="core9">
              {[9, 6, 3, 0].map((y) => (
                <rect
                  key={y}
                  x="-57"
                  y={-57 + y}
                  width="114"
                  height="114"
                  rx="30"
                  stroke={y === 0 ? '#ffddb2' : '#ff9853'}
                  strokeWidth="1.6"
                  fill={y === 0 ? 'url(#metal9)' : '#892805'}
                />
              ))}
              <path
                d="M-26 0H26M0 -26V26"
                stroke="white"
                strokeLinecap="round"
                strokeWidth="11"
              />
            </g>
          </g>
        </svg>
        {routes.map((r, i) => (
          <button
            type="button"
            key={r[0]}
            aria-pressed={i === step}
            onClick={() => {
              set(i)
              restart((v) => v + 1)
            }}
          >
            {r[0]}
          </button>
        ))}
      </div>
      <div key={step} className="caption9">
        <b>{routes[step][1]}</b>
        <p>{routes[step][2]}</p>
      </div>
    </div>
  )
}
function Icon({ type }: { type: string }) {
  const s = {
    width: 20,
    height: 20,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: '#ffab72',
    strokeWidth: '1.5',
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
  }
  switch (type) {
    case 'slack':
      return (
        <svg {...s}>
          <path d="M14.5 10c-.83 0-1.5-.67-1.5-1.5v-5c0-.83.67-1.5 1.5-1.5s1.5.67 1.5 1.5v5c0 .83-.67 1.5-1.5 1.5z" />
          <path d="M20.5 10H19v-1.5c0-.83.67-1.5 1.5-1.5s1.5.67 1.5 1.5-.67 1.5-1.5 1.5z" />
          <path d="M9.5 14c.83 0 1.5.67 1.5 1.5v5c0 .83-.67 1.5-1.5 1.5S8 21.33 8 20.5v-5c0-.83.67-1.5 1.5-1.5z" />
          <path d="M3.5 14H5v1.5c0 .83-.67 1.5-1.5 1.5S2 16.33 2 15.5 2.67 14 3.5 14z" />
          <path d="M14 14.5c0-.83.67-1.5 1.5-1.5h5c.83 0 1.5.67 1.5 1.5s-.67 1.5-1.5 1.5h-5c-.83 0-1.5-.67-1.5-1.5z" />
          <path d="M14 20.5c0-.83.67-1.5 1.5-1.5s1.5.67 1.5 1.5-.67 1.5-1.5 1.5-1.5-.67-1.5-1.5z" />
          <path d="M10 9.5C10 10.33 9.33 11 8.5 11h-5C2.67 11 2 10.33 2 9.5S2.67 8 3.5 8h5c.83 0 1.5.67 1.5 1.5z" />
          <path d="M10 3.5C10 4.33 9.33 5 8.5 5S7 4.33 7 3.5 7.67 2 8.5 2s1.5.67 1.5 1.5z" />
        </svg>
      )
    case 'sms':
      return (
        <svg {...s}>
          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
          <path d="M8 10h.01" />
          <path d="M12 10h.01" />
          <path d="M16 10h.01" />
        </svg>
      )
    case 'email':
      return (
        <svg {...s}>
          <rect width="20" height="16" x="2" y="4" rx="2" />
          <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
        </svg>
      )
    case 'teams':
      return (
        <svg {...s}>
          <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
          <circle cx="9" cy="7" r="4" />
          <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
          <path d="M16 3.13a4 4 0 0 1 0 7.75" />
        </svg>
      )
    case 'whatsapp':
      return (
        <svg {...s}>
          <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z" />
        </svg>
      )
    case 'hubspot':
      return (
        <svg {...s}>
          <circle cx="12" cy="12" r="10" />
          <path d="M12 6v12" />
          <path d="M6 12h12" />
        </svg>
      )
    case 'salesforce':
      return (
        <svg {...s}>
          <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
        </svg>
      )
    case 'ghl':
      return (
        <svg {...s}>
          <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" />
        </svg>
      )
    case 'fub':
      return (
        <svg {...s}>
          <path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
          <polyline points="9 22 9 12 15 12 15 22" />
        </svg>
      )
    case 'calendly':
      return (
        <svg {...s}>
          <rect width="18" height="18" x="3" y="4" rx="2" ry="2" />
          <line x1="16" x2="16" y1="2" y2="6" />
          <line x1="8" x2="8" y1="2" y2="6" />
          <line x1="3" x2="21" y1="10" y2="10" />
          <path d="M10 14l2 2 4-4" />
        </svg>
      )
    case 'cal':
      return (
        <svg {...s}>
          <rect width="18" height="18" x="3" y="4" rx="2" ry="2" />
          <line x1="16" x2="16" y1="2" y2="6" />
          <line x1="8" x2="8" y1="2" y2="6" />
          <line x1="3" x2="21" y1="10" y2="10" />
        </svg>
      )
    case 'google':
      return (
        <svg {...s}>
          <path d="M3 3v18h18" />
          <path d="m19 9-5 5-4-4-3 3" />
        </svg>
      )
    case 'meta':
      return (
        <svg {...s}>
          <circle cx="18" cy="5" r="3" />
          <circle cx="6" cy="12" r="3" />
          <circle cx="18" cy="19" r="3" />
          <line x1="8.59" x2="15.42" y1="13.51" y2="17.49" />
          <line x1="15.41" x2="8.59" y1="6.51" y2="10.49" />
        </svg>
      )
    case 'callrail':
      return (
        <svg {...s}>
          <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z" />
          <path d="M14.05 2a9 9 0 0 1 8 7.94" />
          <path d="M14.05 6A5 5 0 0 1 18 10" />
        </svg>
      )
    case 'boulevard':
      return (
        <svg {...s}>
          <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
        </svg>
      )
    case 'dental':
      return (
        <svg {...s}>
          <path d="M12 22c-4.97 0-9-2.24-9-5v-1c0-.37.07-.73.2-1.08C4.3 12.55 7.82 11 12 11s7.7 1.55 8.8 3.92c.13.35.2.71.2 1.08v1c0 2.76-4.03 5-9 5z" />
          <path d="M12 11V2" />
          <path d="M8 6l4-4 4 4" />
        </svg>
      )
    case 'dentrix':
      return (
        <svg {...s}>
          <rect width="18" height="18" x="3" y="3" rx="2" />
          <path d="M9 9h6" />
          <path d="M12 6v6" />
          <path d="M9 15h6" />
        </svg>
      )
    case 'appfolio':
      return (
        <svg {...s}>
          <rect width="7" height="9" x="3" y="3" rx="1" />
          <rect width="7" height="5" x="14" y="3" rx="1" />
          <rect width="7" height="9" x="14" y="12" rx="1" />
          <rect width="7" height="5" x="3" y="16" rx="1" />
        </svg>
      )
    case 'nextech':
      return (
        <svg {...s}>
          <circle cx="12" cy="12" r="10" />
          <path d="M12 16v-4" />
          <path d="M12 8h.01" />
        </svg>
      )
    case 'zapier':
      return (
        <svg {...s}>
          <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" />
        </svg>
      )
    case 'make':
      return (
        <svg {...s}>
          <polyline points="16 3 21 3 21 8" />
          <line x1="4" x2="21" y1="20" y2="3" />
          <polyline points="21 16 21 21 16 21" />
          <line x1="15" x2="21" y1="15" y2="21" />
          <line x1="4" x2="9" y1="4" y2="9" />
        </svg>
      )
    case 'webhook':
      return (
        <svg {...s}>
          <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
          <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
        </svg>
      )
    case 'api':
      return (
        <svg {...s}>
          <polyline points="16 18 22 12 16 6" />
          <polyline points="8 6 2 12 8 18" />
          <line x1="14" x2="10" y1="4" y2="20" />
        </svg>
      )
    case 'mindbody':
      return (
        <svg {...s}>
          <circle cx="12" cy="12" r="10" />
          <circle cx="12" cy="12" r="4" />
          <line x1="12" y1="2" y2="6" x2="12" />
          <line x1="12" y1="18" y2="22" x2="12" />
        </svg>
      )
    case 'vagaro':
      return (
        <svg {...s}>
          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
          <circle cx="9" cy="10" r="1" />
          <circle cx="15" cy="10" r="1" />
        </svg>
      )
    case 'phreesia':
      return (
        <svg {...s}>
          <path d="M22 12h-4l-3 9L9 3l-3 9H2" />
        </svg>
      )
    case 'telegram':
      return (
        <svg {...s}>
          <path d="m22 2-7 20-4-9-9-4z" />
          <path d="M22 2 11 13" />
        </svg>
      )
    case 'pipedrive':
      return (
        <svg {...s}>
          <path d="M3 3v18l9-7 9 7V3z" />
        </svg>
      )
    case 'zoho':
      return (
        <svg {...s}>
          <circle cx="12" cy="12" r="10" />
          <path d="M8 8h8v8H8z" />
        </svg>
      )
    default:
      return (
        <svg {...s}>
          <circle cx="12" cy="12" r="10" />
        </svg>
      )
  }
}

const types10 = [
  'Alerts',
  'CRM & sales',
  'Booking',
  'Ad platforms',
  'Practice',
  'Automation',
]
const shapes10 = [
  'M22 65 Q21 62 26 57 Q30 53 30 40 Q30 24 45 21 Q46 12 54 16 Q57 17 57 21 Q72 25 72 41 Q72 54 77 58 Q85 68 75 69 H28 Q23 69 22 65Z M42 75 Q51 91 60 75 Z',
  'M16 32 L48 15 Q50 14 52 15 L84 32 Q88 34 84 36 L52 53 Q50 54 48 53 L16 36 Q12 34 16 32 Z M16 48 L21 45 L50 60 L79 45 L84 48 Q88 50 84 52 L50 70 L16 52 Q12 50 16 48 Z M16 64 L21 61 L50 76 L79 61 L84 64 Q88 66 84 68 L50 86 L16 68 Q12 66 16 64Z',
  'M20 36 V31 Q20 22 29 22 H32 V17 Q36 11 40 17 V22 H60 V17 Q64 11 68 17 V22 H71 Q80 22 80 31 V36 Z M20 42 H80 V72 Q80 81 70 81 H30 Q20 81 20 72Z M34 60 L46 72 L68 51 L62 46 L46 62 L39 55 Z',
  'M17 70 V52 Q17 47 22 47 H29 Q34 47 34 52 V75 H22 Q17 75 17 70Z M42 75 V36 Q42 31 47 31 H54 Q59 31 59 36 V75Z M67 75 V20 Q67 15 72 15 H79 Q84 15 84 20 V70 Q84 75 79 75Z',
  'M39 20 Q39 15 44 15 H56 Q61 15 61 20 V39 H80 Q85 39 85 44 V56 Q85 61 80 61 H61 V80 Q61 85 56 85 H44 Q39 85 39 80 V61 H20 Q15 61 15 56 V44 Q15 39 20 39 H39Z',
  'M57 13 Q62 8 61 17 L54 42 H78 Q83 42 79 47 L42 87 Q37 92 39 84 L46 58 H22 Q17 58 21 53Z',
]
function Sculpture10({ index: i }: { index: number }) {
  const id = 'copper10' + i
  return (
    <svg viewBox="0 0 124 112" aria-hidden="true">
      <defs>
        <linearGradient id={id} x1="12%" y1="0%" x2="68%" y2="100%">
          <stop stopColor="#fff2cc" />
          <stop offset=".26" stopColor="#ffac68" />
          <stop offset=".58" stopColor="#ff7336" />
          <stop offset="1" stopColor="#ce3708" />
        </linearGradient>
        <path id={id + 'shape'} fillRule="evenodd" d={shapes10[i]} />
      </defs>
      <g transform="translate(18 2) skewY(-4)">
        <g className="lift10" style={{ animationDelay: -i * 0.81 + 's' }}>
          {Array.from({ length: 8 }, (_, n) => (
            <use
              key={n}
              href={'#' + id + 'shape'}
              x={n - 8}
              y={8 - n}
              fill="#5e200d"
              stroke={n % 2 ? '#62240d' : '#ffa065'}
              strokeWidth=".7"
            />
          ))}
          <use
            href={'#' + id + 'shape'}
            fill={'url(#' + id + ')'}
            stroke="#ffd9ab"
            strokeWidth=".95"
          />
          <use
            href={'#' + id + 'shape'}
            className="shine10"
            stroke="#fff6dc"
            strokeWidth="1.7"
            strokeDasharray="18 320"
            fill="none"
          />
        </g>
      </g>
    </svg>
  )
}

const flows11 = [
  ['An alert reaches your team', 'Form exit', 'Lead alert', 'Follow-up'],
  ['A lead enters your pipeline', 'Form exit', 'CRM record', 'Follow-up'],
  [
    'A second chance to book',
    'Recovery email',
    'Booking link',
    'Time selected',
  ],
  [
    'A conversion finds its source',
    'Ad click',
    'Lead recovered',
    'Signal sent',
  ],
  ['An inquiry reaches your team', 'Form exit', 'Webhook', 'Client record'],
  ['A workflow starts automatically', 'Lead saved', 'Webhook', 'Next action'],
  ['One inquiry, three steps', 'Form exit', 'Lead saved', 'Team alerted'],
]
function Example11({ category }: { category: number }) {
  const [title, ...steps] = flows11[category] || flows11[6]
  return (
    <div className="example11">
      <div>
        <p className="r5-k">Example workflow</p>
        <h4>{title}</h4>
      </div>
      <ol>
        {steps.map((label, j) => (
          <li key={label}>
            <span style={{ animationDelay: j * 1.5 + 's' }}>
              <svg
                width="22"
                height="22"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path
                  d={
                    [
                      'M5 4h14v16H5z M8 8h8M8 12h5M8 16h3',
                      'M12 3v18M3 12h18',
                      'M4 12l5 5L20 6',
                    ][j]
                  }
                />
              </svg>
            </span>
            {label}
          </li>
        ))}
      </ol>
    </div>
  )
}
function Closing11() {
  return (
    <section className="closing11">
      <div aria-hidden="true" className="beam11">
        <svg viewBox="0 0 1200 180" preserveAspectRatio="none">
          <defs>
            <linearGradient id="thread11">
              <stop stopColor="#ff6920" stopOpacity="0" />
              <stop offset=".38" stopColor="#fe772e" />
              <stop offset=".5" stopColor="#ffe4b2" />
              <stop offset=".62" stopColor="#fe772e" />
              <stop offset="1" stopColor="#ff6920" stopOpacity="0" />
            </linearGradient>
          </defs>
          {Array.from({ length: 29 }, (_, i) => {
            const n = (i - 14) / 14
            return (
              <g
                key={i}
                style={{ animationDelay: -i * 0.13 + 's' }}
                fill="none"
              >
                <path
                  id={'thread11-' + i}
                  d={
                    'M0 ' +
                    (90 + 78 * n) +
                    ' C230 ' +
                    (90 - 180 * n) +
                    ' 330 ' +
                    (90 + 112 * n) +
                    ' 600 90 S980 ' +
                    (90 - 135 * n) +
                    ' 1200 ' +
                    (90 + 85 * n)
                  }
                  stroke="url(#thread11)"
                  strokeWidth=".8"
                  opacity=".42"
                  pathLength="100"
                />
                {i % 4 === 0 && (
                  <use
                    href={'#thread11-' + i}
                    stroke="#ffbf83"
                    strokeDasharray="4 96"
                    style={{ animationDelay: -i * 0.64 + 's' }}
                  />
                )}
              </g>
            )
          })}
        </svg>
        <i />
      </div>
      <h2>
        The form ends.
        <br />
        <span>
          The conversation
          <br className="break11" /> doesn’t have to.
        </span>
      </h2>
      <p>
        A visitor leaves midway through booking. A recovery email brings them
        back to pick a time on your calendar.
      </p>
    </section>
  )
}

export default function IntegrationsPage() {
  const [term, search] = useState(''),
    [filter, change] = useState('all'),
    [section, pick] = useState(0)
  const q = term.toLowerCase().trim()
  const shown = integrations
    .map((g) => ({
      ...g,
      items: g.items.filter(
        (t) =>
          (filter === 'all' || filter === t.status) &&
          [g.category, t.name, t.desc, states[t.status]]
            .join(' ')
            .toLowerCase()
            .includes(q),
      ),
    }))
    .filter((g) => g.items.length)
  const filtering = !!q || filter !== 'all'
  const pool =
    section < 0
      ? shown
      : shown.filter((g) => g.category === integrations[section].category)
  const results = pool
    .flatMap((g) => g.items)
    .filter((t, i, list) => list.findIndex((v) => v.name === t.name) === i)
  const total = new Set(shown.flatMap((g) => g.items.map((i) => i.name))).size
  return (
    <>
      <BlogNav />
      <main className="r5 connect9">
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
.connect9 .r5-hero{grid-template-columns:.96fr 1.04fr;gap:4%}
.connect9 h1{font-size:clamp(53px,5.45vw,80px)!important}
.connect9 h1 span{background:linear-gradient(103deg,#ff763e,#ffbc83);color:transparent;background-clip:text}
.network9{width:100%;min-width:0;container-type:inline-size}
.mesh9{position:relative;width:100%;aspect-ratio:600/380}
.mesh9 svg{display:block;width:100%;overflow:visible}
.mesh9 button{position:absolute;transform:translate(-50%,-50%);background:linear-gradient(140deg,#25252a,#111113);box-shadow:0 14px 24px #0008,inset 0 1px #ffffff14;border:1px solid #ffffff30;border-radius:2cqw;width:29%;height:17%;font-size:clamp(13px,3.35cqw,20px);font-weight:580;letter-spacing:-.035em;transition:color .6s,border-color .6s,box-shadow .6s}
.mesh9 button:nth-of-type(odd){left:16%}.mesh9 button:nth-of-type(even){left:84%}
.mesh9 button:nth-of-type(-n+2){top:18%}.mesh9 button:nth-of-type(n+3){top:82%}
.mesh9 button[aria-pressed=true],.mesh9 button:hover{border-color:#ff9d66;color:#ffb386;box-shadow:0 0 42px #ff620033,inset 0 0 30px #ff7b291e}
.pulse9{animation:halo9 3.75s ease-out infinite}
.trav9{animation:wire9 2.2s linear infinite}
.core9{animation:turn9 7s ease-in-out infinite alternate;filter:drop-shadow(0 0 20px #ff6714a1)}
@keyframes halo9{from{transform:scale(.62);opacity:.83}to{transform:scale(1.9);opacity:0}}
@keyframes wire9{to{stroke-dashoffset:-100}}
@keyframes turn9{from{transform:translateY(-7px) rotate(-9deg)}to{transform:translateY(6px) rotate(8deg)}}
.caption9{text-align:center;animation:r5-rise .8s both;padding-top:22px;min-height:146px}
.caption9 b{font-size:clamp(22px,2.2vw,30px);font-weight:600;letter-spacing:-.045em}
.connect9 .caption9 p{font-size:16px;margin:10px auto 0;max-width:39ch}
.title10,.controls10,.controls10 label,.summary10,.line10{display:flex;align-items:center;gap:14px}
.title10,.summary10,.line10{justify-content:space-between}
.title10{align-items:end;flex-wrap:wrap;gap:26px}
.controls10{gap:10px;max-width:100%;color:#aaaab1}
.controls10 label{position:relative;gap:10px;background:#131315;border:1px solid #ffffff27;border-radius:8px;height:50px;color-scheme:dark}
.controls10 label:first-child{padding:0 15px;flex:1;min-width:0}
.controls10 label:focus-within{border-color:#ff9554}
.connect9 .controls10 input,.connect9 .controls10 select{background:transparent;outline:none;border:0;min-width:0;height:100%;font-size:16px;color:#efefef}
.connect9 .controls10 input{width:clamp(200px,21vw,302px)}
.controls10 input::placeholder{color:#aaaab2}
.connect9 .controls10 select{appearance:none;cursor:pointer;padding:0 36px 0 14px;font-size:14px}
.controls10 option{background:#171719}
.controls10 label:last-child svg{pointer-events:none;position:absolute;right:12px;color:#ffa972}
.rack10{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));position:relative;margin:42px 0 0;background:linear-gradient(180deg,#ffffff07,transparent);border-block:1px solid #ffffff1f}
.rack10 i{position:absolute;left:0;top:0;width:16.66667%;height:100%;background:radial-gradient(ellipse at 50% 50%,#ff671d1f,transparent 72%),linear-gradient(0deg,#ff763314,transparent);box-shadow:inset 0 -2px #ff8443;transform:translateX(calc(var(--cx)*100%));transition:transform .58s cubic-bezier(.2,.85,.23,1),opacity .4s;pointer-events:none}
.connect9 .rack10 button{position:relative;background:none;border:0;display:grid;justify-items:center;padding:18px 0 24px;gap:6px;color:#d0d0d5;letter-spacing:-.03em;font-size:clamp(16px,1.45vw,21px);font-weight:560;transition:color .4s,opacity .4s}
.rack10 button+button:before{content:'';position:absolute;left:0;top:20%;height:60%;width:1px;background:linear-gradient(transparent,#ffffff21,transparent)}
.rack10 button small{color:#aaaab2;font-size:13px;font-weight:420;letter-spacing:0}
.rack10 svg{width:clamp(86px,8vw,112px);overflow:visible;filter:saturate(.68) brightness(.85);transition:filter .55s,transform .55s cubic-bezier(.19,1,.22,1)}
.rack10 button:is(:hover,[aria-pressed=true]):enabled svg{filter:drop-shadow(0 7px 15px #ff560047);transform:translateY(-3px) scale(1.09)}
.connect9 .rack10 button[aria-pressed=true]{color:#ffad7e}
.connect9 .rack10 button:disabled{opacity:.32;cursor:default}
.lift10{animation:drift10 5s ease-in-out infinite alternate;transform-origin:center;transform-box:fill-box}
.shine10{animation:shine10 6s linear infinite}
@keyframes drift10{from{transform:translateY(4px) rotate(-3deg)}to{transform:translateY(-3px) rotate(3deg)}}
@keyframes shine10{to{stroke-dashoffset:-338}}
.summary10{padding:42px 0 22px}
.connect9 .summary10 h3{font-size:clamp(22px,2.2vw,31px);letter-spacing:-.04em}
.summary10 small{font-size:14px;font-weight:450;color:#aaaab1;vertical-align:middle;letter-spacing:0;margin-left:6px}
.connect9 .summary10 button{background:none;border:0;color:#ffa370;white-space:nowrap;font-size:14px;padding:12px 0}
.tools10{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));column-gap:5%}
.tools10 article{border-top:1px solid #ffffff20;display:grid;grid-template-columns:44px 1fr;gap:16px;padding:24px 0;animation:r5-rise .54s cubic-bezier(.2,.8,.24,1) backwards}
.symbol10{display:grid;place-items:center;height:44px;background:linear-gradient(145deg,#28282b,#121214);box-shadow:inset 0 1px 0 #ffffff24,0 5px 12px #0004;border-radius:11px}
.line10{flex-wrap:wrap;gap:7px}
.connect9 .line10 h4{font-size:20px;letter-spacing:-.035em;font-weight:560;line-height:1.25}
.line10 small{display:flex;align-items:center;gap:7px;color:#ffb480;font-size:13px}
.line10 small:before{content:'';height:6px;width:6px;background:currentColor;border-radius:50%;box-shadow:0 0 9px currentColor}
.line10 small[data-status=live]{color:#92dabc}
.line10 small[data-status=coming]{color:#afafb9}
.connect9 .tools10 p{margin-top:7px;font-size:15px;color:#b6b6be;line-height:1.47}
.connect9 .hint10{font-size:13px;color:#a2a2aa;border-top:1px solid #ffffff1f;padding-top:20px;margin-top:15px}
.none10{padding-block:30px}
.connect9 .trial9{color:#ff995f;display:inline-block;padding:17px}
@media(max-width:900px){
.controls10{width:100%}.connect9 .controls10 input{width:100%}
.rack10{grid-template-columns:repeat(3,minmax(0,1fr));margin-top:24px}
.rack10 i{width:33.33333%;height:50%;transform:translate(calc(var(--mx)*100%),calc(var(--my)*100%))}
.rack10 button:nth-of-type(4):before{display:none}
.connect9 .rack10 button{padding:10px 0 14px;gap:3px;font-size:clamp(13px,3.65vw,17px)}
.rack10 button small{font-size:12px}.rack10 svg{width:clamp(56px,16vw,80px)}
.tools10{grid-template-columns:1fr}.summary10{padding:22px 0 12px}
}
@media(max-width:550px){
.connect9 .controls10 select{padding:0 24px 0 9px;font-size:13px}.controls10 label:last-child svg{right:6px}
.controls10 label:first-child{padding:0 9px;gap:6px}.controls10 label:first-child svg{flex:none;width:16px}
.controls10 input::placeholder{font-size:14px}
.tools10 article{grid-template-columns:35px 1fr;gap:12px;padding:18px 0}.symbol10{height:35px}
.connect9 .line10 h4{font-size:18px}.line10 small{font-size:12px}.connect9 .tools10 p{font-size:14px}
.connect9 .summary10 h3{font-size:20px;line-height:1.14}.connect9 .summary10 button{font-size:13px}
}
.rack10 button svg:first-child{width:clamp(62px,5.8vw,80px)}
.connect9 .rack10 button{padding-block:13px 18px}
.connect9 .rack10 button:is(:hover,[aria-pressed=true]):enabled svg{transform:translateY(-2px) scale(1.05)}
.summary10{height:104px;padding:24px 0 14px}
.shelf11{height:464px;overflow-y:auto;scrollbar-width:thin;scrollbar-color:#a05734 #181819;scrollbar-gutter:stable;display:flex;flex-direction:column;padding-right:10px}
.shelf11 .tools10{flex:none}.tools10:has(article:nth-child(5))+.example11{min-height:155px;gap:12px;padding:12px 0}.tools10:has(article:nth-child(5))+.example11 h4{font-size:22px}
.shelf11 article{padding-block:18px}
.example11,.shelf11 .none10{flex:1;display:flex;flex-direction:column;justify-content:center;text-align:center;background:radial-gradient(ellipse at 50% 120%,#fa62131a,transparent 75%),linear-gradient(transparent,#ffffff03);border-top:1px solid #ffffff1f;animation:r5-rise .65s both}
.example11{gap:clamp(18px,2vw,32px);padding:20px 0;min-height:202px}
.connect9 .example11 .r5-k{font-size:10px;margin-bottom:10px}
.connect9 .example11 h4{font-size:clamp(21px,2.15vw,32px);letter-spacing:-.045em;font-weight:570}
.example11 ol{padding:0;margin:0 auto;display:grid;grid-template-columns:repeat(3,1fr);list-style:none;width:min(670px,100%)}
.example11 li{position:relative;display:flex;align-items:center;flex-direction:column;gap:13px;letter-spacing:-.015em;font-size:15px;color:#d5d4d8}
.example11 li+li:before{content:'';position:absolute;right:calc(50% + 25px);width:calc(100% - 50px);top:24px;height:1px;background:linear-gradient(90deg,#61351f 33%,#ffb57c 47%,#ff8f5c 50%,#61351f 58%) 100% 0/300% 100%;animation:route11 4.5s linear infinite}
.example11 li:last-child:before{animation-delay:1.5s}
.example11 li span{width:48px;height:48px;border-radius:13px;display:grid;place-items:center;background:linear-gradient(145deg,#34241e,#151314);color:#ff9e62;box-shadow:inset 0 0 0 1px #ffffff25;animation:light11 4.5s ease-in-out infinite}
@keyframes route11{0%{background-position:100% 0}33%,100%{background-position:0 0}}
@keyframes light11{0%,38%,100%{box-shadow:inset 0 0 0 1px #ffffff25}12%{box-shadow:inset 0 0 0 1px #ffa868,0 0 32px #ff661952;color:#ffdbbd;transform:translateY(-3px)}}
.closing11{position:relative;text-align:center;padding:0 0 clamp(78px,9vw,145px);border-bottom:1px solid #ffffff10}
.beam11{width:100%;height:clamp(122px,14vw,208px);position:relative;display:grid;place-items:center;margin:0 auto 20px}
.beam11 svg{width:100%;height:100%;position:absolute;overflow:visible}
.beam11 g{transform-origin:50% 50%;animation:roll11 5.8s ease-in-out infinite alternate}
.beam11 use{animation:travel11 4.6s linear infinite}
.beam11 i{width:53px;aspect-ratio:1;display:grid;place-items:center;background:#080809;box-shadow:0 0 22px 16px #080809;z-index:1;position:relative}
.beam11 i:before,.beam11 i:after{content:'';width:74%;height:7px;border-radius:2px;background:linear-gradient(110deg,#ffb16b,#ff6026);box-shadow:0 0 20px #ff702394;position:absolute}
.beam11 i:after{transform:rotate(90deg)}
@keyframes roll11{from{transform:scaleY(.45)}to{transform:scaleY(1.16)}}
@keyframes travel11{to{stroke-dashoffset:-100}}
.connect9 .closing11 h2{font-size:clamp(36px,5vw,76px);line-height:1.055;width:94%;margin:auto}
.connect9 .closing11 h2 span{background:linear-gradient(110deg,#ff7035,#ffc595,#ff7631);background-clip:text;color:transparent}
.connect9 .closing11 p{width:85%;max-width:48ch;margin:25px auto 0}
.break11{display:none}
@media(max-width:900px){
.rack10 button svg:first-child{width:clamp(44px,12vw,60px)}
.connect9 .rack10 button{padding-block:9px 12px}
.summary10{height:88px;padding:8px 0 0}
.shelf11{height:440px;padding-right:5px}
.shelf11 article{padding-block:15px}
.example11{min-height:184px;gap:18px}
.example11 li{font-size:13px;gap:10px}
}
@media(max-width:600px){
.break11{display:block}
.connect9 .closing11 h2{font-size:clamp(32px,9.8vw,52px)}
.beam11 i{width:40px}
.example11 li{font-size:12px}
.example11 li span{width:40px;height:40px;border-radius:10px}
.example11 li+li:before{top:20px;right:calc(50% + 21px);width:calc(100% - 42px)}
.shelf11{height:452px}
}

@media(prefers-reduced-motion:reduce){#directory9 *{animation:none!important;transition:none!important}}
@media(max-width:800px){.connect9 .r5-hero{display:flex;flex-direction:column-reverse;gap:23px;text-align:center;padding:108px 0 60px}.network9{max-width:490px}.connect9 .r5-hero p{margin-inline:auto}.connect9 h1{font-size:clamp(43px,9vw,60px)!important}.connect9 .trial9{display:block;margin:12px auto}.caption9{min-height:138px}.mesh9 button{min-height:42px}}
@media(prefers-reduced-motion:reduce){.network9 *{animation:none!important;transition:none!important}}
`}</style>
        <section className="r5-wrap r5-hero">
          <div>
            <p className="r5-k">Integrations</p>
            <h1>
              One inquiry.
              <br />
              <span>Right where you work.</span>
            </h1>
            <p>
              Alert your team, send a lead to your CRM, or put a booking link in
              a recovery email. Choose the tools you already use.
            </p>
            <a
              className="r5-btn"
              href="#directory9"
              onClick={(e) => {
                e.preventDefault()
                document.getElementById('directory9')?.scrollIntoView({
                  behavior: matchMedia('(prefers-reduced-motion: reduce)')
                    .matches
                    ? 'instant'
                    : 'smooth',
                })
              }}
            >
              Find your tools ↓
            </a>
          </div>
          <Network />
        </section>
        <section className="r5-wrap r5-part" id="directory9">
          <div className="title10">
            <div>
              <p className="r5-k">Integration directory</p>
              <h2>Find your tools.</h2>
            </div>
            <div className="controls10">
              <label>
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  width="20"
                  height="20"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.7"
                >
                  <circle cx="10" cy="10" r="7" />
                  <path d="M15 15l6 6" />
                </svg>
                <input
                  type="search"
                  aria-label="Search integrations"
                  placeholder="Search tools"
                  value={term}
                  onChange={(e) => {
                    search(e.target.value)
                    pick(e.target.value.trim() || filter !== 'all' ? -1 : 0)
                  }}
                />
              </label>
              <label>
                <select
                  aria-label="Connection type"
                  value={filter}
                  onChange={(e) => {
                    change(e.target.value)
                    pick(q || e.target.value !== 'all' ? -1 : 0)
                  }}
                >
                  <option value="all">All statuses</option>
                  {Object.keys(states).map((k) => (
                    <option key={k} value={k}>
                      {states[k]}
                    </option>
                  ))}
                </select>
                <svg
                  viewBox="0 0 16 16"
                  width="16"
                  height="16"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  aria-hidden="true"
                >
                  <path d="M3 6l5 5 5-5" />
                </svg>
              </label>
            </div>
          </div>
          <div className="rack10" role="group" aria-label="Browse by category">
            <i
              aria-hidden="true"
              style={
                {
                  '--cx': Math.max(0, section),
                  '--mx': Math.max(0, section) % 3,
                  '--my': section > 2 ? 1 : 0,
                  opacity: section < 0 ? 0 : 1,
                } as React.CSSProperties
              }
            />
            {integrations.map((g, i) => {
              const count =
                shown.find((a) => a.category === g.category)?.items.length || 0
              return (
                <button
                  key={g.category}
                  aria-pressed={section === i}
                  disabled={!count}
                  aria-label={g.category + ' (' + count + ')'}
                  onClick={() => pick(section === i ? -1 : i)}
                >
                  <Sculpture10 index={i} />
                  <span>{types10[i]}</span>
                  <small>
                    {count} {count === 1 ? 'tool' : 'tools'}
                  </small>
                </button>
              )
            })}
          </div>
          <div className="summary10">
            <h3 role="status">
              {section < 0
                ? filtering
                  ? 'Matching tools'
                  : 'All tools'
                : integrations[section].category}{' '}
              <small>{results.length}</small>
            </h3>
            {(filtering || section >= 0) && (
              <button
                onClick={() => {
                  search('')
                  change('all')
                  pick(-1)
                }}
              >
                {filtering ? 'Clear filters' : 'View all ' + total}
                <span aria-hidden="true"> ↗</span>
              </button>
            )}
          </div>
          <div
            className="shelf11"
            key={JSON.stringify([section, filter, q])}
            role="region"
            aria-label="Integration results"
            tabIndex={0}
          >
            {results.length === 0 && (
              <p className="none10">
                No tools match those filters. Try another name or clear the
                filters.
              </p>
            )}
            <div key={section + filter} className="tools10">
              {results.map((t, i) => (
                <article
                  key={t.name}
                  style={{ animationDelay: Math.min(i, 7) * 0.032 + 's' }}
                >
                  <div className="symbol10" aria-hidden="true">
                    <Icon type={t.icon} />
                  </div>
                  <div>
                    <div className="line10">
                      <h4>{t.name}</h4>
                      <small data-status={t.status}>{states[t.status]}</small>
                    </div>
                    <p>{t.desc}</p>
                  </div>
                </article>
              ))}
            </div>
            {!filtering &&
              (section === 2 || section === 3 || section === 5) && (
                <Example11 category={section} />
              )}
          </div>
          <p className="hint10">
            Webhook connections need a receiving endpoint or an automation tool.
            Beta features are still being tested. Planned integrations aren’t
            available yet.
          </p>
        </section>
        <Closing11 />
        <section className="r5-final">
          <p className="r5-k">Custom integrations</p>
          <h2>
            Missing a connection?
            <br />
            <span>Tell us how you work.</span>
          </h2>
          <p>
            Share the tool you use and where you want inquiries to go. We’ll
            help you figure out the setup.
          </p>
          <a href="mailto:hello@userecapture.com" className="r5-btn">
            Email our team →
          </a>
          <Link href="/start-trial" className="trial9">
            Start your 7-day free trial
          </Link>
        </section>
      </main>
      <Footer />
    </>
  )
}
