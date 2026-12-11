import { NextRequest, NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

/**
 * PRICE CHECK
 *
 * Asks Stripe what each configured price actually charges, and compares that
 * against what the site advertises and what the webhook believes.
 *
 * This exists because nobody could answer whether the Scale price ID charges
 * $6,997 or $7,997. The webhook said one thing, the enterprise page said
 * another, and the only authority is Stripe. Guessing on this means either
 * overcharging a customer against a published price or crediting the wrong
 * tier, so it gets read from the source.
 *
 * The secret key never leaves the server.
 *
 *   curl -H "Authorization: Bearer $CRON_SECRET" \
 *        https://www.userecapture.com/api/admin/price-check?format=text
 */

// What the site tells a buyer. Keep in step with app/enterprise/tier-data.ts
// and the pricing page constants.
const ADVERTISED: Record<string, number> = {
  'price_1TSN1bQlw53EpkIRAhTlUQaA': 1997,
  'price_1TSN2QQlw53EpkIRpPdPfQrz': 3997,
  'price_1TSN39Qlw53EpkIRaxpQYNqS': 6997,
}

// What app/api/stripe/webhook/route.ts maps each price to.
const WEBHOOK_SAYS: Record<string, { tier: string; price: number }> = {
  'price_1TSN1bQlw53EpkIRAhTlUQaA': { tier: 'enterprise_starter', price: 1997 },
  'price_1TSN2QQlw53EpkIRpPdPfQrz': { tier: 'enterprise_growth', price: 3997 },
  'price_1TSN39Qlw53EpkIRaxpQYNqS': { tier: 'enterprise_scale', price: 6997 },
}

const ENV_PRICES: [string, string | undefined][] = [
  ['STRIPE_PRICE_ID (Pro monthly)', process.env.STRIPE_PRICE_ID],
  ['STRIPE_PRICE_ID_GROUP (Group monthly)', process.env.STRIPE_PRICE_ID_GROUP],
  ['STRIPE_PRICE_ID_ANNUAL (Pro annual)', process.env.STRIPE_PRICE_ID_ANNUAL],
  ['STRIPE_PRICE_ID_GROUP_ANNUAL (Group annual)', process.env.STRIPE_PRICE_ID_GROUP_ANNUAL],
  ['price_1TSN3lQlw53EpkIRoWL8F2aj (in webhook file, unmapped)', 'price_1TSN3lQlw53EpkIRoWL8F2aj'],
]

interface Checked {
  label: string
  price_id: string
  live_mode: boolean | null
  stripe_charges: string | null
  stripe_amount: number | null
  interval: string | null
  product: string | null
  advertised: number | null
  webhook_says: number | null
  verdict: string
  problem: boolean
}

async function askStripe(id: string): Promise<Record<string, any> | { error: string }> {
  const key = process.env.STRIPE_SECRET_KEY
  if (!key) return { error: 'STRIPE_SECRET_KEY is not set on the server' }
  try {
    const res = await fetch(`https://api.stripe.com/v1/prices/${encodeURIComponent(id)}?expand[]=product`, {
      headers: { Authorization: `Bearer ${key}` },
      cache: 'no-store',
    })
    const body = await res.json()
    if (!res.ok) return { error: body?.error?.message || `HTTP ${res.status}` }
    return body
  } catch (e) {
    return { error: e instanceof Error ? e.message : String(e) }
  }
}

function money(cents: number | null | undefined, currency?: string): string | null {
  if (cents === null || cents === undefined) return null
  const c = (currency || 'usd').toUpperCase()
  return `${c === 'USD' ? '$' : c + ' '}${(cents / 100).toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`
}

export async function GET(req: NextRequest) {
  if (!process.env.CRON_SECRET || req.headers.get('authorization') !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const targets: [string, string][] = []
  for (const [label, id] of ENV_PRICES) {
    if (id) targets.push([label, id])
    else targets.push([label, ''])
  }
  for (const id of Object.keys(WEBHOOK_SAYS)) {
    targets.push([`${WEBHOOK_SAYS[id].tier} (enterprise page)`, id])
  }

  const rows: Checked[] = []
  for (const [label, id] of targets) {
    if (!id) {
      rows.push({
        label, price_id: '(not set)', live_mode: null, stripe_charges: null, stripe_amount: null,
        interval: null, product: null, advertised: null, webhook_says: null,
        verdict: 'Not configured. Anything depending on this price cannot be sold.', problem: true,
      })
      continue
    }
    const p = await askStripe(id)
    if ('error' in p) {
      rows.push({
        label, price_id: id, live_mode: null, stripe_charges: null, stripe_amount: null,
        interval: null, product: null,
        advertised: ADVERTISED[id] ?? null, webhook_says: WEBHOOK_SAYS[id]?.price ?? null,
        verdict: `Stripe would not answer: ${p.error}`, problem: true,
      })
      continue
    }

    const cents: number | null = typeof p.unit_amount === 'number' ? p.unit_amount : null
    const dollars = cents === null ? null : cents / 100
    const adv = ADVERTISED[id] ?? null
    const wh = WEBHOOK_SAYS[id]?.price ?? null

    const problems: string[] = []
    if (dollars !== null && adv !== null && Math.round(dollars) !== adv) {
      problems.push(`Stripe charges ${money(cents, p.currency)} but the site advertises $${adv.toLocaleString('en-US')}. Customers are being billed a price you did not publish.`)
    }
    if (dollars !== null && wh !== null && Math.round(dollars) !== wh) {
      problems.push(`Stripe charges ${money(cents, p.currency)} but the webhook records $${wh.toLocaleString('en-US')}, so the tier and revenue stored on the account are wrong.`)
    }
    if (p.active === false) problems.push('This price is archived in Stripe. A checkout using it will fail.')
    if (p.livemode === false) problems.push('This is a TEST mode price. Real customers cannot be charged with it.')

    rows.push({
      label,
      price_id: id,
      live_mode: typeof p.livemode === 'boolean' ? p.livemode : null,
      stripe_charges: money(cents, p.currency),
      stripe_amount: dollars,
      interval: p.recurring?.interval ? `per ${p.recurring.interval}` : 'one time',
      product: typeof p.product === 'object' && p.product ? (p.product.name ?? null) : (p.product ?? null),
      advertised: adv,
      webhook_says: wh,
      verdict: problems.length ? problems.join(' ') : 'Matches everywhere it is referenced.',
      problem: problems.length > 0,
    })
  }

  const summary = { checked: rows.length, problems: rows.filter(r => r.problem).length }

  if (req.nextUrl.searchParams.get('format') === 'text') {
    const out: string[] = [`PRICE CHECK  ${new Date().toISOString().slice(0, 10)}`,
      `${summary.checked} prices checked, ${summary.problems} with a problem`, '']
    for (const r of rows) {
      out.push(`${r.problem ? '[PROBLEM]' : '[OK]     '} ${r.label}`)
      out.push(`   id         ${r.price_id}`)
      out.push(`   stripe     ${r.stripe_charges ?? '-'} ${r.interval ?? ''}${r.live_mode === false ? '  (TEST MODE)' : ''}`)
      if (r.advertised !== null) out.push(`   advertised $${r.advertised.toLocaleString('en-US')}`)
      if (r.webhook_says !== null) out.push(`   webhook    $${r.webhook_says.toLocaleString('en-US')}`)
      out.push(`   ${r.verdict}`)
      out.push('')
    }
    return new NextResponse(out.join('\n'), { status: 200, headers: { 'Content-Type': 'text/plain; charset=utf-8' } })
  }

  return NextResponse.json({ generated_at: new Date().toISOString(), summary, rows })
}
