'use server'
import { createHmac, timingSafeEqual } from 'node:crypto'
import { supabaseAdmin as db } from '@/lib/supabase-admin'

async function owner(access: string) {
  if (!access) throw Error('Sign in first')
  const { data, error } = await db.auth.getUser(access)
  if (error || !data.user?.email_confirmed_at || !data.user.email) throw Error('Verified sign-in required')
  return { id: data.user.id, email: data.user.email.toLowerCase() }
}

async function agencyFor(user: string) {
  const { data, error } = await db.from('agencies').select('id,name,user_id').eq('user_id', user).single()
  if (error || !data) throw Error('Agency unavailable')
  return data
}

// Bind an invitation to the verified recipient without putting their email in the URL.
function signature(body: string, email: string) {
  const secret = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!secret) throw Error('Unavailable')
  const key = createHmac('sha256', secret).update('recapture/agency-invitation/v1').digest()
  return createHmac('sha256', key)
    .update(JSON.stringify([body, email]))
    .digest()
}
export async function inviteAgencyClient(access: string, email: string) {
  const user = await owner(access),
    agency = await agencyFor(user.id)
  const recipient = email.trim().toLowerCase()
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(recipient) || recipient.length > 254 || recipient === user.email)
    throw Error('Invalid recipient')
  const body = Buffer.from(JSON.stringify([agency.id, user.id, Date.now() + 72 * 3600000])).toString(
    'base64url',
  )
  return body + '.' + signature(body, recipient).toString('base64url')
}

export async function reviewAgencyInvite(access: string, token: string, accept: boolean) {
  const user = await owner(access)
  if (token.length > 1024) return null
  const [body, mac, ...extra] = token.split('.')
  if (!body || !mac || extra.length) return null
  const actual = Buffer.from(mac, 'base64url'),
    expected = signature(body, user.email)
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) return null
  const [id, issuer, expires] = JSON.parse(Buffer.from(body, 'base64url').toString())
  if (expires <= Date.now() || issuer === user.id) return null
  const agency = await agencyFor(issuer)
  if (agency.id !== id) return null
  const { data: c, error } = await db
    .from('clients')
    .select('id,name,agency_id,is_admin,plan,active')
    .eq('user_id', user.id)
    .single()
  if (error || !c || !c.active || c.is_admin || c.plan === 'admin' || c.agency_id) return null
  if (accept === true) {
    const result = await db
      .from('clients')
      .update({ agency_id: id })
      .eq('id', c.id)
      .eq('user_id', user.id)
      .eq('active', true)
      .is('agency_id', null)
      .select('id')
      .single()
    if (result.error || !result.data) return null
  }
  return { agency: agency.name, client: c.name }
}
export async function setupAgencyClient(access: string, id: string, host: string) {
  const agency = await agencyFor((await owner(access)).id)
  const { data: c, error } = await db
    .from('clients')
    .select('id,api_key,is_admin,plan')
    .eq('agency_id', agency.id)
    .eq('active', true)
    .eq('id', id)
    .single()
  if (error || !c || c.is_admin || c.plan === 'admin' || !c.api_key) throw Error('Client unavailable')
  if (!host) return { key: c.api_key as string, seen: '' }
  const { data, error: failed } = await db
    .from('visitors')
    .select('page_url,last_ping_at')
    .eq('client_id', c.id)
    .gte('last_ping_at', new Date(Date.now() - 30000).toISOString())
    .order('last_ping_at', { ascending: false })
    .limit(100)
  if (failed || !data) throw Error('Check unavailable')
  const match = data.find((v) => {
    try {
      const url = new URL(v.page_url)
      return (
        /^https?:$/.test(url.protocol) && url.hostname.replace(/^www\./, '') === host.replace(/^www\./, '')
      )
    } catch {
      return false
    }
  })
  return { key: '', seen: (match?.last_ping_at || '') as string }
}

// Only return a timestamp and setup state. Do not send keys or visitor records to the portfolio.
export async function agencyHeartbeats(access: string, ids: string[]) {
  const agency = await agencyFor((await owner(access)).id)
  if (
    !Array.isArray(ids) ||
    !ids.length ||
    ids.length > 20 ||
    ids.some((i) => typeof i !== 'string' || i.length > 100)
  )
    throw Error('Invalid batch')
  const { data, error } = await db
    .from('clients')
    .select('id,api_key,is_admin,plan')
    .eq('agency_id', agency.id)
    .eq('active', true)
    .in('id', ids)
  if (error || !data) throw Error('Unavailable')
  const clients = data.filter((c) => !c.is_admin && c.plan !== 'admin')
  const readings: { id: string; last: string | null; state: 'ok' | 'missing' | 'error' }[] = []
  for (let i = 0; i < clients.length; i += 4) {
    await Promise.all(
      clients.slice(i, i + 4).map(async (c) => {
        if (!c.api_key) {
          readings.push({ id: c.id, last: null, state: 'missing' })
          return
        }
        const result = await db
          .from('visitors')
          .select('last_ping_at')
          .eq('client_id', c.id)
          .order('last_ping_at', { ascending: false, nullsFirst: false })
          .limit(1)
        readings.push({
          id: c.id,
          last: result.data?.[0]?.last_ping_at ?? null,
          state: result.error || !result.data ? 'error' : 'ok',
        })
      }),
    )
  }
  return readings
}
