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
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
      v = v.slice(1, -1)
    }
    out[k] = v
  }
  return out
}

const envPath = path.join(process.cwd(), '.env')
const env = loadDotEnv(envPath)
const url = env.VITE_SUPABASE_URL
const key = env.VITE_SUPABASE_ANON_KEY
console.log('envPath', envPath)
console.log('url?', Boolean(url), 'key?', Boolean(key))

if (!url || !key) process.exit(2)

const supabase = createClient(url, key)

const { data: days, error: e1 } = await supabase
  .from('days')
  .select('id,day_key,version,seed_prompt,created_at')
  .order('created_at', { ascending: false })
  .limit(5)

console.log('days_error', e1)
console.log('days', days)
