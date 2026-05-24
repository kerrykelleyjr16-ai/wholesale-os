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
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { channel } = await request.json()

    const supabase = getSupabase()
    const { data: lead, error } = await supabase
      .from('leads')
      .select('*')
      .eq('id', params.id)
      .single()

    if (error || !lead) {
      return NextResponse.json({ error: 'Lead not found' }, { status: 404 })
    }

    const apiKey = process.env.ANTHROPIC_API_KEY

    if (!apiKey) {
      if (channel === 'sms') {
        return NextResponse.json({
          draft: `Hi ${lead.owner_name ?? 'there'}, I came across your property at ${lead.address}. Are you open to a quick conversation about a cash offer?`,
        })
      }
      return NextResponse.json({
        subject: `Your property at ${lead.address}`,
        draft: `Hi ${lead.owner_name ?? 'there'},\n\nI came across your property at ${lead.address} and wanted to reach out. I'm a local cash buyer and would love to learn more about your situation. Would you be open to a quick chat?\n\nBest,\nKerry`,
      })
    }

    const signals = lead.motivation_signals?.join(', ') || 'motivated seller'

    let prompt: string
    if (channel === 'sms') {
      prompt = `You are writing outreach for a real estate wholesaler.
Property: ${lead.address}, ${lead.city}, ${lead.state}
Owner: ${lead.owner_name ?? 'Property Owner'}
Motivation signals: ${signals}

Write a warm, direct SMS (UNDER 160 CHARACTERS) to start a conversation about buying this property. Be genuine, reference their situation naturally, end with a simple yes/no question. Return only the message text, nothing else.`
    } else {
      prompt = `Write a brief outreach email for a real estate wholesaler to ${lead.owner_name ?? 'the property owner'} about their property at ${lead.address}, ${lead.city}, ${lead.state}.
Motivation signals: ${signals}

Return in exactly this format:
Subject: [one short subject line]
Body: [2-3 warm, direct sentences]`
    }

    const client = new Anthropic({ apiKey })
    const message = await client.messages.create({
      model: 'claude-sonnet-4-6',
      max_tokens: 300,
      messages: [{ role: 'user', content: prompt }],
    })

    const text = (message.content[0] as { type: 'text'; text: string }).text

    if (channel === 'email') {
      const lines = text.split('\n')
      const subjectLine = lines.find(l => l.startsWith('Subject:'))
      const bodyStart = lines.findIndex(l => l.startsWith('Body:'))
      const subject = subjectLine?.replace('Subject:', '').trim() ?? ''
      const draft =
        bodyStart >= 0
          ? lines.slice(bodyStart).join('\n').replace('Body:', '').trim()
          : text
      return NextResponse.json({ draft, subject })
    }

    return NextResponse.json({ draft: text.trim() })
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Unknown error'
    return NextResponse.json({ error: msg }, { status: 500 })
  }
}
