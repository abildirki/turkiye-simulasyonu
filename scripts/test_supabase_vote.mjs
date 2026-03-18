import { createClient } from '@supabase/supabase-js'
import fs from 'node:fs'
import path from 'node:path'

function loadDotEnv(filePath) {
  const out = {}
  if (!fs.existsSync(filePath)) return out
  const text = fs.readFileSync(filePath, 'utf8')
  for (const line of text.split(/\r?\n/)) {
    const t = line.trim()
    if (!t || t.startsWith('#')) continue
    const i = t.indexOf('=')
    if (i === -1) continue
    const k = t.slice(0, i).trim()
    let v = t.slice(i + 1).trim()
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) v = v.slice(1, -1)
    out[k] = v
  }
  return out
}

const env = loadDotEnv(path.join(process.cwd(), '.env'))
const url = env.VITE_SUPABASE_URL
const key = env.VITE_SUPABASE_ANON_KEY
const supabase = createClient(url, key)

const dayKey = '2026-02-02'
const { data: day, error: eDay } = await supabase.from('days').select('id,day_key').eq('day_key', dayKey).single()
if (eDay) throw eDay

const fingerprint = `debug-${crypto.randomUUID()}`

const { error: eIns } = await supabase.from('absurd_votes').insert({ day_id: day.id, fingerprint, value: 10 })
console.log('insert_err', eIns)

const { data: votes, error: eSel } = await supabase.from('absurd_votes').select('fingerprint,value').eq('day_id', day.id).limit(5)
console.log('select_err', eSel)
console.log('votes_sample', votes)
