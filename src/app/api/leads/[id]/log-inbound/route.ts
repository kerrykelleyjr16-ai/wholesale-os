import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import Anthropic from '@anthropic-ai/sdk'

function getSupabase() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  )
}

interface QualifierResult {
  motivation_score: number
  sentiment: 'positive' | 'neutral' | 'negative'
  recommend_advance: boolean
  reasoning: string
}

async function scoreInbound(
  body: string,
  thread: Array<{ direction: string; body: string; created_at: string }>,
  motivationSignals: string[],
  currentStage: string
): Promise<QualifierResult | null> {
  const apiKey = process.env.ANTHROPIC_API_KEY
  if (!apiKey) return null

  const threadText = thread
    .slice(-10) // last 10 messages for context
    .map(m => `[${m.direction.toUpperCase()} ${new Date(m.created_at).toLocaleDateString()}] ${m.body}`)
    .join('\n')

  const prompt = `You are analyzing a seller's reply in a real estate wholesale conversation.

Current lead stage: ${currentStage}
Motivation signals: ${motivationSignals.length > 0 ? motivationSignals.join(', ') : 'none noted'}

Conversation so far:
${threadText || '(no prior messages)'}

New inbound message from seller:
"${body}"

Analyze this inbound message and respond with ONLY a JSON object (no markdown, no explanation):
{
  "motivation_score": <integer 0-100, where 100 = extremely motivated to sell, 0 = not interested>,
  "sentiment": <"positive" | "neutral" | "negative">,
  "recommend_advance": <true if score >= 70 and seller seems ready to move forward, false otherwise>,
  "reasoning": <one sentence explaining your score>
}`

  try {
    const client = new Anthropic({ apiKey })
    const message = await client.messages.create({
      model: 'claude-sonnet-4-6',
      max_tokens: 200,
      messages: [{ role: 'user', content: prompt }],
    })

    let text = (message.content[0] as { type: 'text'; text: string }).text.trim()

    // Strip code fences if Claude wraps in ```json
    text = text.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim()

    const parsed = JSON.parse(text) as QualifierResult

    // Clamp score 0–100
    parsed.motivation_score = Math.max(0, Math.min(100, Math.round(parsed.motivation_score)))

    return parsed
  } catch {
    return null
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { body, channel } = await request.json()

    if (!body?.trim()) {
      return NextResponse.json({ error: 'Message body is required' }, { status: 400 })
    }

    const supabase = getSupabase()

    // Fetch lead for context
    const { data: lead, error: leadError } = await supabase
      .from('leads')
      .select('motivation_signals, stage')
      .eq('id', params.id)
      .single()

    if (leadError || !lead) {
      return NextResponse.json({ error: 'Lead not found' }, { status: 404 })
    }

    // Insert inbound message first (so it's in the thread when we score)
    const { data: inserted, error: insertError } = await supabase
      .from('conversations')
      .insert({
        lead_id: params.id,
        channel,
        direction: 'inbound',
        body: body.trim(),
        ai_generated: false,
        opted_out: false,
      })
      .select()
      .single()

    if (insertError || !inserted) {
      return NextResponse.json({ error: insertError?.message ?? 'Failed to save message' }, { status: 500 })
    }

    // Fetch full thread for AI context
    const { data: thread } = await supabase
      .from('conversations')
      .select('direction, body, created_at')
      .eq('lead_id', params.id)
      .order('created_at', { ascending: true })

    // Score with Claude
    const scored = await scoreInbound(
      body.trim(),
      thread ?? [],
      lead.motivation_signals ?? [],
      lead.stage
    )

    // Update the conversation record with scores if we got them
    if (scored) {
      await supabase
        .from('conversations')
        .update({
          motivation_score: scored.motivation_score,
          sentiment: scored.sentiment,
        })
        .eq('id', inserted.id)

      return NextResponse.json({
        conversation: {
          ...inserted,
          motivation_score: scored.motivation_score,
          sentiment: scored.sentiment,
        },
        recommend_advance: scored.recommend_advance,
        reasoning: scored.reasoning,
      })
    }

    // Claude unavailable — return unscored message
    return NextResponse.json({
      conversation: inserted,
      recommend_advance: false,
      reasoning: null,
    })
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Unknown error'
    return NextResponse.json({ error: msg }, { status: 500 })
  }
}
