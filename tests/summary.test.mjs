import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { ROOT } from './_helpers.mjs'

/**
 * The opening read on the dashboard. These are the states a real account
 * actually passes through, and each one has to produce sentences that are
 * true, grammatical and not contradictory.
 *
 * The engine is compiled through tsx so the test runs the real module
 * rather than a copy that can drift away from it.
 */
const run = (input) => {
  const code = `
    import { summarise, footnote } from './lib/dashboard-summary.ts'
    const d = ${JSON.stringify(input)}
    const text = summarise(d).map(l => ({ id: l.id, s: l.runs.map(r => r.t).join('') }))
    const fn = footnote(d)
    process.stdout.write(JSON.stringify({ text, footnote: fn ? fn.map(r => r.t).join('') : null }))
  `
  const out = execFileSync('npx', ['--yes', 'tsx', '--eval', code], { cwd: ROOT, encoding: 'utf8' })
  return JSON.parse(out.slice(out.indexOf('{')))
}

const base = {
  periodLabel: 'Last 30 days', comparable: true,
  captured: 0, prevCaptured: 0, pipeline: 0, emailed: 0, converted: 0, recovered: 0,
  liveNow: 0, hotUncontacted: 0, hotValue: 0, daysSinceLastCapture: null,
  capturing: true, captureKnown: true, botsHidden: 0, returning: 0,
  completionPct: 0, avgSeconds: 0, peakHour: null, peakCount: 0,
  afterHoursPct: 0, mobilePct: 0, topChannel: null, topChannelPct: 0,
  worstField: null, worstFieldPct: 0,
}

test('a brand new account is told what to do, not shown four zeroes', () => {
  const r = run({ ...base, capturing: false })
  assert.equal(r.text[0].s, 'Nothing is being captured yet.')
  assert.ok(r.text.some(l => /Add the snippet/.test(l.s)), JSON.stringify(r))
  assert.ok(!r.text.some(l => /\$0/.test(l.s)), 'never opens on a zero')
})

test('a quiet period says so in plain words', () => {
  const r = run({ ...base, captured: 0 })
  assert.equal(r.text[0].s, 'Nobody abandoned a form in the last 30 days.')
})

test('one lead reads as one person, not 1 people', () => {
  const r = run({ ...base, captured: 1, pipeline: 1200, emailed: 1 })
  assert.equal(r.text[0].s, '1 person started your form and left.')
  assert.equal(r.text[2].s, '1 was emailed. None closed.')
})

test('growth and decline are both stated against the prior period', () => {
  const up = run({ ...base, captured: 12, prevCaptured: 4, pipeline: 9000 })
  assert.match(up.text[0].s, /^12 people started your form and left, up from 4\.$/)
  const down = run({ ...base, captured: 3, prevCaptured: 20, pipeline: 2000 })
  assert.match(down.text[0].s, /down from 20\.$/)
})

test('recorded sales outrank open estimates without implying a cash receipt', () => {
  const r = run({ ...base, captured: 6, pipeline: 8000, recovered: 5000, converted: 2, emailed: 6 })
  assert.equal(r.text[1].s, '$5,000 in recorded sales.')
  assert.equal(r.text[2].s, '2 of them have closed so far.')
  const open = run({ ...base, captured: 6, pipeline: 1450.25, recovered: 0, converted: 0, emailed: 6 })
  assert.equal(open.text[1].s, '$1,450.25 in estimated open pipeline.')
})

test('a broken snippet outranks everything else in the last slot', () => {
  const r = run({ ...base, captured: 4, pipeline: 4700, emailed: 2, capturing: false, daysSinceLastCapture: 15, hotUncontacted: 1 })
  assert.equal(r.text[2].s, 'The snippet has stopped answering, and nothing new has arrived in 15 days.')
})

test('hot leads nobody called are surfaced when capture is healthy', () => {
  const r = run({ ...base, captured: 9, pipeline: 12000, emailed: 9, hotUncontacted: 3, hotValue: 6000 })
  assert.equal(r.text[2].s, '3 of them are worth calling today and nobody has.')
})

test('All time does not claim a comparison it does not have', () => {
  const r = run({ ...base, comparable: false, captured: 46, prevCaptured: 0, pipeline: 53600, emailed: 2 })
  assert.equal(r.text[0].s, '46 people started your form and left.')
  assert.ok(!/up from|down from/.test(JSON.stringify(r.text)))
  assert.match(r.footnote, /no earlier period to compare/)
})

test('never more than seven slides, and never an empty one', () => {
  for (const d of [
    { ...base },
    { ...base, capturing: false },
    { ...base, captured: 46, pipeline: 53600, emailed: 2, converted: 1, recovered: 5000, liveNow: 2, botsHidden: 42, returning: 3 },
  ]) {
    const r = run(d)
    assert.ok(r.text.length <= 7, 'at most seven slides')
    for (const l of r.text) assert.ok(l.s.trim().length > 0, 'no empty line')
  }
})

