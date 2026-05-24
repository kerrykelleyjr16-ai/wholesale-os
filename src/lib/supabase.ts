import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://placeholder.supabase.co'

// Single-user internal tool — no auth yet.
// Use service key when available (bypasses RLS), fall back to anon key.
// Add RLS policies when auth is introduced.
const supabaseKey =
  process.env.NEXT_PUBLIC_SUPABASE_SERVICE_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  'placeholder-key'

export const supabase = createClient(supabaseUrl, supabaseKey)
