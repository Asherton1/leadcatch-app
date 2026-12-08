/* Visuals for the Why Us feature panels.
 *
 * Thirteen of the sixteen features had no visual, which left the
 * detail panel as a wall of prose for most of the list. These are
 * drawn from what each feature's own description claims, not from
 * invention, and each one has a different shape so the panel does not
 * become the same picture sixteen times.
 *
 * Not included: the AI voice callback. Its own copy says it is in
 * beta and not running on live client traffic, and a mock of it would
 * imply otherwise on the page that accuses competitors of
 * overclaiming.
 */
import './why-us-visuals.css'

/**
 * `example` marks a panel whose numbers are invented.
 *
 * Every figure here is a drawing of what the product reports, not a
 * customer's account. Without the marker a visitor reads them as
 * results, which is a claim this company cannot back up if anybody
 * asks. The panels that show no data, only how the product behaves,
 * do not take it.
 */
function Panel({
  label,
  children,
  foot,
  example,
}: {
  label: string
  children: React.ReactNode
  foot?: string
  example?: boolean
}) {
  return (
    <figure className="wv">
      <div className="wv-head">
        <figcaption className="wv-label">{label}</figcaption>
        {example && <span className="wv-flag">Example</span>}
      </div>
      {children}
      {foot && <p className="wv-foot">{foot}</p>}
    </figure>
  )
}

/* A bar whose label and value sit on the same line as the track, so
   the row reads left to right without the eye jumping. */
function Bar({ name, pct, value, tone }: { name: string; pct: number; value: string; tone?: 'drop' | 'keep' }) {
  return (
    <div className="wv-bar">
      <span className="wv-bar-name">{name}</span>
      <span className="wv-bar-track">
        <span className={'wv-bar-fill' + (tone ? ' is-' + tone : '')} style={{ width: pct + '%' }} />
      </span>
      <span className="wv-bar-val">{value}</span>
    </div>
  )
}

export function BreakpointVisual() {
  return (
    <Panel example label="Where people quit, by field" foot="An example of the shape this report takes on a consultation form.">
      <div className="wv-bars">
        <Bar name="Name" pct={100} value="412" tone="keep" />
        <Bar name="Email" pct={79} value="326" tone="keep" />
        <Bar name="Phone" pct={48} value="198" />
        <Bar name="Service" pct={34} value="140" />
        <Bar name="Describe your situation" pct={11} value="45" tone="drop" />
      </div>
    </Panel>
  )
}

export function TimingVisual() {
  const hours = [2, 1, 1, 0, 0, 1, 2, 4, 7, 9, 11, 10, 12, 11, 13, 12, 14, 18, 24, 29, 33, 31, 22, 9]
  const peak = Math.max(...hours)
  return (
    <Panel example label="When inquiries actually arrive" foot="The shape is the point: the busiest window is usually the one nobody is staffed for.">
      <div className="wv-hours" role="img" aria-label="Inquiries by hour of day, peaking between 7pm and 10pm">
        {hours.map((n, h) => (
          <span key={h} className={'wv-hour' + (h >= 18 && h <= 21 ? ' is-peak' : '')}>
            <span style={{ height: Math.round((n / peak) * 100) + '%' }} />
          </span>
        ))}
      </div>
      <div className="wv-hours-axis"><span>12am</span><span>6am</span><span>12pm</span><span>6pm</span><span>11pm</span></div>
    </Panel>
  )
}

export function AttributionVisual() {
  const rows = [
    ['Paid search, brand', '14', '31'],
    ['Paid social, retargeting', '6', '27'],
    ['Organic', '11', '19'],
    ['Referral', '4', '6'],
  ]
  return (
    <Panel example label="Submitted against actually captured" foot="The gap is the demand your reporting never counted.">
      <table className="wv-table">
        <thead>
          <tr><th>Channel</th><th>Submitted</th><th>Captured</th></tr>
        </thead>
        <tbody>
          {rows.map(([c, s, k]) => (
            <tr key={c}><td>{c}</td><td>{s}</td><td className="wv-em">{k}</td></tr>
          ))}
        </tbody>
      </table>
    </Panel>
  )
}

