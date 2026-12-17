/**
 * The dashboard's opening read.
 *
 * Every client, every window and every state of the account produces a
 * different few sentences, written from the numbers rather than stamped out
 * of one template with the figures swapped.
 *
 * It is rules, not a language model, and that is a deliberate choice. This
 * runs on every load, every client switch and every change of period. A
 * model would cost money each time, take a second to answer, and could put
 * a number on the screen that is not in the data. These sentences are
 * computed from the same values as the rest of the page, so they cannot
 * disagree with it, which is the exact failure the dashboard had this
 * morning when it read 4 and 46 at once.
 */

export interface SummaryInput {
  periodLabel: string          // "Last 30 days"
  comparable: boolean          // false on All time
  captured: number             // leads in the window, bots excluded
  prevCaptured: number
  pipeline: number             // estimated value sitting in them
  emailed: number
  converted: number
  recovered: number            // money actually closed
  liveNow: number
  hotUncontacted: number       // scored hot, nobody has called
  hotValue: number
  daysSinceLastCapture: number | null
  capturing: boolean           // the snippet is answering
  captureKnown: boolean        // ...and we have actually heard back about it
  botsHidden: number
  returning: number            // people who came back and started again

  // how they behaved, for the slides past the headline
  completionPct: number        // share of the fields they reached
  avgSeconds: number           // time on the form before leaving
  peakHour: string | null      // "12 PM"
  peakCount: number
  afterHoursPct: number
  mobilePct: number
  topChannel: string | null    // "Paid search", "Direct"
  topChannelPct: number
  worstField: string | null    // where most of them stop
  worstFieldPct: number
}

export type Tone = 'plain' | 'money' | 'alarm'

/** A line is text split into runs so the figures can carry the emphasis. */
export interface Run { t: string; em?: boolean; tone?: Tone }
export interface Line { id: string; runs: Run[]; kind?: FillerKind; label?: string }

const money = (n: number) =>
  '$' + n.toLocaleString('en-US',{minimumFractionDigits:Number.isInteger(n)?0:2,maximumFractionDigits:2})

const plural = (n: number, one: string, many: string) => (n === 1 ? one : many)

const minutes = (s: number) => {
  const m = Math.floor(s / 60)
  const r = Math.round(s % 60)
  if (m === 0) return `${r} seconds`
  if (r === 0) return `${m} ${plural(m, 'minute', 'minutes')}`
  return `${m}m ${r}s`
}

/** Candidate sentences, most important first within each slot. */
type Slot = 'what' | 'worth' | 'state' | 'effort' | 'timing' | 'device' | 'source'

interface Candidate {
  id: string
  slot: Slot
  when: (d: SummaryInput) => boolean
  rank: (d: SummaryInput) => number
  runs: (d: SummaryInput) => Run[]
}

