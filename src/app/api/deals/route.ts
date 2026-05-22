import { NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'

export async function GET() {
  const { data, error } = await supabase
    .from('deals')
    .select(`
      *,
      leads (
        address,
        city,
        state,
        zip,
        stage,
        owner_name,
        property_type,
        beds,
        baths
      )
    `)
    .order('analyzed_at', { ascending: false, nullsFirst: false })

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json(data)
}

export async function POST(request: Request) {
  const body = await request.json()

  const {
    lead_id,
    arv,
    repair_level,
    repair_estimate,
    asking_price,
    assignment_fee,
    mao,
    offer_price,
    analysis_notes,
  } = body

  if (!lead_id) {
    return NextResponse.json({ error: 'lead_id is required' }, { status: 400 })
  }

  const { data, error } = await supabase
    .from('deals')
    .insert({
      lead_id,
      arv: arv ?? null,
      repair_level: repair_level ?? null,
      repair_estimate: repair_estimate ?? null,
      asking_price: asking_price ?? null,
      assignment_fee: assignment_fee ?? 10000,
      mao: mao ?? null,
      offer_price: offer_price ?? null,
      analysis_notes: analysis_notes ?? null,
      matched_buyer_ids: [],
      analyzed_at: new Date().toISOString(),
    })
    .select()
    .single()

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json(data, { status: 201 })
}