export function IntentSignalsVisual() {
  return (
    <Panel example label="What goes back to the platforms" foot="Sent server side, hashed, and deduplicated against your existing pixel.">
      <div className="wv-send">
        <div className="wv-send-row">
          <span className="wv-send-to">Meta CAPI</span>
          <span className="wv-send-ev">Lead</span>
          <span className="wv-send-w">intent 82</span>
        </div>
        <div className="wv-send-row">
          <span className="wv-send-to">Google Ads</span>
          <span className="wv-send-ev">Offline conversion</span>
          <span className="wv-send-w">$4,200</span>
        </div>
        <div className="wv-send-row is-neg">
          <span className="wv-send-to">Both</span>
          <span className="wv-send-ev">Marked junk by your team</span>
          <span className="wv-send-w">negative</span>
        </div>
      </div>
    </Panel>
  )
}

export function ReturningVisual() {
  return (
    <Panel example label="One person, three attempts" foot="No submission, so no CRM anywhere has a record of this pattern.">
      <ol className="wv-visits">
        <li><b>Mar 4</b><span>Mobile, 2 fields</span></li>
        <li><b>Mar 9</b><span>Mobile, 4 fields</span></li>
        <li className="is-now"><b>Mar 18</b><span>Desktop, 5 fields</span></li>
      </ol>
    </Panel>
  )
}

export function AuditVisual() {
  return (
    <Panel example label="What the free audit reports" foot="Only what can be measured from outside. No revenue or traffic estimates.">
      <dl className="wv-audit">
        <div><dt>Fields on your form</dt><dd>7</dd></div>
        <div><dt>Abandonment tracking</dt><dd className="wv-no">Not present</dd></div>
        <div><dt>Analytics sees inside the form</dt><dd className="wv-no">No</dd></div>
        <div><dt>Fields above the industry median</dt><dd>+3</dd></div>
      </dl>
    </Panel>
  )
}

export function LiveVisitorVisual() {
  const rows = [
    ['/consultation', 'Google, brand', 'iPhone', 82, true],
    ['/pricing', 'Meta, retarget', 'iPhone', 54, false],
    ['/', 'Direct', 'Desktop', 19, false],
  ] as const
  return (
    <Panel example label="On your site right now" foot="The score climbs as they engage. It is not a guess about who they are.">
      <div className="wv-live">
        {rows.map(([page, src, dev, score, rising]) => (
          <div className="wv-live-row" key={page}>
            <span className="wv-live-page">{page}</span>
            <span className="wv-live-meta">{src} &middot; {dev}</span>
            <span className={'wv-live-score' + (rising ? ' is-rising' : '')}>
              {score}{rising && <i aria-hidden="true" />}
            </span>
          </div>
        ))}
      </div>
    </Panel>
  )
}

export function LeakMapVisual() {
  const exits = [
    ['Form abandoned', 41, 'a'],
    ['Called, nobody answered', 28, 'b'],
    ['Booking page, saw the wait', 19, 'c'],
    ['Chat opened, never answered', 12, 'd'],
  ] as const
  return (
    <Panel example label="How a month of inquiries escaped" foot="The form is one exit. On a phone it is rarely the biggest one.">
      <div className="wv-leak-bar" role="img" aria-label="Share of lost inquiries by escape route">
        {exits.map(([name, pct, k]) => (
          <span key={k} className={'wv-leak-seg is-' + k} style={{ width: pct + '%' }} />
        ))}
      </div>
      <ul className="wv-leak-key">
        {exits.map(([name, pct, k]) => (
          <li key={k}><span className={'wv-leak-dot is-' + k} aria-hidden="true" />{name}<b>{pct}%</b></li>
        ))}
      </ul>
    </Panel>
  )
}

export function FinishAnywhereVisual() {
  return (
    <Panel label="They finish it in the thread" foot="No link back, no starting again, no retyping what they already typed.">
      <div className="wv-thread">
        <div className="wv-msg is-out">
          You got as far as your phone number. Reply with the service
          you are after and we will take it from there.
        </div>
        <div className="wv-msg is-in">Lower face and neck, if you have evenings</div>
        <div className="wv-msg is-out">Booked. Thursday 6:30pm, confirmation on its way.</div>
      </div>
    </Panel>
  )
}

export function ResponseGuardVisual() {
  return (
    <Panel label="If nobody picks it up" foot="The escalation is the point. An alert nobody actions is not a feature.">
      <ol className="wv-guard">
        <li><b>0:00</b><span>Alert to the front desk</span></li>
        <li><b>2:00</b><span>Still untouched, second alert</span></li>
        <li className="is-esc"><b>5:00</b><span>Escalated to the owner</span></li>
      </ol>
    </Panel>
  )
}

