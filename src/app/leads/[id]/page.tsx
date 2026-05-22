'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import type { Lead, LeadStage, Conversation, Channel } from '@/lib/types'
import Badge from '@/components/ui/Badge'
import Button from '@/components/ui/Button'
import Card from '@/components/ui/Card'
import { skipTrace } from '@/lib/adapters/skipTrace'
import { sendSMS } from '@/lib/adapters/sms'
import { sendEmail } from '@/lib/adapters/email'

const STAGES: LeadStage[] = [
  'New', 'Skip Traced', 'Contacted', 'Responded',
  'Qualified', 'Analyzed', 'Matched', 'Offer Made',
  'Under Contract', 'Assigned', 'Closed',
]

const MOTIVATION_COLORS: Record<string, 'blue' | 'yellow' | 'red' | 'purple' | 'cyan'> = {
  absentee: 'blue',
  vacant: 'yellow',
  tax_delinquent: 'red',
  pre_foreclosure: 'red',
  inherited: 'purple',
  tired_landlord: 'cyan',
}

function formatSignal(signal: string): string {
  return signal.replace(/_/g, ' ')
}

function formatTime(dateStr: string): string {
  return new Date(dateStr).toLocaleString('en-US', {
    month: 'short', day: 'numeric',
    hour: 'numeric', minute: '2-digit', hour12: true,
  })
}

