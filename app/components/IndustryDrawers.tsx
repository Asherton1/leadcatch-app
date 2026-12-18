'use client'

import { useId, useRef, useState } from 'react'
import { useReached } from './useSectionPlayback'
import './industry-drawers.css'

const industries = [
  {
    name: 'Law firms', url: '/for-legal', amount: '$20,000', unit: 'Legal matter',
    title: 'An intake request after hours',
    story: 'A prospect leaves midway through intake. Your team can review the contact for conflicts before anyone follows up.',
    lines: [
      'M16 67 100 20 184 67Z M34 61 100 26 166 61Z M15 73H185 M24 79H176',
      'M22 132H178V137H22Z M14 142H186 M6 147H194',
      'M100 34V57M83 42H117M88 42 81 52H95ZM112 42 105 52H119ZM92 57H108',
      ...[30,54,78,102,126,150].map(x => 'M'+x+' 81h19l-3 5H'+(x+3)+'Z m4 6v38h11V87m-7 2v34m4 0V89m-13 40h22'),
    ],
  },
  {
    name: 'Luxury real estate', url: '/for-luxury-real-estate', amount: '$12,000', unit: 'Commission',
    title: 'A buyer returns to a listing',
    story: 'A buyer starts a tour request but leaves before choosing a time. The saved inquiry shows your agent which listing to discuss and which campaign brought the buyer in.',
    lines: [
      'M10 97 87 67 190 91V97L87 74 10 103Z M19 101V138L87 120V74 M87 120 181 137V97',
      'M46 82V51L100 30 167 45V85 M38 54 100 30 174 46V40L100 24 38 48Z M100 30V69',
      'M55 77V54L92 40V68 M68 49V74 M82 44V69 M107 72V40L157 51V83 M120 43V74 M139 47V79',
      'M30 135V103L74 87V124 M42 99V131 M57 94V127 M98 122V87L168 103V135 M114 91V125 M135 96V128 M151 99V132',
      'M8 142 87 123 192 141 M63 145H162 M86 150H143 M98 155H130',
    ],
  },
  {
    name: 'Plastic surgery', url: '/for-plastic-surgery', amount: '$6,500', unit: 'Procedure',
    title: 'A second visit to the consultation page',
    story: 'Someone starts a request twice in one week. Your coordinator can see the return visit and use the saved contact details to offer a consultation.',
    lines: [
      'M43 145Q86 130 73 105C19 23 122 0 138 54L136 68 149 86Q150 90 138 91L140 98 135 102 139 106Q134 109 135 115Q136 127 109 121Q101 132 118 147',
      'M109 121Q95 118 88 104 M115 73Q123 77 130 71 M112 66Q122 61 131 66 M126 102L135 102 M96 78C77 55 79 103 94 97',
      ...Array.from({length:7},(_,i) => 'M'+(35+i*5)+' 136C'+(94-i*3)+' 93 '+(3+i*5)+' '+(20+i*3)+' 102 '+(18+i*3)),
      'M96 48Q96 65 82 68 M60 148Q82 143 84 122',
    ],
  },
  {
    name: 'Property management', url: '/for-property-management', amount: '$3,200', unit: 'Annual lease',
    title: 'A tour request without a date',
    story: 'A renter leaves a tour request unfinished. The leasing team can pick it up at the right property while the regional manager sees activity across the portfolio.',
    lines: [
      'M15 144H185 M29 144V70L68 55 83 60 M83 144V32L119 17 152 31V144 M152 76 174 84V144 M68 55V144 M119 17V144',
      ...Array.from({length:8},(_,i) => 'M89 '+(40+i*13)+'l30-12 27 11v5l-27-11-30 12Z'),
      ...Array.from({length:5},(_,i) => 'M34 '+(78+i*13)+'l29-11v5l-29 11Z'),
      'M99 144V130L115 124V144 M159 88V137 M167 92V137 M12 150H188',
    ],
  },
  {
    name: 'Med spas', url: '/for-med-spas', amount: '$2,800', unit: 'Client value',
    title: 'A consultation starts with an ad',
    story: 'A visitor taps your ad and starts a consultation form. If they leave, your team can still see which campaign brought in the inquiry.',
    lines: [
      ...[-62,-42,-22,0,22,42,62].map(angle => {
        const r = angle * Math.PI / 180
        const length = 111 - Math.abs(angle) * .52
        const x = 100 + length * Math.sin(r), y = 138 - length * Math.cos(r)
        const a = Math.cos(r) * 32, b = Math.sin(r) * 32
        const u = (100 + x) / 2, v = (138 + y) / 2
        return 'M100 138Q'+(u-a)+' '+(v-b)+' '+x+' '+y+'Q'+(u+a)+' '+(v+b)+' 100 138Z'
      }),
      'M100 138Q51 83 13 120Q45 148 100 138Q149 83 187 120Q155 148 100 138Z M49 146H151 M76 152H124',
    ],
  },
  {
    name: 'Dental practices', url: '/for-dental', amount: '$1,500+', unit: 'Patient value',
    title: 'An appointment request at night',
    story: 'A patient starts booking while the office is closed. Your front desk can schedule follow-up for opening time and help them find an appointment.',
    lines: [
      'M98 34C45 2 30 54 52 87C59 98 59 143 78 144C89 144 86 96 100 96C114 96 111 144 122 144C141 143 141 98 148 87C170 54 155 2 98 34Z',
      'M80 25Q107 48 122 38 M57 65Q52 37 74 37 M67 47L65 56 M140 50L153 50 M146 44V56',
      ...[0,1,2,3].map(i=>'M'+(58+i*6)+' 80Q'+(68+i*6)+' 88 '+(76+i*3)+' '+(132-i*10)+' M'+(142-i*6)+' 80Q'+(132-i*6)+' 88 '+(124-i*3)+' '+(132-i*10)),
    ],
  },
]

