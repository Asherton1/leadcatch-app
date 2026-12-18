'use client'
import { useState, useRef, type ReactNode } from 'react'
import { useAutoplay } from './useSectionPlayback'
import './motion-deck.css'

type Chapter = { tab: string; name: string; title: string; copy: string }
export default function MotionDeck({
  items,
  label,
  duration,
  render,
}: {
  items: Chapter[]
  label: string
  duration: number
  render: (i: number) => ReactNode
}) {
  const stage = useRef<HTMLDivElement>(null)
  const playing = useAutoplay(stage)
  const [{ index, serial }, set] = useState({ index: 0, serial: 0 })
  const choose = (index: number) =>
    set((prev) => ({ index, serial: prev.serial + 1 }))
  const advance = () =>
    set((prev) =>
      prev.serial === serial
        ? { index: (index + 1) % items.length, serial: prev.serial + 1 }
        : prev,
    )
  return (
    <div className="motionDeck" data-running={playing} data-rc-independent="">
      <div
        className="mdTabs"
        data-count={items.length}
        role="group"
        aria-label={label}
      >
        {items.map(({ tab, name }, i) => (
          <button
            type="button"
            key={tab}
            aria-pressed={index === i}
            aria-label={tab + ' · ' + name}
            onClick={() => choose(i)}
          >
            <small>0{i + 1}</small>
            {tab}
            {i === index && (
              <i
                key={serial}
                style={{ animationDuration: duration + 'ms' }}
                onAnimationEnd={(e) => {
                  if (e.animationName === 'mdTime') advance()
                }}
              />
            )}
          </button>
        ))}
      </div>
      <div className="mdBody">
        <div ref={stage} className="mdStage">
          <div key={serial} className="mdEnter">
            {render(index)}
          </div>
        </div>
        <div className="mdCaptions">
          {items.map(({ name, title, copy }, i) => (
            <div key={name} aria-hidden={index !== i}>
              <small>
                0{i + 1} / 0{items.length} · {name}
              </small>
              <h3>{title}</h3>
              <p>{copy}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
