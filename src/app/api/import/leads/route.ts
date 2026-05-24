import { NextRequest, NextResponse } from 'next/server'
import { supabaseServer } from '@/lib/supabase-server'

export interface LeadInsert {
  address: string
  city: string | null
  state: string | null
  zip: string | null
  county: string | null
  property_type: string | null
  beds: number | null
  baths: number | null
  sqft: number | null
  year_built: number | null
  lot_size: number | null
  source: string | null
  owner_name: string | null
  owner_phone: string | null
  owner_email: string | null
  motivation_signals: string[]
  stage: 'New'
}

interface ImportResult {
  imported: number
  skipped: number
  errors: string[]
}

const BATCH_SIZE = 50

export async function POST(request: NextRequest): Promise<NextResponse> {
  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json(
      { imported: 0, skipped: 0, errors: ['Invalid JSON body'] },
      { status: 400 }
    )
  }

  if (
    typeof body !== 'object' ||
    body === null ||
    !Array.isArray((body as Record<string, unknown>).leads)
  ) {
    return NextResponse.json(
      { imported: 0, skipped: 0, errors: ['Body must be { leads: LeadInsert[] }'] },
      { status: 400 }
    )
  }

  const leads = (body as { leads: LeadInsert[] }).leads
  const result: ImportResult = { imported: 0, skipped: 0, errors: [] }

  // Process in batches of BATCH_SIZE
  for (let i = 0; i < leads.length; i += BATCH_SIZE) {
    const batch = leads.slice(i, i + BATCH_SIZE)

    // Filter out records missing address (required column)
    const valid = batch.filter(l => l.address && l.address.trim().length > 0)
    const invalid = batch.length - valid.length
    result.skipped += invalid

    if (valid.length === 0) continue

    // Upsert: on conflict of (address, zip) update owner contact info and other fields
    // We use ignoreDuplicates: false so conflicts get updated
    const { data, error } = await supabaseServer
      .from('leads')
      .upsert(valid, {
        onConflict: 'address,zip',
        ignoreDuplicates: false,
      })
      .select('id')

    if (error) {
      result.errors.push(`Batch ${Math.floor(i / BATCH_SIZE) + 1}: ${error.message}`)
      result.skipped += valid.length
    } else {
      result.imported += data?.length ?? valid.length
    }
  }

  return NextResponse.json(result)
}
