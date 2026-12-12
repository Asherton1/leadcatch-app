import { test } from 'node:test'
import assert from 'node:assert/strict'
import { sources, read, linesOf } from './_helpers.mjs'

/**
 * What the site tells a buyer has to match what the product does.
 *
 * Every assertion here is a real failure that shipped. The site said the AI
 * callback was in beta in four places and sold it as included in fifteen
 * others. The pricing page quoted "most clients see a 3-5x increase" for a
 * feature with no clients. A feature was listed with no tooltip because an
 * em dash in the key stopped it matching. Nothing compared any of it.
 */

const CALLBACK = /AI voice callback|AI Voice Callback/

// Pages that describe behaviour when the feature is switched on, rather than
// selling it as part of a price. They do not need the qualifier.
const DESCRIBES_NOT_SELLS = [
  'app/trust/', 'app/privacy/', 'app/terms/', 'app/settings/',
  'app/blog/', 'app/faq/', 'app/api/', 'app/admin/', 'app/dashboard',
  'app/for-legal/',
]

test('every plan claim about the AI voice callback discloses that it is beta', () => {
  const offenders = []
  for (const f of sources()) {
    if (DESCRIBES_NOT_SELLS.some(p => f.path.startsWith(p))) continue
    for (const { n, t } of linesOf(f.text)) {
      if (!CALLBACK.test(t)) continue
      // a question heading is not an offer; its answer is checked on its own line
      if (/question:|^\s*q:|work\?/.test(t)) continue
      // "no AI voice callback" is a statement about a competitor lacking it
      if (/\bno AI voice callback\b/i.test(t)) continue
      // only lines that put it inside an offer
      const sells = /\$\d|includes|Includes|per month|\/mo|plan|Plan|feature:|'[A-Z]/.test(t)
      if (!sells) continue
      if (/beta|Beta|BETA/.test(t)) continue
      offenders.push(`${f.path}:${n}`)
    }
  }
  assert.deepEqual(offenders, [],
    'these sell the AI voice callback without saying it is beta:\n  ' + offenders.join('\n  '))
})

test('no performance figure is attributed to customers of a feature that has no customers', () => {
  const offenders = []
  for (const f of sources()) {
    for (const { n, t } of linesOf(f.text)) {
      // "most clients see a 3-5x increase" and friends
      if (/\b(most|many|our)\s+(clients?|customers?)\s+(see|report|get)\b/i.test(t) &&
          /\d+\s*(-\s*\d+)?\s*(x|%|percent)/i.test(t)) {
        offenders.push(`${f.path}:${n}`)
      }
    }
  }
  assert.deepEqual(offenders, [],
    'these claim a measured customer result; it must be real and sourced:\n  ' + offenders.join('\n  '))
})

test('every feature listed on a plan resolves to a tooltip', () => {
  const t = read('app/components/plan-data.ts')
  const info = new Set(
    [...t.matchAll(/^ {2}'((?:[^'\\]|\\.)*)':/gm)].map(m => m[1].replace(/\\'/g, "'"))
  )
  const arr = name => {
    const m = t.match(new RegExp(`export const ${name}: string\\[\\] = \\[([\\s\\S]*?)\\n\\]`))
    assert.ok(m, `${name} not found`)
    return [...m[1].matchAll(/^\s+'((?:[^'\\]|\\.)*)',/gm)].map(x => x[1].replace(/\\'/g, "'"))
  }
  const listed = [...arr('PRO_FEATURES'), ...arr('GROUP_FEATURES')]
  assert.ok(listed.length > 0, 'no features parsed')
  const missing = listed.filter(f => !info.has(f))
  assert.deepEqual(missing, [], 'listed with no tooltip:\n  ' + missing.join('\n  '))
})

test('the advertised enterprise prices match what the webhook records', () => {
  const tiers = read('app/enterprise/tier-data.ts')
  const hook = read('app/api/stripe/webhook/route.ts')
  const advertised = [...tiers.matchAll(/price:\s*'\$([\d,]+)'/g)].map(m => Number(m[1].replace(/,/g, '')))
  // A tier whose page price is the word "Custom" is negotiated, so the
  // webhook holding a figure for it contradicts nothing.
  const recorded = [...hook.matchAll(/'price_[^']+':\s*\{[^}]*tier:\s*'([^']+)'[^}]*price:\s*(\d+)/g)]
    .filter(m => !/custom/i.test(m[1]))
    .map(m => Number(m[2]))
  assert.ok(recorded.length > 0, 'no non-custom prices parsed from the webhook')
  for (const p of recorded) {
    assert.ok(advertised.includes(p),
      `the webhook charges $${p} for a tier the enterprise page does not advertise at that price. ` +
      `Advertised: ${advertised.join(', ')}`)
  }
})

