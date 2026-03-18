import { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { hasSupabase } from '../lib/supabase'
import { useToast } from '../lib/toast-context'
import { getUiDisplayName, isUiSignedIn, onUiAuthChanged, setUiSignedIn } from '../lib/auth-ui'

type TopBarProps = {
  version: string
}

export function TopBar({ version }: TopBarProps) {
  const { push } = useToast()
  const loc = useLocation()
  const onCaptions = loc.pathname.startsWith('/captions')
  const onLogin = loc.pathname.startsWith('/login')
  const onRegister = loc.pathname.startsWith('/register')
  const [signedIn, setSignedIn] = useState(() => isUiSignedIn())
  const [displayName, setDisplayName] = useState(() => getUiDisplayName())
  const [accountOpen, setAccountOpen] = useState(false)
  const accountRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    setSignedIn(isUiSignedIn())
    setDisplayName(getUiDisplayName())
    return onUiAuthChanged(() => {
      setSignedIn(isUiSignedIn())
      setDisplayName(getUiDisplayName())
    })
  }, [])

  useEffect(() => {
    function onDocClick(e: MouseEvent) {
      if (!accountRef.current) return
      const target = e.target as Node
      if (!accountRef.current.contains(target)) setAccountOpen(false)
    }

    document.addEventListener('click', onDocClick)
    return () => document.removeEventListener('click', onDocClick)
  }, [])

  return (
    <header className="sticky top-0 z-10 border-b border-ink-700 bg-paper-100/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-4xl flex-col gap-3 px-4 py-3 sm:px-6 md:flex-row md:items-center md:justify-between 2xl:max-w-6xl">
        <div className="flex flex-wrap items-baseline gap-3">
          <Link to="/" className="font-mono text-sm tracking-tight">
            Türkiye Simülasyonu
          </Link>
          <span className="chip">{version}</span>
          <span className="chip">db: {hasSupabase() ? 'connected' : 'offline'}</span>
        </div>

        <nav className="flex w-full flex-col gap-2 sm:flex-row sm:items-center sm:justify-between md:w-auto md:justify-end">
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <Link className="btn" to="/archive">
              Arşiv
            </Link>

            <Link className={onCaptions ? 'btn btn-primary' : 'btn'} to="/captions" title="Tüm caption'lar">
              Caption’lar
            </Link>

            <button className="btn btn-primary" type="button" onClick={() => push({ message: 'Paylaşım/PNG export özelliği yakında geliyor.' })}>
              Paylaş
            </button>
          </div>

          <div className="ml-auto inline-flex shrink-0 items-center gap-2 border-l border-ink-700/40 pl-3">
            {signedIn ? (
              <div className="relative" ref={accountRef}>
                <button
                  className="btn min-w-[96px]"
                  type="button"
                  onClick={() => setAccountOpen((v) => !v)}
                  aria-haspopup="menu"
                  aria-expanded={accountOpen}
                >
                  Hesabım ▾
                </button>

                {accountOpen && (
                  <div className="absolute right-0 top-[calc(100%+6px)] z-20 min-w-[180px] rounded border border-ink-700 bg-paper-50 p-2 shadow-card">
                    <div className="mb-2 border-b border-ink-700/30 px-2 pb-2 font-mono text-xs text-ink-700">@{displayName}</div>
                    <button
                      className="btn w-full"
                      type="button"
                      onClick={() => {
                        setUiSignedIn(false)
                        setAccountOpen(false)
                        push({ kind: 'success', message: 'Çıkış yapıldı.' })
                      }}
                    >
                      Çıkış yap
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <>
                <Link className={onLogin ? 'btn min-w-[84px] border-ink-900' : 'btn min-w-[84px]'} to="/login">
                  Giriş
                </Link>

                <Link className={onRegister ? 'btn btn-primary min-w-[84px] ring-2 ring-ink-900/20' : 'btn btn-primary min-w-[84px]'} to="/register">
                  Kayıt
                </Link>
              </>
            )}
          </div>
        </nav>
      </div>
    </header>
  )
}