const CANDIDATES: Candidate[] = [
  // ── what happened ──────────────────────────────────────────────────────
  {
    id: 'nothing-installed',
    slot: 'what',
    when: d => !d.capturing && d.captured === 0,
    rank: () => 100,
    runs: () => [{ t: 'Nothing is being captured yet.' }],
  },
  {
    id: 'none-this-period',
    slot: 'what',
    when: d => d.captured === 0 && d.capturing,
    rank: () => 90,
    runs: d => [{ t: 'Nobody abandoned a form in the ' }, { t: d.periodLabel.toLowerCase().replace(/^last /, 'last '), em: true }, { t: '.' }],
  },
  {
    id: 'captured-up',
    slot: 'what',
    when: d => d.captured > 0 && d.comparable && d.prevCaptured > 0 && d.captured > d.prevCaptured * 1.2,
    rank: d => 80 + Math.min(10, d.captured),
    runs: d => [
      { t: `${d.captured} ${plural(d.captured, 'person', 'people')}`, em: true },
      { t: ' started your form and left, up from ' },
      { t: String(d.prevCaptured), em: true },
      { t: '.' },
    ],
  },
  {
    id: 'captured-down',
    slot: 'what',
    when: d => d.captured > 0 && d.comparable && d.prevCaptured > 0 && d.captured < d.prevCaptured * 0.8,
    rank: d => 80 + Math.min(10, d.captured),
    runs: d => [
      { t: `${d.captured} ${plural(d.captured, 'person', 'people')}`, em: true },
      { t: ' started your form and left, down from ' },
      { t: String(d.prevCaptured), em: true },
      { t: '.' },
    ],
  },
  {
    id: 'captured-flat',
    slot: 'what',
    when: d => d.captured > 0,
    rank: () => 70,
    runs: d => [
      { t: `${d.captured} ${plural(d.captured, 'person', 'people')}`, em: true },
      { t: ` started your form and left.` },
    ],
  },

  // ── what it is worth ───────────────────────────────────────────────────
  {
    id: 'recovered',
    slot: 'worth',
    when: d => d.recovered > 0,
    rank: () => 100,
    runs: d => [
      { t: money(d.recovered), em: true, tone: 'money' },
      { t: ' in recorded sales.' },
    ],
  },
  {
    id: 'pipeline',
    slot: 'worth',
    when: d => d.pipeline > 0,
    rank: () => 80,
    runs: d => [
      { t: money(d.pipeline), em: true, tone: 'money' },
      { t: ' in estimated open pipeline.' },
    ],
  },
  {
    id: 'returning',
    slot: 'worth',
    when: d => d.returning > 0 && d.pipeline === 0,
    rank: () => 60,
    runs: d => [
      { t: `${d.returning} ${plural(d.returning, 'person', 'people')}`, em: true },
      { t: ' came back and started again without finishing.' },
    ],
  },

  // ── where it stands ────────────────────────────────────────────────────
  {
    id: 'not-capturing',
    slot: 'state',
    when: d => !d.capturing && d.captured > 0,
    rank: () => 100,
    runs: d => [
      { t: 'The snippet has stopped answering', em: true, tone: 'alarm' },
      { t: d.daysSinceLastCapture === null ? '.' : `, and nothing new has arrived in ${d.daysSinceLastCapture} days.` },
    ],
  },
  {
    id: 'hot-waiting',
    slot: 'state',
    when: d => d.hotUncontacted > 0,
    rank: () => 95,
    runs: d => [
      { t: String(d.hotUncontacted), em: true, tone: 'alarm' },
      { t: ` of them ${plural(d.hotUncontacted, 'is', 'are')} worth calling today and nobody has.` },
    ],
  },
  {
    id: 'emailed-none-closed',
    slot: 'state',
    when: d => d.emailed > 0 && d.converted === 0,
    rank: () => 70,
    runs: d => [
      { t: String(d.emailed), em: true },
      { t: ` ${plural(d.emailed, 'was', 'were')} emailed. ` },
      { t: 'None', em: true },
      { t: ' closed.' },
    ],
  },
  {
    id: 'closed',
    slot: 'state',
    when: d => d.converted > 0,
    rank: () => 85,
    runs: d => [
      { t: String(d.converted), em: true },
      { t: ` of them ${plural(d.converted, 'has', 'have')} closed so far.` },
    ],
  },
  {
    id: 'none-emailed',
    slot: 'state',
    when: d => d.captured > 0 && d.emailed === 0,
    rank: () => 75,
    runs: () => [{ t: 'None of them have been contacted yet.' }],
  },
  {
    id: 'install-it',
    slot: 'state',
    when: d => !d.capturing && d.captured === 0,
    rank: () => 60,
    runs: () => [{ t: 'Add the snippet to your site and the first inquiries appear here within a day.' }],
  },

  // ── how hard they tried ────────────────────────────────────────────────
  {
    id: 'worst-field',
    slot: 'effort',
    when: d => !!d.worstField && d.worstFieldPct >= 30 && d.captured > 2,
    rank: () => 90,
    runs: d => [
      { t: 'Most of them stop at ' },
      { t: d.worstField as string, em: true },
      { t: '. ' },
      { t: `${d.worstFieldPct}%`, em: true },
      { t: ' of the people who reach it go no further.' },
    ],
  },
  {
    id: 'effort',
    slot: 'effort',
    when: d => d.captured > 0 && d.avgSeconds >= 20,
    rank: () => 70,
    runs: d => [
      { t: 'They spent ' },
      { t: minutes(d.avgSeconds), em: true },
      { t: ' on the form and filled in ' },
      { t: `${d.completionPct}%`, em: true },
      { t: ' of it before leaving.' },
    ],
  },

  // ── when it happens ────────────────────────────────────────────────────
  {
    id: 'after-hours',
    slot: 'timing',
    when: d => d.afterHoursPct >= 25 && d.captured > 2,
    rank: () => 85,
    runs: d => [
      { t: `${d.afterHoursPct}%`, em: true },
      { t: ' of them arrived before 8am or after 6pm, when nobody is at the desk.' },
    ],
  },
  {
    id: 'peak-hour',
    slot: 'timing',
    when: d => !!d.peakHour && d.peakCount > 1,
    rank: () => 60,
    runs: d => [
      { t: 'Most inquiries start around ' },
      { t: d.peakHour as string, em: true },
      { t: '.' },
    ],
  },

  // ── what they were holding ─────────────────────────────────────────────
  {
    id: 'mobile-heavy',
    slot: 'device',
    when: d => d.mobilePct >= 55 && d.captured > 2,
    rank: () => 80,
    runs: d => [
      { t: `${d.mobilePct}%`, em: true },
      { t: ' of them were on a phone, one-handed, somewhere else.' },
    ],
  },
  {
    id: 'desktop-heavy',
    slot: 'device',
    when: d => d.mobilePct > 0 && d.mobilePct <= 30 && d.captured > 2,
    rank: () => 60,
    runs: d => [
      { t: 'Nearly all of them were at a desk, which is unusual. ' },
      { t: `${d.mobilePct}%`, em: true },
      { t: ' came from a phone.' },
    ],
  },

  // ── where they came from ───────────────────────────────────────────────
  {
    id: 'channel',
    slot: 'source',
    when: d => !!d.topChannel && d.captured > 2 && d.topChannelPct >= 40,
    rank: () => 70,
    runs: d => [
      { t: `${d.topChannelPct}%`, em: true },
      { t: ' of them came from ' },
      { t: (d.topChannel as string).toLowerCase(), em: true },
      { t: ', and none of it showed up in your ad reporting.' },
    ],
  },
]

