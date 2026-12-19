import ts from 'typescript'
import crypto from 'node:crypto'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { test } from 'node:test'

// Exercise the actual handlers with synthetic records and no network.
function fixture() {
  const lead = {
    id: 'l1',
    client_id: 'c1',
    email: 'person@example.test',
    status: 'abandoned',
    estimated_value: 999,
  }
  const client = {
    id: 'c1',
    name: 'Fixture',
    email: 'team@example.test',
    active: true,
    plan: 'pro',
    auto_email_enabled: true,
  }
  const f = {
    lead,
    client,
    events: [],
    dnc: [],
    reports: [],
    googleOK: false,
    guard: [],
    due: [],
    weeks: [],
  }
  const db = {
    rpc: async name => ({ data: name === 'rc_guard_digest' ? f.digest : null }),
    from(table) {
      let patch,
        select,
        single = false
      const q = new Proxy(
        {},
        {
          get(_, k) {
            if (k === 'then')
              return (resolve) => {
                let data =
                  table === 'clients'
                    ? single
                      ? client
                      : [client]
                    : table === 'do_not_contact'
                      ? f.dnc
                      : single
                        ? lead
                        : select?.includes('guard_started_at')
                          ? f.guard
                          : select?.includes('email_send_after')
                            ? f.due
                            : f.weeks.shift()
                if (patch && !f.dbError) Object.assign(lead, patch)
                resolve({
                  data,
                  error:
                    patch && f.dbError
                      ? { message: 'simulated failure' }
                      : null,
                })
              }
            return (...args) => {
              if (k === 'select') select = args[0]
              if (k === 'single' || k === 'maybeSingle') single = true
              if (k === 'update') patch = args[0]
              return q
            }
          },
        },
      )
      return q
    },
  }
  const libs = {
    crypto: crypto,
    'next/server': {
      NextResponse: { json: (v, opt) => ({ ...v, http: opt?.status || 200 }) },
    },
    '@/lib/lead-auth': { authorizeLead: async () => ({ ok: true }) },
    '@supabase/supabase-js': { createClient: () => db },
    './supabase-admin': { supabaseAdmin: db },
    '@/lib/supabase-admin': { supabaseAdmin: db },
    './unsubscribe-token': { signUnsubscribeToken: () => 'fixture' },
    'retell-sdk': class { call = { list: async () => f.calls ?? [] } },
    resend: {
      Resend: class {
        emails = {
          send: async (msg) => {
            f.reports.push(msg)
            return { data: { id: 'fake' } }
          },
        }
      },
    },
  }
  const env = {
    CRON_SECRET: 'fixture',
    RETELL_API_KEY: 'fixture',
    RESEND_API_KEY: 'test',
    GOOGLE_ADS_DEVELOPER_TOKEN: 'test',
    GOOGLE_OAUTH_CLIENT_ID: 'test',
    GOOGLE_OAUTH_CLIENT_SECRET: 'test',
    TWILIO_ACCOUNT_SID: 'test',
    TWILIO_AUTH_TOKEN: 'test',
    TWILIO_PHONE_NUMBER: 'test',
  }
  async function fakeFetch(url, options) {
    if (url.includes('oauth2.')) return Response.json({ access_token: 'test' })
    f.events.push({ url, options })
    if (url.includes('twilio'))
      return Response.json(f.smsOK ? { sid: 'fake' } : {})
    if (url.includes('graph.facebook'))
      return Response.json({ events_received: f.metaFail ? 0 : 1 })
    if (url.includes('resend')) return Response.json({ id: 'test' })
    if (url.includes('googleads'))
      return Response.json(
        f.googleOK
          ? {
              results: [
                { conversionAction: 'customers/123/conversionActions/456' },
              ],
            }
          : { partialFailureError: { code: 3 }, results: [{}] },
      )
    throw Error('unexpected destination')
  }
  function load(path) {
    const code = ts.transpileModule(readFileSync(path + '.ts', 'utf8'), {
      compilerOptions: {
        target: ts.ScriptTarget.ES2022,
        module: ts.ModuleKind.CommonJS,
        esModuleInterop: true,
      },
    }).outputText
    const exports = {}
    new Function('exports', 'require', 'process', 'fetch', 'console', code)(
      exports,
      (k) => libs[k],
      { env },
      fakeFetch,
      { log() {}, error() {}, warn() {} },
    )
    return exports
  }
  for (const mod of ['ad-conversions', 'email', 'dashboard-summary'])
    libs['@/lib/' + mod] = load('lib/' + mod)
  f.post = (value) =>
    load('app/api/lead-converted/route').POST({
      json: async () => ({ lead_id: 'l1', converted_value: value }),
    })
  f.cron = (path, auth = true) =>
    load('app/api/cron/' + path + '/route').GET({
      headers: new Headers(auth ? { authorization: 'Bearer ' + (typeof auth === 'string' ? auth : 'fixture') } : {}),
      nextUrl: new URL('https://example.test'),
    })
  f.send = () => libs['@/lib/email'].sendEmailForLead(lead.id, true)
  f.sale = libs['@/lib/dashboard-summary'].recordedSale
  return f
}
test('Recorded sales exclude estimates and unpriced or unconverted leads', async () => {
  const f = fixture()
  const rows = [
    { ...f.lead, status: 'converted', converted_value: 125 },
    { ...f.lead, status: 'converted' },
    f.lead,
  ]
  assert.deepEqual(rows.map(f.sale), [125, 0, 0])
  f.weeks = [rows, []]
  await f.cron('weekly-report')
  assert.match(f.reports[0].html, /\$125\s*</)
  assert.match(f.reports[0].html, /1 unpriced/)
})
test('A partial failure retries only Google and leaves the purchase unconfirmed', async () => {
  const f = fixture()
  Object.assign(f.client, {
    google_ads_enabled: true,
    google_ads_customer_id: '123',
    google_ads_refresh_token: 'mock',
    google_ads_conversion_id: '456',
    meta_capi_enabled: true,
    meta_pixel_id: 'mock',
    meta_access_token: 'mock',
  })
  const result = await f.post(300)
  assert.deepEqual(result.failed, ['Google'])
  assert.equal(f.lead.converted_value, 300)
  assert.ok(!f.lead.purchase_conversion_sent)
  assert.equal(f.events.length, 3)
  const orders = f.events
    .filter((e) => e.url.includes('googleads'))
    .map((e) => JSON.parse(e.options.body).conversions[0].orderId)
  assert.deepEqual(orders, ['purchase-l1', 'purchase-l1'])
  f.googleOK = true
  assert.equal((await f.post(300)).dispatched, true)
  assert.equal(f.lead.purchase_conversion_sent, true)
  assert.equal((await f.post(300)).already_sent, true)
  assert.equal(f.events.length, 5)
})
test('A bad sale or failed write cannot dispatch a purchase', async () => {
  const f = fixture()
  for (const v of [0, -1, null, 'bad', Infinity])
    assert.equal((await f.post(v)).http, 400)
  f.dbError = true
  assert.equal((await f.post(100)).http, 500)
  assert.equal(f.events.length, 0)
})
test('Automation never marks human contact and repeated sends skip', async () => {
  const f = fixture()
  f.client.auto_mark_contacted = true
  f.due = [f.lead]
  assert.equal((await f.cron('response-guard', false)).http, 401)
  assert.equal((await f.cron('send-emails')).sent, 1)
  assert.equal(f.lead.status, 'abandoned')
  assert.equal((await f.send()).skipped, true)
  assert.equal(f.events.length, 1)
  assert.equal(f.events[0].options.headers['Idempotency-Key'], 'recovery-l1')
})
test('Suppression, terminal status, bot and account changes prevent recovery', async () => {
  for (const patch of [
    { suspected_bot: true },
    { disqualified_at: 'today' },
    ...['lost', 'contacted', 'submitted', 'converted'].map((status) => ({
      status,
    })),
  ]) {
    const f = fixture()
    Object.assign(f.lead, patch)
    assert.equal((await f.send()).skipped, true)
    assert.equal(f.events.length, 0)
  }
  const f = fixture()
  f.dnc = [{}]
  assert.equal((await f.send()).skipped, true)
  f.dnc = []
  f.client.auto_email_enabled = false
  assert.equal((await f.send()).skipped, true)
  assert.equal(f.events.length, 0)
})
test('Response Guard advances only after SMS acceptance', async () => {
  const f = fixture()
  Object.assign(f.client, {
    sms_enabled: true,
    sms_phone: 'test',
    ai_call_hours_start: 0,
    ai_call_hours_end: 25,
  })
  Object.assign(f.lead, {
    guard_level: 0,
    guard_started_at: new Date(Date.now() - 40 * 60000).toISOString(),
  })
  f.guard = [f.lead]
  await f.cron('response-guard')
  assert.equal(f.lead.guard_level, 0)
  f.smsOK = true
  await f.cron('response-guard')
  assert.equal(f.lead.guard_level, 3)
})
test('Meta zero events received is not confirmation', async () => {
  const f = fixture()
  Object.assign(f.client, {
    meta_capi_enabled: true,
    meta_pixel_id: 'mock',
    meta_access_token: 'mock',
  })
  f.metaFail = true
  assert.deepEqual((await f.post(300)).failed, ['Meta'])
  assert.ok(!f.lead.purchase_conversion_sent)
  const ids = f.events.map((e) => JSON.parse(e.options.body).data[0].event_id)
  assert.equal(ids.length, 2)
  assert.equal(ids[0], ids[1])
})
test('A closed lead clears the guard without sending an escalation', async () => {
  const f = fixture()
  f.lead.status = 'lost'
  f.guard = [f.lead]
  await f.cron('response-guard')
  assert.ok(f.lead.guard_cleared_at)
  assert.equal(f.events.length, 0)
})
test('Weekly reports keep cash, open estimates and sales separate and scope callbacks to their account', async () => {
  const f = fixture()
  const row = f.lead
  f.weeks = [[
    { ...row, estimated_value: 73.19 },
    { ...row, status: 'converted', converted_value: 15.35 },
    { ...row, status: 'converted' },
    { ...row, status: 'lost' },
    { ...row, suppressed_at: 'today' },
    { ...row, status: 'converted', converted_value: 700, disqualified_at: 'today' },
    { ...row, proof_events: [{ kind:'payment', source:'Receipt', cents:300, at:'2026-01-01', voided:false }] },
  ], []]
  f.calls = ['c1', 'c2', null].map(id => ({
    metadata: id ? { recapture_client_id: id } : undefined,
    start_timestamp: Date.now() - 1000,
    call_analysis: {call_summary: 'summary-for-' + id},
  }))
  await f.cron('weekly-report')
  const report = f.reports[0]
  assert.match(report.subject, /6 leads captured, \$73\.19 estimated pipeline/)
  assert.match(report.html, /\$15\.35\s*</)
  assert.match(report.html, /1 unpriced/)
  assert.match(report.html, /summary-for-c1/)
  assert.doesNotMatch(report.html, /summary-for-(c2|null)/)
  assert.match(f.reports[1].subject, /\$0\/mo estimated MRR/)
})

test('Monday briefing counts a subscribed group account at its plan price', async () => {
  const f = fixture()
  Object.assign(f.client, { stripe_subscription_id: 'sub_fixture', plan: 'group' })
  f.weeks = [[f.lead], []]
  await f.cron('weekly-report')
  assert.match(f.reports[1].subject, /\$897\/mo estimated MRR/)
})
test('Scheduled guard authenticates only its own key and never drains delayed email', async () => {
  const f = fixture()
  const key = crypto.randomBytes(32).toString('hex')
  f.digest = crypto.createHash('sha256').update(key).digest('hex')
  f.due = [f.lead]
  assert.equal((await f.cron('response-guard', '0'.repeat(64))).http, 401)
  assert.equal((await f.cron('response-guard', key)).http, 200)
  assert.equal(f.events.length, 0)
  f.digest = null
  assert.equal((await f.cron('response-guard', key)).http, 401)
})
