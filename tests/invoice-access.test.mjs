import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import ts from 'typescript'

// Evaluate the production aggregations with no browser or database connected.
function load(path, imports = {}, expose = '') {
  const src = readFileSync(path, 'utf8') + expose
  const code = ts.transpileModule(src, {
    fileName: path,
    compilerOptions: {
      target: ts.ScriptTarget.ES2022,
      module: ts.ModuleKind.CommonJS,
      jsx: ts.JsxEmit.ReactJSX,
    },
  }).outputText
  const api = {}
  new Function('exports', 'require', code)(api, (key) => imports[key] || {})
  return api
}
import { createHmac, randomUUID } from 'node:crypto'
function sandbox(settings = {}) {
  const records = {
    leads: [
      { client_id: 'A', id: '1' },
      { client_id: 'B', id: '2' },
    ],
    clients: [
      { id: 'A', user_id: 'a' },
      { id: 'B', user_id: 'b' },
    ],
    proof_connections: [],
    proof_invoices: [],
    proof_requests: [],
  }
  const db = {
    auth: { getUser: async (token) => ({ data: { user: { id: token } } }) },
    from(table) {
      let rows = records[table],
        update,
        deleting = false
      return {
        eq(k, v) {
          rows = rows.filter((r) => r[k] === v)
          return this
        },
        select() {
          return this
        },
        single() {
          if (update) for (const r of rows) Object.assign(r, update)
          if (deleting)
            records[table] = records[table].filter((r) => !rows.includes(r))
          return { data: rows[0], error: rows.length !== 1 }
        },
        maybeSingle() {
          return { data: rows[0] }
        },
        is(k, v) {
          rows = rows.filter((r) => r[k] == v)
          return this
        },
        update(v) {
          update = v
          return this
        },
        delete() {
          deleting = true
          return this
        },
        lt() {
          return this
        },
        gt(k, v) {
          rows = rows.filter((r) => r[k] > v)
          return this
        },
        insert(row) {
          records[table].push({
            ...row,
            id: randomUUID(),
            expires_at: new Date(Date.now() + 600000).toISOString(),
          })
          return {}
        },
      }
    },
  }
  const origin = 'https://example.org'
  const env = {
    PROOF_INVOICES_ENABLED: 'true',
    PROOF_ORIGIN: origin,
    PROOF_CONNECT_ID: 'ca_example',
    PROOF_STRIPE_SECRET: 'sk_' + 'test_fixture',
    ...settings,
  }
  const api = {}
  const code = ts.transpileModule(
    readFileSync('app/api/proof-invoices/route.ts', 'utf8'),
    {
      compilerOptions: {
        target: ts.ScriptTarget.ES2022,
        module: ts.ModuleKind.CommonJS,
      },
    },
  ).outputText
  const jar = new Map()
  const cookies = {
    set(name, value) { if (value) jar.set(name, value); else jar.delete(name) },
    get(name) { return { value: jar.get(name) } },
  }
  const imports = {
    'node:crypto': { createHmac, randomUUID },
    '@/lib/lead-auth': {
      authorizeLead: async (token) => ({
        ok: ['a', 'b', 'admin'].includes(token),
        status: 403,
        clientId: token === 'b' ? 'B' : 'A',
      }),
    },
    '@/lib/supabase-admin': { supabaseAdmin: db },
    'next/server': {
      NextResponse: {
        json: (body, o) => ({ ...body, ...o, cookies }),
        redirect: (url) => ({
          url,
          cookies,
          headers: { set() {} },
        }),
      },
    },
  }
  const calls = []
  const mockFetch = async (url) => {
    calls.push(url)
    return {
      ok: true,
      json: async () => ({ livemode: false, stripe_user_id: 'acct_example' }),
    }
  }
  new Function('exports', 'require', 'process', 'fetch', code)(
    api,
    (k) => imports[k] || {},
    { env },
    mockFetch,
  )
  const send = (action, extra = {}, user = 'a', site = origin) =>
    api.POST({
      cookies,
      json: async () => ({
        leadId: user === 'b' ? '2' : '1',
        action,
        ...extra,
      }),
      headers: { get: (k) => (k === 'origin' ? site : 'Bearer ' + user) },
    })
  const finish = (state, cookie = state, code = 'example', callbackOrigin = origin) =>
    api.GET({
      nextUrl: {
        origin: callbackOrigin,
        searchParams: new URLSearchParams({ state, code }),
      },
      cookies: { get: () => ({ value: cookie }) },
    })
  return { send, finish, records, calls, jar }
}
test('A cannot read, write or remove B invoice even with a known link id', async () => {
  const { send } = sandbox()
  const info = { reference: 'INV-1042', provider: 'manual' }
  const result = await send('link', info, 'b')
  assert.equal(result.link.reference, info.reference)
  assert.equal(result.evidence, null)
  for (const action of ['read', 'link', 'unlink'])
    assert.equal(
      (await send(action, { ...info, leadId: '2', id: result.link.id })).status,
      403,
    )
  assert.equal((await send('unlink', { id: result.link.id })).status, 409)
  assert.equal((await send('read', {}, 'b')).link.id, result.link.id)
  assert.equal((await send('read', {}, 'unknown')).status, 403)
})
test('only the owner can initiate Connect on the configured origin', async () => {
  const { send } = sandbox()
  assert.equal((await send('connect', {}, 'admin')).status, 403)
  assert.equal(
    (await send('connect', {}, 'a', 'https://other.example')).status,
    403,
  )
  assert.equal(
    (await send('link', { reference: 'in_123', provider: 'stripe' })).status,
    403,
  )
})
test('callback requires a matching browser cookie and consumes its state once', async () => {
  const { send, finish, records, calls } = sandbox()
  const state = new URL((await send('connect')).url).searchParams.get('state')
  assert.match((await finish(state, 'wrong')).url, /failed/)
  assert.equal(calls.length, 0)
  assert.match((await finish(state)).url, /review/)
  assert.equal(records.proof_connections.length, 0)
  assert.equal((await send('read')).review, 'acct_example')
  assert.equal((await send('read', {}, 'b')).review, null)
  assert.equal((await send('approve', { id: 'acct_wrong' })).status, 409)
  assert.equal((await send('approve', { id: 'acct_example' }, 'admin')).status, 409)
  assert.equal((await send('approve', { id: 'acct_example' }, 'a', 'https://other.example')).status, 403)
  assert.equal(records.proof_connections.length, 0)
  assert.equal((await send('approve', { id: 'acct_example' })).reviewed, true)
  assert.equal((await send('approve', { id: 'acct_example' })).status, 409)
  assert.equal(records.proof_connections.length, 1)
  assert.match((await finish(state)).url, /failed/)
  assert.equal(calls.length, 1)
  assert.equal(records.proof_connections[0].client_id, 'A')
  assert.equal((await send('read', {}, 'b')).connected, false)
})
test('expired requests and ownership changes block the exchange', async () => {
  for (const expired of [true, false]) {
    const { send, finish, records, calls } = sandbox()
    const state = new URL((await send('connect')).url).searchParams.get('state')
    if (expired)
      records.proof_requests[0].expires_at = new Date(0).toISOString()
    else records.clients[0].user_id = 'other'
    assert.match((await finish(state)).url, /failed/)
    assert.equal(calls.length, 0)
  }
})
test('discard, expiry, merchant tampering and ownership changes cannot save a connection', async () => {
  for (const mode of ['discard', 'expiry', 'tamper', 'owner']) {
    const { send, finish, records, jar } = sandbox()
    const state = new URL((await send('connect')).url).searchParams.get('state')
    await finish(state)
    const saved = jar.get('__Host-proof-review')
    assert.ok(saved)
    if (mode === 'discard') {
      assert.equal((await send('discard', { id: 'acct_example' })).reviewed, true)
      jar.set('__Host-proof-review', saved)
    }
    if (mode === 'expiry') records.proof_requests[0].expires_at = new Date(0).toISOString()
    if (mode === 'tamper') jar.set('__Host-proof-review', saved.replace('acct_example', 'acct_other'))
    if (mode === 'owner') records.clients[0].user_id = 'other'
    assert.equal((await send('approve', { id: mode === 'tamper' ? 'acct_other' : 'acct_example' })).status, 409)
    assert.equal(records.proof_connections.length, 0)
  }
})

