import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { hasSupabase, supabase } from '../lib/supabase'
import { getFingerprint } from '../lib/fingerprint'
import { reportCaption } from '../lib/reports'
import { useToast } from '../lib/toast-context'
import { useSeo } from '../lib/seo'
import { isUiSignedIn } from '../lib/auth-ui'

type Caption = {
  id: string
  text: string
  score: number
  createdAt: number
  author: string
}

type RecentCaptionRpcRow = {
  id: string
  text: string
  score: number | null
  created_at: string
}

function timeAgo(ts: number) {
  const mins = Math.max(1, Math.round((Date.now() - ts) / 60000))
  if (mins < 60) return `${mins} dk önce`
  const h = Math.round(mins / 60)
  return `${h} sa önce`
}

const initial: Caption[] = Array.from({ length: 60 }).map((_, i) => ({
  id: String(i + 1),
  text: i % 7 === 0 ? 'Economy: unstable build (again).' : i % 5 === 0 ? 'Bug fix değil, feature release.' : 'Hotfix geldi ama patch note yok.',
  score: Math.max(0, 300 - i * 3),
  createdAt: Date.now() - (i + 1) * 7 * 60000,
  author: `user${(i % 9) + 1}`,
}))

export function CaptionsPage() {
  const { push } = useToast()
  useSeo({
    title: 'Caption Feed — Türkiye Simülasyonu',
    description: 'Top captionları keşfet, oy ver ve gündem mizahına katıl.',
  })

  const localGlobalCaptions = (() => {
    try {
      return JSON.parse(localStorage.getItem('captionsLocal:global') || '[]') as Caption[]
    } catch {
      return [] as Caption[]
    }
  })()

  const [items, setItems] = useState<Caption[]>(() => {
    const merged = [...localGlobalCaptions, ...initial]
    const byId = new Map<string, Caption>()
    for (const c of merged) byId.set(c.id, c)
    return Array.from(byId.values())
  })
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(false)
  const [loadError, setLoadError] = useState<string | null>(null)
  const canVote = isUiSignedIn()
  const pageSize = 20

  const [likedIds, setLikedIds] = useState<Set<string>>(() => {
    try {
      const raw = localStorage.getItem('captionLikes:global')
      return new Set<string>(raw ? (JSON.parse(raw) as string[]) : [])
    } catch {
      return new Set<string>()
    }
  })

  const [ownedIds, setOwnedIds] = useState<Set<string>>(() => {
    try {
      const raw = localStorage.getItem('captionOwned:global')
      return new Set<string>(raw ? (JSON.parse(raw) as string[]) : [])
    } catch {
      return new Set<string>()
    }
  })
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null)

  useEffect(() => {
    if (!hasSupabase() || !supabase) return

    ;(async () => {
      setLoading(true)
      setLoadError(null)
      const { data, error } = await supabase.rpc('get_recent_captions', { p_limit: 500 })
      if (error) throw error

      const list: Caption[] = ((data ?? []) as RecentCaptionRpcRow[]).map((row) => ({
        id: row.id,
        text: row.text,
        score: Number(row.score ?? 0),
        createdAt: new Date(row.created_at).getTime(),
        author: 'anon',
      }))

      const local = (() => {
        try {
          return JSON.parse(localStorage.getItem('captionsLocal:global') || '[]') as Caption[]
        } catch {
          return [] as Caption[]
        }
      })()
      const merged = [...local, ...list]
      const byId = new Map<string, Caption>()
      for (const c of merged) byId.set(c.id, c)
      setItems(Array.from(byId.values()))
      setPage(1)
    })()
      .catch((e) => {
        console.warn('CaptionsPage fetch failed', e)
        setLoadError('Caption akışı yüklenemedi. Birkaç saniye sonra tekrar deneyelim.')
      })
      .finally(() => setLoading(false))
  }, [])

  const sorted = useMemo(() => [...items].sort((a, b) => b.score - a.score), [items])
  const totalPages = Math.max(1, Math.ceil(sorted.length / pageSize))
  const safePage = Math.min(page, totalPages)
  const view = sorted.slice((safePage - 1) * pageSize, safePage * pageSize)

  useEffect(() => {
    if (page > totalPages) setPage(totalPages)
  }, [page, totalPages])

  async function vote(id: string) {
    if (!canVote) return

    const wasLiked = likedIds.has(id)
    const nextLiked = new Set(likedIds)
    if (wasLiked) nextLiked.delete(id)
    else nextLiked.add(id)

    setLikedIds(nextLiked)
    localStorage.setItem('captionLikes:global', JSON.stringify(Array.from(nextLiked)))
    setItems((prev) => prev.map((c) => (c.id === id ? { ...c, score: Math.max(0, c.score + (wasLiked ? -1 : 1)) } : c)))

    if (!hasSupabase() || !supabase) return
    try {
      const fp = getFingerprint()
      if (wasLiked) {
        const { error } = await supabase.from('caption_votes').delete().eq('caption_id', id).eq('fingerprint', fp)
        if (error) throw error
      } else {
        const { error } = await supabase.from('caption_votes').insert({ caption_id: id, fingerprint: fp, value: 1 })
        if (error) throw error
      }
    } catch (e) {
      console.warn(e)
      const rolledBack = new Set(nextLiked)
      if (wasLiked) rolledBack.add(id)
      else rolledBack.delete(id)
      setLikedIds(rolledBack)
      localStorage.setItem('captionLikes:global', JSON.stringify(Array.from(rolledBack)))
      setItems((prev) => prev.map((c) => (c.id === id ? { ...c, score: Math.max(0, c.score + (wasLiked ? 1 : -1)) } : c)))
      push({ kind: 'error', message: 'Oy işlemi tamamlanamadı. Tekrar dener misin?' })
    }
  }

  async function removeMyCaption(id: string, confirmed = false) {
    if (!ownedIds.has(id)) return
    if (!confirmed) {
      setPendingDeleteId(id)
      return
    }

    const prev = items
    setPendingDeleteId(null)
    setItems((p) => p.filter((c) => c.id !== id))

    const nextOwned = new Set(ownedIds)
    nextOwned.delete(id)
    setOwnedIds(nextOwned)
    localStorage.setItem('captionOwned:global', JSON.stringify(Array.from(nextOwned)))
    const nextLocal = (JSON.parse(localStorage.getItem('captionsLocal:global') || '[]') as Caption[]).filter((c) => c.id !== id)
    localStorage.setItem('captionsLocal:global', JSON.stringify(nextLocal))

    if (!hasSupabase() || !supabase) {
      push({ kind: 'success', message: 'Caption silindi.' })
      return
    }

    try {
      const { error } = await supabase.from('captions').delete().eq('id', id).eq('fingerprint', getFingerprint())
      if (error) throw error
      push({ kind: 'success', message: 'Caption silindi.' })
    } catch (e) {
      console.warn(e)
      setItems(prev)
      const rollback = new Set(nextOwned)
      rollback.add(id)
      setOwnedIds(rollback)
      localStorage.setItem('captionOwned:global', JSON.stringify(Array.from(rollback)))
      push({ kind: 'error', message: 'Caption silinemedi. Lütfen tekrar dene.' })
    }
  }

  return (
    <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6 2xl:max-w-6xl">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="font-mono text-lg">Tüm Caption’lar</h1>
          <div className="mt-1 text-xs text-ink-600">MVP: sayfalama (20’şer). DB gelince gerçek liste olacak.</div>
        </div>
        <Link className="btn" to="/">← Ana sayfa</Link>
      </div>

      <div className="mt-6 card p-4">
        {!canVote && <div className="mb-3 text-xs text-ink-600">Oy vermek için giriş yapman gerekiyor.</div>}
        <div className="flex items-center justify-between gap-3">
          <span className="chip">toplam: {sorted.length}</span>
          <div className="flex items-center gap-2">
            <button className="btn" type="button" disabled={page <= 1 || loading} onClick={() => setPage((p) => Math.max(1, p - 1))}>Önceki</button>
            <span className="chip">{safePage}/{totalPages}</span>
            <button className="btn" type="button" disabled={page >= totalPages || loading} onClick={() => setPage((p) => Math.min(totalPages, p + 1))}>Sonraki</button>
          </div>
        </div>

        {pendingDeleteId && (
          <div className="mt-3 rounded border border-ink-700 bg-paper-100 p-3 text-xs text-ink-700">
            <div className="font-mono text-sm">Caption silinsin mi?</div>
            <div className="mt-1">Bu işlem geri alınamaz. Caption kalıcı olarak silinecek.</div>
            <div className="mt-2 flex gap-2">
              <button className="btn" type="button" onClick={() => setPendingDeleteId(null)}>Vazgeç</button>
              <button className="btn btn-primary" type="button" onClick={() => void removeMyCaption(pendingDeleteId, true)}>Sil</button>
            </div>
          </div>
        )}

        {loading && <div className="mt-4 rounded border border-ink-700 bg-paper-100 p-3 text-sm text-ink-600">Feed yükleniyor…</div>}
        {loadError && <div className="mt-4 rounded border border-red-800/70 bg-red-50 p-3 text-sm text-ink-800">{loadError}</div>}

        {!loading && !loadError && view.length === 0 && <div className="mt-4 rounded border border-ink-700 bg-paper-100 p-3 text-sm text-ink-600">Henüz caption yok. İlk caption’ı sen bırak 👀</div>}

        {!loading && !loadError && view.length > 0 && (
          <ul className="mt-4 space-y-2">
            {view.map((c) => (
              <li key={c.id} className="flex items-start justify-between gap-3 rounded border border-ink-700 bg-paper-50 p-3">
                <div className="min-w-0">
                  <div className="break-words font-mono text-sm">{c.text}</div>
                  <div className="mt-1 text-xs text-ink-600">{timeAgo(c.createdAt)} · @{c.author}</div>
                </div>
                <div className="flex shrink-0 flex-col items-center gap-1">
                  {canVote && (
                    <button className={'btn px-2.5 py-1.5 ' + (likedIds.has(c.id) ? 'btn-primary' : '')} type="button" onClick={() => vote(c.id)} title="Beğen" aria-label="Beğen">
                      {likedIds.has(c.id) ? '♥' : '♡'}
                    </button>
                  )}
                  <div className="chip">{c.score}</div>
                  {ownedIds.has(c.id) && <button className="chip" type="button" onClick={() => removeMyCaption(c.id)}>sil</button>}
                  <button
                    className="chip mt-1"
                    type="button"
                    title="Bildir (log)"
                    onClick={async () => {
                      try {
                        if (!hasSupabase()) return
                        await reportCaption(c.id, getFingerprint())
                        push({ kind: 'success', message: 'İçerik bildirimi alındı.' })
                      } catch (e) {
                        console.warn(e)
                        push({ kind: 'error', message: 'Bu içeriği daha önce bildirdin.' })
                      }
                    }}
                  >
                    bildir
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </main>
  )
}
