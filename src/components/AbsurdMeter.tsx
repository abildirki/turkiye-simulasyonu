import { useEffect, useMemo, useState } from 'react'
import { ensureTodayDay } from '../lib/db'
import { todayKey } from '../lib/dayKey'
import { getFingerprint } from '../lib/fingerprint'
import { fetchAbsurdAvg, submitAbsurdVote } from '../lib/absurd'
import { hasSupabase } from '../lib/supabase'
import { useToast } from '../lib/toast-context'
import { isUiSignedIn } from '../lib/auth-ui'

type AbsurdMeterProps = {
  version: string
  initialAvg?: number
}

function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, n))
}

function levelFromPercent(p: number) {
  // 0-100 -> 1-5
  const clamped = clamp(p, 0, 100)
  return clamp(Math.round(clamped / 20), 1, 5)
}

function percentFromLevel(level: number) {
  return clamp(level, 1, 5) * 20
}

function asciiBar(percent: number, width = 10) {
  // Use line characters instead of dotted blocks (cleaner look)
  const p = clamp(percent, 0, 100)
  const filled = Math.round((p / 100) * width)
  return '█'.repeat(filled) + '─'.repeat(Math.max(0, width - filled))
}

const LEVELS: Array<{ level: 1 | 2 | 3 | 4 | 5; label: string }> = [
  { level: 1, label: 'Sakin' },
  { level: 2, label: 'Garip' },
  { level: 3, label: 'Unstable' },
  { level: 4, label: 'Hotfix yağmuru' },
  { level: 5, label: 'Legendary' },
]

