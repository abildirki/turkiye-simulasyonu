export type PatchLine = {
  key: string
  value: string
}

type PatchNotesCardProps = {
  version: string
  lines: PatchLine[]
  buildStatus?: 'stable' | 'unstable' | 'incident' | 'outage'
}

import { useToast } from '../lib/toast-context'

export function PatchNotesCard({ version, lines, buildStatus = 'unstable' }: PatchNotesCardProps) {
  const { push } = useToast()
  const text = `${version} — Türkiye Simülasyonu\n` + lines.map((l) => `• ${l.key}: ${l.value}`).join('\n')

  async function copy() {
    try {
      await navigator.clipboard.writeText(text)
      push({ kind: 'success', message: 'Patch notu panoya kopyalandı.' })
    } catch {
      push({ kind: 'error', message: 'Kopyalama başarısız. Tarayıcı izinlerini kontrol et.' })
    }
  }

  return (
    <section className="card p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-mono text-base">{version} — Türkiye Simülasyonu</h1>
        <div className="flex flex-wrap gap-2">
          <button className="btn" type="button" onClick={copy}>
            Kopyala
          </button>
          <button className="btn" type="button" onClick={() => push({ message: 'Görsel indirme özelliği yakında geliyor.' })}>
            Görsel indir
          </button>
          <button className="btn btn-primary" type="button" onClick={() => push({ message: 'X paylaşım özelliği yakında geliyor.' })}>
            X’te paylaş
          </button>
        </div>
      </div>

      <div className="mt-2 flex flex-wrap gap-2 text-xs">
        <span className="chip">build: {buildStatus}</span>
        <span className="chip">region: TR</span>
        <span className="chip">hotfixes: 3</span>
      </div>

      <ul className="mt-4 space-y-2 font-mono text-sm">
        {lines.map((l) => (
          <li key={l.key} className="flex gap-2">
            <span className="text-ink-600">•</span>
            <span className="min-w-28 text-ink-900">{l.key}:</span>
            <span className="text-ink-700">{l.value}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}
