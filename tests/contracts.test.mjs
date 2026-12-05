import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { sources, read, linesOf } from './_helpers.mjs'

/**
 * Rules the code has to keep. Every one of these is a bug that shipped.
 */

test('no API route trusts a client_id from the URL', () => {
  // /api/live-visitors and /api/live-visitors-list each took a client_id off
  // the query string and ran it against the database with no authentication,
  // so any account UUID read any other account's live visitor stream.
  const offenders = []
  for (const f of sources()) {
    if (!f.path.startsWith('app/api/')) continue
    if (!/searchParams\.get\(['"]client_id['"]\)/.test(f.text)) continue
    const authed = /x-recapture-key|api_key|CRON_SECRET|validateAdminToken|Authorization/.test(f.text)
    if (!authed) offenders.push(f.path)
  }
  assert.deepEqual(offenders, [],
    'these read a client_id from the URL with nothing authenticating the caller:\n  ' +
    offenders.join('\n  '))
})

test('every response from /api/track carries the CORS header', () => {
  // Without it a browser reports a 403 as an opaque CORS failure, so
  // "Domain not authorized" and "Invalid API key" were invisible on a client
  // site: the install looked healthy and gave nobody a reason why.
  const t = read('app/api/track/route.ts')
  const returns = [...t.matchAll(/return\s+(?:NextResponse\.json|fail|new NextResponse)\(/g)].length
  const withCors = (t.match(/headers:\s*CORS|headers:\s*\{\s*'Access-Control-Allow-Origin'/g) || []).length
  const viaFail = (t.match(/return\s+fail\(/g) || []).length
  assert.ok(returns > 0, 'no returns found; did the route move?')
  assert.equal(
    withCors + viaFail, returns,
    `${returns} responses but only ${withCors + viaFail} carry CORS. ` +
    'Every refusal has to be readable in a browser, not just the successes.'
  )
})

test('the tracker classifies fields by their label, not only their attributes', () => {
  // A page builder names inputs form_fields[field_364cccd] and puts the only
  // readable words in a <label>. Without this the classifier returned 'other'
  // for everything, no contact field was ever found, and the account reported
  // visitors while capturing nothing.
  const js = read('public/track.js')
  assert.match(js, /function labelTextFor/, 'labelTextFor is gone')
  assert.match(js, /aria-labelledby/, 'aria-labelledby no longer consulted')
  assert.match(js, /classifyAgainst\(hay \+ ' ' \+ label\)/,
    'classifyField no longer falls back to the label')
  // and it must stay a fallback for <input> only, or a textarea asking for an
  // email would store the whole free-text answer
  assert.match(js, /\(el\.tagName \|\| ''\)\.toUpperCase\(\) !== 'INPUT'/,
    'the label fallback is no longer restricted to <input>')
})

test('the first and last name split reads the same sources as the classifier', () => {
  // Reading labels for classification but not for the name split made the
  // surname overwrite the given name: the lead arrived called "Carter".
  const js = read('public/track.js')
  const block = js.slice(js.indexOf('Forms often split first and last'))
  assert.ok(block, 'name split block not found')
  const hay = block.slice(0, block.indexOf('isFirst'))
  assert.match(hay, /labelTextFor\(el\)/, 'the name split no longer reads the label')
  assert.match(hay, /el\.placeholder/, 'the name split no longer reads the placeholder')
})

test('the tracker never stores free text', () => {
  // Contact fields only. A "describe your legal matter" box must never be
  // transmitted or stored.
  const js = read('public/track.js')
  assert.match(js, /if \(key && type !== 'other'\) self\.formData\[key\] = val/,
    'formData no longer filtered to classified contact fields')
})

test('the feature rail cannot be orphaned by adding a feature', () => {
  // Three places used to hardcode a tab count: the grid columns, a comment,
  // and the panel's order. The grid said six while the component rendered
  // seven, so the last tab wrapped; then the panel's order tied with the
  // last tab and pushed it down again.
  //
  // The desktop layout does not count any more. The index is column one and
  // the panel is told to span every row, so an eighth feature cannot
  // orphan it. This asserts the layout stays count-independent rather than
  // asserting a number that has to be kept in step by hand.
  const css = read('app/components/feature-showcase.css')
  // deliberately not `1 / -1`: that resolves against the explicit grid,
  // which declares no rows, so it collapses to row 1
  assert.match(css, /\.fs \.fs-stage\s*\{[^}]*grid-row:\s*1\s*\/\s*span\s+\d+/,
    'the panel no longer spans every row, so the number of tabs can orphan it again')
  assert.doesNotMatch(css, /\.fs \.fs-stage\s*\{[^}]*grid-row:\s*1\s*\/\s*-1/,
    'grid-row: 1 / -1 collapses to row 1 here, because no explicit rows are declared')
  assert.match(css, /\.fs \.fs-tab\s*\{[^}]*grid-column:\s*1/,
    'the tabs are no longer pinned to the index column')

  // the mobile accordion still relies on order, and the panel must come last
  const tsx = read('app/components/FeatureShowcase.tsx')
  const tabs = [...tsx.matchAll(/\{\s*key:\s*'[a-z]+',\s*n:\s*'\d+'/g)].length
  assert.ok(tabs > 0, 'no tabs parsed')
  const stage = css.match(/\.fs-stage\s*\{[^}]*order:\s*(\d+)/)
  assert.ok(stage, 'fs-stage order not found')
  assert.ok(Number(stage[1]) > tabs,
    `the panel's order is ${stage[1]} and there are ${tabs} tabs; on a phone it has to order after all of them`)
})

test('no page claims a feature that is only internal', () => {
  // Measurement integrity was deliberately kept off the site while the route
  // behind it was internal only. It ships now, so this guards the reverse:
  // the dashboard panel has to exist for the marketing to stand.
  const sells = sources().some(f =>
    /Measurement Integrity/i.test(f.text) && f.path.startsWith('app/components/FeatureShowcase'))
  if (!sells) return
  const panel = sources().some(f => f.path === 'app/components/MeasurementIntegrity.tsx')
  assert.ok(panel, 'the site sells Measurement Integrity but the panel component is gone')
})

test('every scheduled job is actually scheduled somewhere', () => {
  // Seven of eight were not, and nothing made that visible. Response Guard
  // wrote guard_started_at on every hot lead and the escalation that is the
  // whole feature had never run once. The weekly report sold on the pricing
  // page had never been sent.
  const manifest = JSON.parse(readFileSync(new URL('../cron-schedule.json', import.meta.url), 'utf8'))
  const declared = new Set(manifest.jobs.map(j => j.path))
  const onDisk = readdirSync(new URL('../app/api/cron/', import.meta.url))
    .map(d => `/api/cron/${d}`)

  const undeclared = onDisk.filter(p => !declared.has(p))
  assert.deepEqual(undeclared, [],
    'these cron routes exist with nothing recorded as scheduling them:\n  ' +
    undeclared.join('\n  ') + '\nAdd them to cron-schedule.json, with the runner that actually calls them.')

  for (const j of manifest.jobs) {
    if (j.runner === 'inline') {
      assert.ok(j.calledBy, `${j.path} is marked inline but does not say what calls it`)
    } else {
      assert.ok(j.schedule, `${j.path} has no schedule`)
    }
    assert.ok(j.why, `${j.path} does not say what it is for`)
  }

  // anything claiming the vercel runner has to really be in vercel.json
  const vercel = JSON.parse(readFileSync(new URL('../vercel.json', import.meta.url), 'utf8'))
  const inVercel = new Set((vercel.crons ?? []).map(c => c.path))
  for (const j of manifest.jobs.filter(j => j.runner === 'vercel')) {
    assert.ok(inVercel.has(j.path), `${j.path} claims the vercel runner but is not in vercel.json`)
  }
})
