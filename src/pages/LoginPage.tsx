import { type FormEvent, useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useToast } from '../lib/toast-context'
import { useSeo } from '../lib/seo'
import { getDefaultUiAccount, isUiSignedIn, loginUiAccount, setUiSignedIn } from '../lib/auth-ui'

export function LoginPage() {
  const { push } = useToast()
  const navigate = useNavigate()

  useSeo({
    title: 'Giriş Yap — Türkiye Simülasyonu',
    description: 'Hesabına giriş yaparak oy ve caption geçmişini senkronize et.',
  })
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const demoAccount = getDefaultUiAccount()

  useEffect(() => {
    if (isUiSignedIn()) navigate('/')
  }, [navigate])

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()

    if (!email.trim()) {
      push({ kind: 'error', message: 'E-posta boş geçilemez.' })
      return
    }

    if (!password.trim()) {
      push({ kind: 'error', message: 'Şifre alanını doldurman lazım.' })
      return
    }

    if (!loginUiAccount(email, password)) {
      push({ kind: 'error', message: 'Hesap bulunamadı. Demo hesabı veya kayıt ol akışını kullan.' })
      return
    }

    setUiSignedIn(true)
    push({ kind: 'success', message: 'Giriş tamam. Oy verme artık açık.' })
    navigate('/')
  }

  return (
    <main className="mx-auto w-full max-w-md px-4 py-10 sm:px-6">
      <section className="card p-5">
        <h1 className="font-mono text-lg">Giriş Yap</h1>
        <p className="mt-1 text-sm text-ink-600">Hesabına giriş yapıp caption ve oy geçmişini senkronize et.</p>
        <div className="mt-3 rounded border border-ink-700 bg-paper-100 p-2 text-xs text-ink-700">
          Demo hesap: <span className="font-mono">{demoAccount.email}</span> / <span className="font-mono">{demoAccount.password}</span> · kullanıcı: <span className="font-mono">@{demoAccount.username}</span>
        </div>

        <form className="mt-5 space-y-4" onSubmit={onSubmit}>
          <label className="block">
            <span className="mb-1 block text-xs font-mono text-ink-600">E-posta</span>
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded border border-ink-700 bg-paper-50 px-3 py-2 font-mono text-sm outline-none focus:ring-2 focus:ring-ink-900"
              placeholder="ali@mail.com"
            />
            <span className="mt-1 block text-[11px] text-ink-600">No spam, just login vibes.</span>
          </label>

          <label className="block">
            <span className="mb-1 block text-xs font-mono text-ink-600">Şifre</span>
            <input
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded border border-ink-700 bg-paper-50 px-3 py-2 font-mono text-sm outline-none focus:ring-2 focus:ring-ink-900"
              placeholder="••••••••"
            />
          </label>

          <button className="btn btn-primary w-full" type="submit">
            Giriş Yap
          </button>
        </form>

        <div className="mt-4 flex items-center justify-between text-xs">
          <Link className="link" to="/register">
            Hesabın yok mu? Kayıt ol
          </Link>
          <button className="link" type="button" onClick={() => push({ message: 'Şifre sıfırlama akışı yakında eklenecek.' })}>
            Şifremi unuttum
          </button>
        </div>
      </section>
    </main>
  )
}
