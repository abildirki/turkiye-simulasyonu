// MVP: lightweight anonymous identity.
// Not secure against determined abuse, but good enough for rate-limit-ish uniqueness.

import { todayKey } from './dayKey'

export function getFingerprint() {
  const debug = import.meta.env.VITE_DEBUG_FINGERPRINT as string | undefined
  if (debug) return debug

  const k = 'tsim:fingerprint'
  const existing = localStorage.getItem(k)
  if (existing) return existing

  const fp = `${todayKey()}-${crypto.randomUUID()}`
  localStorage.setItem(k, fp)
  return fp
}
