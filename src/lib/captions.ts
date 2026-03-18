import { supabase } from './supabase'
import type { DayRow } from './db'

// (internal types removed — use RPC return shape)

export type CaptionWithScore = {
  id: string
  text: string
  createdAt: number
  score: number
}

type CaptionRpcRow = {
  id: string
  text: string
  created_at: string
  score: number | null
}

export async function fetchCaptionsForDay(day: DayRow): Promise<CaptionWithScore[]> {
  if (!supabase) return []

  // Read via RPC (no public SELECT on caption_votes/absurd_votes to prevent fingerprint leakage)
  const { data, error } = await supabase.rpc('get_captions_for_day', { p_day_id: day.id, p_limit: 500 })
  if (error) throw error

  return ((data ?? []) as CaptionRpcRow[]).map((row) => ({
    id: row.id,
    text: row.text,
    createdAt: new Date(row.created_at).getTime(),
    score: Number(row.score ?? 0),
  }))
}

export async function createCaption(day: DayRow, fingerprint: string, text: string) {
  if (!supabase) throw new Error('Supabase not configured')

  const { data, error } = await supabase
    .from('captions')
    .insert({
      day_id: day.id,
      fingerprint,
      text,
      status: 'pending',
    })
    .select('id')
    .single()

  if (error) throw error
  return data?.id as string
}

// (removed) captions are inserted as pending; approval is admin-only.

export async function voteCaption(captionId: string, fingerprint: string, value: 1 | -1) {
  if (!supabase) throw new Error('Supabase not configured')

  const { error } = await supabase.from('caption_votes').insert({
    caption_id: captionId,
    fingerprint,
    value,
  })

  if (error) throw error
}

export async function unvoteCaption(captionId: string, fingerprint: string) {
  if (!supabase) throw new Error('Supabase not configured')

  const { error } = await supabase.from('caption_votes').delete().eq('caption_id', captionId).eq('fingerprint', fingerprint)
  if (error) throw error
}

export async function deleteCaption(captionId: string, fingerprint: string) {
  if (!supabase) throw new Error('Supabase not configured')

  const { error } = await supabase.from('captions').delete().eq('id', captionId).eq('fingerprint', fingerprint)
  if (error) throw error
}
