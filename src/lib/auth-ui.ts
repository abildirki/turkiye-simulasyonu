type UiAccount = {
  email: string
  password: string
  username: string
}

const AUTH_KEY = 'ui:signed-in'
const ACCOUNT_KEY = 'ui:account'
const AUTH_EVENT = 'ui-auth-changed'

const DEFAULT_ACCOUNT: UiAccount = {
  email: 'ali@simulasyon.app',
  password: '12345678',
  username: 'Ali',
}

function normalizeEmail(email: string) {
  return email.trim().toLowerCase()
}

function toUsernameFromEmail(email: string) {
  const head = normalizeEmail(email).split('@')[0] || 'user'
  return head.slice(0, 24)
}

function ensureAccount() {
  if (typeof window === 'undefined') return
  const raw = localStorage.getItem(ACCOUNT_KEY)
  if (!raw) {
    localStorage.setItem(ACCOUNT_KEY, JSON.stringify(DEFAULT_ACCOUNT))
  }
}

function getAccount(): UiAccount {
  ensureAccount()
  if (typeof window === 'undefined') return DEFAULT_ACCOUNT

  const raw = localStorage.getItem(ACCOUNT_KEY)
  if (!raw) return DEFAULT_ACCOUNT

  try {
    const parsed = JSON.parse(raw) as UiAccount
    if (!parsed?.email || !parsed?.password) return DEFAULT_ACCOUNT
    return {
      email: normalizeEmail(parsed.email),
      password: parsed.password,
      username: parsed.username?.trim() || toUsernameFromEmail(parsed.email),
    }
  } catch {
    return DEFAULT_ACCOUNT
  }
}

export function getDefaultUiAccount() {
  ensureAccount()
  return DEFAULT_ACCOUNT
}

export function getUiDisplayName() {
  const account = getAccount()
  return account.username || toUsernameFromEmail(account.email)
}

export function loginUiAccount(email: string, password: string) {
  const account = getAccount()
  return account.email === normalizeEmail(email) && account.password === password
}

export function registerUiAccount(email: string, password: string, username?: string) {
  ensureAccount()
  if (typeof window === 'undefined') return { ok: false as const, reason: 'unavailable' }

  const current = getAccount()
  const nextEmail = normalizeEmail(email)

  if (current.email === nextEmail) {
    return { ok: false as const, reason: 'exists' }
  }

  localStorage.setItem(
    ACCOUNT_KEY,
    JSON.stringify({
      email: nextEmail,
      password,
      username: username?.trim() || toUsernameFromEmail(nextEmail),
    }),
  )
  return { ok: true as const }
}

export function isUiSignedIn() {
  if (typeof window === 'undefined') return false
  ensureAccount()
  return localStorage.getItem(AUTH_KEY) === '1'
}

export function setUiSignedIn(value: boolean) {
  if (typeof window === 'undefined') return
  ensureAccount()
  if (value) localStorage.setItem(AUTH_KEY, '1')
  else localStorage.removeItem(AUTH_KEY)
  window.dispatchEvent(new Event(AUTH_EVENT))
}

export function onUiAuthChanged(cb: () => void) {
  if (typeof window === 'undefined') return () => {}

  const handler = () => cb()
  window.addEventListener(AUTH_EVENT, handler)
  window.addEventListener('storage', handler)

  return () => {
    window.removeEventListener(AUTH_EVENT, handler)
    window.removeEventListener('storage', handler)
  }
}
