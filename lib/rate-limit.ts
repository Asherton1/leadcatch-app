/**
 * Per-IP rate limiting for the public endpoints, in one place.
 *
 * This lived inside /api/contact, which meant /api/form-audit had none. That
 * route fetches a URL supplied in the request, sends the page to the Anthropic
 * API, and emails the report to an address also supplied in the request. Every
 * call spends money on two services and can deliver mail to anyone the caller
 * names, and nothing limited how often it could be called.
 *
 * The store is a Map in the running process, so on serverless each instance
 * counts on its own and a spread-out caller can still get through. It stops
 * the obvious case, a loop against one endpoint, and it is not a substitute
 * for a shared counter if abuse ever becomes deliberate.
 */
const BUCKETS = new Map<string, number[]>()

export function clientIp(request: Request): string {
  const xff = request.headers.get('x-forwarded-for')
  if (xff) return xff.split(',')[0].trim()
  const real = request.headers.get('x-real-ip')
  if (real) return real.trim()
  return 'unknown'
}

/**
 * Records a hit and says whether this key is over its limit. `scope` keeps
 * each endpoint's counts apart, so the audit form cannot exhaust the contact
 * form's allowance.
 */
export function isRateLimited(
  scope: string,
  ip: string,
  { max, windowMs }: { max: number; windowMs: number },
): boolean {
  const key = `${scope}:${ip}`
  const now = Date.now()
  const windowStart = now - windowMs
  const recent = (BUCKETS.get(key) || []).filter(t => t > windowStart)

  if (recent.length >= max) {
    BUCKETS.set(key, recent)
    return true
  }
  recent.push(now)
  BUCKETS.set(key, recent)

  if (BUCKETS.size > 5000) {
    const entries = Array.from(BUCKETS.entries())
    entries.sort((a, b) => Math.max(...a[1]) - Math.max(...b[1]))
    for (let i = 0; i < 1000; i++) BUCKETS.delete(entries[i][0])
  }
  return false
}
