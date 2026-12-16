import { NextRequest, NextResponse } from 'next/server'
import { processDueEmails } from '@/lib/email'

// Manual scheduler entry point using the same checks as Response Guard.
export async function GET(request: NextRequest) {
  const auth = request.headers.get('authorization')
  if (!process.env.CRON_SECRET || auth !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const result = await processDueEmails()
    return NextResponse.json(result, { status: result.failed ? 503 : 200 })
  } catch {
    return NextResponse.json({ error: 'Recovery queue unavailable' }, { status: 503 })
  }
}
