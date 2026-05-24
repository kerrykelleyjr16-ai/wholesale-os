import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

function getSupabase() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  )
}

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { body, channel, aiGenerated } = await request.json()

    const supabase = getSupabase()

    const { data: lead } = await supabase
      .from('leads')
      .select('owner_phone, owner_email')
      .eq('id', params.id)
      .single()

    await supabase.from('conversations').insert({
      lead_id: params.id,
      channel,
      direction: 'outbound',
      body,
      ai_generated: aiGenerated ?? false,
      opted_out: false,
    })

    if (channel === 'sms' && lead?.owner_phone) {
      const accountSid = process.env.TWILIO_ACCOUNT_SID
      const authToken = process.env.TWILIO_AUTH_TOKEN
      const fromNumber = process.env.TWILIO_FROM_NUMBER

      if (accountSid && authToken && fromNumber) {
        const { Twilio } = await import('twilio')
        const client = new Twilio(accountSid, authToken)
        await client.messages.create({
          body,
          from: fromNumber,
          to: lead.owner_phone,
        })
      }
    }

    return NextResponse.json({ success: true })
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Unknown error'
    return NextResponse.json({ success: false, error: msg }, { status: 500 })
  }
}
