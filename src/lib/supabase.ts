import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined
const dbEnabled = (import.meta.env.VITE_DB_ENABLED as string | undefined) !== '0'

export const supabase = dbEnabled && url && anonKey ? createClient(url, anonKey) : null

export function hasSupabase() {
  return !!supabase
}
