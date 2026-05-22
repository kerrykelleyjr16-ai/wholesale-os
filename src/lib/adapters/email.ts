import { supabase } from '../supabase'

export async function sendEmail(leadId: string, subject: string, body: string, aiGenerated = false): Promise<void> {
  await supabase.from('conversations').insert({
    lead_id: leadId,
    channel: 'email',
    direction: 'outbound',
    body: `Subject: ${subject}\n\n${body}`,
    ai_generated: aiGenerated,
    opted_out: false,
  })
}
