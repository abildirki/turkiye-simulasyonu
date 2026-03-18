import { useCallback, useMemo, useState, type ReactNode } from 'react'
import { ToastContext, type ToastInput, type ToastContextValue } from './toast-context'

type Toast = {
  id: string
  kind: NonNullable<ToastInput['kind']>
  message: string
  timeoutMs: number
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<Toast[]>([])

  const remove = useCallback((id: string) => {
    setItems((prev) => prev.filter((t) => t.id !== id))
  }, [])

  const push = useCallback(({ kind = 'info', message }: ToastInput) => {
    const id = crypto.randomUUID()
    const timeoutMs = kind === 'error' ? 4200 : 2800
    setItems((prev) => [...prev, { id, kind, message, timeoutMs }])

    window.setTimeout(() => {
      remove(id)
    }, timeoutMs)
  }, [remove])

  const value = useMemo<ToastContextValue>(() => ({ push }), [push])

  return (
    <ToastContext.Provider value={value}>
      {children}

      <div className="pointer-events-none fixed bottom-4 right-4 z-50 flex w-[min(92vw,24rem)] flex-col gap-2">
        {items.map((item) => (
          <div
            key={item.id}
            className={'toast pointer-events-auto ' + (item.kind === 'error' ? 'toast-error' : item.kind === 'success' ? 'toast-success' : '')}
            role="status"
            aria-live="polite"
          >
            <div className="flex min-w-0 items-start gap-2">
              <span aria-hidden="true">{item.kind === 'error' ? '⛔' : item.kind === 'success' ? '✅' : 'ℹ️'}</span>
              <span className="min-w-0 break-words">{item.message}</span>
            </div>
            <button type="button" className="toast-close" onClick={() => remove(item.id)} aria-label="Kapat">
              ×
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}

