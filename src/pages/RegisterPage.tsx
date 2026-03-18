import { type FormEvent, useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useToast } from '../lib/toast-context'
import { useSeo } from '../lib/seo'
import { isUiSignedIn, registerUiAccount, setUiSignedIn } from '../lib/auth-ui'

export function RegisterPage() {
  const { push } = useToast()
  const navigate = useNavigate()

  useSeo({
    title: 'Kayıt Ol — Türkiye Simülasyonu',
    description: 'Yeni hesap oluştur, caption ve oy geçmişini senkronize et.',
  })
  const [email, setEmail] = useState('')
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [passwordAgain, setPasswordAgain] = useState('')

  useEffect(() => {
    if (isUiSignedIn()) navigate('/')
  }, [navigate])

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()

    if (!username.trim()) {
      push({ kind: 'error', message: 'Bir kullanıcı adı seçelim.' })
      return
    }

    if (password.length < 8) {
      push({ kind: 'error', message: 'Şifre en az 8 karakter olmalı.' })
      return
    }

    if (password !== passwordAgain) {
      push({ kind: 'error', message: 'Şifreler aynı değil. Bir daha check edelim.' })
      return
    }

    const result = registerUiAccount(email, password, username)
    if (!result.ok && result.reason === 'exists') {
      push({ kind: 'error', message: 'Bu e-posta zaten kayıtlı. Giriş yapmayı dene.' })
      return
    }

    setUiSignedIn(true)
    push({ kind: 'success', message: 'Kayıt tamam. Hemen oy verebilirsin.' })
    navigate('/')
  }

  return (
    <main className="mx-auto w-full max-w-md px-4 py-10 sm:px-6">
      <section className="card p-5">
        <h1 className="font-mono text-lg">Kayıt Ol</h1>
        <p className="mt-1 text-sm text-ink-600">Yeni hesap oluştur. Sonraki adımda e-posta doğrulaması aktif olacak.</p>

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
            <span className="mt-1 block text-[11px] text-ink-600">Fast signup, zero drama.</span>
          </label>

          <label className="block">
            <span className="mb-1 block text-xs font-mono text-ink-600">Kullanıcı adı</span>
            <input
              type="text"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full rounded border border-ink-700 bg-paper-50 px-3 py-2 font-mono text-sm outline-none focus:ring-2 focus:ring-ink-900"
              placeholder="kanka_ali"
            />
          </label>

          <label className="block">
            <span className="mb-1 block text-xs font-mono text-ink-600">Şifre</span>
            <input
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded border border-ink-700 bg-paper-50 px-3 py-2 font-mono text-sm outline-none focus:ring-2 focus:ring-ink-900"
              placeholder="En az 8 karakter"
            />
          </label>

          <label className="block">
            <span className="mb-1 block text-xs font-mono text-ink-600">Şifre (Tekrar)</span>
            <input
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              value={passwordAgain}
              onChange={(e) => setPasswordAgain(e.target.value)}
              className="w-full rounded border border-ink-700 bg-paper-50 px-3 py-2 font-mono text-sm outline-none focus:ring-2 focus:ring-ink-900"
              placeholder="Şifreni tekrar yaz"
            />
          </label>

          <button className="btn btn-primary w-full" type="submit">
            Kayıt Ol
          </button>
        </form>

        <div className="mt-4 text-xs">
          <Link className="link" to="/login">
            Zaten hesabın var mı? Giriş yap
          </Link>
        </div>
      </section>
    </main>
  )
}
