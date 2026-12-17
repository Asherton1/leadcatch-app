import { NextRequest, NextResponse } from 'next/server'
import { randomUUID } from 'node:crypto'
import { authorizeLead } from '@/lib/lead-auth'
import { supabaseAdmin as db } from '@/lib/supabase-admin'
import { checkInvoice } from '@/lib/proof-stripe'

const {
  PROOF_STRIPE_SECRET: key,
  PROOF_CONNECT_ID: app,
  PROOF_ORIGIN: origin,
} = process.env
const enabled = process.env.PROOF_INVOICES_ENABLED === 'true'
const ready = !!(
  key &&
  /^sk_(test|live)_/.test(key) &&
  app &&
  origin?.startsWith('https://')
)
const live = key?.startsWith('sk_live_') === true
const cookie = '__Host-proof-nonce'
const json = (body: object, status = 200) =>
  NextResponse.json(body, {
    status,
    headers: { 'Cache-Control': 'private, no-store' },
  })
const fail = (status = 400) =>
  json({ error: 'Unable to complete this request.' }, status)

export async function GET(req: NextRequest) {
  if (!enabled || !ready) return fail(404)
  const finish = (ok = false) => {
    const r = NextResponse.redirect(
      origin +
        '/dashboard?invoiceConnection=' +
        (ok ? 'connected' : 'failed') +
        '#proof',
    )
    r.headers.set('Referrer-Policy', 'no-referrer')
    r.headers.set('Cache-Control', 'no-store')
    r.cookies.set(cookie, '', {
      path: '/',
      secure: true,
      httpOnly: true,
      maxAge: 0,
    })
    return r
  }
  try {
    const state = req.nextUrl.searchParams.get('state')
    const code = req.nextUrl.searchParams.get('code')
    if (!state || state !== req.cookies.get(cookie)?.value || !code)
      return finish()
    const { data: pending } = await db
      .from('proof_requests')
      .delete()
      .eq('nonce', state)
      .gt('expires_at', new Date().toISOString())
      .select()
      .single()
    if (!pending) return finish()
    const { data: owner } = await db
      .from('clients')
      .select('id')
      .eq('id', pending.client_id)
      .eq('user_id', pending.owner_id)
      .single()
    if (!owner) return finish()
    const response = await fetch('https://connect.stripe.com/oauth/token', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + key },
      body: new URLSearchParams({ grant_type: 'authorization_code', code }),
      cache: 'no-store',
      signal: AbortSignal.timeout(9000),
    })
    if (!response.ok) return finish()
    const result = await response.json()
    if (
      result.livemode !== live ||
      !/^acct_[a-zA-Z0-9]+$/.test(result.stripe_user_id)
    )
      return finish()
    const { error } = await db
      .from('proof_connections')
      .insert({
        client_id: pending.client_id,
        owner_id: pending.owner_id,
        stripe_account: result.stripe_user_id,
        live,
      })
    return finish(!error)
  } catch {
    return finish()
  }
}

export async function POST(req: NextRequest) {
  if (!enabled) return json({ disabled: true })
  try {
    const { leadId, action, reference, provider, id } = await req.json()
    const token = req.headers.get('authorization')?.match(/^Bearer (.+)$/)?.[1]
    if (!token || typeof leadId !== 'string') return fail(401)
    const auth = await authorizeLead(token, leadId)
    if (!auth.ok) return fail(auth.status)
    const client = auth.clientId
    const {
      data: { user },
    } = await db.auth.getUser(token)
    if (!user) return fail(401)
    const { data: lead } = await db
      .from('leads')
      .select('email')
      .eq('client_id', client)
      .eq('id', leadId)
      .single()
    const { data: owner } = await db
      .from('clients')
      .select('user_id')
      .eq('id', client)
      .single()
    if (!lead || !owner) return fail(403)
    const conn = await db
      .from('proof_connections')
      .select('*')
      .eq('client_id', client)
      .maybeSingle()
    if (conn.error) return fail(503)
    const account =
      ready && conn.data?.owner_id === owner.user_id && conn.data?.live === live
        ? conn.data.stripe_account
        : null
    const canConnect = ready && !conn.data && owner.user_id === user.id
    if (action === 'connect') {
      if (!canConnect || req.headers.get('origin') !== origin) return fail(403)
      const nonce = randomUUID()
      await db
        .from('proof_requests')
        .delete()
        .lt('expires_at', new Date().toISOString())
      const { error } = await db
        .from('proof_requests')
        .insert({ nonce, client_id: client, owner_id: user.id })
      if (error) return fail(503)
      const params = new URLSearchParams({
        client_id: app!,
        response_type: 'code',
        scope:
          process.env.PROOF_CONNECT_SCOPE === 'read_write'
            ? 'read_write'
            : 'read_only',
        redirect_uri: origin + '/api/proof-invoices',
        state: nonce,
      })
      const r = json({
        url: 'https://connect.stripe.com/oauth/authorize?' + params,
      })
      r.cookies.set(cookie, nonce, {
        path: '/',
        httpOnly: true,
        sameSite: 'lax',
        secure: true,
        maxAge: 600,
      })
      return r
    }
    const lookup = async (ref: string) =>
      checkInvoice(
        async (path) => {
          const r = await fetch('https://api.stripe.com/v1/' + path, {
            headers: {
              Authorization: 'Bearer ' + key,
              'Stripe-Account': account,
              'Stripe-Version': '2025-09-30.clover',
            },
            cache: 'no-store',
            redirect: 'error',
            signal: AbortSignal.timeout(7000),
          })
          if (!r.ok) throw Error()
          return r.json()
        },
        ref,
        lead.email,
        live,
      )
    let evidence
    if (action === 'link') {
      if (
        typeof reference !== 'string' ||
        !/^[-a-zA-Z0-9._/#]{1,80}$/.test(reference) ||
        !['manual', 'stripe'].includes(provider)
      )
        return fail()
      if (provider === 'stripe') {
        if (!account) return fail(403)
        try {
          evidence = await lookup(reference)
        } catch {
          return json(
            {
              error:
                'Check the Stripe invoice ID, customer email and USD payments. No link saved.',
            },
            422,
          )
        }
      }
      const { error } = await db
        .from('proof_invoices')
        .insert({
          client_id: client,
          lead_id: leadId,
          reference,
          provider,
          linked_by: user.id,
        })
      if (error)
        return error.code === '23505'
          ? json({ error: 'This inquiry or invoice is already linked.' }, 409)
          : fail(503)
    } else if (action === 'unlink') {
      const { error } = await db
        .from('proof_invoices')
        .update({ removed_at: new Date().toISOString(), removed_by: user.id })
        .eq('id', id)
        .eq('client_id', client)
        .eq('lead_id', leadId)
        .is('removed_at', null)
        .select('id')
        .single()
      if (error) return fail(409)
    } else if (action !== 'read') return fail()
    const { data: link, error } = await db
      .from('proof_invoices')
      .select('id,reference,provider')
      .eq('client_id', client)
      .eq('lead_id', leadId)
      .is('removed_at', null)
      .maybeSingle()
    if (error) return fail(503)
    if (link?.provider === 'stripe' && account) {
      if (!evidence || link.reference !== reference || action !== 'link')
        evidence = await lookup(link.reference).catch(() => null)
    } else evidence = null
    return json({ link, evidence, canConnect, connected: !!account, live })
  } catch {
    return fail(503)
  }
}
