import { supabase } from '../supabase'

export async function sendSMS(leadId: string, body: string, aiGenerated = false): Promise<void> {
  await supabase.from('conversations').insert({
    lead_id: leadId,
    channel: 'sms',
    direction: 'outbound',
    body,
    ai_generated: aiGenerated,
    opted_out: false,
  })
}
