import './blog-figures.css'

/**
 * Figures for blog posts.
 *
 * These reuse the .wv vocabulary from the Why Us panels on purpose, so
 * the site reads as one product rather than two sets of one-off mockups.
 *
 * `illustrative` is deliberately required rather than optional. These
 * figures carry numbers, and a number drawn as a chart on a page selling
 * a measurement product will be read as a real customer result unless it
 * says otherwise. Making the flag a required prop means nobody can ship
 * an invented figure without having decided what it is.
 */

type FigureProps = {
  label: string
  illustrative: boolean
  caption?: string
  children: React.ReactNode
}

export function Figure({ label, illustrative, caption, children }: FigureProps) {
  return (
    <figure className="bfig wv">
      <div className="bfig-head">
        <span className="wv-label bfig-label">{label}</span>
        {illustrative && <span className="bfig-flag">Illustrative</span>}
      </div>
      {children}
      {caption && <figcaption className="wv-foot">{caption}</figcaption>}
    </figure>
  )
}

/* ── The signature one: where a form actually loses people ── */

type Field = { name: string; reached: number; isBreak?: boolean; note?: string }

export function FieldFunnel({
  fields,
  label = 'Where this form loses people',
  caption,
  illustrative = true,
}: {
  fields: Field[]
  label?: string
  caption?: string
  illustrative?: boolean
}) {
  const top = Math.max(...fields.map((f) => f.reached))
  return (
    <Figure label={label} illustrative={illustrative} caption={caption}>
      <div className="wv-bars">
        {fields.map((f) => {
          const pct = Math.round((f.reached / top) * 100)
          return (
            <div
              className={'bfig-funnel-row' + (f.isBreak ? ' is-break' : '')}
              key={f.name}
            >
              <div className="wv-bar">
                <span className="wv-bar-name">{f.name}</span>
                <span className="wv-bar-track">
                  <span
                    className={'wv-bar-fill ' + (f.isBreak ? 'is-drop' : 'is-keep')}
                    style={{ width: pct + '%' }}
                  />
                </span>
                <span className="wv-bar-val">{pct}%</span>
              </div>
              {/* Every bar is the share who REACHED that field, so the
                  orange bar on its own could be read as the share who
                  left. The row says which it is. */}
              {f.note && <p className="bfig-funnel-note">{f.note}</p>}
            </div>
          )
        })}
      </div>
    </Figure>
  )
}

/* ── One number, said in plain words ── */

export function StatLine({
  value,
  label,
  note,
  illustrative = true,
}: {
  value: string
  label: string
  note?: string
  illustrative?: boolean
}) {
  return (
    <Figure label="In one number" illustrative={illustrative} caption={note}>
      <p className="bfig-stat">{value}</p>
      <p className="bfig-stat-label">{label}</p>
    </Figure>
  )
}

/* ── Arithmetic the reader can follow line by line ── */

export function MoneyMath({
  rows,
  total,
  label = 'The arithmetic',
  caption,
  illustrative = true,
}: {
  rows: { label: string; value: string }[]
  total: { label: string; value: string }
  label?: string
  caption?: string
  illustrative?: boolean
}) {
  return (
    <Figure label={label} illustrative={illustrative} caption={caption}>
      <dl className="bfig-math">
        {rows.map((r) => (
          <div className="bfig-math-row" key={r.label}>
            <dt>{r.label}</dt>
            <dd>{r.value}</dd>
          </div>
        ))}
        <div className="bfig-math-row is-total">
          <dt>{total.label}</dt>
          <dd>{total.value}</dd>
        </div>
      </dl>
    </Figure>
  )
}

/* ── A line worth stopping on. No panel: this is typography, not data ── */

export function PullQuote({ children }: { children: React.ReactNode }) {
  return <blockquote className="bfig-quote">{children}</blockquote>
}
