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
  botsHidden: number
  returning: number            // people who came back and started again
}

export type Tone = 'plain' | 'money' | 'alarm'

/** A line is text split into runs so the figures can carry the emphasis. */
export interface Run { t: string; em?: boolean; tone?: Tone }
export interface Line { id: string; runs: Run[] }

const money = (n: number) =>
  '$' + Math.round(n).toLocaleString('en-US')

const plural = (n: number, one: string, many: string) => (n === 1 ? one : many)

/** Candidate sentences, most important first within each slot. */
interface Candidate {
  id: string
  slot: 'what' | 'worth' | 'state'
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
      { t: ' has been recovered from them.' },
    ],
  },
  {
    id: 'pipeline',
    slot: 'worth',
    when: d => d.pipeline > 0,
    rank: () => 80,
    runs: d => [
      { t: money(d.pipeline), em: true, tone: 'money' },
      { t: ' of work is sitting in them.' },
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
]

/**
 * Three lines at most: what happened, what it is worth, where it stands.
 * A slot with nothing true to say is left out rather than filled, so the
 * read is always shorter than the facts rather than longer.
 */
export function summarise(d: SummaryInput): Line[] {
  const out: Line[] = []
  for (const slot of ['what', 'worth', 'state'] as const) {
    const best = CANDIDATES
      .filter(c => c.slot === slot && c.when(d))
      .sort((a, b) => b.rank(d) - a.rank(d))[0]
    if (best) out.push({ id: best.id, runs: best.runs(d) })
  }
  return out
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