export function AbsurdMeter({ version, initialAvg = 72 }: AbsurdMeterProps) {
  const { push } = useToast()
  const dayKey = todayKey()
  const chaosVoteKey = `chaosVote:${dayKey}`
  const predictionKey = `predictionVote:${dayKey}`
  const [myLevel, setMyLevel] = useState<number | null>(() => {
    const raw = localStorage.getItem(chaosVoteKey)
    const value = raw ? Number(raw) : NaN
    return Number.isFinite(value) ? value : null
  })
  const [prediction, setPrediction] = useState<'yes' | 'no' | null>(() => {
    const raw = localStorage.getItem(predictionKey)
    return raw === 'yes' || raw === 'no' ? raw : null
  })
  const [pendingChaosLevel, setPendingChaosLevel] = useState<number | null>(null)
  const [pendingPrediction, setPendingPrediction] = useState<'yes' | 'no' | null>(null)
  const [serverAvg, setServerAvg] = useState<number | null>(null)
  const canInteract = isUiSignedIn()

  const avgPercent = useMemo(() => {
    return serverAvg ?? initialAvg
  }, [initialAvg, serverAvg])

  const avgLevel = useMemo(() => levelFromPercent(avgPercent), [avgPercent])

  const myPercent = useMemo(() => {
    return myLevel == null ? null : percentFromLevel(myLevel)
  }, [myLevel])

  useEffect(() => {
    if (!hasSupabase()) return
    ;(async () => {
      const day = await ensureTodayDay(version)
      if (!day) return
      const a = await fetchAbsurdAvg(day)
      setServerAvg(a)
    })().catch((e) => {
      console.warn('AbsurdMeter fetch failed', e)
    })
  }, [version])

  useEffect(() => {
    const rawChaos = localStorage.getItem(chaosVoteKey)
    const parsedChaos = rawChaos ? Number(rawChaos) : NaN
    setMyLevel(Number.isFinite(parsedChaos) ? parsedChaos : null)

    const rawPrediction = localStorage.getItem(predictionKey)
    setPrediction(rawPrediction === 'yes' || rawPrediction === 'no' ? rawPrediction : null)
  }, [chaosVoteKey, predictionKey])

  async function vote(level: number) {
    if (!canInteract) {
      push({ kind: 'error', message: 'Chaos oyu için önce giriş yapman gerekiyor.' })
      return
    }

    if (myLevel != null) {
      push({ kind: 'error', message: 'Chaos oyun zaten kayıtlı. Bugün değiştiremezsin.' })
      return
    }

    setPendingChaosLevel(level)
    setPendingPrediction(null)
  }

  async function confirmChaosVote() {
    if (pendingChaosLevel == null) return

    if (!hasSupabase()) {
      setMyLevel(pendingChaosLevel)
      localStorage.setItem(chaosVoteKey, String(pendingChaosLevel))
      setPendingChaosLevel(null)
      push({ kind: 'success', message: 'Chaos oyun kaydedildi.' })
      return
    }

    try {
      const day = await ensureTodayDay(version)
      if (!day) return
      await submitAbsurdVote(day, getFingerprint(), percentFromLevel(pendingChaosLevel))
      localStorage.setItem(chaosVoteKey, String(pendingChaosLevel))
      setMyLevel(pendingChaosLevel)
      setPendingChaosLevel(null)
      const a = await fetchAbsurdAvg(day)
      setServerAvg(a)
      push({ kind: 'success', message: 'Chaos oyun kaydedildi.' })
    } catch (e: unknown) {
      console.warn(e)
      push({ kind: 'error', message: 'Bugün için oyun zaten kayıtlı. Yarın tekrar oy verebilirsin.' })
    }
  }

  function votePrediction(choice: 'yes' | 'no') {
    if (!canInteract) {
      push({ kind: 'error', message: 'Tahmin için önce giriş yapman gerekiyor.' })
      return
    }

    if (prediction) {
      push({ kind: 'error', message: 'Tahminin zaten kayıtlı. Bugün değiştirilemez.' })
      return
    }

    setPendingPrediction(choice)
    setPendingChaosLevel(null)
  }

  function confirmPredictionVote() {
    if (!pendingPrediction) return
    setPrediction(pendingPrediction)
    localStorage.setItem(predictionKey, pendingPrediction)
    setPendingPrediction(null)
    push({ kind: 'success', message: 'Tahminin kaydedildi.' })
  }

  return (
    <section className="card p-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-mono text-base">Bugünün Chaos Level</h2>
        <div className="flex flex-wrap items-center justify-end gap-2">
          <span className="chip">Ortalama: L{avgLevel} · {avgPercent}%</span>
          <span className="chip">Sen: {myLevel == null ? '—' : `L${myLevel} · ${myPercent}%`}</span>
        </div>
      </div>

      <div className="mt-4">
        <div className="flex items-baseline justify-between gap-3">
          <div className="font-mono text-sm text-ink-900">{asciiBar(avgPercent, 14)} {avgPercent}/100</div>
          <div className="text-xs text-ink-600">build: {avgPercent <= 40 ? 'stable' : avgPercent <= 60 ? 'unstable' : avgPercent <= 80 ? 'incident' : 'outage'}</div>
        </div>
      </div>

      <div className="mt-4">
        <div className="text-xs font-mono text-ink-600">Sen kaç veriyorsun?</div>
        {!canInteract && <div className="mt-1 text-xs text-ink-600">Oy ve tahmin için giriş gerekli.</div>}
        <div className="mt-2 flex flex-wrap gap-2">
          {LEVELS.map(({ level, label }) => (
            <button
              key={level}
              type="button"
              className={'btn ' + (myLevel === level ? 'btn-primary' : '')}
              onClick={() => vote(level)}
              aria-label={`L${level} ${label}`}
              title={label}
              disabled={!canInteract || myLevel != null}
            >
              <span className="font-mono">L{level}</span>
              <span className="ml-2 hidden sm:inline">{label}</span>
            </button>
          ))}
        </div>

        {pendingChaosLevel != null && (
          <div className="mt-3 rounded border border-ink-700 bg-paper-100 p-3 text-xs text-ink-700">
            <div>Bugün Chaos için yalnızca 1 kez oy verebilirsin. <strong>Onayla</strong> dersen kilitlenir.</div>
            <div className="mt-2 flex gap-2">
              <button className="btn btn-primary" type="button" onClick={confirmChaosVote}>Onayla</button>
              <button className="btn" type="button" onClick={() => setPendingChaosLevel(null)}>Vazgeç</button>
            </div>
          </div>
        )}
      </div>

      <div className="mt-5 border-t border-ink-700 pt-4">
        <div className="mb-2 flex items-center justify-end">
          <button
            className="link text-[11px]"
            type="button"
            onClick={() => {
              localStorage.removeItem(chaosVoteKey)
              localStorage.removeItem(predictionKey)
              setMyLevel(null)
              setPrediction(null)
              setPendingChaosLevel(null)
              setPendingPrediction(null)
              push({ kind: 'success', message: 'Bugünkü test kilitleri sıfırlandı.' })
            }}
          >
            test reset
          </button>
        </div>
        <div className="flex items-center justify-between gap-3">
          <div className="font-mono text-sm">Yarın bu konu büyür mü?</div>
          <div className="flex gap-2">
            <button
              className={'btn ' + (prediction === 'yes' ? 'btn-primary' : '')}
              type="button"
              disabled={!canInteract || prediction != null}
              onClick={() => votePrediction('yes')}
            >
              Evet
            </button>
            <button
              className={'btn ' + (prediction === 'no' ? 'btn-primary' : '')}
              type="button"
              disabled={!canInteract || prediction != null}
              onClick={() => votePrediction('no')}
            >
              Hayır
            </button>
          </div>
        </div>

        {pendingPrediction && (
          <div className="mt-3 rounded border border-ink-700 bg-paper-100 p-3 text-xs text-ink-700">
            <div>Bu konu için bugün yalnızca 1 tahmin yapabilirsin. <strong>Onayla</strong> dersen kilitlenir.</div>
            <div className="mt-2 flex gap-2">
              <button className="btn btn-primary" type="button" onClick={confirmPredictionVote}>Onayla</button>
              <button className="btn" type="button" onClick={() => setPendingPrediction(null)}>Vazgeç</button>
            </div>
          </div>
        )}

        <div className="mt-2 text-xs text-ink-600">Dün: %63 “Evet” (Phase 2: skor/leaderboard)</div>
      </div>
    </section>
  )
}
