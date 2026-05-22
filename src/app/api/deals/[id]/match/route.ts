import { NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'
import { scoreAllBuyersForDeal } from '@/lib/matching'
import type { Buyer, Deal, Lead } from '@/lib/types'

export async function POST(
  _request: Request,
  { params }: { params: { id: string } }
) {
  // 1. Fetch the deal
  const { data: deal, error: dealError } = await supabase
    .from('deals')
    .select('*')
    .eq('id', params.id)
    .single()

  if (dealError || !deal) {
    return NextResponse.json({ error: 'Deal not found' }, { status: 404 })
  }

  // 2. Fetch the associated lead
  const { data: lead, error: leadError } = await supabase
    .from('leads')
    .select('*')
    .eq('id', deal.lead_id)
    .single()

  if (leadError || !lead) {
    return NextResponse.json({ error: 'Lead not found for this deal' }, { status: 404 })
  }

  // 3. Fetch all active buyers
  const { data: buyers, error: buyersError } = await supabase
    .from('buyers')
    .select('*')
    .eq('active', true)

  if (buyersError) {
    return NextResponse.json({ error: buyersError.message }, { status: 500 })
  }

  if (!buyers || buyers.length === 0) {
    return NextResponse.json({ scores: [], matched_buyer_ids: [] })
  }

  // 4. Run matching engine
  const scores = scoreAllBuyersForDeal(buyers as Buyer[], deal as Deal, lead as Lead)

  // 5. Build matched buyer IDs (score > 0, sorted by score desc)
  const matchedBuyerIds = scores
    .filter((s) => !s.hard_pass && s.score > 0)
    .map((s) => s.buyer.id)

  // 6. Update deals.matched_buyer_ids
  const { error: updateError } = await supabase
    .from('deals')
    .update({ matched_buyer_ids: matchedBuyerIds })
    .eq('id', params.id)

  if (updateError) {
    return NextResponse.json({ error: updateError.message }, { status: 500 })
  }

  return NextResponse.json({ scores, matched_buyer_ids: matchedBuyerIds })
}