export default function LeadDetailPage() {
  const params = useParams()
  const router = useRouter()
  const id = params?.id as string

  const [lead, setLead] = useState<Lead | null>(null)
  const [conversations, setConversations] = useState<Conversation[]>([])
  const [loading, setLoading] = useState(true)
  const [skipTracing, setSkipTracing] = useState(false)
  const [advancing, setAdvancing] = useState(false)

  // Draft outreach modal state
  const [draftOpen, setDraftOpen] = useState(false)
  const [draftChannel, setDraftChannel] = useState<Channel>('sms')
  const [draftBody, setDraftBody] = useState('')
  const [sending, setSending] = useState(false)

  useEffect(() => {
    if (!id) return
    async function load() {
      const [{ data: leadData }, { data: convData }] = await Promise.all([
        supabase.from('leads').select('*').eq('id', id).single(),
        supabase.from('conversations').select('*').eq('lead_id', id).order('created_at', { ascending: true }),
      ])
      if (leadData) setLead(leadData as Lead)
      if (convData) setConversations(convData as Conversation[])
      setLoading(false)
    }
    load()
  }, [id])

  async function handleSkipTrace() {
    if (!lead) return
    setSkipTracing(true)
    try {
      const result = await skipTrace(lead.owner_name ?? '', lead.address)
      const { data } = await supabase
        .from('leads')
        .update({
          owner_phone: result.phone,
          owner_email: result.email,
          skip_trace_status: 'done',
        })
        .eq('id', lead.id)
        .select()
        .single()
      if (data) setLead(data as Lead)
    } finally {
      setSkipTracing(false)
    }
  }

  async function handleAdvanceStage() {
    if (!lead) return
    const idx = STAGES.indexOf(lead.stage)
    if (idx === STAGES.length - 1) return
    const nextStage = STAGES[idx + 1]
    setAdvancing(true)
    try {
      const { data } = await supabase
        .from('leads')
        .update({ stage: nextStage })
        .eq('id', lead.id)
        .select()
        .single()
      if (data) setLead(data as Lead)
    } finally {
      setAdvancing(false)
    }
  }

  async function handleSendDraft() {
    if (!lead || !draftBody.trim()) return
    setSending(true)
    try {
      if (draftChannel === 'sms') {
        await sendSMS(lead.id, draftBody, false)
      } else {
        await sendEmail(lead.id, 'Outreach', draftBody, false)
      }
      // Refresh conversations
      const { data } = await supabase
        .from('conversations')
        .select('*')
        .eq('lead_id', lead.id)
        .order('created_at', { ascending: true })
      if (data) setConversations(data as Conversation[])
      setDraftBody('')
      setDraftOpen(false)
    } finally {
      setSending(false)
    }
  }

  if (loading) {
    return (
      <div className="p-8 font-mono text-sm" style={{ color: '#666' }}>
        Loading lead...
      </div>
    )
  }

  if (!lead) {
    return (
      <div className="p-8 font-mono text-sm" style={{ color: '#ff7b7b' }}>
        Lead not found.
      </div>
    )
  }

  const currentStageIdx = STAGES.indexOf(lead.stage)
  const isLastStage = currentStageIdx === STAGES.length - 1
  const isQualifiedOrLater = currentStageIdx >= STAGES.indexOf('Qualified')
  const nextStage = isLastStage ? null : STAGES[currentStageIdx + 1]

  return (
    <div className="min-h-screen font-mono" style={{ background: '#0a0a0a', color: '#e5e5e5' }}>
      {/* Back nav */}
      <div className="px-8 pt-5">
        <button
          onClick={() => router.push('/leads')}
          className="text-xs hover:opacity-80 transition-opacity"
          style={{ color: '#666' }}
        >
          ← Back to Pipeline
        </button>
      </div>

      {/* Header */}
      <div className="px-8 pt-4 pb-5 border-b" style={{ borderColor: '#333' }}>
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-xl font-semibold" style={{ color: '#e5e5e5' }}>
              {lead.address}
            </h1>
            <p className="text-sm mt-0.5" style={{ color: '#aaa' }}>
              {lead.city}, {lead.state} {lead.zip}
            </p>
          </div>
          {lead.source && (
            <Badge label={lead.source} color="gray" />
          )}
        </div>

        {/* Stage pipeline indicator */}
        <div className="flex items-center gap-0 mt-5 overflow-x-auto pb-1">
          {STAGES.map((stage, idx) => {
            const isPast = idx < currentStageIdx
            const isCurrent = idx === currentStageIdx
            const isFuture = idx > currentStageIdx
            return (
              <div key={stage} className="flex items-center shrink-0">
                <span
                  className="px-3 py-1 rounded text-[10px] font-medium"
                  style={{
                    background: isCurrent ? '#1a2e1a' : isPast ? '#111' : 'transparent',
                    color: isCurrent ? '#7fff7b' : isPast ? '#444' : '#333',
                    border: isCurrent ? '1px solid #7fff7b44' : '1px solid transparent',
                  }}
                >
                  {stage}
                </span>
                {idx < STAGES.length - 1 && (
                  <span className="px-0.5 text-[10px]" style={{ color: '#333' }}>›</span>
                )}
              </div>
            )
          })}
        </div>
      </div>

      {/* Body */}
      <div className="px-8 py-6 grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left: Property Info */}
        <div className="space-y-4">
          <Card>
            <h2 className="text-xs font-semibold uppercase tracking-widest mb-4" style={{ color: '#666' }}>
              Property Info
            </h2>
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <p className="text-[10px] uppercase tracking-widest mb-0.5" style={{ color: '#555' }}>Type</p>
                <p style={{ color: '#aaa' }}>{lead.property_type ?? '—'}</p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-widest mb-0.5" style={{ color: '#555' }}>Year Built</p>
                <p style={{ color: '#aaa' }}>{lead.year_built ?? '—'}</p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-widest mb-0.5" style={{ color: '#555' }}>Beds</p>
                <p style={{ color: '#aaa' }}>{lead.beds ?? '—'}</p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-widest mb-0.5" style={{ color: '#555' }}>Baths</p>
                <p style={{ color: '#aaa' }}>{lead.baths ?? '—'}</p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-widest mb-0.5" style={{ color: '#555' }}>Sqft</p>
                <p style={{ color: '#aaa' }}>{lead.sqft ? lead.sqft.toLocaleString() : '—'}</p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-widest mb-0.5" style={{ color: '#555' }}>Lot Size</p>
                <p style={{ color: '#aaa' }}>{lead.lot_size ?? '—'}</p>
              </div>
              {lead.county && (
                <div>
                  <p className="text-[10px] uppercase tracking-widest mb-0.5" style={{ color: '#555' }}>County</p>
                  <p style={{ color: '#aaa' }}>{lead.county}</p>
                </div>
              )}
            </div>

            {lead.motivation_signals?.length > 0 && (
              <div className="mt-4 pt-4" style={{ borderTop: '1px solid #222' }}>
                <p className="text-[10px] uppercase tracking-widest mb-2" style={{ color: '#555' }}>Motivation Signals</p>
                <div className="flex flex-wrap gap-1.5">
                  {lead.motivation_signals.map(signal => (
                    <Badge
                      key={signal}
                      label={formatSignal(signal)}
                      color={MOTIVATION_COLORS[signal] ?? 'gray'}
                    />
                  ))}
                </div>
              </div>
            )}
          </Card>

          {/* Stage Advance */}
          <Card>
            <h2 className="text-xs font-semibold uppercase tracking-widest mb-4" style={{ color: '#666' }}>
              Stage Control
            </h2>
            <div className="flex items-center gap-3">
              <Badge label={lead.stage} color="green" />
              {!isLastStage && (
                <Button onClick={handleAdvanceStage} disabled={advancing} size="sm">
                  {advancing ? 'Advancing...' : `Advance → ${nextStage}`}
                </Button>
              )}
              {isLastStage && (
                <span className="text-xs" style={{ color: '#555' }}>Lead is Closed</span>
              )}
            </div>
            {nextStage === 'Qualified' && (
              <p className="mt-3 text-xs" style={{ color: '#7bffff' }}>
                A deal record will be created automatically when this lead is qualified.
              </p>
            )}
          </Card>

          {/* Deal Analysis stub */}
          {isQualifiedOrLater && (
            <Card>
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-xs font-semibold uppercase tracking-widest" style={{ color: '#666' }}>
                    Deal Analysis
                  </h2>
                  <p className="text-xs mt-1" style={{ color: '#555' }}>
                    This lead has been qualified
                  </p>
                </div>
                <button
                  className="text-xs underline"
                  style={{ color: '#7fff7b' }}
                  onClick={() => router.push('/deals')}
                >
                  View Deal →
                </button>
              </div>
            </Card>
          )}
        </div>

        {/* Right: Owner Info + Conversations */}
        <div className="space-y-4">
          {/* Owner Info */}
          <Card>
            <h2 className="text-xs font-semibold uppercase tracking-widest mb-4" style={{ color: '#666' }}>
              Owner Info
            </h2>
            <div className="space-y-3 text-sm">
              <div>
                <p className="text-[10px] uppercase tracking-widest mb-0.5" style={{ color: '#555' }}>Name</p>
                <p style={{ color: '#aaa' }}>{lead.owner_name ?? '—'}</p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-widest mb-0.5" style={{ color: '#555' }}>Phone</p>
                <p style={{ color: '#aaa' }}>{lead.owner_phone ?? '—'}</p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-widest mb-0.5" style={{ color: '#555' }}>Email</p>
                <p style={{ color: '#aaa' }}>{lead.owner_email ?? '—'}</p>
              </div>
              <div className="pt-2 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] uppercase tracking-widest" style={{ color: '#555' }}>Skip Trace</span>
                  <Badge
                    label={lead.skip_trace_status === 'done' ? 'Done' : 'Pending'}
                    color={lead.skip_trace_status === 'done' ? 'green' : 'yellow'}
                  />
                </div>
                {lead.skip_trace_status !== 'done' && (
                  <Button onClick={handleSkipTrace} disabled={skipTracing} size="sm" variant="ghost">
                    {skipTracing ? 'Running...' : 'Run Skip Trace'}
                  </Button>
                )}
              </div>
            </div>
          </Card>

          {/* Conversation Thread */}
          <Card>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xs font-semibold uppercase tracking-widest" style={{ color: '#666' }}>
                Conversations
              </h2>
              <Button onClick={() => setDraftOpen(v => !v)} size="sm" variant="ghost">
                {draftOpen ? 'Cancel' : '+ Draft Outreach'}
              </Button>
            </div>

            {/* Thread */}
            <div className="space-y-3 max-h-80 overflow-y-auto">
              {conversations.length === 0 && (
                <p className="text-xs text-center py-4" style={{ color: '#444' }}>
                  No messages yet
                </p>
              )}
              {conversations.map(conv => {
                const isOutbound = conv.direction === 'outbound'
                return (
                  <div
                    key={conv.id}
                    className={`flex ${isOutbound ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className="rounded-lg px-3 py-2 max-w-[80%] space-y-1"
                      style={{
                        background: isOutbound ? '#1a2e1a' : '#1a2e2e',
                        border: `1px solid ${isOutbound ? '#7fff7b22' : '#7bffff22'}`,
                      }}
                    >
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <Badge label={conv.channel.toUpperCase()} color={isOutbound ? 'green' : 'cyan'} />
                        {conv.ai_generated && <Badge label="AI" color="purple" />}
                        {!isOutbound && conv.motivation_score != null && (
                          <Badge
                            label={`score: ${conv.motivation_score}`}
                            color={conv.motivation_score >= 70 ? 'green' : conv.motivation_score >= 40 ? 'yellow' : 'gray'}
                          />
                        )}
                      </div>
                      <p className="text-xs leading-relaxed" style={{ color: isOutbound ? '#7fff7b' : '#7bffff' }}>
                        {conv.body}
                      </p>
                      <p className="text-[10px]" style={{ color: '#444' }}>
                        {formatTime(conv.created_at)}
                      </p>
                    </div>
                  </div>
                )
              })}
            </div>

            {/* Draft Outreach Panel */}
            {draftOpen && (
              <div
                className="mt-4 pt-4 space-y-3"
                style={{ borderTop: '1px solid #222' }}
              >
                <div className="flex gap-2">
                  {(['sms', 'email'] as Channel[]).map(ch => (
                    <button
                      key={ch}
                      onClick={() => setDraftChannel(ch)}
                      className="px-3 py-1 rounded text-xs font-mono transition-opacity"
                      style={{
                        background: draftChannel === ch ? '#1a2e1a' : '#111',
                        color: draftChannel === ch ? '#7fff7b' : '#666',
                        border: `1px solid ${draftChannel === ch ? '#7fff7b44' : '#333'}`,
                      }}
                    >
                      {ch.toUpperCase()}
                    </button>
                  ))}
                </div>
                <textarea
                  value={draftBody}
                  onChange={e => setDraftBody(e.target.value)}
                  placeholder="[AI Draft will appear here — Sprint 2]"
                  rows={4}
                  className="w-full rounded px-3 py-2 text-xs font-mono resize-none focus:outline-none"
                  style={{
                    background: '#111',
                    border: '1px solid #333',
                    color: '#e5e5e5',
                  }}
                />
                <div className="flex justify-end">
                  <Button onClick={handleSendDraft} disabled={sending || !draftBody.trim()} size="sm">
                    {sending ? 'Sending...' : 'Send'}
                  </Button>
                </div>
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  )
}
