import { useRef } from 'react'
import { useToast } from '../lib/toast-context'

export function Footer() {
  const { push } = useToast()
  const tapCountRef = useRef(0)
  const resetTimerRef = useRef<number | null>(null)

  function onSecretTap() {
    tapCountRef.current += 1

    if (resetTimerRef.current) {
      window.clearTimeout(resetTimerRef.current)
    }

    resetTimerRef.current = window.setTimeout(() => {
      tapCountRef.current = 0
      resetTimerRef.current = null
    }, 1200)

    if (tapCountRef.current >= 5) {
      tapCountRef.current = 0
      if (resetTimerRef.current) {
        window.clearTimeout(resetTimerRef.current)
        resetTimerRef.current = null
      }
      push({ kind: 'success', message: '🦀 Crabs modu açıldı.' })
    }
  }

  return (
    <footer className="pb-10 pt-6 text-xs text-ink-600">
      <div className="mx-auto max-w-4xl px-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-ink-700 pt-4">
          <button
            type="button"
            className="cursor-text text-left text-inherit"
            title="copyright"
            aria-label="copyright"
            onClick={onSecretTap}
          >
            © {new Date().getFullYear()} — Tüm hakları saklıdır. Bu bir simülasyondur.
          </button>
          <a className="link" href="#" onClick={(e) => e.preventDefault()}>
            İletişim (MVP)
          </a>
        </div>
      </div>
    </footer>
  )
}
