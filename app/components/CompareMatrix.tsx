'use client'

import { Fragment, useState } from 'react'
import './compare-matrix.css'

export type Cell = string | boolean
export type CompareRow = { label: string; values: Cell[] }
export type CompareSection = { category: string; rows: CompareRow[] }

function Yes() {
  return (
    <span className="cm-yes" aria-label="yes">
      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor"
        strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <polyline points="20 6 9 17 4 12" />
      </svg>
    </span>
  )
}

function No() {
  return (
    <span className="cm-no" aria-label="no">
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor"
        strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
      </svg>
    </span>
  )
}

function Val({ v }: { v: Cell }) {
  if (v === true) return <Yes />
  if (v === false) return <No />
  return <span className="cm-note">{v}</span>
}

/**
 * columns[0] is us, and is the column that gets the accent.
 */
export default function CompareMatrix({
  columns,
  sections,
  caption,
}: {
  columns: string[]
  sections: CompareSection[]
  caption?: string
}) {
  /* On a phone the table turns into one card per feature, and each
     card named all four columns. Twenty features meant eighty
     repetitions of "ReCapture / Podium / GoHighLevel / CartStack",
     and a visitor comparing against one of them read three columns
     they did not care about, twenty times.

     So on a phone they pick the one they are actually evaluating.
     Desktop still shows the whole matrix, where four columns side by
     side is the point and costs nothing. */
  const rivals = columns.slice(1)
  const [shown, setShown] = useState(1)

  return (
    <div className="cm" data-show={shown}>
      {rivals.length > 1 && (
        <div className="cm-pick" role="tablist" aria-label="Compare against">
          <span className="cm-pick-lead">ReCapture vs</span>
          {rivals.map((r, i) => (
            <button
              key={r}
              type="button"
              role="tab"
              aria-selected={shown === i + 1}
              className={'cm-pick-btn' + (shown === i + 1 ? ' is-on' : '')}
              onClick={() => setShown(i + 1)}
            >
              {r}
            </button>
          ))}
        </div>
      )}
      <table className="cm-table">
        {caption ? <caption className="cm-caption">{caption}</caption> : null}
        <thead>
          <tr>
            <th scope="col">Feature</th>
            {columns.map((c, i) => (
              <th scope="col" key={c} className={i === 0 ? 'cm-mine' : undefined}>{c}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {sections.map(section => (
            <Fragment key={section.category}>
              <tr className="cm-cat">
                <td className="cm-cat-cell" colSpan={columns.length + 1}>{section.category}</td>
              </tr>
              {section.rows.map(row => (
                <tr className="cm-row" key={row.label}>
                  <td className="cm-label">{row.label}</td>
                  {row.values.map((v, i) => (
                    <td
                      key={columns[i]}
                      data-col={columns[i]}
                      data-i={i}
                      className={i === 0 ? 'cm-col-mine' : undefined}
                    >
                      <Val v={v} />
                    </td>
                  ))}
                </tr>
              ))}
            </Fragment>
          ))}
        </tbody>
      </table>
    </div>
  )
}