/* ─────────────────────────────────────────────────────────────────────────
   WHEN THERE IS LITTLE TO SAY

   A quiet week genuinely has two true sentences in it, and padding that out
   with a third invented metric would be worse than saying less. So the empty
   slot takes something worth reading instead.

   Three rules hold this to a trustworthy line:

   1. Never while something is wrong. If the snippet is down, or somebody is
      sitting uncalled, the panel is not the place for a joke.
   2. Never in place of a fact. Filler only ever occupies a slot that had
      nothing true to put in it.
   3. Never dressed as data. These carry their own kind and the panel sets
      them in a different style, so a quip can never be mistaken for a
      figure.

   Picked from the day, not at random, so the panel does not reshuffle itself
   every time a number refreshes.
   ───────────────────────────────────────────────────────────────────────── */

export type FillerKind = 'tip' | 'fact' | 'aside'

interface Filler { kind: FillerKind; label: string; text: string }

const FILLERS: Filler[] = [
  // things worth knowing, about the thing they are paying you for
  { kind: 'tip', label: 'Worth knowing', text: 'A lead called back within five minutes answers far more often than one called an hour later. The gap is not small.' },
  { kind: 'tip', label: 'Worth knowing', text: 'The phone field is where most people stop. Asking for it last usually costs you fewer of them.' },
  { kind: 'tip', label: 'Worth knowing', text: 'Every field past the sixth is another place for somebody to change their mind.' },
  { kind: 'tip', label: 'Worth knowing', text: 'Replies from a real name get opened. Replies from no-reply@ get deleted.' },
  { kind: 'tip', label: 'Worth knowing', text: 'A lead from nine days ago is still worth a call. Almost nobody makes it.' },
  { kind: 'tip', label: 'Worth knowing', text: 'Most abandoned forms happen on a phone, one-handed, somewhere noisy. Design for that reader.' },
  { kind: 'tip', label: 'Worth knowing', text: 'Dropdowns with fifty states in them lose more people than any other single field.' },
  { kind: 'tip', label: 'Worth knowing', text: 'If two people a week start your form at midnight, your after-hours plan is a business decision, not a technical one.' },

  // context, so the dashboard occasionally teaches rather than reports
  { kind: 'fact', label: 'For context', text: 'The web form turned thirty this year. Nobody has enjoyed filling one in yet.' },
  { kind: 'fact', label: 'For context', text: 'Your analytics only ever counted the people who pressed submit. Everyone else was invisible until now.' },
  { kind: 'fact', label: 'For context', text: 'The average contact page is read for less time than it takes to boil a kettle.' },

  // light, dry, and never at anyone's expense
  { kind: 'aside', label: 'Meanwhile', text: 'A quiet week. Either your forms are behaving or everyone is on holiday.' },
  { kind: 'aside', label: 'Meanwhile', text: 'Nothing to report, which in this business is usually the good kind of nothing.' },
  { kind: 'aside', label: 'Meanwhile', text: 'No abandoned forms. Somewhere a contact page is quietly doing its job.' },
  { kind: 'aside', label: 'Meanwhile', text: 'Still here, still watching. That is most of the work.' },
  { kind: 'aside', label: 'Meanwhile', text: 'Slow days are when the follow-ups you have been putting off actually get made.' },
]

