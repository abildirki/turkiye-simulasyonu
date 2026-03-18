import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { mockArchiveRows } from '../lib/mockData'
import { hasSupabase, supabase } from '../lib/supabase'
import { useSeo } from '../lib/seo'

type Day = {
  id: string
  day_key: string
  version: string
  seed_prompt: string
}

type CaptionRow = {
  id: string
  day_id: string
  text: string
  created_at: string
  caption_votes?: Array<{ value: number }>
}

type ArchiveRpcRow = {
  day_id: string
  day_key: string
  version: string
  seed_prompt: string
  winner_text: string | null
  winner_score: number | null
}

function fmtDayKey(dayKey: string) {
  // YYYY-MM-DD -> vYYYY.MM.DD
  const [y, m, d] = dayKey.split('-')
  return `v${y}.${m}.${d}`
}

function short(text: string, max = 64) {
  const t = (text ?? '').trim()
  if (t.length <= max) return t
  return t.slice(0, max - 1) + '…'
}

function calcScore(c: CaptionRow) {
  const votes = c.caption_votes ?? []
  return votes.reduce((acc, v) => acc + (v.value ?? 0), 0)
}

export function ArchivePage() {
  const [days, setDays] = useState<Day[]>([])

  useSeo({
    title: 'Arşiv — Türkiye Simülasyonu',
    description: 'Geçmiş günlerin kazanan captionları ve chaos özetleri.',
  })
  const [captions, setCaptions] = useState<CaptionRow[]>([])
  const [loading, setLoading] = useState(false)
  const [loadError, setLoadError] = useState<string | null>(null)

  useEffect(() => {
    if (!hasSupabase() || !supabase) {
      setDays(
        mockArchiveRows.map((r) => ({
          id: r.id,
          day_key: r.day_key,
          version: r.version,
          seed_prompt: r.seed,
        })),
      )

      setCaptions(
        mockArchiveRows.map((r) => ({
          id: 'winner:' + r.id,
          day_id: r.id,
          text: r.winnerText,
          created_at: new Date().toISOString(),
          caption_votes: [{ value: r.winnerScore }],
        })),
      )
      return
    }

    ;(async () => {
      setLoading(true)
      setLoadError(null)

      // Read via RPC to avoid public SELECT on captions/caption_votes.
      const { data, error } = await supabase.rpc('get_archive_rows', { p_days: 30 })
      if (error) throw error

      const rows = (data ?? []) as ArchiveRpcRow[]

      const d: Day[] = rows.map((r) => ({
        id: r.day_id,
        day_key: String(r.day_key),
        version: r.version,
        seed_prompt: r.seed_prompt,
      }))

      const c: CaptionRow[] = rows.flatMap((r) => {
        if (!r.winner_text) return []
        return [
          {
            id: 'winner:' + r.day_id,
            day_id: r.day_id,
            text: r.winner_text,
            created_at: new Date().toISOString(),
            caption_votes: [{ value: Number(r.winner_score ?? 0) }],
          },
        ]
      })

      setDays(d)
      setCaptions(c)
    })()
      .catch((err) => {
        console.warn('Archive fetch failed', err)
        setLoadError('Arşiv yüklenemedi. Birkaç saniye sonra tekrar deneyelim.')
      })
      .finally(() => setLoading(false))
  }, [])

  const rows = useMemo(() => {
    const byDay: Record<string, CaptionRow[]> = {}
    for (const c of captions) {
      ;(byDay[c.day_id] ||= []).push(c)
    }

    return days.map((d) => {
      const list = byDay[d.id] ?? []
      let winner: CaptionRow | null = null
      let best = -Infinity
      for (const c of list) {
        const s = calcScore(c)
        if (s > best) {
          best = s
          winner = c
        }
      }

      const mock = mockArchiveRows.find((m) => m.day_key === d.day_key)

      return {
        id: d.id,
        day_key: d.day_key,
        version: d.version || fmtDayKey(d.day_key),
        seed: d.seed_prompt,
        winnerText: winner?.text ?? mock?.winnerText ?? null,
        winnerAuthor: mock?.winnerAuthor ?? (winner ? 'anon' : null),
        winnerScore: winner ? best : (mock?.winnerScore ?? null),
        chaosAvg: mock?.chaosAvg ?? null,
      }
    })
  }, [days, captions])

  return (
    <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6 2xl:max-w-6xl">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="font-mono text-lg">Arşiv</h1>
          <div className="mt-1 text-xs text-ink-600">Her günün özeti + kazanan caption (Top 1).</div>
        </div>
        <Link className="btn" to="/">
          ← Ana sayfa
        </Link>
      </div>

      {!hasSupabase() && (
        <div className="mt-6 card p-4 text-sm text-ink-600">
          Demo mod: Supabase kapalı, arşiv örnek verilerle gösteriliyor.
        </div>
      )}

      <div className="mt-6 grid gap-3">
        {loading && <div className="card p-4 text-sm text-ink-600">Arşiv yükleniyor…</div>}

        {loadError && <div className="card border-red-800/70 bg-red-50 p-4 text-sm text-ink-800">{loadError}</div>}

        {!loading && !loadError && rows.map((r) => (
          <div key={r.id} className="card p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="font-mono text-sm text-ink-900">{r.version}</div>
                <div className="mt-1 text-xs text-ink-600">Bugün: {short(r.seed.replaceAll('“', '').replaceAll('”', ''))}</div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span className="chip">Chaos: {r.chaosAvg == null ? '(yakında)' : `${r.chaosAvg}/100`}</span>
                <Link className="btn btn-primary" to={`/day/${r.day_key}`}>
                  Detay
                </Link>
              </div>
            </div>

            <div className="mt-3 rounded border border-ink-700 bg-paper-100 p-3">
              <div className="text-xs font-mono text-ink-600">Kazanan Caption</div>
              <div className="mt-1 font-mono text-sm text-ink-900">{r.winnerText ? `“${short(r.winnerText, 110)}”` : '—'}</div>
              {r.winnerAuthor && <div className="mt-1 text-xs text-ink-600">@{r.winnerAuthor}</div>}
              {r.winnerScore != null && <div className="mt-1 text-xs text-ink-600">{r.winnerScore} ♥</div>}
            </div>
          </div>
        ))}

        {!loading && !loadError && rows.length === 0 && (
          <div className="card p-4 text-sm text-ink-600">Henüz arşiv kaydı yok.</div>
        )}
      </div>
    </main>
  )
}
