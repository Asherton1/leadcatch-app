import { recordedSale } from '@/lib/dashboard-summary'
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { Resend } from 'resend'
import Retell from 'retell-sdk'

export const dynamic = 'force-dynamic'

const retellClient = process.env.RETELL_API_KEY ? new Retell({ apiKey: process.env.RETELL_API_KEY }) : null

export async function GET(req: NextRequest) {
  // Verify cron secret to prevent unauthorized access
  const authHeader = req.headers.get('authorization')
  if (!process.env.CRON_SECRET || authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  if (!process.env.RESEND_API_KEY) {
    return NextResponse.json({ error: 'Email service unavailable' }, { status: 503 })
  }
  const resend = new Resend(process.env.RESEND_API_KEY)

  const testMode = req.nextUrl.searchParams.get('test') === 'true'

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL ?? '',
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
  )

  // Get all active clients
  const { data: clients, error: clientErr } = await supabase
    .from('clients')
    .select('id, name, email, first_name, avg_lead_value, plan')
    .eq('active', true)

  if (clientErr || !clients || clients.length === 0) {
    console.log('[weekly-report] No active clients or error:', clientErr?.message)
    return NextResponse.json({ sent: 0 })
  }

  const now = new Date()
  const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString()
  let sent = 0
  const clientSummaries: { name: string; email: string; leads: number; atRisk: number; recovered: number; savedRevenue: number; rate: number; plan: string }[] = []

  for (const client of clients) {
    if (!client.email) continue

    // Get leads from the past 7 days (this week)
    const { data: leads, error: currentError } = await supabase
      .from('leads')
      .select('id, name, email, status, converted_value, estimated_value, created_at')
      .eq('client_id', client.id)
      .neq('status', 'submitted')
      .or('suspected_bot.is.null,suspected_bot.eq.false')
      .gte('created_at', weekAgo)
      .lt('created_at', now.toISOString())
      .order('created_at', { ascending: false })

    const weekLeads = leads ?? []

    // Fetch AI Voice Callback metrics from Retell
    let callMetrics = { total: 0, answered: 0, voicemail: 0, avgDuration: 0, positive: 0, neutral: 0, negative: 0, summaries: [] as string[] }
    if (retellClient && client.plan !== 'essentials') {
      try {
        const calls = await retellClient.call.list({ limit: 100 })
        const clientCalls = calls.filter((c: any) => {
          const callTime = new Date(c.start_timestamp).getTime()
          return callTime >= new Date(weekAgo).getTime()
        })
        callMetrics.total = clientCalls.length
        callMetrics.answered = clientCalls.filter((c: any) => c.call_analysis?.call_successful).length
        callMetrics.voicemail = clientCalls.filter((c: any) => !c.call_analysis?.call_successful).length
        const durations = clientCalls.map((c: any) => c.end_timestamp && c.start_timestamp ? Math.round((c.end_timestamp - c.start_timestamp) / 1000) : 0).filter((d: number) => d > 0)
        callMetrics.avgDuration = durations.length > 0 ? Math.round(durations.reduce((a: number, b: number) => a + b, 0) / durations.length) : 0
        callMetrics.positive = clientCalls.filter((c: any) => c.call_analysis?.user_sentiment === 'Positive').length
        callMetrics.neutral = clientCalls.filter((c: any) => c.call_analysis?.user_sentiment === 'Neutral').length
        callMetrics.negative = clientCalls.filter((c: any) => c.call_analysis?.user_sentiment === 'Negative').length
        callMetrics.summaries = clientCalls.slice(0, 3).map((c: any) => c.call_analysis?.call_summary || '').filter((s: string) => s)
      } catch (err) {
        console.error('[weekly-report] Retell fetch failed:', err)
      }
    }

    if (weekLeads.length === 0 && callMetrics.total === 0) continue // Skip clients with no activity

    // Get leads from the PREVIOUS week (for comparison)
    const twoWeeksAgo = new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000).toISOString()
    const { data: prevLeads, error: previousError } = await supabase
      .from('leads')
      .select('id, status, converted_value, estimated_value')
      .eq('client_id', client.id)
      .neq('status', 'submitted')
      .or('suspected_bot.is.null,suspected_bot.eq.false')
      .gte('created_at', twoWeeksAgo)
      .lt('created_at', weekAgo)

    if (currentError || previousError) {
      console.error('Skipping incomplete weekly report', client.id)
      continue
    }
    const prevWeekLeads = prevLeads ?? []

    // This week stats
    const totalLeads = weekLeads.length
    const recovered = weekLeads.filter(l => l.status === 'converted').length
    const contacted = weekLeads.filter(l => l.status === 'contacted').length
    const open = weekLeads.filter(l => l.status === 'abandoned' || l.status === 'open').length
    const totals = (rows: Array<{ status: string; estimated_value: number | null; converted_value: number | null }>) => ({
      estimated: rows.reduce((sum, l) => sum + Number(l.estimated_value ?? 0), 0),
      recorded: rows.reduce((sum, l) => sum + recordedSale(l), 0),
    })
    const {estimated: revenueAtRisk, recorded: recoveredRevenue} = totals(weekLeads)
    const missing = recovered - weekLeads.filter(l => recordedSale(l) > 0).length
    const recoveryRate = totalLeads > 0 ? Math.round((recovered / totalLeads) * 100) : 0

    // Previous week stats
    const prevTotal = prevWeekLeads.length
    const prevRecovered = prevWeekLeads.filter(l => l.status === 'converted').length
    const {estimated: prevRevenueAtRisk, recorded: prevRecoveredRevenue} = totals(prevWeekLeads)
    const prevRecoveryRate = prevTotal > 0 ? Math.round((prevRecovered / prevTotal) * 100) : 0

    // Trend arrows helper
    function trend(current: number, previous: number, inverse = false): string {
      if (previous === 0 && current === 0) return ''
      if (previous === 0) return ' <span style="font-size: 12px; color: #22c55e;">&#9650; NEW</span>'
      const pct = Math.round(((current - previous) / previous) * 100)
      if (pct === 0) return ' <span style="font-size: 12px; color: #888;">&#8212; 0%</span>'
      const up = pct > 0
      const color = inverse ? (up ? '#f87171' : '#22c55e') : (up ? '#22c55e' : '#f87171')
      const arrow = up ? '&#9650;' : '&#9660;'
      return ` <span style="font-size: 12px; color: ${color};">${arrow} ${Math.abs(pct)}%</span>`
    }

    const isPro = client.plan !== 'essentials'
    const leadsArrow = isPro ? trend(totalLeads, prevTotal) : ''
    const riskArrow = isPro ? trend(revenueAtRisk, prevRevenueAtRisk, true) : ''
    const recoveredArrow = isPro ? trend(recovered, prevRecovered) : ''
    const savedArrow = isPro ? trend(recoveredRevenue, prevRecoveredRevenue) : ''
    const rateArrow = isPro ? trend(recoveryRate, prevRecoveryRate) : ''

    const firstName = client.first_name || client.name?.split(' ')[0] || 'there'
    const weekOf = now.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })

    // Top 5 leads for the table
    const topLeads = weekLeads.slice(0, 5)
    const leadsTableRows = topLeads.map(l => {
      const statusColor = l.status === 'converted' ? '#22c55e' : l.status === 'contacted' ? '#60a5fa' : '#fbbf24'
      const statusLabel = (l.status || 'open').charAt(0).toUpperCase() + (l.status || 'open').slice(1)
      return `<tr>
        <td style="padding: 10px 12px; border-bottom: 1px solid #1e1e1e; color: #fff; font-size: 14px;">${l.name || ', '}</td>
        <td style="padding: 10px 12px; border-bottom: 1px solid #1e1e1e; color: #888; font-size: 14px;">${l.email || ', '}</td>
        <td style="padding: 10px 12px; border-bottom: 1px solid #1e1e1e;"><span style="color: ${statusColor}; font-weight: 600; font-size: 12px; background: ${statusColor}15; padding: 3px 8px; border-radius: 4px;">${statusLabel}</span></td>
      </tr>`
    }).join('')

    const html = `
      <div style="font-family: 'Inter', -apple-system, sans-serif; max-width: 600px; margin: 0 auto; background: #0a0a0a; color: #fff; padding: 40px; border-radius: 12px;">
        <div style="margin-bottom: 32px;">
          <img src="https://userecapture.com/logo-email.svg" alt="ReCapture" width="140" height="32" style="display:inline-block;vertical-align:middle;" />
          <span style="font-size: 11px; color: #888; margin-left: 12px;">Weekly Report</span>
        </div>

        <p style="color: #aaa; font-size: 16px; margin-bottom: 8px;">Hi ${firstName},</p>
        <p style="color: #aaa; font-size: 15px; margin-bottom: 32px;">Here's your lead recovery summary for the week of <strong style="color: #fff;">${weekOf}</strong>.</p>

        <div style="display: flex; gap: 12px; margin-bottom: 32px;">
          <div style="flex: 1; background: #111; border: 1px solid #1e1e1e; border-radius: 10px; padding: 20px; text-align: center;">
            <div style="font-size: 28px; font-weight: 700; color: #ff6b35;">${totalLeads}${leadsArrow}</div>
            <div style="font-size: 11px; color: #666; text-transform: uppercase; letter-spacing: 0.5px; margin-top: 4px;">Abandoned Leads</div>
          </div>
          <div style="flex: 1; background: #111; border: 1px solid #1e1e1e; border-radius: 10px; padding: 20px; text-align: center;">
            <div style="font-size: 28px; font-weight: 700; color: #f87171;">$${revenueAtRisk.toLocaleString()}${riskArrow}</div>
            <div style="font-size: 11px; color: #666; text-transform: uppercase; letter-spacing: 0.5px; margin-top: 4px;">Estimated pipeline</div>
          </div>
        </div>

        <div style="display: flex; gap: 12px; margin-bottom: 32px;">
          <div style="flex: 1; background: #111; border: 1px solid #1e1e1e; border-radius: 10px; padding: 20px; text-align: center;">
            <div style="font-size: 28px; font-weight: 700; color: #22c55e;">${recovered}${recoveredArrow}</div>
            <div style="font-size: 11px; color: #666; text-transform: uppercase; letter-spacing: 0.5px; margin-top: 4px;">Recovered</div>
          </div>
          <div style="flex: 1; background: #111; border: 1px solid #1e1e1e; border-radius: 10px; padding: 20px; text-align: center;">
            <div style="font-size: 28px; font-weight: 700; color: #22c55e;">$${recoveredRevenue.toLocaleString()}${savedArrow}</div>
            <div style="font-size: 11px; color: #666; text-transform: uppercase; letter-spacing: 0.5px; margin-top: 4px;">Recorded sales${missing ? " (" + missing + " unpriced)" : ""}</div>
          </div>
        </div>

        <div style="background: #111; border: 1px solid #1e1e1e; border-radius: 10px; padding: 20px; margin-bottom: 32px; text-align: center;">
          <div style="font-size: 36px; font-weight: 700; color: ${recoveryRate > 20 ? '#22c55e' : '#fbbf24'};">${recoveryRate}%${rateArrow}</div>
          <div style="font-size: 11px; color: #666; text-transform: uppercase; letter-spacing: 0.5px; margin-top: 4px;">Recovery Rate</div>
        </div>

        ${callMetrics.total > 0 ? `
        <div style="background: #111; border: 1px solid #1e1e1e; border-radius: 10px; padding: 24px; margin-bottom: 32px;">
          <div style="font-size: 11px; color: #ff6b35; text-transform: uppercase; letter-spacing: 0.5px; font-weight: 700; margin-bottom: 16px;">AI Voice Callback Performance</div>
          <div style="display: flex; gap: 12px; margin-bottom: 16px;">
            <div style="flex: 1; text-align: center;">
              <div style="font-size: 24px; font-weight: 700; color: #fff;">${callMetrics.total}</div>
              <div style="font-size: 10px; color: #666; text-transform: uppercase;">Calls Made</div>
            </div>
            <div style="flex: 1; text-align: center;">
              <div style="font-size: 24px; font-weight: 700; color: #22c55e;">${callMetrics.answered}</div>
              <div style="font-size: 10px; color: #666; text-transform: uppercase;">Answered</div>
            </div>
            <div style="flex: 1; text-align: center;">
              <div style="font-size: 24px; font-weight: 700; color: #fff;">${callMetrics.avgDuration}s</div>
              <div style="font-size: 10px; color: #666; text-transform: uppercase;">Avg Duration</div>
            </div>
          </div>
          <div style="margin-bottom: 12px;">
            <div style="font-size: 11px; color: #888; margin-bottom: 8px;">Caller Sentiment</div>
            <div style="display: flex; gap: 8px;">
              <div style="flex: ${callMetrics.positive || 1}; height: 6px; background: #22c55e; border-radius: 3px;"></div>
              <div style="flex: ${callMetrics.neutral || 1}; height: 6px; background: #fbbf24; border-radius: 3px;"></div>
              <div style="flex: ${callMetrics.negative || 1}; height: 6px; background: #f87171; border-radius: 3px;"></div>
            </div>
            <div style="display: flex; justify-content: space-between; margin-top: 6px;">
              <span style="font-size: 10px; color: #22c55e;">${callMetrics.positive} Positive</span>
              <span style="font-size: 10px; color: #fbbf24;">${callMetrics.neutral} Neutral</span>
              <span style="font-size: 10px; color: #f87171;">${callMetrics.negative} Negative</span>
            </div>
          </div>
          ${callMetrics.summaries.length > 0 ? `
          <div style="margin-top: 16px; padding-top: 12px; border-top: 1px solid #1e1e1e;">
            <div style="font-size: 11px; color: #888; margin-bottom: 8px;">Recent Call Summaries</div>
            ${callMetrics.summaries.map((s: string) => `<div style="font-size: 12px; color: #aaa; margin-bottom: 8px; padding-left: 10px; border-left: 2px solid #ff6b35;">${s.substring(0, 150)}${s.length > 150 ? '...' : ''}</div>`).join('')}
          </div>
          ` : ''}
        </div>
        ` : ''}

        ${weekLeads.length > 0 ? `
        <h3 style="font-size: 14px; color: #888; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 12px;">Recent Leads</h3>
        <table style="width: 100%; border-collapse: collapse; background: #111; border-radius: 8px; overflow: hidden; margin-bottom: 32px;">
          <thead>
            <tr style="background: #1a1a1a;">
              <th style="padding: 10px 12px; text-align: left; font-size: 11px; color: #666; text-transform: uppercase; letter-spacing: 0.5px;">Name</th>
              <th style="padding: 10px 12px; text-align: left; font-size: 11px; color: #666; text-transform: uppercase; letter-spacing: 0.5px;">Email</th>
              <th style="padding: 10px 12px; text-align: left; font-size: 11px; color: #666; text-transform: uppercase; letter-spacing: 0.5px;">Status</th>
            </tr>
          </thead>
          <tbody>${leadsTableRows}</tbody>
        </table>
        ` : ''}

        <div style="text-align: center; margin-bottom: 32px;">
          <a href="https://userecapture.com/dashboard" style="display: inline-block; background: #ff6b35; color: #000; font-weight: 700; padding: 14px 28px; border-radius: 8px; text-decoration: none; font-size: 15px;">View Full Dashboard</a>
        </div>

        <div style="border-top: 1px solid #1e1e1e; padding-top: 20px;">
          <p style="color: #444; font-size: 12px; text-align: center; margin: 0;">ReCapture · Weekly Report · Born & Built in Dallas, Texas</p>
        </div>
      </div>
    `

    try {
      await resend.emails.send({
        from: 'ReCapture <hello@userecapture.com>',
        to: testMode ? 'asherton.c@me.com' : client.email,
        subject: `Your Weekly Lead Report: ${totalLeads} leads captured, $${revenueAtRisk.toLocaleString()} estimated pipeline`,
        html,
      })
      sent++
      clientSummaries.push({ name: client.name || client.first_name || 'Unknown', email: client.email, leads: totalLeads, atRisk: revenueAtRisk, recovered, savedRevenue: recoveredRevenue, rate: recoveryRate, plan: client.plan || 'pro' })
      console.log(`[weekly-report] Sent to ${client.email}`)
    } catch (err) {
      console.error(`[weekly-report] Failed to send to ${client.email}:`, err)
    }
  }

  // Notify Ash — full Monday briefing
  try {
    // Get ALL clients for business overview (not just ones with leads)
    const { data: allClients } = await supabase
      .from('clients')
      .select('id, name, email, first_name, plan, active, trial_ends_at, stripe_customer_id, created_at')

    const allClientsList = allClients ?? []
    const activeCount = allClientsList.filter(c => c.active).length
    const proCount = allClientsList.filter(c => c.active && c.plan !== 'essentials').length
    const essentialsCount = allClientsList.filter(c => c.active && c.plan === 'essentials').length

    // MRR calculation
    const compedEmails = ['david.mann@esdhealth.net', 'richardhughes@clearph.com', 'asherton.c@me.com']
    const payingClients = allClientsList.filter(c => c.active && !compedEmails.includes(c.email?.toLowerCase() || ''))
    const payingPro = payingClients.filter(c => c.plan !== 'essentials').length
    const payingEssentials = payingClients.filter(c => c.plan === 'essentials').length
    const mrr = (payingPro * 397) + (payingEssentials * 197)

    // New signups this week
    const newSignups = allClientsList.filter(c => {
      const created = new Date(c.created_at).getTime()
      return created >= (now.getTime() - 7 * 24 * 60 * 60 * 1000)
    })

    // Trials expiring in next 7 days
    const expiringTrials = allClientsList.filter(c => {
      if (!c.trial_ends_at) return false
      const expires = new Date(c.trial_ends_at).getTime()
      return expires > now.getTime() && expires <= (now.getTime() + 7 * 24 * 60 * 60 * 1000)
    })

    // Clients with zero activity (no leads at all)
    const zeroActivity = allClientsList.filter(c => {
      return c.active && !clientSummaries.find(s => s.email === c.email)
    })

    const totalLeadsAll = clientSummaries.reduce((sum, c) => sum + c.leads, 0)
    const totalAtRisk = clientSummaries.reduce((sum, c) => sum + c.atRisk, 0)
    const totalRecovered = clientSummaries.reduce((sum, c) => sum + c.recovered, 0)
    const totalSaved = clientSummaries.reduce((sum, c) => sum + c.savedRevenue, 0)
    const weekOf = now.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })

    // Client breakdown rows
    const clientRows = clientSummaries.map(c => `
      <tr>
        <td style="padding: 10px 14px; border-bottom: 1px solid #1e1e1e; color: #fff; font-size: 13px;">${c.name}</td>
        <td style="padding: 10px 14px; border-bottom: 1px solid #1e1e1e; color: #888; font-size: 13px;">${c.email}</td>
        <td style="padding: 10px 14px; border-bottom: 1px solid #1e1e1e; color: #ff6b35; font-weight: 700; font-size: 13px;">${c.leads}</td>
        <td style="padding: 10px 14px; border-bottom: 1px solid #1e1e1e; color: #f87171; font-weight: 700; font-size: 13px;">$${c.atRisk.toLocaleString()}</td>
        <td style="padding: 10px 14px; border-bottom: 1px solid #1e1e1e; color: #22c55e; font-weight: 700; font-size: 13px;">${c.recovered}</td>
        <td style="padding: 10px 14px; border-bottom: 1px solid #1e1e1e; color: #22c55e; font-weight: 700; font-size: 13px;">$${c.savedRevenue.toLocaleString()}</td>
        <td style="padding: 10px 14px; border-bottom: 1px solid #1e1e1e; color: ${c.rate > 20 ? '#22c55e' : '#fbbf24'}; font-weight: 700; font-size: 13px;">${c.rate}%</td>
        <td style="padding: 10px 14px; border-bottom: 1px solid #1e1e1e; font-size: 12px;"><span style="background: ${c.plan === 'pro' ? 'rgba(255,107,53,0.15)' : 'rgba(255,255,255,0.08)'}; color: ${c.plan === 'pro' ? '#ff6b35' : '#888'}; padding: 3px 8px; border-radius: 4px; font-weight: 600;">${(c.plan || 'pro').toUpperCase()}</span></td>
      </tr>
    `).join('')

    // New signups rows
    const signupRows = newSignups.length > 0 ? newSignups.map(s => `
      <tr>
        <td style="padding: 8px 14px; border-bottom: 1px solid #1e1e1e; color: #fff; font-size: 13px;">${s.name || s.first_name || ', '}</td>
        <td style="padding: 8px 14px; border-bottom: 1px solid #1e1e1e; color: #888; font-size: 13px;">${s.email}</td>
        <td style="padding: 8px 14px; border-bottom: 1px solid #1e1e1e; font-size: 12px;"><span style="background: rgba(34,197,94,0.15); color: #22c55e; padding: 3px 8px; border-radius: 4px; font-weight: 600;">NEW</span></td>
      </tr>
    `).join('') : '<tr><td colspan="3" style="padding: 12px 14px; color: #555; font-size: 13px;">No new signups this week.</td></tr>'

    // Expiring trials rows
    const expiringRows = expiringTrials.length > 0 ? expiringTrials.map(t => `
      <tr>
        <td style="padding: 8px 14px; border-bottom: 1px solid #1e1e1e; color: #fff; font-size: 13px;">${t.name || t.first_name || ', '}</td>
        <td style="padding: 8px 14px; border-bottom: 1px solid #1e1e1e; color: #888; font-size: 13px;">${t.email}</td>
        <td style="padding: 8px 14px; border-bottom: 1px solid #1e1e1e; color: #fbbf24; font-size: 13px;">${new Date(t.trial_ends_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</td>
      </tr>
    `).join('') : '<tr><td colspan="3" style="padding: 12px 14px; color: #555; font-size: 13px;">No trials expiring this week.</td></tr>'

    // Zero activity rows
    const zeroRows = zeroActivity.length > 0 ? zeroActivity.map(z => `
      <tr>
        <td style="padding: 8px 14px; border-bottom: 1px solid #1e1e1e; color: #fff; font-size: 13px;">${z.name || z.first_name || ', '}</td>
        <td style="padding: 8px 14px; border-bottom: 1px solid #1e1e1e; color: #888; font-size: 13px;">${z.email}</td>
        <td style="padding: 8px 14px; border-bottom: 1px solid #1e1e1e; font-size: 12px;"><span style="background: rgba(248,113,113,0.15); color: #f87171; padding: 3px 8px; border-radius: 4px; font-weight: 600;">NO DATA</span></td>
      </tr>
    `).join('') : ''

    await resend.emails.send({
      from: 'ReCapture <hello@userecapture.com>',
      to: 'hello@userecapture.com',
      subject: `Monday Briefing: $${mrr}/mo MRR · ${activeCount} clients · ${totalLeadsAll} leads · $${totalAtRisk.toLocaleString()} estimated pipeline`,
      html: `
        <table width="100%" cellpadding="0" cellspacing="0" style="background:#0a0a0a;font-family:'Inter',-apple-system,sans-serif;">
        <tr><td align="center" style="padding:20px 10px;">
        <table width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#0a0a0a;color:#fff;">

          <tr><td style="padding:0 0 24px 0;">
            <span style="font-size:22px;font-weight:700;color:#fff;letter-spacing:-0.4px;"><span style="color:#ff6b35;font-weight:800;padding-right:4px;">+</span>Re<span style="color:#ff6b35;">Capture</span></span>
            <span style="font-size:11px;color:#888;margin-left:12px;">Monday Briefing</span>
          </td></tr>

          <tr><td style="color:#aaa;font-size:15px;padding:0 0 28px 0;">Week of <strong style="color:#fff;">${weekOf}</strong></td></tr>

          <!-- BUSINESS OVERVIEW -->
          <!-- BUSINESS OVERVIEW -->
          <tr><td style="font-size:11px;color:#ff6b35;text-transform:uppercase;letter-spacing:1px;padding:0 0 10px 0;font-weight:700;">Business Overview</td></tr>
          <tr><td style="padding:0 0 24px 0;">
            <table width="100%" cellpadding="0" cellspacing="0"><tr>
              <td style="width:50%;padding:0 4px 8px 0;"><table width="100%" cellpadding="0" cellspacing="0"><tr><td style="background:#111;border:1px solid #1e1e1e;border-radius:10px;padding:14px;text-align:center;"><div style="font-size:22px;font-weight:700;color:#22c55e;">$${mrr.toLocaleString()}</div><div style="font-size:9px;color:#666;text-transform:uppercase;margin-top:4px;">MRR</div></td></tr></table></td>
              <td style="width:50%;padding:0 0 8px 4px;"><table width="100%" cellpadding="0" cellspacing="0"><tr><td style="background:#111;border:1px solid #1e1e1e;border-radius:10px;padding:14px;text-align:center;"><div style="font-size:22px;font-weight:700;color:#fff;">${activeCount}</div><div style="font-size:9px;color:#666;text-transform:uppercase;margin-top:4px;">Active Clients</div></td></tr></table></td>
            </tr><tr>
              <td style="width:50%;padding:0 4px 0 0;"><table width="100%" cellpadding="0" cellspacing="0"><tr><td style="background:#111;border:1px solid #1e1e1e;border-radius:10px;padding:14px;text-align:center;"><div style="font-size:22px;font-weight:700;color:#ff6b35;">${proCount}</div><div style="font-size:9px;color:#666;text-transform:uppercase;margin-top:4px;">Pro</div></td></tr></table></td>
              <td style="width:50%;padding:0 0 0 4px;"><table width="100%" cellpadding="0" cellspacing="0"><tr><td style="background:#111;border:1px solid #1e1e1e;border-radius:10px;padding:14px;text-align:center;"><div style="font-size:22px;font-weight:700;color:#888;">${essentialsCount}</div><div style="font-size:9px;color:#666;text-transform:uppercase;margin-top:4px;">Essentials</div></td></tr></table></td>
            </tr></table>
          </td></tr>
          <!-- THIS WEEKS PERFORMANCE -->
          <tr><td style="font-size:11px;color:#ff6b35;text-transform:uppercase;letter-spacing:1px;padding:0 0 10px 0;font-weight:700;">This Week's Performance</td></tr>
          <tr><td style="padding:0 0 24px 0;">
            <table width="100%" cellpadding="0" cellspacing="0"><tr>
              <td style="width:50%;padding:0 4px 8px 0;"><table width="100%" cellpadding="0" cellspacing="0"><tr><td style="background:#111;border:1px solid #1e1e1e;border-radius:10px;padding:14px;text-align:center;"><div style="font-size:22px;font-weight:700;color:#ff6b35;">${totalLeadsAll}</div><div style="font-size:9px;color:#666;text-transform:uppercase;margin-top:4px;">Leads Captured</div></td></tr></table></td>
              <td style="width:50%;padding:0 0 8px 4px;"><table width="100%" cellpadding="0" cellspacing="0"><tr><td style="background:#111;border:1px solid #1e1e1e;border-radius:10px;padding:14px;text-align:center;"><div style="font-size:22px;font-weight:700;color:#f87171;">$${totalAtRisk.toLocaleString()}</div><div style="font-size:9px;color:#666;text-transform:uppercase;margin-top:4px;">At Risk</div></td></tr></table></td>
            </tr><tr>
              <td style="width:50%;padding:0 4px 0 0;"><table width="100%" cellpadding="0" cellspacing="0"><tr><td style="background:#111;border:1px solid #1e1e1e;border-radius:10px;padding:14px;text-align:center;"><div style="font-size:22px;font-weight:700;color:#22c55e;">${totalRecovered}</div><div style="font-size:9px;color:#666;text-transform:uppercase;margin-top:4px;">Recovered</div></td></tr></table></td>
              <td style="width:50%;padding:0 0 0 4px;"><table width="100%" cellpadding="0" cellspacing="0"><tr><td style="background:#111;border:1px solid #1e1e1e;border-radius:10px;padding:14px;text-align:center;"><div style="font-size:22px;font-weight:700;color:#22c55e;">$${totalSaved.toLocaleString()}</div><div style="font-size:9px;color:#666;text-transform:uppercase;margin-top:4px;">Revenue Saved</div></td></tr></table></td>
            </tr></table>
          </td></tr>
          <!-- CLIENT BREAKDOWN -->
          ${clientSummaries.length > 0 ? `
          <tr><td style="font-size:11px;color:#ff6b35;text-transform:uppercase;letter-spacing:1px;padding:0 0 10px 0;font-weight:700;">Client Breakdown</td></tr>
          <tr><td style="padding:0 0 24px 0;">
            <table width="100%" cellpadding="0" cellspacing="0" style="background:#111;border-radius:8px;overflow:hidden;">
              <tr style="background:#1a1a1a;">
                <th style="padding:10px 12px;text-align:left;font-size:10px;color:#666;text-transform:uppercase;">Client</th>
                <th style="padding:10px 12px;text-align:center;font-size:10px;color:#666;text-transform:uppercase;">Leads</th>
                <th style="padding:10px 12px;text-align:center;font-size:10px;color:#666;text-transform:uppercase;">At Risk</th>
                <th style="padding:10px 12px;text-align:center;font-size:10px;color:#666;text-transform:uppercase;">Rate</th>
                <th style="padding:10px 12px;text-align:center;font-size:10px;color:#666;text-transform:uppercase;">Plan</th>
              </tr>
              ${clientSummaries.map(c => `
              <tr>
                <td style="padding:10px 12px;border-top:1px solid #1e1e1e;color:#fff;font-size:13px;">${c.name}<br/><span style="color:#555;font-size:11px;">${c.email}</span></td>
                <td style="padding:10px 12px;border-top:1px solid #1e1e1e;color:#ff6b35;font-weight:700;font-size:14px;text-align:center;">${c.leads}</td>
                <td style="padding:10px 12px;border-top:1px solid #1e1e1e;color:#f87171;font-weight:700;font-size:14px;text-align:center;">$${c.atRisk.toLocaleString()}</td>
                <td style="padding:10px 12px;border-top:1px solid #1e1e1e;color:${c.rate > 20 ? '#22c55e' : '#fbbf24'};font-weight:700;font-size:14px;text-align:center;">${c.rate}%</td>
                <td style="padding:10px 12px;border-top:1px solid #1e1e1e;text-align:center;"><span style="background:${c.plan === 'pro' ? 'rgba(255,107,53,0.15)' : 'rgba(255,255,255,0.08)'};color:${c.plan === 'pro' ? '#ff6b35' : '#888'};padding:3px 8px;border-radius:4px;font-weight:600;font-size:11px;">${(c.plan || 'pro').toUpperCase()}</span></td>
              </tr>
              `).join('')}
            </table>
          </td></tr>
          ` : ''}

          <!-- NEW SIGNUPS -->
          <tr><td style="font-size:11px;color:#ff6b35;text-transform:uppercase;letter-spacing:1px;padding:0 0 10px 0;font-weight:700;">New Signups This Week</td></tr>
          <tr><td style="padding:0 0 24px 0;">
            <table width="100%" cellpadding="0" cellspacing="0" style="background:#111;border-radius:8px;overflow:hidden;">
              <tr style="background:#1a1a1a;">
                <th style="padding:8px 12px;text-align:left;font-size:10px;color:#666;text-transform:uppercase;">Name</th>
                <th style="padding:8px 12px;text-align:left;font-size:10px;color:#666;text-transform:uppercase;">Email</th>
                <th style="padding:8px 12px;text-align:center;font-size:10px;color:#666;text-transform:uppercase;">Status</th>
              </tr>
              ${signupRows}
            </table>
          </td></tr>

          <!-- TRIALS EXPIRING -->
          <tr><td style="font-size:11px;color:#fbbf24;text-transform:uppercase;letter-spacing:1px;padding:0 0 10px 0;font-weight:700;">Trials Expiring This Week</td></tr>
          <tr><td style="padding:0 0 24px 0;">
            <table width="100%" cellpadding="0" cellspacing="0" style="background:#111;border-radius:8px;overflow:hidden;">
              <tr style="background:#1a1a1a;">
                <th style="padding:8px 12px;text-align:left;font-size:10px;color:#666;text-transform:uppercase;">Client</th>
                <th style="padding:8px 12px;text-align:left;font-size:10px;color:#666;text-transform:uppercase;">Email</th>
                <th style="padding:8px 12px;text-align:center;font-size:10px;color:#666;text-transform:uppercase;">Expires</th>
              </tr>
              ${expiringRows}
            </table>
          </td></tr>

          <!-- ZERO ACTIVITY -->
          ${zeroActivity.length > 0 ? `
          <tr><td style="font-size:11px;color:#f87171;text-transform:uppercase;letter-spacing:1px;padding:0 0 10px 0;font-weight:700;">Zero Activity, Tracker Not Installed</td></tr>
          <tr><td style="padding:0 0 24px 0;">
            <table width="100%" cellpadding="0" cellspacing="0" style="background:#111;border-radius:8px;overflow:hidden;">
              <tr style="background:#1a1a1a;">
                <th style="padding:8px 12px;text-align:left;font-size:10px;color:#666;text-transform:uppercase;">Client</th>
                <th style="padding:8px 12px;text-align:left;font-size:10px;color:#666;text-transform:uppercase;">Email</th>
                <th style="padding:8px 12px;text-align:center;font-size:10px;color:#666;text-transform:uppercase;">Status</th>
              </tr>
              ${zeroRows}
            </table>
          </td></tr>
          ` : ''}

          <!-- CTA -->
          <tr><td style="text-align:center;padding:16px 0;">
            <a href="https://userecapture.com/admin" style="display:inline-block;background:#ff6b35;color:#000;font-weight:700;padding:12px 24px;border-radius:8px;text-decoration:none;font-size:14px;">Open Admin Dashboard</a>
          </td></tr>

          <!-- Footer -->
          <tr><td style="border-top:1px solid #1e1e1e;padding:20px 0 0 0;text-align:center;">
            <span style="color:#444;font-size:12px;">ReCapture · Monday Briefing · ${weekOf}</span>
          </td></tr>

        </table>
        </td></tr>
        </table>
      `,
    })
  } catch {}

  return NextResponse.json({ sent, timestamp: now.toISOString() })
}
