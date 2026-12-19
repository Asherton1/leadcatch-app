import { NextResponse } from 'next/server'

// Legacy schedules cannot deliver old trial messages. Only the opt-in runner sends them.
export const dynamic = 'force-dynamic'
export async function GET(req: Request) {
  if (!process.env.CRON_SECRET || req.headers.get('authorization') !== 'Bearer '+process.env.CRON_SECRET) {
    return NextResponse.json({error:'Unauthorized'},{status:401})
  }
  return NextResponse.json({retired:true,sent:0},{status:410})
}