/**
 * Stable through a day, different the next, never the same twice in one read.
 *
 * Two different silences, and the first version of this treated them as one.
 *
 * An account with somebody sitting uncalled, or a snippet that broke after
 * it had been working, is in trouble. Nothing light belongs on that panel.
 *
 * An account with nothing installed and nothing captured is not in trouble,
 * it is new, and a tip is the most useful thing the panel can hold. Muting
 * it there left a brand new customer staring at two sentences, which is the
 * opposite of what this was for.
 *
 * So the jokes go quiet whenever anything is off. The tips and the context
 * only go quiet when there is something at stake.
 */
function pickFillers(d: SummaryInput, howMany: number): Line[] {
  if (howMany <= 0) return []

  // captureKnown matters as much as capturing. The install check is its own
  // fetch and lands a second or two after the page. Treating "not answered
  // yet" as healthy meant a read opened with five slides and then collapsed
  // to two the moment the check came back saying the snippet was down.
  if (!d.captureKnown) return []

  // People waiting with money on them. Nothing else belongs here.
  if (d.hotUncontacted > 0) return []

  // A fault on an account that had been working is a bad moment to be funny.
  const regression = !d.capturing && d.captured > 0
  if (regression) return []

  const allowAsides = d.capturing
  const pool = FILLERS.filter(f => allowAsides || f.kind !== 'aside')
  if (pool.length === 0) return []

  const day = Math.floor(Date.now() / 86400000)
  const out: Line[] = []
  const used = new Set<number>()
  for (let i = 0; i < howMany; i++) {
    let n = (day * 7 + i * 5) % pool.length
    while (used.has(n)) n = (n + 1) % pool.length
    used.add(n)
    const f = pool[n]
    out.push({ id: 'filler-' + f.kind + '-' + n, kind: f.kind, label: f.label, runs: [{ t: f.text }] })
  }
  return out
}

/**
 * Seven slots: what happened, what it is worth, where it stands, how hard
 * they tried, when it happened, what they were holding, and where they came
 * from. A slot with nothing true to say is left out rather than filled.
 *
 * An account with real traffic fills most of them. A quiet one is topped up
 * to MIN_SLIDES with something worth reading rather than an invented metric.
 */
const MIN_SLIDES = 5
export function summarise(d: SummaryInput): Line[] {
  const out: Line[] = []
  for (const slot of ['what', 'worth', 'state', 'effort', 'timing', 'device', 'source'] as const) {
    const best = CANDIDATES
      .filter(c => c.slot === slot && c.when(d))
      .sort((a, b) => b.rank(d) - a.rank(d))[0]
    if (best) out.push({ id: best.id, runs: best.runs(d) })
  }
  // Filler only ever tops up to the floor; it never displaces a fact and it
  // never pads a read that already has plenty to say.
  return out.concat(pickFillers(d, MIN_SLIDES - out.length))
}