/**
 * Filler. Only ever in a slot that had nothing true to put in it, never
 * while something is wrong, and always carrying its own kind so the panel
 * can set it apart from a figure.
 */
test('a quiet week gets something worth reading instead of an invented metric', () => {
  const r = run({ ...base, periodLabel: 'Last 7 days', captured: 0 })
  assert.equal(r.text.length, 5)
  assert.equal(r.text[0].s, 'Nobody abandoned a form in the last 7 days.')
  assert.ok(r.text.slice(1).every(l => /^filler-/.test(l.id)), JSON.stringify(r.text))
})

test('nothing light when a working snippet breaks', () => {
  const r = run({ ...base, capturing: false, captured: 4, pipeline: 4700, emailed: 2, daysSinceLastCapture: 15 })
  assert.ok(!r.text.some(l => /^filler-/.test(l.id)), 'no filler during a regression')
})

/**
 * A new account and a broken one are two different silences. Muting the tips
 * on both left a brand new customer staring at two sentences, which is the
 * opposite of what the tips are for.
 */
test('a new account gets tips, and still no jokes', () => {
  const r = run({ ...base, capturing: false, captured: 0 })
  assert.equal(r.text.length, 5)
  const filler = r.text.filter(l => /^filler-/.test(l.id))
  assert.ok(filler.length === 3, `expected 3 filler lines, got ${filler.length}`)
  assert.ok(!filler.some(l => /^filler-aside/.test(l.id)),
    'nothing jokey while the snippet is not answering')
})

test('a healthy quiet week is allowed the lighter ones', () => {
  const r = run({ ...base, captured: 0, prevCaptured: 3 })
  assert.ok(r.text.some(l => /^filler-aside/.test(l.id)))
})

test('nothing light while somebody is sitting uncalled', () => {
  const r = run({ ...base, captured: 2, pipeline: 30000, emailed: 2, hotUncontacted: 2, hotValue: 30000 })
  assert.ok(!r.text.some(l => /^filler-/.test(l.id)), 'no filler while leads are waiting')
})

test('filler never displaces a fact', () => {
  const r = run({
    ...base, captured: 24, prevCaptured: 14, pipeline: 41000, emailed: 24, converted: 3, recovered: 9000,
    completionPct: 52, avgSeconds: 390, peakHour: '12 PM', peakCount: 6,
    afterHoursPct: 38, mobilePct: 71, topChannel: 'Paid search', topChannelPct: 62,
    worstField: 'Phone', worstFieldPct: 61,
  })
  assert.ok(r.text.length >= 5, 'a busy account fills the slides on its own')
  assert.ok(!r.text.some(l => /^filler-/.test(l.id)), 'real sentences leave no room')
})

test('filler lines are never repeated within one read', () => {
  const r = run({ ...base, captured: 0 })
  const ids = r.text.filter(l => /^filler-/.test(l.id)).map(l => l.id)
  assert.equal(new Set(ids).size, ids.length)
})

test('a busy account fills five to seven slides from its own behaviour', () => {
  const r = run({
    ...base, captured: 31, prevCaptured: 18, pipeline: 88000, emailed: 31, converted: 4, recovered: 21000,
    completionPct: 48, avgSeconds: 403, peakHour: '12 PM', peakCount: 9,
    afterHoursPct: 41, mobilePct: 68, topChannel: 'Paid search', topChannelPct: 57,
    worstField: 'Phone', worstFieldPct: 64, liveNow: 2,
  })
  assert.ok(r.text.length >= 5 && r.text.length <= 7, `got ${r.text.length}`)
  const all = r.text.map(l => l.s).join(' ')
  assert.match(all, /stop at Phone/)
  assert.match(all, /before 8am or after 6pm/)
  assert.match(all, /on a phone, one-handed/)
  assert.match(all, /came from paid search/)
})

test('the effort slide reads minutes and seconds, not raw seconds', () => {
  const r = run({ ...base, captured: 5, pipeline: 6000, emailed: 5, completionPct: 46, avgSeconds: 403 })
  assert.match(r.text.map(l => l.s).join(' '), /They spent 6m 43s on the form and filled in 46% of it/)
})

/**
 * The install check is its own fetch and lands a second or two after the
 * page. Before it answers, nothing light is offered at all, because the
 * alternative is a read that opens with five slides and collapses to two
 * the moment the check comes back saying the snippet is down.
 */
test('no filler is offered until the install check has answered', () => {
  const before = run({ ...base, periodLabel: 'Last 7 days', captured: 0, captureKnown: false })
  assert.ok(!before.text.some(l => /^filler-/.test(l.id)),
    'an unanswered check is not the same as a healthy one')

  const after = run({ ...base, periodLabel: 'Last 7 days', captured: 0, captureKnown: true })
  assert.ok(after.text.some(l => /^filler-/.test(l.id)))
})
