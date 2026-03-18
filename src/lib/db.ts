import { supabase } from './supabase'
import { todayKey } from './dayKey'

export type DayRow = {
  id: string
  day_key: string
  version: string
  seed_prompt: string
}

export async function ensureTodayDay(version: string): Promise<DayRow | null> {
  if (!supabase) return null

  const day_key = todayKey()

  // Security hardening: avoid UPSERT (would require public UPDATE).
  // 1) try read
  const { data: existing, error: e1 } = await supabase
    .from('days')
    .select('id, day_key, version, seed_prompt')
    .eq('day_key', day_key)
    .single()

  if (!e1 && existing) return existing

  // 2) create (policy restricts to current_date)
  const { data: created, error: e2 } = await supabase
    .from('days')
    .insert({ day_key, version })
    .select('id, day_key, version, seed_prompt')
    .single()

  if (e2) throw e2
  return created
}
