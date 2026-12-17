// Count only charges fully allocated to this invoice. Unknown allocations fail closed.
type Get = (path: string) => Promise<any>
function requireMatch(condition: unknown): asserts condition {
  if (!condition) throw new Error('Review invoice')
}
export async function checkInvoice(
  get: Get,
  id: string,
  email: string | null,
  live: boolean,
) {
  requireMatch(/^in_[A-Za-z0-9]+$/.test(id))
  const inv = await get('invoices/' + id)
  requireMatch(
    inv.id === id &&
      inv.livemode === live &&
      inv.currency === 'usd' &&
      ['paid', 'open'].includes(inv.status) &&
      email?.trim() &&
      inv.customer_email?.trim().toLowerCase() === email.trim().toLowerCase(),
  )
  const list = await get(
    'invoice_payments?invoice=' + id + '&status=paid&limit=100',
  )
  requireMatch(
    list.has_more === false &&
      Array.isArray(list.data) &&
      list.data.length <= 12,
  )
  const charges = new Set<string>()
  let gross = 0,
    refunds = 0
  for (const row of list.data) {
    requireMatch(
      row.invoice === id &&
        row.status === 'paid' &&
        row.currency === 'usd' &&
        row.livemode === live,
    )
    const p = row.payment
    let charge
    if (
      p.type === 'payment_intent' &&
      /^pi_[A-Za-z0-9]+$/.test(p.payment_intent)
    ) {
      const pi = await get(
        'payment_intents/' + p.payment_intent + '?expand[]=latest_charge',
      )
      requireMatch(
        pi.id === p.payment_intent &&
          pi.status === 'succeeded' &&
          pi.livemode === live,
      )
      charge = pi.latest_charge
    } else if (p.type === 'charge' && /^ch_[A-Za-z0-9]+$/.test(p.charge)) {
      charge = await get('charges/' + p.charge)
    } else throw new Error('Unsupported payment')
    requireMatch(
      charge?.id &&
        !charges.has(charge.id) &&
        charge.livemode === live &&
        charge.currency === 'usd' &&
        charge.paid === true &&
        charge.status === 'succeeded' &&
        charge.captured === true &&
        charge.disputed === false &&
        Number.isSafeInteger(row.amount_paid) &&
        row.amount_paid > 0 &&
        row.amount_paid === charge.amount_captured &&
        Number.isSafeInteger(charge.amount_refunded) &&
        charge.amount_refunded >= 0 &&
        charge.amount_refunded <= row.amount_paid,
    )
    charges.add(charge.id)
    gross += row.amount_paid
    refunds += charge.amount_refunded
  }
  requireMatch(
    Number.isSafeInteger(gross) &&
      gross === inv.amount_paid &&
      gross <= inv.total &&
      Number.isSafeInteger(inv.total) &&
      inv.total > 0 &&
      Number.isSafeInteger(inv.amount_remaining) &&
      inv.amount_remaining >= 0 &&
      (inv.status !== 'paid' || inv.amount_remaining === 0),
  )
  return { net: gross - refunds, refunds, total: inv.total, remaining: inv.amount_remaining, live }
}
