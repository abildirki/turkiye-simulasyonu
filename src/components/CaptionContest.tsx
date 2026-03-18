import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { todayKey } from '../lib/dayKey'
import { ensureTodayDay } from '../lib/db'
import { getFingerprint } from '../lib/fingerprint'
import { hasSupabase, supabase } from '../lib/supabase'
import { createCaption, deleteCaption, fetchCaptionsForDay, unvoteCaption, voteCaption } from '../lib/captions'
import { useToast } from '../lib/toast-context'
import { getUiDisplayName, isUiSignedIn } from '../lib/auth-ui'

type Caption = {
  id: string
  text: string
  score: number
  createdAt: number
  author: string
}

function timeAgo(ts: number) {
  const mins = Math.max(1, Math.round((Date.now() - ts) / 60000))
  if (mins < 60) return `${mins} dk önce`
  const h = Math.round(mins / 60)
  return `${h} sa önce`
}

type CaptionContestProps = {
  version: string
}

export function CaptionContest({ version }: CaptionContestProps) {
  const { push } = useToast()
  const dayKey = todayKey()
  const storageKey = `captionSubmitted:${dayKey}`
  const likeStorageKey = `captionLikes:${dayKey}`
  const ownedStorageKey = `captionOwned:${dayKey}`
  const ownedGlobalKey = 'captionOwned:global'
  const localCaptionsDayKey = `captionsLocal:${dayKey}`
  const localCaptionsGlobalKey = 'captionsLocal:global'

  const [prompt, setPrompt] = useState('“_____ gündeme düştü.”')
  const [input, setInput] = useState('')
  const [submitted, setSubmitted] = useState(() => localStorage.getItem(storageKey) === '1')
  const [checking, setChecking] = useState(false)
  const [ownedIds, setOwnedIds] = useState<Set<string>>(() => {
    try {
      const raw = localStorage.getItem(ownedStorageKey)
      return new Set<string>(raw ? (JSON.parse(raw) as string[]) : [])
    } catch {
      return new Set<string>()
    }
  })
  const [likedIds, setLikedIds] = useState<Set<string>>(() => {
    try {
      const raw = localStorage.getItem(likeStorageKey)
      return new Set<string>(raw ? (JSON.parse(raw) as string[]) : [])
    } catch {
      return new Set<string>()
    }
  })
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null)

  const disabled = checking || submitted
  const canVote = isUiSignedIn()
  const [items, setItems] = useState<Caption[]>([
    { id: '1', text: 'Economy: unstable build (again).', score: 243, createdAt: Date.now() - 22 * 60000, author: 'patchmaster' },
    { id: '2', text: 'Bug fix değil, feature release.', score: 131, createdAt: Date.now() - 54 * 60000, author: 'nightshift' },
    { id: '3', text: 'Hotfix geldi ama patch note yok.', score: 88, createdAt: Date.now() - 2 * 3600 * 1000, author: 'deployci' },
  ])

  useEffect(() => {
    if (!hasSupabase()) return

    ;(async () => {
      setChecking(true)
      const day = await ensureTodayDay(version)
      if (!day) return

      setPrompt(day.seed_prompt)

      // DB-based "1 caption per day per device" lock via RPC (no public SELECT on captions)
      const fp = getFingerprint()
      if (supabase) {
        const { data: hasOne, error } = await supabase.rpc('has_caption_for_day', {
          p_day_id: day.id,
          p_fingerprint: fp,
        })

        if (error) {
          console.warn('CaptionContest lock check failed', error)
        } else {
          const locked = Boolean(hasOne)
          setSubmitted(locked)
          if (locked) localStorage.setItem(storageKey, '1')
          else localStorage.removeItem(storageKey)
        }
      }

      const list = await fetchCaptionsForDay(day)
      const fromDb = list.map((c) => ({ ...c, author: 'anon' }))
      const fromLocal = (() => {
        try {
          const raw = localStorage.getItem(localCaptionsDayKey)
          return (raw ? (JSON.parse(raw) as Caption[]) : [])
        } catch {
          return [] as Caption[]
        }
      })()
      setItems([...fromLocal, ...fromDb])
    })()
      .catch((e) => console.warn('CaptionContest fetch failed', e))
      .finally(() => setChecking(false))
  }, [dayKey, version, storageKey, localCaptionsDayKey])

  useEffect(() => {
    try {
      const raw = localStorage.getItem(likeStorageKey)
      setLikedIds(new Set<string>(raw ? (JSON.parse(raw) as string[]) : []))
    } catch {
      setLikedIds(new Set<string>())
    }

    try {
      const rawOwned = localStorage.getItem(ownedStorageKey)
      setOwnedIds(new Set<string>(rawOwned ? (JSON.parse(rawOwned) as string[]) : []))
    } catch {
      setOwnedIds(new Set<string>())
    }
  }, [likeStorageKey, ownedStorageKey])

  const sorted = useMemo(() => [...items].sort((a, b) => b.score - a.score), [items])

  async function submit() {
    if (submitted) return
    const t = input.trim()
    if (!t) return

    if (!hasSupabase()) {
      const id = crypto.randomUUID()
      const created = { id, text: t, score: 0, createdAt: Date.now(), author: getUiDisplayName() }
      setItems((prev) => [created, ...prev])
      setInput('')
      localStorage.setItem(storageKey, '1')
      setSubmitted(true)
      const nextOwned = new Set(ownedIds)
      nextOwned.add(id)
      setOwnedIds(nextOwned)
      localStorage.setItem(ownedStorageKey, JSON.stringify(Array.from(nextOwned)))
      localStorage.setItem(ownedGlobalKey, JSON.stringify(Array.from(new Set([...(JSON.parse(localStorage.getItem(ownedGlobalKey) || '[]') as string[]), id]))))
      localStorage.setItem(localCaptionsDayKey, JSON.stringify([created, ...(JSON.parse(localStorage.getItem(localCaptionsDayKey) || '[]') as Caption[])]))
      localStorage.setItem(localCaptionsGlobalKey, JSON.stringify([created, ...(JSON.parse(localStorage.getItem(localCaptionsGlobalKey) || '[]') as Caption[])]))
      push({ kind: 'success', message: 'Caption gönderildi.' })
      return
    }

    try {
      const day = await ensureTodayDay(version)
      if (!day) throw new Error('day not available')
      const createdId = await createCaption(day, getFingerprint(), t)

      const created = { id: createdId, text: t, score: 0, createdAt: Date.now(), author: getUiDisplayName() }
      setItems((prev) => [created, ...prev])
      setInput('')

      localStorage.setItem(storageKey, '1')
      setSubmitted(true)

      const nextOwned = new Set(ownedIds)
      nextOwned.add(createdId)
      setOwnedIds(nextOwned)
      localStorage.setItem(ownedStorageKey, JSON.stringify(Array.from(nextOwned)))
      localStorage.setItem(ownedGlobalKey, JSON.stringify(Array.from(new Set([...(JSON.parse(localStorage.getItem(ownedGlobalKey) || '[]') as string[]), createdId]))))
      localStorage.setItem(localCaptionsDayKey, JSON.stringify([created, ...(JSON.parse(localStorage.getItem(localCaptionsDayKey) || '[]') as Caption[])]))
      localStorage.setItem(localCaptionsGlobalKey, JSON.stringify([created, ...(JSON.parse(localStorage.getItem(localCaptionsGlobalKey) || '[]') as Caption[])]))

      push({ kind: 'success', message: 'Caption gönderildi. Onaylanınca listede görünecek.' })
    } catch (e) {
      console.warn(e)
      push({ kind: 'error', message: 'Caption kaydedilemedi. Lütfen tekrar dene.' })
    }
  }

  async function removeMyCaption(id: string, confirmed = false) {
    if (!ownedIds.has(id)) return
    if (!confirmed) {
      setPendingDeleteId(id)
      return
    }

    const prevItems = items
    setPendingDeleteId(null)
    setItems((prev) => prev.filter((c) => c.id !== id))

    const nextOwned = new Set(ownedIds)
    nextOwned.delete(id)
    setOwnedIds(nextOwned)
    localStorage.setItem(ownedStorageKey, JSON.stringify(Array.from(nextOwned)))

    const globalOwned = new Set<string>(JSON.parse(localStorage.getItem(ownedGlobalKey) || '[]') as string[])
    globalOwned.delete(id)
    localStorage.setItem(ownedGlobalKey, JSON.stringify(Array.from(globalOwned)))

    const nextDayLocal = (JSON.parse(localStorage.getItem(localCaptionsDayKey) || '[]') as Caption[]).filter((c) => c.id !== id)
    localStorage.setItem(localCaptionsDayKey, JSON.stringify(nextDayLocal))
    const nextGlobalLocal = (JSON.parse(localStorage.getItem(localCaptionsGlobalKey) || '[]') as Caption[]).filter((c) => c.id !== id)
    localStorage.setItem(localCaptionsGlobalKey, JSON.stringify(nextGlobalLocal))

    setSubmitted(false)
    localStorage.removeItem(storageKey)

    if (!hasSupabase()) {
      push({ kind: 'success', message: 'Caption silindi.' })
      return
    }

    try {
      await deleteCaption(id, getFingerprint())
      push({ kind: 'success', message: 'Caption silindi.' })
    } catch (e) {
      console.warn(e)
      setItems(prevItems)
      const rollbackOwned = new Set(nextOwned)
      rollbackOwned.add(id)
      setOwnedIds(rollbackOwned)
      localStorage.setItem(ownedStorageKey, JSON.stringify(Array.from(rollbackOwned)))
      setSubmitted(true)
      localStorage.setItem(storageKey, '1')
      push({ kind: 'error', message: 'Caption silinemedi. Lütfen tekrar dene.' })
    }
  }

  async function vote(id: string) {
    const wasLiked = likedIds.has(id)
    const nextLiked = new Set(likedIds)
    if (wasLiked) nextLiked.delete(id)
    else nextLiked.add(id)

    setLikedIds(nextLiked)
    localStorage.setItem(likeStorageKey, JSON.stringify(Array.from(nextLiked)))

    // optimistic toggle
    setItems((prev) => prev.map((c) => (c.id === id ? { ...c, score: Math.max(0, c.score + (wasLiked ? -1 : 1)) } : c)))

    if (!hasSupabase()) return

    try {
      const fp = getFingerprint()
      if (wasLiked) await unvoteCaption(id, fp)
      else await voteCaption(id, fp, 1)
    } catch (e) {
      console.warn(e)
      // rollback toggle
      const rolledBack = new Set(nextLiked)
      if (wasLiked) rolledBack.add(id)
      else rolledBack.delete(id)
      setLikedIds(rolledBack)
      localStorage.setItem(likeStorageKey, JSON.stringify(Array.from(rolledBack)))
      setItems((prev) => prev.map((c) => (c.id === id ? { ...c, score: Math.max(0, c.score + (wasLiked ? 1 : -1)) } : c)))
      push({ kind: 'error', message: 'Oy işlemi tamamlanamadı. Tekrar dener misin?' })
    }
  }

  return (
    <section className="card p-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-mono text-base">Bugünün Caption Yarışması</h2>
        <Link className="btn" to="/captions" title="Tüm caption'lar">
          Tümü →
        </Link>
      </div>

      <div className="mt-3 rounded border border-ink-700 bg-paper-100 p-3">
        <div className="font-mono text-sm">Bugün:</div>
        <div className="mt-1 text-sm text-ink-700">{prompt} (MVP: tek prompt)</div>
      </div>

      <div className="mt-4">
        <div className="mb-1 flex items-center justify-end">
          <button
            className="link text-[11px]"
            type="button"
            onClick={() => {
              localStorage.removeItem(storageKey)
              localStorage.removeItem(ownedStorageKey)
              setSubmitted(false)
              setOwnedIds(new Set())
              push({ kind: 'success', message: 'Caption test kilidi sıfırlandı.' })
            }}
          >
            caption test reset
          </button>
        </div>
        <label className="block text-xs font-mono text-ink-600">Buna bir caption yaz</label>
        <div className="mt-2 flex gap-2">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={disabled}
            className="w-full rounded border border-ink-700 bg-paper-50 px-3 py-2 font-mono text-sm outline-none focus:ring-2 focus:ring-ink-900 disabled:opacity-60"
            placeholder={checking ? 'Kontrol ediliyor…' : submitted ? 'Bugünlük hakkını kullandın.' : 'Türkiye yine speedrun attı…'}
          />
          <button className="btn btn-primary" type="button" onClick={submit} disabled={disabled}>
            {checking ? '…' : 'Gönder'}
          </button>
        </div>
      </div>

      <div className="mt-5">
        {!canVote && <div className="mb-2 text-xs text-ink-600">Oy vermek için giriş yapman gerekiyor.</div>}
        <div className="flex items-center justify-between">
          <div className="text-xs font-mono text-ink-600">Top 5</div>
          <div className="text-xs text-ink-600">(sayfa kirlenmesin diye sadece ilk 5)</div>
        </div>
        <ul className="mt-2 space-y-2">
          {sorted.slice(0, 5).map((c) => (
            <li key={c.id} className="flex items-start justify-between gap-3 rounded border border-ink-700 bg-paper-50 p-3">
              <div className="min-w-0">
                <div className="break-words font-mono text-sm">{c.text}</div>
                <div className="mt-1 text-xs text-ink-600">{timeAgo(c.createdAt)} · @{c.author}</div>
              </div>
              <div className="flex shrink-0 flex-col items-center gap-1">
                {canVote && (
                  <button
                    className={'btn px-2.5 py-1.5 ' + (likedIds.has(c.id) ? 'btn-primary' : '')}
                    type="button"
                    onClick={() => vote(c.id)}
                    title="Beğen"
                    aria-label="Beğen"
                  >
                    {likedIds.has(c.id) ? '♥' : '♡'}
                  </button>
                )}
                <div className="chip">{c.score}</div>
                {ownedIds.has(c.id) && (
                  <button className="chip" type="button" onClick={() => removeMyCaption(c.id)}>
                    sil
                  </button>
                )}
                {/* report intentionally hidden on Top 5 to keep UI clean */}
              </div>
            </li>
          ))}
        </ul>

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

        {sorted.length === 0 && <div className="mt-2 rounded border border-ink-700 bg-paper-100 p-3 text-sm text-ink-600">Henüz caption yok. İlkini sen yaz 👀</div>}
      </div>

      <div className="mt-5 border-t border-ink-700 pt-4">
        <div className="text-xs font-mono text-ink-600">Dünün kazananı</div>
        <div className="mt-2 rounded border border-ink-700 bg-paper-100 p-3 font-mono text-sm">“Trust: deprecated.”</div>
      </div>
    </section>
  )
}
