import { createHash, timingSafeEqual } from 'node:crypto'
import { NextRequest, NextResponse } from 'next/server'
import { processDueEmails } from '@/lib/email'
import { supabaseAdmin } from '@/lib/supabase-admin'

async function authorized(request: NextRequest) {
  const auth = request.headers.get('authorization')
  if (!process.env.CRON_SECRET || !auth) return false
  if (auth === `Bearer ${process.env.CRON_SECRET}`) return true

  // Supabase's recovery runner has no access to any other scheduled task.
  if (!/^Bearer [0-9a-f]{64}$/.test(auth)) return false
  const { data, error } = await supabaseAdmin.rpc('rc_recovery_digest')
  if (error || typeof data !== 'string' || !/^[0-9a-f]{64}$/.test(data)) return false
  const digest = createHash('sha256').update(auth.slice(7)).digest()
  return timingSafeEqual(digest, Buffer.from(data, 'hex'))
}

export async function GET(request: NextRequest) {
  try {
    if (!(await authorized(request))) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    const result = await processDueEmails()
    return NextResponse.json(result, { status: result.failed ? 503 : 200 })
  } catch {
    return NextResponse.json({ error: 'Recovery queue unavailable' }, { status: 503 })
  }
}
