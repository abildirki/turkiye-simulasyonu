import { supabase } from './supabase'

export async function reportCaption(captionId: string, fingerprint: string) {
  if (!supabase) throw new Error('Supabase not configured')

  const { error } = await supabase.from('caption_reports').insert({
    caption_id: captionId,
    fingerprint,
  })

  if (error) throw error
}