function Engraving({ lines }: { lines: string[] }) {
  const id = useId()
  return (
    <svg aria-hidden="true" viewBox="0 0 200 160" className="ivEtch" fill="none">
      <defs>
        <linearGradient id={id} gradientUnits="userSpaceOnUse" x2="44" y2="150">
          <stop stopColor="#ff894d" />
          <stop offset=".52" stopColor="#ffdfae" />
          <stop offset="1" stopColor="#fa793a" />
        </linearGradient>
      </defs>
      <g stroke="#ff8845" strokeWidth=".85" opacity=".34">
        {Array.from({length:55},(_,i) => (
          <path key={i} d="M100 5V13" transform={'rotate(' + (i-27)*5 + ' 100 86)'} />
        ))}
      </g>
      <g stroke={'url(#'+id+')'} strokeWidth="1.65" strokeLinejoin="round" strokeLinecap="round">
        {lines.map((d,i) => <path key={i} d={d} pathLength="1" style={{ animationDelay: i * 30 + 'ms' }} />)}
      </g>
    </svg>
  )
}

export default function IndustryDrawers() {
  const [index, select] = useState(0)
  const panel = useRef<HTMLDivElement>(null)
  const reached = useReached(panel)
  const current = industries[index]
  return (
    <div className="ivExplorer" id="industries">
      <div className="ivMenu" role="group" aria-label="Choose an industry">
        {industries.map(({ name }, i) => (
          <button type="button" key={name} aria-pressed={index === i}
            aria-controls="ivExample" onClick={() => select(i)}>
            {name}
          </button>
        ))}
      </div>
      <div id="ivExample" ref={panel} data-rc-independent="" data-ready={reached} aria-live="polite" aria-atomic="true">
        <div key={current.url} className="ivScene">
          <div className="ivValue">
            <div><small className="ind-tag">Example value</small><strong>{current.amount}</strong><span>{current.unit}</span></div>
            <Engraving lines={current.lines} />
          </div>
          <div className="ivStory">
            <h3>{current.title}</h3>
            <p>{current.story}</p>
            <a className="ind-link" href={current.url}>Explore ReCapture for {current.name.toLowerCase()}</a>
          </div>
        </div>
      </div>
    </div>
  )
}