/**
 * How soon a buyer sees their first captured lead depends on their own
 * traffic, not on the product. Capture fires the moment someone abandons a
 * form, so a site with visitors sees one quickly and a quiet site does not.
 *
 * The site used to promise both at once: "within 48 hours" in ten places and
 * "the same day" in two, each stated as a certainty. Every one of those is a
 * promise about the customer's traffic. This requires a hedge on any line
 * that puts a clock on the first lead.
 */
const FIRST_LEAD = /\bfirst\b[^.]{0,40}\b(lead|inquiry|intake|enquiry)\b|\bsees? (a|an|your) (captured|recovered|abandoned) (lead|inquiry|intake)\b/i
const CLOCK = /\bwithin \d+ (hour|day|minute)|\bsame day\b|\bsame-day\b|\bin \d+ (hour|day)/i
const HEDGE = /\bmost\b|\busually\b|\btypically\b|\boften\b|\bmany\b|\bcan\b|\baverage\b/i

test('no page puts an unhedged clock on the first captured lead', () => {
  const offenders = []
  for (const f of sources()) {
    for (const { n, t } of linesOf(f.text)) {
      if (!FIRST_LEAD.test(t)) continue
      if (!CLOCK.test(t)) continue
      if (HEDGE.test(t)) continue
      offenders.push(`${f.path}:${n}  ${t.trim().slice(0, 110)}`)
    }
  }
  assert.deepEqual(offenders, [],
    'these promise a first-lead arrival time with no hedge, which depends on the\n' +
    'customer traffic rather than on the product:\n  ' + offenders.join('\n  '))
})

/**
 * The paid media practice is positioned as a practice with a capped roster,
 * not as a one-man show. The body copy was rewritten for that, but the page
 * metadata was missed and kept selling the opposite: the browser tab and the
 * Google result both read "run by one person", and the description promised
 * "the person you talk to is the person in the account".
 *
 * Metadata is the first thing a buyer reads and the last thing anyone thinks
 * to check, so this holds the two in agreement.
 */
const SOLO = /\brun by one person\b|\bone-person\b|\bone person\b|\bsingle operator\b|\bsolo (operator|consultant|practitioner)\b|\bthe person you talk to is the person\b|\bjust me\b/i

test('no page metadata sells the practice as one person', () => {
  const offenders = []
  for (const f of sources()) {
    for (const { n, t } of linesOf(f.text)) {
      if (!/^\s*(title|description):/.test(t)) continue
      if (!SOLO.test(t)) continue
      offenders.push(`${f.path}:${n}  ${t.trim().slice(0, 120)}`)
    }
  }
  assert.deepEqual(offenders, [],
    'page titles and descriptions are what a buyer reads in search results.\n' +
    'these describe a one-person operation, which the pages themselves no\n' +
    'longer do:\n  ' + offenders.join('\n  '))
})

/**
 * The paid media headings are where the positioning is loudest, and they were
 * written when the page was a one-man show. "I will look at the account and
 * tell you what I see" survived the rewrite to a practice and sat directly
 * under a section promising weekly account reviews.
 *
 * The founder's own origin story further down still says "I", and should: it
 * is one person's account of why the software exists. This only holds the
 * section headings, which are the practice speaking rather than the founder.
 */
const FIRST_PERSON = /(^|[^A-Za-z])I($|[^A-Za-z])|\bmy\b/

test('no paid media section heading speaks as one person', () => {
  const text = read('app/paid-media/page.tsx')
  const offenders = []
  for (const { n, t } of linesOf(text)) {
    const m = t.match(/<h2 className="pm2-h2">([^<]*)<\/h2>/)
    if (!m) continue
    if (!FIRST_PERSON.test(m[1])) continue
    offenders.push(`app/paid-media/page.tsx:${n}  ${m[1].trim()}`)
  }
  assert.deepEqual(offenders, [],
    'these headings speak as a single person on a page that sells a practice\n' +
    'with a capped roster and weekly account reviews:\n  ' + offenders.join('\n  '))
})
