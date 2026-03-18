import { useEffect, useMemo, useState } from 'react'
import { AbsurdMeter } from '../components/AbsurdMeter'
import { CaptionContest } from '../components/CaptionContest'
import { PatchNotesCard } from '../components/PatchNotesCard'
import { todayVersion } from '../lib/dayKey'
import { ensureTodayDay } from '../lib/db'
import { fetchAbsurdAvg } from '../lib/absurd'
import { hasSupabase } from '../lib/supabase'
import { useSeo } from '../lib/seo'

const VERSION = todayVersion()

function buildFromPercent(p: number): 'stable' | 'unstable' | 'incident' | 'outage' {
  if (p <= 40) return 'stable'
  if (p <= 60) return 'unstable'
  if (p <= 80) return 'incident'
  return 'outage'
}

export function HomePage() {
  const [absurdAvg, setAbsurdAvg] = useState<number | null>(null)

  useSeo({
    title: 'Türkiye Simülasyonu — Günlük chaos patch notes',
    description: 'Türkiye Simülasyonu: günlük patch notes, chaos oylaması ve caption yarışması tek yerde.',
  })

  useEffect(() => {
    if (!hasSupabase()) return
    ;(async () => {
      const day = await ensureTodayDay(VERSION)
      if (!day) return
      const avg = await fetchAbsurdAvg(day)
      setAbsurdAvg(avg ?? 0)
    })().catch((e) => console.warn('HomePage absurd avg fetch failed', e))
  }, [])

  const avgForUI = absurdAvg ?? 72
  const buildStatus = useMemo(() => buildFromPercent(avgForUI), [avgForUI])

  return (
    <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6 2xl:max-w-6xl">
      <div className="grid gap-6">
        <PatchNotesCard
          version={VERSION}
          buildStatus={buildStatus}
          lines={[
            { key: 'Economy', value: '+2 chaos' },
            { key: 'Transportation', value: 'nerf' },
            { key: 'Social media', value: 'buff' },
            { key: 'Weather', value: 'unpredictable' },
            { key: 'Drama', value: 'legendary drop' },
          ]}
        />

        <div className="grid gap-6 md:grid-cols-2">
          <AbsurdMeter version={VERSION} initialAvg={avgForUI} />
          <CaptionContest version={VERSION} />
        </div>
      </div>
    </main>
  )
}