export function ExclusionVisual() {
  const junk = [
    ['Bot submissions', 61],
    ['Bounced under 4 seconds', 44],
    ['Marked junk by your team', 23],
    ['Outside your service area', 17],
  ] as const
  return (
    <Panel example label="What gets sent back as a negative" foot="Every other tool in the comparison sends only its wins.">
      <ul className="wv-chips">
        {junk.map(([name, n]) => (
          <li key={name}>{name}<b>{n}</b></li>
        ))}
      </ul>
    </Panel>
  )
}

/* The three below replace inline-styled mockups that predated this
   file. They were the only visuals whose internals did not animate,
   because they did not share this vocabulary, and they read as a
   different product sitting inside the same panel. Content is
   unchanged: the same lead, the same email, the same scores. */

export function SmsAlertVisual() {
  const fields: [string, string][] = [
    ['Name', 'Sarah Martinez'],
    ['Email', 'sarah@gmail.com'],
    ['Phone', '(214) 555-9876'],
    ['Service', 'Botox + Filler'],
    ['Fields', '4 of 5'],
  ]
  return (
    <Panel example label="What lands on your phone" foot="Inside 60 seconds of them leaving. Not an email you read later.">
      <div className="wv-alert">
        <div className="wv-alert-head">
          <span className="wv-alert-from">ReCapture lead alert</span>
          <span className="wv-alert-when">now</span>
        </div>
        <dl className="wv-alert-body">
          {fields.map(([k, v]) => (
            <div key={k}><dt>{k}</dt><dd>{v}</dd></div>
          ))}
        </dl>
        <p className="wv-alert-foot">Form abandoned. Follow up now.</p>
      </div>
    </Panel>
  )
}

export function LeadScoreVisual() {
  const leads: [string, number, string][] = [
    ['Sarah Martinez', 82, 'Botox + Filler, 4 of 5 fields'],
    ['James Cooper', 55, 'Consultation, 3 of 5 fields'],
    ['Unknown', 15, 'No contact details, 1 of 5 fields'],
  ]
  return (
    <Panel example label="Not every abandoned lead is worth the same call" foot="The score is how far they got and what they asked for, not a guess about them.">
      <div className="wv-scores">
        {leads.map(([name, score, meta], i) => (
          <div className={'wv-score' + (i === 0 ? ' is-top' : '')} key={name}>
            <div className="wv-score-top">
              <span className="wv-score-name">{name}</span>
              <span className="wv-score-num">{score}</span>
            </div>
            <span className="wv-score-track">
              <span className="wv-score-fill" style={{ width: score + '%' }} />
            </span>
            <span className="wv-score-meta">{meta}</span>
          </div>
        ))}
      </div>
    </Panel>
  )
}

export function RecoveryEmailVisual() {
  return (
    <Panel example label="Sent on your behalf, in your name" foot="Branded to your business, not ours. Your logo, your booking link, your reply address.">
      <div className="wv-mail">
        <div className="wv-mail-row"><span>From</span><b>Luxe MedSpa</b></div>
        <div className="wv-mail-row"><span>To</span><b>sarah@gmail.com</b></div>
        <div className="wv-mail-row"><span>Subject</span><b>Still interested? Pick up where you left off</b></div>
        <div className="wv-mail-body">
          <p>Hi Sarah,</p>
          <p className="wv-mail-cta">Complete your booking</p>
          <p className="wv-mail-sig">Luxe MedSpa, Dallas, TX<br />Questions? Call us on (214) 555-1200</p>
        </div>
      </div>
    </Panel>
  )
}

/* The voice callback is the one feature that is not running on live
   client traffic, and its own copy says so. Drawing a working call
   would contradict that, so the visual shows the state it is actually
   in: the step that is built, and the step that is held. */
export function VoiceBetaVisual() {
  return (
    <Panel label="Where this one actually is" foot="Shown because the copy says beta. It is not running on live client traffic yet.">
      <ol className="wv-beta">
        <li className="is-done"><b>Built</b><span>Abandonment detected, number captured</span></li>
        <li className="is-done"><b>Built</b><span>Call placed, identifies itself as an AI</span></li>
        <li className="is-hold"><b>Held</b><span>Running on live client traffic</span></li>
      </ol>
    </Panel>
  )
}