test('denied consent consumes the request without exchanging a code', async () => {
  const { send, finish, records, calls } = sandbox()
  const state = new URL((await send('connect')).url).searchParams.get('state')
  assert.match((await finish(state, state, '')).url, /cancelled/)
  assert.match((await finish(state)).url, /failed/)
  assert.equal(calls.length, 0)
  assert.equal(records.proof_connections.length, 0)
})

test('Stripe mode must match deployment and live access requires explicit release', async () => {
  const production = { VERCEL_ENV: 'production', PROOF_LIVE_ENABLED: 'true' }
  const liveKey = { PROOF_STRIPE_SECRET: 'sk_' + 'live_fixture' }
  for (const settings of [
    liveKey,
    { VERCEL_ENV: 'preview', ...liveKey },
    { VERCEL_ENV: 'preview', ...liveKey, PROOF_LIVE_ENABLED: 'true' },
    { VERCEL_ENV: 'production', ...liveKey },
    production,
    { PROOF_INVOICES_ENABLED: 'false' },
    { PROOF_ORIGIN: 'https://example.org/redirect' },
    { PROOF_ORIGIN: 'https://example.org@another.example' },
    { PROOF_ORIGIN: 'invalid' },
  ]) {
    const { send, records, calls } = sandbox(settings)
    assert.equal((await send('connect')).disabled, true)
    assert.equal(records.proof_requests.length, 0)
    assert.equal(calls.length, 0)
  }
  const { send } = sandbox({ ...production, ...liveKey })
  assert.equal((await send('read')).live, true)
  assert.equal((await send('read')).canConnect, true)
})

test('different origin cannot initiate invoice writes or exchange the callback', async () => {
  const { send, finish, records, calls } = sandbox({ VERCEL_ENV: 'preview' })
  const other = 'https://other.example'
  assert.equal((await send('link', {reference: 'INV-1', provider: 'manual'}, 'a', other)).status, 403)
  assert.equal(records.proof_invoices.length, 0)
  const state = new URL((await send('connect')).url).searchParams.get('state')
  assert.equal((await finish(state, state, 'example', other)).status, 404)
  assert.equal(calls.length, 0)
  assert.match((await finish(state)).url, /review/)
})
