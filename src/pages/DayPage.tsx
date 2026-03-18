import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { fetchAbsurdAvg } from '../lib/absurd'
import { fetchCaptionsForDay, type CaptionWithScore } from '../lib/captions'
import type { DayRow } from '../lib/db'
import { getMockDayDetail } from '../lib/mockData'
import { hasSupabase, supabase } from '../lib/supabase'
import { useSeo } from '../lib/seo'

type LoadStatus = 'idle' | 'loading' | 'ready' | 'not-found'

type DayPageState = {
  status: LoadStatus
  day: DayRow | null
  avg: number | null
  captions: CaptionWithScore[]
}

function isValidDayKey(value: string) {
  return /^\d{4}-\d{2}-\d{2}$/.test(value)
}

function formatDateTR(dayKey: string) {
  const date = new Date(`${dayKey}T00:00:00`)
  return new Intl.DateTimeFormat('tr-TR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
    weekday: 'long',
  }).format(date)
}

export function DayPage() {
  const { dayKey = '' } = useParams()

  useSeo({
    title: dayKey ? `Gün Detayı ${dayKey} — Türkiye Simülasyonu` : 'Gün Detayı — Türkiye Simülasyonu',
    description: 'Seçili günün chaos ortalaması ve top caption özetleri.',
  })
  const supabaseEnabled = hasSupabase() && !!supabase
  const validDayKey = isValidDayKey(dayKey)

  const [state, setState] = useState<DayPageState>({
    status: 'idle',
    day: null,
    avg: null,
    captions: [],
  })

  useEffect(() => {
    if (!supabaseEnabled || !validDayKey || !supabase) return

    ;(async () => {
      setState({ status: 'loading', day: null, avg: null, captions: [] })

      const { data, error } = await supabase
        .from('days')
        .select('id, day_key, version, seed_prompt')
        .eq('day_key', dayKey)
        .single()

      if (error || !data) {
        setState({ status: 'not-found', day: null, avg: null, captions: [] })
        return
      }

      const day = data as DayRow
      const [avg, captions] = await Promise.all([fetchAbsurdAvg(day), fetchCaptionsForDay(day)])

      setState({
        status: 'ready',
        day,
        avg,
        captions: captions.sort((a, b) => b.score - a.score),
      })
    })().catch((err) => {
      console.warn('DayPage fetch failed', err)
      setState({ status: 'not-found', day: null, avg: null, captions: [] })
    })
  }, [dayKey, supabaseEnabled, validDayKey])

  const mockDetail = useMemo(() => {
    if (!validDayKey || supabaseEnabled) return null
    return getMockDayDetail(dayKey)
  }, [dayKey, supabaseEnabled, validDayKey])

  const status: LoadStatus = !supabaseEnabled
    ? validDayKey
      ? (mockDetail ? 'ready' : 'not-found')
      : 'idle'
    : state.status
  const day = !supabaseEnabled ? (mockDetail?.day ?? null) : state.day
  const avg = !supabaseEnabled ? (mockDetail?.avg ?? null) : state.avg
  const captions = !supabaseEnabled ? (mockDetail?.captions ?? []) : state.captions

  const titleDate = useMemo(() => (validDayKey ? formatDateTR(dayKey) : dayKey), [dayKey, validDayKey])
  const winner = captions[0]

  return (
    <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6 2xl:max-w-6xl">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="font-mono text-lg">Gün Detayı</h1>
          <div className="mt-1 text-xs text-ink-600">{titleDate}</div>
        </div>
        <div className="flex items-center gap-2">
          <span className="chip">URL: /day/{dayKey}</span>
          <Link className="btn" to="/archive">
            ← Arşive dön
          </Link>
        </div>
      </div>

      {!supabaseEnabled && <div className="mt-6 card p-4 text-sm text-ink-600">Demo mod: Supabase kapalı, örnek gün verisi gösteriliyor.</div>}

      {!validDayKey && <div className="mt-6 card p-4 text-sm text-ink-600">Geçersiz gün formatı. Beklenen: YYYY-MM-DD</div>}

      {status === 'loading' && <div className="mt-6 card p-4 text-sm text-ink-600">Gün detayı yükleniyor…</div>}

      {status === 'not-found' && validDayKey && (
        <div className="mt-6 card p-4 text-sm text-ink-600">Bu güne ait kayıt bulunamadı. Arşive dönüp başka bir güne bakabilirsin.</div>
      )}

      {status === 'ready' && day && (
        <div className="mt-6 grid gap-4">
          <section className="card p-4">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="chip">Versiyon: {day.version}</span>
              <span className="chip">Chaos ortalama: {avg ?? 0}/100</span>
              <span className="chip">Caption: {captions.length}</span>
            </div>

            <div className="mt-4 rounded border border-ink-700 bg-paper-100 p-3">
              <div className="text-xs font-mono text-ink-600">Günün Prompt’u</div>
              <div className="mt-1 font-mono text-sm text-ink-900">{day.seed_prompt}</div>
            </div>
          </section>

          <section className="card p-4">
            <div className="text-xs font-mono text-ink-600">Kazanan Caption</div>
            <div className="mt-1 font-mono text-sm text-ink-900">{winner ? `“${winner.text}”` : '—'}</div>
            {winner && <div className="mt-1 text-xs text-ink-600">⚡ {winner.score}</div>}
          </section>

          <section className="card p-4">
            <div className="text-xs font-mono text-ink-600">O günün Top Caption’ları</div>
            <ul className="mt-3 space-y-2">
              {captions.slice(0, 10).map((c) => (
                <li key={c.id} className="rounded border border-ink-700 bg-paper-50 p-3">
                  <div className="font-mono text-sm">{c.text}</div>
                  <div className="mt-1 text-xs text-ink-600">⚡ {c.score}</div>
                </li>
              ))}
            </ul>

            {captions.length === 0 && <div className="mt-2 text-sm text-ink-600">Bu gün için onaylı caption yok.</div>}
          </section>
        </div>
      )}
    </main>
  )
}
