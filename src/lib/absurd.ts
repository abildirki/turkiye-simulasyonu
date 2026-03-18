import { supabase } from './supabase'
import type { DayRow } from './db'

export async function fetchAbsurdAvg(day: DayRow): Promise<number | null> {
  if (!supabase) return null

  // Read via RPC to avoid exposing fingerprint via public SELECT.
  const { data, error } = await supabase.rpc('get_absurd_avg', { p_day_id: day.id })
  if (error) throw error

  const n = typeof data === 'number' ? data : Number(data)
  return Number.isFinite(n) ? n : 0
}

export async function submitAbsurdVote(day: DayRow, fingerprint: string, value: number) {
  if (!supabase) throw new Error('Supabase not configured')

  const { error } = await supabase.from('absurd_votes').insert({
    day_id: day.id,
    fingerprint,
    value,
  })

  if (error) throw error
}