/** The quieter line underneath, for context that is not headline material. */
export function footnote(d: SummaryInput): Run[] | null {
  if (d.liveNow > 0) {
    return [
      { t: `${d.liveNow} ${plural(d.liveNow, 'person is', 'people are')} on your site right now`, em: true },
      { t: '. ' },
      { t: d.botsHidden > 0
          ? `${d.botsHidden} automated ${plural(d.botsHidden, 'submission is', 'submissions are')} hidden from these numbers.`
          : 'Nothing has been captured from them yet.' },
    ]
  }
  if (d.botsHidden > 0) {
    return [{ t: `${d.botsHidden} automated ${plural(d.botsHidden, 'submission is', 'submissions are')} hidden from these numbers.` }]
  }
  if (!d.comparable) {
    return [{ t: 'Every lead on the account, with no earlier period to compare against.' }]
  }
  return null
}

// A conversion without a recorded sale still counts, but contributes no dollars.
export function recordedSale(row: { status: string | null; converted_value?: number | null }): number {
  const value = Number(row.converted_value)
  return row.status === 'converted' && Number.isFinite(value) && value > 0 ? value : 0
}

// Monetary totals use cents. A sale is a separate fact from a cash receipt.
export type OutcomeKind = 'reply' | 'booking' | 'payment'
export type Outcome = {kind:OutcomeKind;at:string;source:string;cents:number;voided:boolean}
export const outcomeSources:Record<OutcomeKind,string[]> = {
  reply:['Email','Phone','Text message','CRM'],
  booking:['Calendar','Booking system','CRM'],
  payment:['Paid invoice','Payment processor','Receipt'],
}
export type RevenueRow = {
  status:string|null; suspected_bot?:boolean|null; disqualified_at?:string|null
  suppressed_at?:string|null; estimated_value:number|null; converted_value?:number|null
  proof_events?:Outcome[]|null
}
export function eligibleInquiry(l:RevenueRow){
  return !l.suspected_bot && !l.disqualified_at && l.status!=='submitted'
}
export function historyOf(l:RevenueRow):Outcome[]{
  if(!Array.isArray(l.proof_events))return []
  return l.proof_events.filter(e=>e && Object.prototype.hasOwnProperty.call(outcomeSources,e.kind)
    && outcomeSources[e.kind].includes(e.source) && Number.isFinite(Date.parse(e.at))
    && Number.isSafeInteger(e.cents) && e.cents>=0 && typeof e.voided==='boolean')
}
export function currentOutcome(l:RevenueRow,kind:OutcomeKind){
  const event=historyOf(l).reverse().find(e=>e.kind===kind)
  return event&&!event.voided?event:null
}
export function paidCents(l:RevenueRow){
  return eligibleInquiry(l)?currentOutcome(l,'payment')?.cents??0:0
}
export function saleCents(l:RevenueRow){
  return eligibleInquiry(l)?Math.round(recordedSale(l)*100):0
}
export function isOpenPipeline(l:RevenueRow){
  return eligibleInquiry(l)&&!l.suppressed_at&&['open','abandoned','contacted'].includes(l.status ?? '')&&!paidCents(l)
}
export function pipelineCents(l:RevenueRow){
  if(!isOpenPipeline(l))return 0
  const cents=Math.round(Number(l.estimated_value)*100)
  return Number.isSafeInteger(cents)&&cents>0?cents:0
}
export function sumDollars(rows:RevenueRow[],cents:(l:RevenueRow)=>number){
  return rows.reduce((n,l)=>n+cents(l),0)/100
}

// This is list-price MRR, not a payment or invoice total.
const monthlyPrices: Record<string, number> = { essentials: 197, pro: 397, group: 897, enterprise: 1997 }
export function subscriptionMRR(rows: Array<{active:boolean|null;stripe_subscription_id?:string|null;plan?:string|null}>) {
  return rows.reduce((total, row) => {
    const plan = (row.plan ?? '').toLowerCase()
    if (!row.active || !row.stripe_subscription_id || !Object.prototype.hasOwnProperty.call(monthlyPrices, plan)) return total
    return total + monthlyPrices[plan]
  }, 0)
}
