import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readdirSync, readFileSync, existsSync, statSync } from 'node:fs'
import { join, dirname, resolve } from 'node:path'
import { execFileSync } from 'node:child_process'
import { sources, read, linesOf, ROOT } from './_helpers.mjs'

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

test('a phone never opens this section on nothing', () => {
  // The real bug was never that the features were behind a control. It was
  // that on a phone the control opened on nothing: seven collapsed rows and
  // no content, so a reader scrolled past seven grey words and learned
  // nothing about the product.
  //
  // Laying all seven out instead fixed that and cost ten and a half screens
  // on a phone, which was worse. One open at a time, and never none.
  const tsx = read('app/components/FeatureShowcase.tsx')

  const tabs = [...tsx.matchAll(/\{\s*key:\s*'[a-z]+',\s*n:\s*'\d+'/g)].length
  assert.ok(tabs >= 7, `expected at least seven features, parsed ${tabs}`)

  // What has to hold is the ARRIVAL state, not that the section can never
  // be closed. The bug was landing on seven collapsed rows having read
  // nothing. A reader who taps an open row to shut it chose that, and the
  // mark on a phone is a plus that becomes a minus, so it has always
  // looked closable. Ash asked for it to actually close, and this test
  // was written before that and said it never could.
  //
  // So: the first feature is open on arrival, and only a tap can close it.
  assert.match(
    tsx,
    /useState<Key \| null>\(TABS\[0\]\.key\)/,
    'the open feature must still default to the first one'
  )
  // closing is reachable only from the click handler, never on mount or
  // from an effect, which is what would bring the empty-rows bug back
  const closes = [...tsx.matchAll(/setOpen\([\s\S]{0,160}?\bnull\b/g)]
  assert.equal(closes.length, 1, 'exactly one place may close this section')
  assert.match(
    tsx,
    /onClick=\{\(\) => \{[\s\S]{0,420}?max-width: 860px[\s\S]{0,120}?prev === t\.key \? null : t\.key/,
    'closing must be phone-only and live in the click handler'
  )

  // the panel opens under the row that was tapped, so DOM order matters
  assert.match(
    tsx,
    /<button[\s\S]{0,400}?aria-expanded=\{open === t\.key\}[\s\S]{0,900}?\{open === t\.key && \(/,
    'the stage must render straight after its own row'
  )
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

test('a phone is not held in one place for three and a half screens', () => {
  // The recovery sequence is pinned: the page stops and the cards change
  // under you. At 65% of viewport height per step that is 260% on top of
  // the screen itself, which on a 390x844 phone measured 3,040px, or 3.6
  // screens of a page that refuses to move. Ash's note on this section was
  // the same one he has given all week: less scrolling, not more.
  const src = readFileSync(new URL('../app/components/RecoverySequence.tsx', import.meta.url), 'utf8')

  const end = src.match(/end:\s*\(\)\s*=>\s*`\+=\$\{LAST \* \(window\.innerWidth <= (\d+) \? (\d+) : (\d+)\)\}%`/)
  assert.ok(end, 'the pin length no longer branches on viewport width; a phone is back on the desktop figure')

  const [, breakpoint, phone, desktop] = end.map(Number)
  assert.equal(breakpoint, 860, 'the phone branch should use the same 860px breakpoint as the rest of the page')
  assert.ok(phone < desktop, `a phone holds the page for ${phone}% per step against the desktop's ${desktop}%`)
  assert.ok(phone * 4 <= 150,
    `four steps at ${phone}% is ${phone * 4}% of the viewport on top of the pinned screen itself, ` +
    'which puts this section back over two and a half screens on a phone')
})

test('the pinned composition fits on a phone screen', () => {
  // Everything in a pinned section is above the fold or it is never seen:
  // you cannot scroll to it, because scrolling is what drives the cards.
  // The form card used to run 32px past the bottom at 390x844 and its
  // submit button was cut off for the whole length of the pin.
  const css = readFileSync(new URL('../app/components/recovery-sequence.css', import.meta.url), 'utf8')
  const phone = css.slice(css.indexOf('@media (max-width: 900px)'))

  assert.ok(/\.rseq-inner\s*\{[^}]*padding:\s*2\.5rem/.test(phone),
    'the phone padding on .rseq-inner is back above 2.5rem, which pushes the card past the fold')
  assert.ok(/\.rseq-stage\s*\{\s*min-height:\s*330px/.test(phone),
    '.rseq-stage no longer reserves the tallest card\'s height, so the stage resizes under a cross-dissolve')
  assert.ok(/body \.rseq \.rseq-field\s*\{/.test(phone),
    'the phone .rseq-field rule lost its body prefix and is being overridden by .rseq .rseq-field again')
})

test('the industries section is one accordion, not two components', () => {
  // History, because this has been three things. It was a rail driven
  // sideways by the page's vertical scroll, which clipped every card and
  // fought the thumb. That became a snap carousel with an 01-06 index.
  // Ash then asked for the desktop treatment on a phone too: one open
  // panel with the other five standing beside it as vertical strips.
  //
  // So the carousel is gone, and with it three things that only made
  // sense while it existed. Left in, the close-on-swipe rule shut any
  // industry whose position did not match a scroll offset that no
  // longer changes, which meant five of the six could not be opened.
  const src = readFileSync(new URL('../app/components/IndustryDrawers.tsx', import.meta.url), 'utf8')
  const css = readFileSync(new URL('../app/components/industry-drawers.css', import.meta.url), 'utf8')

  assert.ok(!/rail\.scrollLeft\s*=\s*next/.test(src),
    'the scroll-driven rail loop is back; it fights the thumb and clips every card')
  assert.ok(!/scroll-snap-type/.test(css), 'the carousel snap is back alongside the accordion')
  assert.ok(!/INDUSTRIES\[idx\]/.test(src),
    'the close-on-swipe rule is back; it stops five of the six opening at all')
  assert.ok(!/className="ind-marks"/.test(src),
    'the 01-06 index belonged to the carousel and now points at nothing')

  // Both breakpoints run the same accordion: strips that stand on their
  // side, and one card that grows to fill what is left.
  for (const q of ['@media (min-width: 901px)', '@media (max-width: 900px)']) {
    const block = css.slice(css.indexOf(q))
    assert.ok(block.includes('writing-mode: vertical-rl'),
      `${q} lost the vertical strips`)
  }
  assert.match(css, /@media \(max-width: 900px\)[\s\S]*?\.ind-card\.ind-active\s*\{[\s\S]{0,80}?flex: 1 1 auto/,
    'on a phone the open card no longer grows to take the remaining width')

  // and one is always open on a phone, or the section is six grey strips
  assert.match(src, /if \(!open\) setOpen\(INDUSTRIES\[0\]\.slug\)/,
    'a phone can land on this section with every panel shut')
})

test('no phone panel makes you scroll past the argument to reach the proof', () => {
  // Tab 01 is the panel the section opens on, and it was 1,700px: the
  // claim in prose, then the table that proves it, then four blocks
  // restating the claim, one sentence of it word for word. Two full
  // screens for one tab, with the other six below all of it.
  const css = readFileSync(new URL('../app/components/signal-chain.css', import.meta.url), 'utf8')
  assert.ok(/@media \(max-width: 900px\)[^}]*\{\s*\.fs-shown \.sch \{ display: none; \}/.test(css),
    'the signal chain is back on phones; tab 01 is two screens again')
})

test('nothing on a phone is too small to read or too small to hit', () => {
  // Measured at 390x844 on the live page: seven labels under 11px, the
  // smallest 9px, and eleven kinds of control under 40px tall, the
  // smallest an 8px carousel dot. Both floors live in globals.css, which
  // loads before every component stylesheet, so each selector carries a
  // body prefix or it loses on specificity and silently does nothing.
  const css = readFileSync(new URL('../app/globals.css', import.meta.url), 'utf8')

  for (const sel of ['.rseq-chip', '.fs-tab-n', '.lcd-status', '.lf-feed-head', '.ind-tag']) {
    assert.ok(css.includes(`body ${sel},`) || css.includes(`body ${sel} {`),
      `${sel} is back under the 11px floor on phones`)
  }

  // Every selector here must also exist in the markup. The first version
  // of this test asserted on .footer-trust-link, which this site has
  // never had: the rule was dead, four footer links stayed 18px tall,
  // and the test passed the whole time. A hit-area rule that matches
  // nothing is worse than no rule, because it reads as done.
  const markup = sources().filter((f) => f.path.endsWith('.tsx')).map((f) => f.text).join('\n')

  for (const sel of ['.ts-dot', '.dir-ghost', '.footer-trust-item', '.footer-bottom-link',
                     '.footer-link', '.ind-link', '.sfl-toggle', '.nav-hamburger']) {
    const cls = sel.slice(1)
    assert.ok(markup.includes(cls), `${sel} has a hit-area rule but no markup uses that class`)
    assert.ok(css.includes(`body ${sel}`), `${sel} lost its 44px hit area on phones`)
  }

  // The contact form fields were 38px: padding, not an overlay, because
  // an overlay on stacked fields reaches into its neighbour.
  assert.match(css, /body \.audit-form-input \{ min-height: 44px; \}/,
    'the contact and audit form fields are back under 44px')
  // landing.css sets .footer-trust-item at equal specificity and loads
  // after globals.css, so the body prefix is what makes this win.
  assert.match(css, /body \.footer-trust-item \{ color:/,
    'the footer trust links are back to #444 on near-black')

  // The three that cannot grow get the pad outside the box instead.
  assert.ok(/body \.ts-dot::after[\s\S]{0,400}height: 44px/.test(css),
    'the invisible hit areas are gone; the dots are an 8px target again')
})

test('nothing on a phone sits on top of something else', () => {
  // Measured at 390x844: .leak-num (a 5.5rem outlined numeral anchored
  // to the row's right edge) and .leak-mark (the circled + toggle) were
  // concentric. The outlined "0" and the outlined circle landed 9px
  // apart and the second digit was cut off by the row.
  const css = readFileSync(new URL('../app/components/leak-rows.css', import.meta.url), 'utf8')
  assert.ok(/@media \(max-width: 560px\)[\s\S]{0,200}\.dir \.leak-num \{ display: none; \}/.test(css),
    'the ghost numeral is back under the + toggle on phones')
})

test('a phone does not spend one and three quarter screens on gaps', () => {
  // Thirteen sections at 64px top and bottom is 1,472px of a 390px
  // page, nothing but space between things.
  const css = readFileSync(new URL('../app/direction.css', import.meta.url), 'utf8')
  const phone = css.slice(css.indexOf('@media (max-width: 760px)'))
  const s7 = phone.match(/--d-s7:\s*([\d.]+)rem/)
  const s6 = phone.match(/--d-s6:\s*([\d.]+)rem/)
  assert.ok(s7 && s6, 'the phone section-padding overrides are gone')
  assert.ok(parseFloat(s7[1]) <= 3, `section padding is back up to ${s7[1]}rem on phones`)
  assert.ok(parseFloat(s6[1]) <= 2.5, `the tight sections are back up to ${s6[1]}rem on phones`)
})

test('a control nobody can see is not a control', () => {
  // The two inactive testimonial dots were #333 on a #0d0d10 panel, a
  // contrast ratio of 1.5:1. Only the active pill could be seen, so
  // nothing on the page said there were three testimonials to read.
  const css = readFileSync(new URL('../app/components/testimonial-spotlight.css', import.meta.url), 'utf8')
  const m = css.match(/\.ts-dot \{[^}]*background:\s*#([0-9a-f]{3,6})/i)
  assert.ok(m, 'the inactive dot no longer sets a background')

  let hex = m[1]
  if (hex.length === 3) hex = [...hex].map(c => c + c).join('')
  const chan = n => { const c = parseInt(hex.slice(n, n + 2), 16) / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4 }
  const lum = 0.2126 * chan(0) + 0.7152 * chan(2) + 0.0722 * chan(4)
  const panel = 0.00518  // #0d0d10
  const ratio = (lum + 0.05) / (panel + 0.05)
  assert.ok(ratio >= 3, `the inactive dot is #${hex}, ${ratio.toFixed(2)}:1 against the panel; a control needs 3:1`)
})

test('the copy on the home page carries no em dashes', () => {
  // Ash reads them as the clearest tell that a page was written by an
  // AI, and this site exists not to look like one. Quotes from real
  // customers are their own words and are left exactly as given.
  for (const f of ['IndustryDrawers.tsx', 'SignalCards.tsx']) {
    const src = readFileSync(new URL('../app/components/' + f, import.meta.url), 'utf8')
    assert.ok(!src.includes('—'), `${f} has an em dash in its copy again`)
  }
})

test('the mobile menu covers the screen and the page stays put behind it', () => {
  // Measured at 390x844 with the menu open: the panel ended 89px above
  // the bottom with the hero showing through, and because it was
  // positioned against a nav that is not sticky, one flick scrolled the
  // whole menu off the top of the screen, close button with it.
  // Comments stripped: the rule carries a note explaining why it is not
  // position:fixed, and the check below would match that note.
  const css = readFileSync(new URL('../app/globals.css', import.meta.url), 'utf8')
    .replace(/\/\*[\s\S]*?\*\//g, '')
  const tsx = readFileSync(new URL('../app/components/MobileNav.tsx', import.meta.url), 'utf8')

  assert.ok(/\.nav-mobile-menu \{[\s\S]{0,900}?height: calc\(100dvh - var\(--nav-h\)\)/.test(css),
    'the menu is back to being as tall as its contents, leaving the page showing underneath')
  assert.ok(/--nav-h:\s*\d+px/.test(css), '--nav-h is gone, so the menu no longer agrees with the bar above it')

  // position:fixed looks right and is wrong: .lc-nav has a backdrop-filter,
  // which makes it the containing block for fixed descendants.
  assert.ok(!/\.nav-mobile-menu \{[\s\S]{0,400}?position: fixed/.test(css),
    'the menu is position:fixed again; the nav\'s backdrop-filter collapses it to 49px')

  assert.ok(tsx.includes('aria-expanded={open}'), 'the menu button no longer reports its state')
  assert.ok(tsx.includes("root.style.overflow = 'hidden'"),
    'the page is not locked while the menu is open, so the menu can scroll away again')
  assert.ok(tsx.includes("e.key === 'Escape'"), 'Escape no longer closes the menu')
})

test('no form field is small enough to make iOS zoom the page', () => {
  // Safari on iOS zooms the whole page in when a focused field computes
  // under 16px, and does not zoom back out. Every field on the live
  // demo, the signup, the login and both password forms was 0.9375rem,
  // so tapping the first field of any of them lurched the page and the
  // visitor had to pinch back before typing the second.
  const files = [
    'app/demo/page.tsx',
    'app/signup/page.tsx',
    'app/login/page.tsx',
    'app/forgot-password/page.tsx',
    'app/auth/reset/page.tsx',
  ]
  // A field is any line that renders or styles a text-entry control.
  const field = /<input|<textarea|<select|^\s*input:\s*\{/
  const tooSmall = /fontSize:\s*'(0?\.\d+rem|1[0-5](\.\d+)?px)'/

  for (const f of files) {
    const lines = readFileSync(new URL('../' + f, import.meta.url), 'utf8').split('\n')
    lines.forEach((line, i) => {
      if (!field.test(line)) return
      const m = line.match(tooSmall)
      assert.ok(!m, `${f}:${i + 1} puts a form field at ${m && m[1]}; under 16px iOS zooms on focus`)
    })
  }

  // The inline sizes above were right and still lost: two stylesheets
  // forced 0.92rem with !important, which beat them and the global
  // floor alike. The live page is what proved it, not the source.
  const sheets = ['app/demo/demo.css', 'app/faq/faq.css']
  for (const f of sheets) {
    const css = readFileSync(new URL('../' + f, import.meta.url), 'utf8')
      .replace(/\/\*[\s\S]*?\*\//g, '')
    // Selector first, then the block it opens: a rule about answer text
    // that merely sits near one about inputs is not a form field.
    for (const [, selector, block] of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
      if (!/\b(input|textarea|select)\b/.test(selector)) continue
      const m = block.match(/font-size:\s*(0?\.\d+rem|1[0-5](\.\d+)?px)/)
      assert.ok(!m, `${f} forces "${selector.trim()}" to ${m && m[1]}; under 16px iOS zooms on focus`)
    }
  }
})

test('the dashboard mockup is readable on a phone', () => {
  // The mockup appears on fifteen industry landing pages, all of them ad
  // destinations. Its inline sizes are deliberately small so it reads as
  // a screenshot of a UI at desktop size; at 390px they land at 8.8px in
  // #555 on near-black, so the numbers show and the labels telling you
  // what they mean do not.
  const tsx = readFileSync(new URL('../app/components/DashboardMockup.tsx', import.meta.url), 'utf8')
  const css = readFileSync(new URL('../app/globals.css', import.meta.url), 'utf8')

  for (const c of ['dm-stat-label', 'dm-section', 'dm-period', 'dm-email', 'dm-live', 'dm-pill']) {
    assert.ok(tsx.includes(c), `DashboardMockup lost the ${c} hook, so the phone override cannot reach it`)
    assert.ok(css.includes(`body .${c}`), `globals.css no longer raises ${c} on phones`)
  }
})

test('the audit bar says the whole finding on a phone', () => {
  // .sa-bar-latest is the finding the self-audit has just turned up,
  // and the only moving part of the device. At 390px it had 170px of
  // room, nowrap and an ellipsis, against text measuring 378px: every
  // phone visitor read "Platforms optimising again..." and never saw
  // which fraction, or any of the other five findings.
  const css = readFileSync(new URL('../app/components/self-audit.css', import.meta.url), 'utf8')
  const phone = css.slice(css.indexOf('@media (max-width: 860px)'))
  assert.ok(phone, 'the phone rules for the audit bar are gone')
  assert.ok(/\.sa-bar-latest \{[^}]*white-space: normal/.test(phone),
    'the finding is back to one clipped line on phones')
  assert.ok(/\.sa-bar-in \{[^}]*flex-wrap: wrap/.test(phone),
    'the bar can no longer give the finding its own row')
})

test('the feature tabs look like things you can open', () => {
  // Seven labels under a hairline, one of them white, no border, no
  // chevron and nothing moving. Ash's words: "its very much subtle and
  // wont be seen". Two signals now: the numerals share the accent so
  // the row reads as a set of controls, and a light travels the rule.
  const tsx = readFileSync(new URL('../app/components/FeatureShowcase.tsx', import.meta.url), 'utf8')
  const css = readFileSync(new URL('../app/components/feature-showcase.css', import.meta.url), 'utf8')

  assert.ok(tsx.includes('className="fs-sweep"'), 'the travelling light is gone from the markup')
  assert.ok(/is-touched/.test(tsx), 'the light no longer retires after the first click')
  assert.ok(/\.fs-grid\.is-touched \.fs-sweep \{ display: none; \}/.test(css),
    'nothing stops the light once the visitor has understood it')

  // Grey numerals were half the problem: they read as a caption.
  assert.ok(/\.fs-tab-n \{[\s\S]*?color: rgba\(255, 107, 53/.test(css),
    'the inactive numerals are back to grey, so the row reads as a label again')

  // A light that runs for someone who asked for no motion is a fault.
  const rm = css.slice(css.indexOf('@media (prefers-reduced-motion: reduce)'))
  assert.ok(/\.fs-sweep \{ display: none; \}/.test(rm),
    'the light ignores prefers-reduced-motion')
})

test('the comparison table does not make a phone read three rivals it did not ask about', () => {
  // Stacked, the matrix is one card per feature naming all four
  // columns: twenty features, eighty repetitions of the same four
  // names. On a phone the visitor picks the one tool they are
  // actually evaluating; desktop keeps the whole matrix.
  const tsx = readFileSync(new URL('../app/components/CompareMatrix.tsx', import.meta.url), 'utf8')
  const css = readFileSync(new URL('../app/components/compare-matrix.css', import.meta.url), 'utf8')

  assert.ok(tsx.startsWith("'use client'"), 'CompareMatrix is no longer a client component, so the picker cannot hold state')
  assert.ok(/data-show=\{shown\}/.test(tsx), 'the wrapper no longer reports which rival is picked')
  assert.ok(/data-i=\{i\}/.test(tsx), 'the cells lost the index the CSS hides them by')
  assert.ok(/className="cm-pick"/.test(tsx), 'the picker is gone')

  const phone = css.slice(css.lastIndexOf('@media (max-width: 860px)'))
  for (const pair of [["1", "2"], ["1", "3"], ["2", "1"], ["2", "3"], ["3", "1"], ["3", "2"]]) {
    const sel = `.cm[data-show='${pair[0]}'] .cm-row td[data-i='${pair[1]}']`
    assert.ok(phone.includes(sel), `missing ${sel}, so a rival stays visible when another is picked`)
  }
  assert.ok(/\.cm-pick \{ display: none; \}/.test(css), 'the picker is showing on desktop, where the full matrix is the point')
})

// The two signal tracks must stay on one shared scale. Built with flex
// the six-bar row stretched to the full width and read as the LARGER
// number, which inverts the claim the figure exists to make.
test('why-us signal tracks share one 18-cell scale', () => {
  const css = readFileSync('app/why-us/why-us-rebuild.css', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')
  const m = css.match(/\.wu\s+\.wu-sig-track\s*\{([^}]*)\}/)
  assert.ok(m, '.wu .wu-sig-track rule is missing')
  assert.match(m[1], /display:\s*grid/, 'signal track must be a grid, not flex')
  assert.match(m[1], /grid-template-columns:\s*repeat\(18,/, 'both tracks must span the same 18 cells')
  assert.ok(!/\.wu-sig-track\s+i[^{]*\{[^}]*flex:\s*1/.test(css), 'bars must not stretch to fill the row')
})

// Em dashes read as an AI tell. They are gone from every surface a
// visitor or a lead sees: pages, components, and the email and SMS
// copy. Developer logs and code comments are deliberately exempt,
// since nobody outside the repo reads those.
test('no em dash in anything a visitor or a lead reads', () => {
  const offenders = []
  const walk = (dir) => {
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      const p = join(dir, e.name)
      if (e.isDirectory()) { if (e.name !== 'node_modules' && e.name !== '.next') walk(p); continue }
      if (!/\.tsx?$/.test(e.name)) continue
      readFileSync(p, 'utf8').split('\n').forEach((line, i) => {
        const t = line.trim()
        if (t.includes('console.') || t.startsWith('//') || t.startsWith('*') || t.startsWith('/*')) return
        // Three notations, found one at a time the hard way: the
        // literal character, the HTML entity, and the escaped form in
        // a string, which is how four em dashes survived inside the
        // outreach emails that go out in Ash's name.
        if (line.includes('\u2014') || line.includes('&mdash;') || line.includes('\\u2014')) {
          offenders.push(`${p}:${i + 1}`)
        }
      })
    }
  }
  walk('app'); walk('lib')
  assert.deepEqual(offenders, [], `em dash in user-facing copy:\n  ${offenders.join('\n  ')}`)
})

// The site used to set small text in a family of dark greys on
// near-black: #444 at 2.03:1, #555 at 2.66, #6b6b6b at 3.72. A live
// audit of the home page alone found 29 failures. They are all one
// problem, so the floor is enforced on the value, not per selector.
//
// #787878 is exactly 4.5:1 on #0a0a0a, so any neutral grey whose
// channels average between 64 and 124 is text nobody can read. Below
// 64 is dark text on a light surface, which is a different question.
test('no small text sits in the unreadable grey band', () => {
  const BAND = (hex) => {
    let h = hex.replace('#', '')
    if (h.length === 3) h = [...h].map((c) => c + c).join('')
    if (h.length !== 6) return false
    const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16))
    if (Math.abs(r - g) > 24 || Math.abs(g - b) > 24) return false
    const avg = (r + g + b) / 3
    return avg >= 30 && avg <= 124
  }
  // --d-faint is display-only: it dresses headings at 44px and over,
  // where 3:1 is the bar, and .dir-note was moved off it.
  //
  // Not covered by this test, and deliberately so: the primary CTA is
  // white on #ff6b35 at 2.84:1 across 22 rules. Ash was shown the two
  // fixes and chose to keep it. It is a known, accepted exception, not
  // an oversight, and it is not to be raised again.
  // --sep is the one deliberately dim value: a "/" or "+" between items
  // is punctuation, and at content brightness the row reads as one
  // blob. It sits at 3.23:1 and is never used for words.
  const EXEMPT = ['--d-faint', '--sep']
  const offenders = []

  for (const { path, text } of sources(['.css', '.tsx'])) {
    text.split('\n').forEach((line, i) => {
      if (EXEMPT.some((e) => line.includes(e))) return
      // Sample email HTML shown in a placeholder renders on white in a
      // mail client, so dark text is correct there.
      if (line.includes('placeholder')) return

      // White at low alpha is the same failure wearing a different
      // notation, and the hex check cannot see it. Over #0a0a0a it
      // composites to 245a + 10, so 4.5:1 needs a of 0.449 or more.
      // A label on /about was 9px at 0.3, which is 2.59:1.
      //
      // Exempt: the giant ghost numerals used as watermarks behind
      // three sections. They run from 5rem to 9rem at 0.03 and are
      // texture, not words.
      const WATERMARK = /how-it-works\.css|steps-flow\.css|leak-rows\.css/
      for (const m of line.matchAll(/(?<![-\w])color:\s*rgba\(\s*255,\s*255,\s*255,\s*(0?\.\d+)\s*\)/g)) {
        if (WATERMARK.test(path)) break
        if (parseFloat(m[1]) < 0.45) offenders.push(`${path}:${i + 1}  white @ ${m[1]}`)
      }
      // A colour picked by a ternary never sits right after `color:`,
      // which is how #333 survived on the live demo's own dashboard. So
      // read the whole colour VALUE, not just the token after the colon,
      // and stop at the next property so a border or a background on the
      // same line is not dragged in with it.
      // color only. stroke and fill paint graphics, and a graphic's bar
      // is 3:1, not 4.5, so this band would report icons that are fine.
      // color-mix endpoints are not a final colour either.
      if (line.includes('color-mix')) return
      for (const m of line.matchAll(/(?<![-\w])color\s*[:=]/g)) {
        const rest = line.slice(m.index + m[0].length)
        const end = rest.search(/[;}]|,\s*[a-zA-Z-]+\s*:|\b(?:background|border|box-shadow|outline|fill|stroke)\s*[:=]/)
        // a var() fallback is the value used when the token is missing,
        // so it has to clear the floor too
        const value = end === -1 ? rest : rest.slice(0, end)
        for (const h of value.matchAll(/#[0-9a-fA-F]{3,6}\b/g)) {
          if (BAND(h[0])) offenders.push(`${path}:${i + 1}  ${h[0]}`)
        }
      }
    })
  }
  assert.deepEqual(offenders, [], `text in the unreadable grey band:\n  ${offenders.join('\n  ')}`)
})

// Measured live at 1024: the nav items need 1111px against 1024, so
// four of them broke onto two lines and the row went ragged. The
// hamburger does not take over until 900, which left every width from
// 901 to about 1240 showing a broken nav and nobody had measured it.
// The first version of this test asserted that three magic media-query
// strings existed. That is not the contract, and it passed happily while
// the nav was visibly broken at 1280.
//
// Two real invariants, both of which were violated:
//
// 1. The desktop row needs 1208px (1051 of links, a 117px wordmark and a
//    40px gap). Against the base 6rem padding that is a 1400px viewport,
//    so the tightened band has to reach at least that high. It stopped at
//    1240, leaving 1241 to 1399 broken, 1280 among them.
//
// 2. The band floor and the hamburger breakpoint have to meet. The bands
//    started at 901 while the hamburger only took over at 768, so 769 to
//    900 got the desktop nav at full padding: three-line links, a 124px
//    nav bar and the wordmark touching About Us. A gap between these two
//    numbers is always a broken band, whichever way it opens.
test('the desktop nav fits at laptop widths', () => {
  const globals = readFileSync(new URL('../app/globals.css', import.meta.url), 'utf8')
  const landing = readFileSync(new URL('../app/landing.css', import.meta.url), 'utf8')

  const bands = [...globals.matchAll(
    /@media \(max-width: (\d+)px\) and \(min-width: (\d+)px\) \{[\s\S]{0,400}?\.nav-desktop/g,
  )].map(m => ({ max: +m[1], min: +m[2] }))

  assert.ok(bands.length, 'the nav spacing bands are gone entirely')

  const top = Math.max(...bands.map(b => b.max))
  assert.ok(top >= 1400,
    `the nav needs 1208px of row, which is a 1400px viewport at the base ` +
    `padding, but the tightened band stops at ${top}px. Every width from ` +
    `${top + 1} to 1399 renders the nav with wrapped links.`)

  const floor = Math.min(...bands.map(b => b.min))

  // The width at or below which .nav-desktop is hidden and the hamburger shows.
  const hide = [...landing.matchAll(
    /@media \(max-width: (\d+)px\) \{\s*\.nav-desktop \{\s*display: none/g,
  )].map(m => +m[1])
  assert.ok(hide.length, 'nothing hides the desktop nav for the hamburger any more')
  const hamburger = Math.max(...hide)

  assert.strictEqual(floor, hamburger + 1,
    `the desktop nav bands start at ${floor}px but the hamburger only takes ` +
    `over at ${hamburger}px. Widths ${hamburger + 1} to ${floor - 1} fall ` +
    `through both and render the desktop nav at full padding.`)

  assert.match(globals, /body \.nav-desktop \.nav-link \{ white-space: nowrap; \}/,
    'without nowrap a nav link can break onto two lines again')
})

// Chrome Android: tapping the menu made the header vanish and the page
// stop responding. The scroll lock sets overflow:hidden on the root,
// which switches off position:sticky, so the nav fell back to its
// place in the document. Reproduced on /why-us at scrollY 2500 with
// the nav landing at -2500 and the panel at -2424, both off screen,
// on a page that could no longer be scrolled back up to reach them.
test('the nav survives the scroll lock when the menu opens', () => {
  const css = readFileSync(new URL('../app/globals.css', import.meta.url), 'utf8')
  const tsx = readFileSync(new URL('../app/components/MobileNav.tsx', import.meta.url), 'utf8')

  assert.match(css, /body \.lc-nav\.is-menu-open \{[^}]*position: fixed/,
    'the open menu no longer pins the nav, so overflow:hidden will drop it off screen again')
  assert.ok(tsx.includes("classList.add('is-menu-open')"),
    'nothing marks the nav while the menu is open')
  assert.ok(tsx.includes("classList.remove('is-menu-open')"),
    'the nav is never unmarked, so it stays fixed after the menu closes')
})

test('every public page is in the sitemap', () => {
  // The sitemap was a hand-maintained public/sitemap.xml and it had drifted:
  // nine of nineteen blog posts missing, thirty-clients listed twice, and three
  // public pages absent entirely, /paid-media among them. It generates now, but
  // the static page list is still written by hand, so this catches the next one.
  const root = new URL('../app/', import.meta.url)
  const sitemap = readFileSync(new URL('../app/sitemap.ts', import.meta.url), 'utf8')
  const listed = new Set([...sitemap.matchAll(/path:\s*'([^']+)'/g)].map(m => m[1]))

  // Areas that are deliberately not in the sitemap: private, dynamic or noindex.
  const PRIVATE = new Set([
    'dashboard', 'admin', 'settings', 'api', 'auth', 'demo-firm', 'demo-builder',
    'hero-preview', 's', 'instant-audit', 'enterprise-welcome', 'forgot-password',
    'signup', 'get-started', 'audit', 'family-law-roi', 'dashboard-tour', 'blog',
    'agency',
  ])

  const missing = []
  const walk = (dir, rel) => {
    for (const e of readdirSync(new URL(dir, root), { withFileTypes: true })) {
      if (!e.isDirectory()) continue
      if (e.name.startsWith('[') || e.name.startsWith('_')) continue
      const path = `${rel}/${e.name}`
      if (PRIVATE.has(path.split('/')[1])) continue
      let hasPage = false
      try {
        hasPage = readdirSync(new URL(`${dir}${e.name}/`, root)).includes('page.tsx')
      } catch { /* not a route dir */ }
      if (hasPage && !listed.has(path)) missing.push(path)
      walk(`${dir}${e.name}/`, path)
    }
  }
  walk('', '')

  assert.deepEqual(missing, [],
    'these public pages exist but are not in app/sitemap.ts:\n  ' + missing.join('\n  ') +
    '\nAdd them to PAGES, or add the segment to PRIVATE if they should not be indexed.')
})

// A stray brace in a stylesheet fails the Vercel build and nothing else.
// tsc does not read CSS, and the rest of this suite reads it as text, so
// a hero removal that cut one line too few shipped a broken file with
// typecheck clean and 33 of 33 passing. The build is the only thing that
// catches it, and the build cannot run locally here because the font
// fetch is blocked. So it is caught here instead.
test('every stylesheet parses', async () => {
  const postcss = (await import('postcss')).default
  const bad = []
  for (const { path, text } of sources(['.css'])) {
    try {
      postcss.parse(text, { from: path })
    } catch (err) {
      bad.push(`${path}: ${err.message}`)
    }
  }
  assert.deepEqual(bad, [], `stylesheet will not parse:\n  ${bad.join('\n  ')}`)
})

test('every route that accepts an api_key checks entitlement, not just active', () => {
  // active on its own never expires: ensureClient() sets it true and only the
  // Stripe webhook sets it false, on events that need a subscription to exist.
  // The gate first went on /api/track alone, which left visitor tracking open
  // to an account with no subscription: half a paywall.
  const GATED = [
    'app/api/track/route.ts',
    'app/api/visitor-ping/route.ts',
    'app/api/visitor-event/route.ts',
    'app/api/intercept/route.ts',
  ]
  for (const p of GATED) {
    const t = read(p)
    assert.match(t, /entitlementFailure\(/, `${p} must check entitlement`)
    assert.match(t, /\.select\('[^']*stripe_subscription_id/,
      `${p} must read stripe_subscription_id to tell a paid account apart`)
    assert.match(t, /\.select\('[^']*trial_ends_at/,
      `${p} must read trial_ends_at to tell a live trial apart`)
    assert.match(t, /\.select\('[^']*\bemail\b/,
      `${p} must read email so a comped account can be recognised`)
  }
  const lib = read('lib/entitlement.ts')
  assert.match(lib, /subscription_required/, 'the gate must have a rejection path')
  assert.match(lib, /ENTITLEMENT_COMPED_EMAILS/,
    'there must be a way to keep an account working without faking a trial')
})

test('a new client row is born with a trial window that ends', () => {
  // Without this, a row exists with active:true and no expiry, and nothing
  // downstream can distinguish an unpaid account from a paying one.
  const t = read('lib/provision.ts')
  const from = t.indexOf('.insert({')
  assert.ok(from > -1, 'ensureClient must still insert a client row')
  const insert = t.slice(from, t.indexOf('.select(', from))
  assert.match(insert, /trial_ends_at:/,
    'ensureClient must stamp trial_ends_at when it creates a row')
})

test('signup does not hand over an install key when the subscription failed', () => {
  // This branch logged to the console and fell through to /get-started, which
  // prints a working tracking script tag. A declined card produced a free
  // permanent account and showed the person no error at all.
  const t = read('app/signup/page.tsx')
  const start = t.indexOf('if (!setupRes.ok)')
  assert.ok(start > -1, 'signup must still handle a failed subscription setup')
  const branch = t.slice(start, t.indexOf("router.replace('/get-started')", start))
  assert.match(branch, /\breturn\b/,
    'a failed subscription setup must stop, not continue to the install page')
  assert.match(branch, /setError\(/,
    'a failed subscription setup must be shown to the person, not only logged')
})

test('no API route trusts a client_id from the request body either', () => {
  // The sibling test above covers client_id on the query string. /api/webhook
  // took it from the JSON body instead, and so slipped past: 24 lines, no
  // authentication, and it set clients.webhook_url for whatever id it was
  // handed. Any account UUID would have redirected that client's captured
  // leads, names, emails and phone numbers included, to another server.
  const offenders = []
  const FROM_BODY = [
    /const\s*\{[^}]*\bclient_id\b[^}]*\}\s*=\s*await\s+req(uest)?\.json\(\)/,
    /\bbody\.client_id\b/,
    /\bargs\.client_id\b/,
  ]
  for (const f of sources()) {
    if (!f.path.startsWith('app/api/')) continue
    if (!FROM_BODY.some(re => re.test(f.text))) continue
    const authed = /x-recapture-key|api_key|CRON_SECRET|validateAdminToken|Authorization|webhookAuthFailure|auth\.getUser|getSession/.test(f.text)
    if (!authed) offenders.push(f.path)
  }
  assert.deepEqual(offenders, [],
    'these take a client_id from the body with nothing to prove the caller owns it:\n  ' +
    offenders.join('\n  '))
})

test('every webhook Retell can call checks the shared secret first', () => {
  // All three sent something real on behalf of the business: email from the
  // ReCapture domain, SMS billed to the Twilio account, and opt-out rows that
  // can suppress a client's own leads. None of them authenticated at all. The
  // Authorization headers already in these files are outbound Twilio
  // credentials, not inbound checks, which is why a grep for auth looked fine.
  // send-followup and opt-out were deleted on 11 Dec 2026: a check of every
  // agent in the Retell account showed send_followup_sms was the only function
  // configured and the agent-level webhook URL was empty, so those two were
  // live URLs that nothing called. This covers whatever remains.
  const ROUTES = ['app/api/marissa/send-followup-sms/route.ts']
  for (const p of ROUTES) {
    const t = read(p)
    const gate = t.indexOf('webhookAuthFailure(')
    assert.ok(gate > -1, `${p} must check the shared secret`)
    // and it has to run before anything is sent, written or spent
    for (const act of ['.insert(', '.update(', 'resend', 'fetch(']) {
      const at = t.indexOf(act, t.indexOf('export async function POST'))
      if (at > -1) {
        assert.ok(gate < at,
          `${p} checks the secret after it already does "${act}"`)
      }
    }
  }
})

test('no route accepts a bearer token when CRON_SECRET is unset', () => {
  // Twelve routes compared the header against `Bearer ${process.env.CRON_SECRET}`
  // without first checking the variable exists. Unset, that expression is the
  // literal string "Bearer undefined", which anyone can send. Production has
  // the secret, so this was latent there, but a preview deployment that does
  // not inherit it would have exposed every one of these: sending email and
  // SMS, exporting company lists, running the outreach queue.
  const offenders = []
  const REFUSES_WHEN_UNSET =
    /if\s*\(\s*!\s*CRON_SECRET\s*\|\||!process\.env\.CRON_SECRET\s*\|\|/
  for (const f of sources()) {
    if (!f.path.startsWith('app/api/')) continue
    if (!/CRON_SECRET/.test(f.text)) continue
    if (!/!==|!=/.test(f.text)) continue
    if (REFUSES_WHEN_UNSET.test(f.text)) continue
    offenders.push(f.path)
  }
  assert.deepEqual(offenders, [],
    'these let "Bearer undefined" through when the secret is missing:\n  ' +
    offenders.join('\n  '))
})

test('no secret falls back to a value committed in this repository', () => {
  // The unsubscribe token was signed and verified with
  // 'recapture-fallback-secret-change-me' whenever no secret was configured.
  // A signing key that is readable in the source is not a key: anyone could
  // forge a token for any lead id and unsubscribe addresses that were not
  // theirs. An empty-string fallback is fine, because it cannot sign anything.
  const offenders = []
  const PATTERN = /process\.env\.[A-Z0-9_]*(SECRET|KEY|TOKEN|PASSWORD)[A-Z0-9_]*\s*(\|\||\?\?)\s*'([^']+)'/g
  for (const f of sources()) {
    for (const m of f.text.matchAll(PATTERN)) {
      const fallback = m[3]
      // chained env lookups are not a literal fallback
      if (fallback.startsWith('process.env')) continue
      offenders.push(`${f.path}: falls back to '${fallback}'`)
    }
  }
  assert.deepEqual(offenders, [],
    'a secret with a hard-coded fallback is a published secret:\n  ' +
    offenders.join('\n  '))
})

test('no route acts on a lead id from the body without proving who is asking', () => {
  // /api/leads/delete got this right: it refuses a batch spanning two clients
  // and checks the session owns the client. Its siblings did not.
  // /api/leads/disqualify and /api/lead-converted took a lead_id and acted on
  // it with the service-role client, so row-level security did not apply
  // either. Both push to Meta and Google, so an unauthenticated caller with a
  // lead id could file conversions at a value of their choosing against a
  // client's pixel, or suppress real people from their audiences.
  const offenders = []
  for (const f of sources()) {
    if (!f.path.startsWith('app/api/')) continue
    const fromBody =
      /\{[^}]*\b(lead_id|leadId|leadIds)\b[^}]*\}\s*=\s*(await\s+)?(request|req)\.json\(\)/.test(f.text) ||
      /\bbody\.(lead_id|leadId|leadIds)\b/.test(f.text)
    if (!fromBody) continue
    const authed = /authorizeLead\(|auth\.getUser\(|\bapi_key\b|CRON_SECRET|webhookAuthFailure/.test(f.text)
    if (!authed) offenders.push(f.path)
  }
  assert.deepEqual(offenders, [],
    'these act on a lead id with nothing to prove the caller may touch it:\n  ' +
    offenders.join('\n  '))
})

test('a lead is authorised before anything reaches an ad platform', () => {
  // Checking ownership after the conversion has already been filed would be
  // no check at all.
  for (const f of sources()) {
    if (!f.path.startsWith('app/api/')) continue
    const gate = f.text.indexOf('authorizeLead(')
    if (gate === -1) continue
    for (const send of ['sendMetaConversion(', 'sendGoogleConversion(', 'sendGoogleAdjustment(', 'addToSuppressionAudience(']) {
      // the import line names it too, so look only after the handler starts
      const from = f.text.indexOf('export async function POST')
      const at = f.text.indexOf(send, from)
      if (at > -1) {
        assert.ok(gate < at, `${f.path} calls ${send} before it authorises the lead`)
      }
    }
  }
})

test('every public endpoint that spends money per call is rate limited', () => {
  // /api/form-audit fetched a URL from the request, sent the page to the
  // Anthropic API and emailed the report to an address also from the request,
  // with nothing limiting how often. A loop against it spends on two services
  // and delivers mail to whoever it names. /api/audit-request sends Twilio SMS
  // the same way. The limiter lived inside /api/contact, so only that one had
  // it, and lib/form-security.ts claimed in a comment to cover form-audit,
  // which never imported it.
  const SPENDS = /api\.anthropic\.com|api\.resend\.com|api\.twilio\.com|Resend\(/
  const AUTHED = /\bapi_key\b|CRON_SECRET|webhookAuthFailure|authorizeLead|auth\.getUser|stripe\.webhooks|X-Twilio-Signature|MARISSA_PROMPT_KEY|GADS_FEED_SECRET/
  const offenders = []
  for (const f of sources()) {
    if (!f.path.startsWith('app/api/')) continue
    if (!SPENDS.test(f.text)) continue
    if (AUTHED.test(f.text)) continue          // not public
    if (/isRateLimited\(/.test(f.text)) continue
    offenders.push(f.path)
  }
  assert.deepEqual(offenders, [],
    'anyone can make these spend money in a loop:\n  ' + offenders.join('\n  '))
})

test('every stylesheet a component imports actually exists', () => {
  // Twice in one day a deploy failed on this and both times typecheck and
  // the whole suite passed first, because tsc does not resolve a CSS import
  // and nothing else was looking. The second one was a route at
  // app/blog/topic/[slug]/page.tsx importing './topic.css' when the file sat
  // one directory up, so the path pointed at nothing.
  const missing = []
  for (const f of sources()) {
    for (const m of f.text.matchAll(/^\s*import\s+'(\.[^']+\.css)'/gm)) {
      const rel = m[1]
      const dir = dirname(join(ROOT, f.path))
      if (!existsSync(resolve(dir, rel))) {
        missing.push(`${f.path}: imports ${rel}, which is not there`)
      }
    }
  }
  assert.deepEqual(missing, [],
    'a stylesheet import that resolves to nothing fails the build, not the tests:\n  ' +
    missing.join('\n  '))
})

/**
 * The wordmark moved for months because the nav's size was set in six
 * places across four stylesheets: a base rule in globals, another in
 * landing.css, another in blog.css, two breakpoint one-liners, and a
 * gutter in a file only the homepage imports. Fixing one exposed the
 * next, and the first attempt at this made the homepage worse.
 *
 * The size now lives in exactly one rule, written `body .lc-nav.lc-nav`
 * so a two-class page selector cannot outrank it. This keeps it that
 * way: any other rule that sizes the nav fails here.
 */
test('only one selector sets the nav bar size', () => {
  const ALLOWED = 'body .lc-nav.lc-nav'
  const SIZES = /(^|;|\{)\s*(padding|padding-(top|right|bottom|left)|height|min-height|max-height)\s*:/
  const offenders = []

  for (const f of sources(['.css'])) {
    // crude but sufficient: selector { declarations }
    const re = /([^{}]+)\{([^{}]*)\}/g
    let m
    while ((m = re.exec(f.text))) {
      const sel = m[1].trim().replace(/\s+/g, ' ')
      const body = m[2]
      if (sel.includes(ALLOWED)) continue
      if (!SIZES.test(body)) continue
      // Only rules aimed at the bar itself. `.lc-nav > a::after` sizes a
      // tap target on the wordmark and is none of this test's business.
      const targetsBar = sel
        .split(',')
        .some(part => /\.lc-nav[^\s>+~]*$/.test(part.trim()))
      if (!targetsBar) continue
      const line = f.text.slice(0, m.index).split('\n').length
      offenders.push(`${f.path}:${line}  ${sel.slice(0, 64)}`)
    }
  }

  assert.deepEqual(offenders, [],
    'these size the nav bar, which only `body .lc-nav.lc-nav` in\n' +
    'globals.css may do. A second rule is how the wordmark started\n' +
    'moving between pages:\n  ' + offenders.join('\n  '))
})

/**
 * White text on the brand orange is 2.84:1. It needs 4.5 at button sizes
 * and does not come close, which mattered because that was the primary
 * button in the nav on every page. Near-black on the same orange is
 * 6.98:1, and /paid-media was already doing it that way, so the site
 * carried both treatments at once.
 *
 * Nothing here stops anyone using the orange; it stops white sitting on
 * top of it.
 */
test('no solid orange button uses white text', () => {
  const ORANGE_BG = /background(-color)?\s*:\s*(#ff6b35|var\(--d?-?orange\))/i
  const WHITE_FG = /(^|;|\{)\s*color\s*:\s*(#fff(f{3})?|white|rgb\(\s*255\s*,\s*255\s*,\s*255)/i
  const offenders = []

  for (const f of sources(['.css'])) {
    const re = /([^{}]+)\{([^{}]*)\}/g
    let m
    while ((m = re.exec(f.text))) {
      const body = m[2]
      if (!ORANGE_BG.test(body)) continue
      if (!WHITE_FG.test(body)) continue
      const line = f.text.slice(0, m.index).split('\n').length
      offenders.push(`${f.path}:${line}  ${m[1].trim().replace(/\s+/g,' ').slice(0,56)}`)
    }
  }

  assert.deepEqual(offenders, [],
    'white on #ff6b35 is 2.84:1 and fails at button sizes. Near-black on\n' +
    'the same orange is 6.98:1:\n  ' + offenders.join('\n  '))
})

/**
 * Everything tracked under public/ is copied into every deployment and
 * counts against Vercel's storage cap, whether or not a page links to it.
 * public/ had reached 113 MB that way: a 12 MB hero video nothing
 * referenced, a 20 MB video behind a component no page imported, and
 * blog photographs shipped at 8064px when the hero renders at 656px.
 *
 * The caps here are generous. An image above 1 MB is almost always a
 * camera original that was never resized; a video above 4 MB is almost
 * always an unnecessary resolution or an audio track on a muted loop.
 * Anything that genuinely needs to be bigger goes in ALLOW with the
 * reason written down, so the exception is a decision and not an
 * oversight.
 */
test('no oversized asset ships in public/', () => {
  // Empty on purpose. Anything added here needs the reason written down.
  const ALLOW = {}
  const CAPS = [
    [/\.(jpg|jpeg|png|webp|gif|avif|svg)$/i, 1 * 1024 * 1024, 'image'],
    [/\.(mp4|webm|mov|m4v)$/i, 4 * 1024 * 1024, 'video'],
  ]

  const listed = execFileSync('git', ['ls-files', 'public'], { cwd: ROOT, encoding: 'utf8' })
    .split('\n').filter(Boolean)

  const offenders = []
  for (const rel of listed) {
    if (rel in ALLOW) continue
    const cap = CAPS.find(([re]) => re.test(rel))
    if (!cap) continue
    const bytes = statSync(join(ROOT, rel)).size
    if (bytes > cap[1]) {
      offenders.push(
        `${rel}  ${(bytes / 1048576).toFixed(1)} MB  (${cap[2]} cap ${cap[1] / 1048576} MB)`)
    }
  }

  assert.deepEqual(offenders, [],
    'these ship in every deployment at a size no page can use:\n  ' + offenders.join('\n  '))
})

/**
 * /family-law-roi hides its background video under 820px, with a comment
 * saying it was too heavy for mobile data and battery. It was not hidden
 * in any sense a phone cares about: the src sat in the markup with
 * preload="auto", so every phone downloaded the whole file and then
 * rendered display:none over it. Measured on a 375px viewport, the page
 * pulled the video down in full.
 *
 * A video the CSS hides at a breakpoint has to get its source from
 * JavaScript, behind the same condition, or the saving is imaginary.
 */
test('no video the CSS hides on mobile ships its source in the markup', () => {
  const hiddenOnMobile = new Set()
  for (const f of sources(['.css'])) {
    const mq = /@media[^{]*max-width[^{]*\{/g
    let m
    while ((m = mq.exec(f.text))) {
      // walk to the matching close brace of the media block
      let depth = 1, i = mq.lastIndex
      while (i < f.text.length && depth > 0) {
        if (f.text[i] === '{') depth++
        else if (f.text[i] === '}') depth--
        i++
      }
      const block = f.text.slice(mq.lastIndex, i)
      const rule = /([^{}]+)\{([^{}]*)\}/g
      let r
      while ((r = rule.exec(block))) {
        if (!/display\s*:\s*none/i.test(r[2])) continue
        for (const cls of r[1].matchAll(/\.([A-Za-z0-9_-]+)/g)) hiddenOnMobile.add(cls[1])
      }
    }
  }

  const offenders = []
  for (const f of sources(['.tsx', '.jsx'])) {
    for (const tag of f.text.matchAll(/<video\b[\s\S]*?(?:\/>|<\/video>)/g)) {
      const el = tag[0]
      const cls = /className\s*=\s*["']([^"']+)["']/.exec(el)
      if (!cls) continue
      if (!cls[1].split(/\s+/).some(c => hiddenOnMobile.has(c))) continue
      if (!/\bsrc\s*=/.test(el) && !/<source\b/.test(el)) continue
      const line = f.text.slice(0, tag.index).split('\n').length
      offenders.push(`${f.path}:${line}  .${cls[1]}`)
    }
  }

  assert.deepEqual(offenders, [],
    'these download in full on phones that never see them. Set the src from\n' +
    'an effect behind the same breakpoint check instead:\n  ' + offenders.join('\n  '))
})

/**
 * The dashboard showed Leads Captured as 4 and 46, and Recovered Revenue as
 * $0 and $5.0k, on one screen. Two causes, both of them a second copy of
 * something that should exist once.
 *
 * Three date scopes fed the page: a dropdown at the top, a chip row at the
 * bottom that silently drove the stat cards and the attribution table, and a
 * hard-coded calendar month inside the hero. And "recovered" was valued two
 * ways, estimated_value in one place and converted_value in another, so a
 * single converted lead showed as two different amounts.
 *
 * Both now have one home: windowFor() and recoveredValue(). This fails if a
 * second one grows back.
 */
test('the dashboard computes its date window and its recovered value in one place each', () => {
  const src = read('app/dashboard/page.tsx')
  const lines = linesOf(src)
  const offenders = []

  // A month boundary built by hand is a date window that bypasses windowFor().
  const inlineWindow = /new Date\(\s*now\.getFullYear\(\)\s*,\s*now\.getMonth\(\)/
  for (const { n, t } of lines) {
    if (!inlineWindow.test(t)) continue
    if (n < 200) continue // windowFor and previousWindowFor live at the top
    offenders.push(`app/dashboard/page.tsx:${n}  date window built inline`)
  }

  // Reaching for either money field directly means a second definition of
  // what a recovered lead is worth.
  // The one place allowed to read either money field is recoveredValue's own
  // body. Found by reading the function rather than by a line range, which
  // moved the first time an import was added above it.
  const inlineValue = /converted_value\s*\?\?|\.converted_value\b/
  const bodyStart = src.indexOf('function recoveredValue')
  const bodyEnd = bodyStart === -1 ? -1 : src.indexOf('\n}', bodyStart)
  const firstAllowed = bodyStart === -1 ? -1 : src.slice(0, bodyStart).split('\n').length
  const lastAllowed = bodyEnd === -1 ? -1 : src.slice(0, bodyEnd).split('\n').length + 1

  for (const { n, t } of lines) {
    if (!inlineValue.test(t)) continue
    if (/^\s*(\/\/|\*)/.test(t)) continue
    if (/converted_value\?:/.test(t)) continue       // the interface field
    if (n >= firstAllowed && n <= lastAllowed) continue
    offenders.push(`app/dashboard/page.tsx:${n}  recovered value read directly`)
  }

  assert.deepEqual(offenders, [],
    'route these through windowFor() and recoveredValue() so the page cannot\n' +
    'contradict itself again:\n  ' + offenders.join('\n  '))
})

/**
 * dashboard.css carried 257 literal hex values and 311 literal rgba values.
 * That is why the dashboard had no light mode: there was no single place to
 * change a colour, so a second theme meant editing 568 of them.
 *
 * Every colour now resolves through a --db-* token defined once per theme.
 * A literal that creeps back in is a colour that will look correct in
 * whichever theme its author had open and wrong in the other one.
 *
 * rgba(0, 0, 0, …) is the one exception and is allowed anywhere: scrims and
 * drop shadows are cast by the same black in both themes.
 */
test('the dashboard stylesheet holds no colour outside its token block', () => {
  const offenders0 = []
  // Four component stylesheets paint this page too, and they are the
  // reason panels stayed black under a light dashboard.
  for (const f of ['app/components/AdminNav.css', 'app/components/breakpoint-panel.css',
                   'app/components/intercept-panel.css', 'app/components/measurement-integrity.css']) {
    const t = read(f)
    linesOf(t).forEach(({ n, t: line }) => {
      for (const m of line.matchAll(/#[0-9a-fA-F]{3,8}\b/g)) offenders0.push(`${f}:${n}  ${m[0]}`)
      for (const m of line.matchAll(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/g)) {
        if (m[1] === '0' && m[2] === '0' && m[3] === '0') continue
        offenders0.push(`${f}:${n}  ${m[0]})`)
      }
    })
  }

  // Colours written into the TSX as inline styles or SVG attributes cannot
  // be reached by any stylesheet at all. 48 hex values and 7 rgba values
  // lived there, which is why the lead pills and the wordmark stayed on
  // their dark-theme colours under a light dashboard.
  for (const f of ['app/dashboard/page.tsx', 'app/components/ThemeToggle.tsx']) {
    const t = read(f)
    linesOf(t).forEach(({ n, t: line }) => {
      for (const m of line.matchAll(/#[0-9a-fA-F]{3,8}\b/g)) offenders0.push(`${f}:${n}  ${m[0]}`)
      for (const m of line.matchAll(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/g)) {
        if (m[1] === '0' && m[2] === '0' && m[3] === '0') continue
        offenders0.push(`${f}:${n}  ${m[0]})`)
      }
    })
  }

  const css = read('app/dashboard/dashboard.css')
  // The token block is the definitions themselves, which are necessarily literal.
  const end = css.indexOf('\n}', css.lastIndexOf(':root[data-theme="light"] {'))
  assert.ok(end > 0, 'the light token block should be findable')
  const body = css.slice(end)
  const offenders = offenders0

  const before = css.slice(0, end).split('\n').length - 1
  body.split('\n').forEach((t, i) => {
    const n = before + i + 1
    for (const m of t.matchAll(/#[0-9a-fA-F]{3,8}\b/g)) {
      offenders.push(`app/dashboard/dashboard.css:${n}  ${m[0]}`)
    }
    for (const m of t.matchAll(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/g)) {
      if (m[1] === '0' && m[2] === '0' && m[3] === '0') continue
      offenders.push(`app/dashboard/dashboard.css:${n}  ${m[0]})`)
    }
  })

  // The dashboard also used landing.css's tokens, which the marketing site
  // shares and which are hard-wired dark. Light mode shipped broken the
  // first time because 79 of those slipped through a hex-only sweep.
  body.split('\n').forEach((t, i) => {
    const n = before + i + 1
    for (const m of t.matchAll(/var\(\s*--(?!db-)[a-zA-Z0-9-]+/g)) {
      if (/--nav-h|--section-/.test(m[0])) continue  // layout, not colour
      offenders.push(`app/dashboard/dashboard.css:${n}  ${m[0]})`)
    }
  })

  assert.deepEqual(offenders, [],
    'these will be wrong in one of the two themes. Route them through a\n' +
    '--db-* token:\n  ' + offenders.join('\n  '))
})

/**
 * The dashboard imports landing.css after its own stylesheet, so where a
 * class name exists in both and the specificity ties, landing.css wins.
 *
 * .stat-label was one. landing.css painted it #85858d, which is 3.66:1 on
 * the light dashboard's paper, and no amount of editing the dashboard's own
 * rule changed it, because that rule was never the one being applied.
 *
 * A bare single-class selector in dashboard.css is a name claimed globally.
 * Anything that collides has to be scoped so the dashboard's rule wins on
 * its own page without reaching any other.
 */
test('no dashboard class selector is silently overridden by landing.css', () => {
  const simpleClasses = (text) => {
    const stripped = text.replace(/\/\*[\s\S]*?\*\//g, '')
    const out = new Set()
    for (const m of stripped.matchAll(/([^{}]+)\{/g)) {
      for (const part of m[1].split(',')) {
        const sel = part.trim()
        const c = /^\.([a-zA-Z][\w-]*)$/.exec(sel)
        if (c) out.add(c[1])
      }
    }
    return out
  }

  const dash = simpleClasses(read('app/dashboard/dashboard.css'))
  const landing = simpleClasses(read('app/landing.css'))
  const clashes = [...dash].filter(c => landing.has(c)).sort()

  assert.deepEqual(clashes, [],
    'landing.css is imported after dashboard.css, so these lose every tie.\n' +
    'Scope them, for example body[data-db-shell="on"] .name:\n  ' + clashes.join('\n  '))
})

/**
 * The dashboard opens dark unless the person has chosen light, rather than
 * following the operating system. Somebody opening this on a phone at night
 * should not be flashed white because their laptop is set to light.
 */
test('the dashboard defaults to dark rather than the system theme', () => {
  const layout = read('app/dashboard/layout.tsx')
  assert.ok(!/prefers-color-scheme/.test(layout),
    'layout.tsx should not consult the system theme; dark is the default')
  assert.match(layout, /saved === 'light' \? 'light' : 'dark'/,
    'only an explicit stored choice of light turns the dashboard light')
})
