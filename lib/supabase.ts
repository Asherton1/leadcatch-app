import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? ''
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? ''

export const supabase = createClient(supabaseUrl, supabaseKey, {
  // The recovery page handles its link in an isolated, in-memory client.
  auth: {detectSessionInUrl: typeof window==='undefined' || !/^\/auth\/reset\/?$/.test(window.location.pathname)}
})
