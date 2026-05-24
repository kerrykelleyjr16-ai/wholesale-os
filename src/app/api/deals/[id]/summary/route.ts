import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import Anthropic from '@anthropic-ai/sdk'

function getSupabase() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  )
}

export async function POST(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  const supabase = getSupabase()

  const { data: deal, error: dealError } = await supabase
    .from('deals')
    .select('*, leads(*)')
    .eq('id', params.id)
    .single()

  if (dealError || !deal) {
    return NextResponse.json({ error: 'Deal not found' }, { status: 404 })
  }

  const lead = deal.leads
  if (!lead) {
    return NextResponse.json({ error: 'Lead not found for this deal' }, { status: 404 })
  }

  let buyers: Array<{ name: string; company: string | null; strategy: string | null }> = []
  if (deal.matched_buyer_ids?.length > 0) {
    const { data } = await supabase
      .from('buyers')
      .select('name, company, strategy, target_margin')
      .in('id', deal.matched_buyer_ids)
    if (data) buyers = data
  }

  const buyerList =
    buyers.length > 0
      ? buyers
          .map(
            b =>
              b.name +
              (b.company ? ` (${b.company})` : '') +
              (b.strategy ? `, ${b.strategy}` : '')
          )
          .join('; ')
      : 'None matched yet'

  const prompt = `You are analyzing a real estate wholesale deal. Write a concise deal brief.

Property: ${lead.address}, ${lead.city}, ${lead.state}
Details: ${lead.beds ?? '?'}bd/${lead.baths ?? '?'}ba, ${lead.sqft ? lead.sqft + ' sqft' : 'sqft unknown'}, built ${lead.year_built ?? 'unknown'}, ${deal.repair_level ?? 'unknown repair level'}

Financials:
- ARV: $${deal.arv?.toLocaleString() ?? 'unknown'}
- Repair estimate: $${deal.repair_estimate?.toLocaleString() ?? 'unknown'}
- MAO: $${(deal.mao_override ?? deal.mao)?.toLocaleString() ?? 'unknown'}${deal.mao_override ? ' (manual override)' : ''}
- Offer price: $${deal.offer_price?.toLocaleString() ?? 'not set'}
- Assignment fee target: $${deal.assignment_fee?.toLocaleString() ?? 'unknown'}

Matched buyers: ${buyerList}

Write 3-4 sentences covering: property snapshot, why this is a good deal (use the numbers), best buyer fit if matched, and recommended next step. Be direct and confident. No bullet points, no headers — just a clean paragraph.`

  if (!process.env.ANTHROPIC_API_KEY) {
    const summary = `Deal analysis pending API configuration. Property at ${lead.address} with ARV of $${deal.arv?.toLocaleString() ?? 'unknown'}. Set ANTHROPIC_API_KEY to generate full AI summary.`
    return NextResponse.json({ summary })
  }

  try {
    const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })
    const message = await client.messages.create({
      model: 'claude-sonnet-4-6',
      max_tokens: 300,
      messages: [{ role: 'user', content: prompt }],
    })
    const summary = (message.content[0] as { type: 'text'; text: string }).text
    return NextResponse.json({ summary })
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Failed to generate summary'
    return NextResponse.json({ error: msg }, { status: 500 })
  }
}
