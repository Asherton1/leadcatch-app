'use client'
import { useReached } from './useSectionPlayback'

import { useState, useId, useRef } from 'react'
import './testimonial-spotlight.css'

const TESTIMONIALS = [
  {
    quote: "As a healthcare practice, every qualified lead matters. ReCapture showed us exactly who was falling through the cracks on our intake forms. The dashboard is clean, the data is actionable, and the setup took less than two minutes.",
    name: "David M.",
    company: "ESD Health",
    label: "ESD Health",
    highlight: "who was falling through the cracks",
  },
  {
    quote: "Three high-value Medicare clients in our first month: all from prospects who never finished our quote form. They never hit submit, never showed up in our CRM, never existed to us. ReCapture caught them the moment they typed their name and email.",
    name: "Joe & Terry S.",
    company: "Suncoast Insurance Solutions",
    label: "Suncoast",
    highlight: "Three high-value Medicare clients in our first month",
  },
  {
    quote: "We run lead gen across multiple verticals and the drop-off between form views and submissions was always a black box. ReCapture opened that box. Now we see every lead that touches a form, and the ROI data makes reporting to stakeholders effortless.",
    name: "Michael T.",
    company: "3Con Partners",
    label: "3Con Partners",
    highlight: "Now we see every lead that touches a form",
  },
]

export default function TestimonialSpotlight() {
  const [index, select] = useState(0)
  const panel = useRef<HTMLDivElement>(null)
  const reached = useReached(panel)
  const story = TESTIMONIALS[index]
  const [start, end] = story.quote.split(story.highlight)
  const mark = useId()

  return (
    <div className="csReader" id="customer-stories" ref={panel} data-ready={reached} data-rc-independent="">
      <div className="csChoices" role="group" aria-label="Choose a customer story">
        {TESTIMONIALS.map((item, i) => (
          <button type="button" key={item.company} aria-pressed={i === index}
            aria-controls="csStory" aria-label={item.company} onClick={() => select(i)}>
            <span className="ts-dot" aria-hidden="true" />
            {item.label}
          </button>
        ))}
      </div>
      <div className="csPage">
        <svg className="csMark" viewBox="0 0 120 94" aria-hidden="true">
          <defs>
            <linearGradient id={mark} x2=".48" y2="1">
              <stop stopColor="#ff6b32" />
              <stop offset=".43" stopColor="#ffd3a2" />
              <stop offset=".58" stopColor="#fc8143" />
              <stop offset="1" stopColor="#9d3f20" />
            </linearGradient>
          </defs>
          {[0, 59].map(x => (
            <g key={x} transform={'translate(' + x + ' 0)'}>
              {Array.from({ length: 8 }, (_, i) => (
                <path key={i} fill={'url(#' + mark + ')'} stroke="#2a1610" strokeWidth=".85"
                  transform={'translate(' + (7-i)*.75 + ' ' + (7-i)*1.15 + ')'}
                  d="M5 79V55C5 27 19 10 50 3L53 13C35 20 29 31 29 43H51V79Z" />
              ))}
            </g>
          ))}
        </svg>
        <div id="csStory" aria-live="polite" aria-atomic="true">
          <figure key={story.company}>
            <blockquote>{start}<em>{story.highlight}</em>{end}</blockquote>
            <figcaption>
              <strong>{story.name}</strong>
              <span>{story.company}</span>
            </figcaption>
          </figure>
        </div>
      </div>
    </div>
  )
}
