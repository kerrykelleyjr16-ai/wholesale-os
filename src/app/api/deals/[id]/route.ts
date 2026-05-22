import { NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'

export async function GET(
  _request: Request,
  { params }: { params: { id: string } }
) {
  const { data, error } = await supabase
    .from('deals')
    .select(`
      *,
      leads (
        id,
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
    .eq('id', params.id)
    .single()

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 404 })
  }

  return NextResponse.json(data)
}

export async function PATCH(
  request: Request,
  { params }: { params: { id: string } }
) {
  const body = await request.json()

  // Whitelist of patchable fields
  const allowedFields = [
    'arv',
    'repair_level',
    'repair_estimate',
    'asking_price',
    'assignment_fee',
    'mao',
    'mao_override',
    'mao_override_reason',
    'offer_price',
    'analysis_notes',
    'matched_buyer_ids',
  ]

  const updates: Record<string, unknown> = {}
  for (const field of allowedFields) {
    if (Object.prototype.hasOwnProperty.call(body, field)) {
      updates[field] = body[field]
    }
  }

  if (Object.keys(updates).length === 0) {
    return NextResponse.json({ error: 'No valid fields to update' }, { status: 400 })
  }

  const { data, error } = await supabase
    .from('deals')
    .update(updates)
    .eq('id', params.id)
    .select()
    .single()

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json(data)
}
