import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin as supabase } from '@/lib/supabase-admin'
import { checkInstall, CLIENT_FIELDS, WINDOW_DAYS, SEV_ORDER, type HealthRow } from '@/lib/install-health'
import { opsAlert } from '@/lib/ops-alert'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'
export const maxDuration = 60

/**
 * INSTALL AUDIT
 *
 * Every active account, checked in one pass: which installs are silently
 * capturing nothing, and why.
 *
 * It exists because a reference account was dead for an unknown length of
 * time and nobody found out. The snippet was in the page source, the account
 * reported visitors, and no error surfaced anywhere.
 *
 * The checks themselves live in lib/install-health.ts, shared with the
 * client-facing Measurement Integrity panel, so the two can never disagree
 * about whether an account is working.
 *
 *   curl -H "Authorization: Bearer $CRON_SECRET" \
 *        https://www.userecapture.com/api/admin/install-audit?format=text
 */

const CONCURRENCY = 6

async function inBatches<T, R>(items: T[], size: number, fn: (t: T) => Promise<R>): Promise<R[]> {
  const out: R[] = []
  for (let i = 0; i < items.length; i += size) {
    out.push(...(await Promise.all(items.slice(i, i + size).map(fn))))
  }
  return out
}

export async function GET(req: NextRequest) {
  if (!process.env.CRON_SECRET || req.headers.get('authorization') !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { data: clients, error } = await supabase
    .from('clients')
    .select(CLIENT_FIELDS)
    .eq('active', true)

  if (error) {
    return NextResponse.json({ error: 'Client lookup failed', detail: error.message }, { status: 500 })
  }

  const since = new Date(Date.now() - WINDOW_DAYS * 86400000).toISOString()
  const rows = await inBatches(clients ?? [], CONCURRENCY, c => checkInstall(c as Record<string, unknown>, since))
  rows.sort((a, b) => SEV_ORDER[a.severity] - SEV_ORDER[b.severity] || b.visitors_30d - a.visitors_30d)

  const summary = {
    audited: rows.length,
    broken: rows.filter(r => r.severity === 'broken').length,
    at_risk: rows.filter(r => r.severity === 'at_risk').length,
    healthy: rows.filter(r => r.severity === 'healthy').length,
    unknown: rows.filter(r => r.severity === 'unknown').length,
  }

  // Nightly mode: say nothing unless something is wrong. An audit that
  // reports every morning gets filtered into a folder within a week.
  if (req.nextUrl.searchParams.get('alert') === '1') {
    const bad = rows.filter(r => r.severity === 'broken')
    if (bad.length > 0) {
      await opsAlert({
        key: 'install_audit.broken',
        message:
          `${bad.length} install${bad.length === 1 ? ' is' : 's are'} not capturing:\n` +
          bad.map(r => `  • *${r.name}* ${r.site ?? ''}: ${r.headline}`).join('\n'),
        context: { audited: rows.length, broken: bad.length, at_risk: summary.at_risk },
      })
    }
    return NextResponse.json({ audited: rows.length, broken: bad.length, alerted: bad.length > 0 })
  }

  if (req.nextUrl.searchParams.get('format') === 'text') {
    const lines: string[] = []
    lines.push(`INSTALL AUDIT  ${new Date().toISOString().slice(0, 10)}`)
    lines.push(`${summary.audited} active accounts: ${summary.broken} broken, ${summary.at_risk} at risk, ${summary.healthy} healthy, ${summary.unknown} could not be checked`)
    lines.push('')
    for (const r of rows) {
      lines.push(`[${r.severity.toUpperCase()}] ${r.name}${r.site ? '  (' + r.site + ')' : ''}`)
      lines.push(`   visitors ${r.visitors_30d} | captures ${r.leads_30d} | real leads ${r.real_leads_30d}`)
      for (const f of r.findings) lines.push(`   - ${f.says}`)
      lines.push('')
    }
    return new NextResponse(lines.join('\n'), {
      status: 200,
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    })
  }

  return NextResponse.json({ generated_at: new Date().toISOString(), window_days: WINDOW_DAYS, summary, rows })
}
