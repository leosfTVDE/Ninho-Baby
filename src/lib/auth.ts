import { useEffect, useState } from 'react'
import { AuthError, getSettings, getUser, handleAuthCallback, logout as idLogout, onAuthChange, refreshSession, type User } from '@netlify/identity'

export type AuthState =
  | { status: 'loading' }
  | { status: 'out' }
  | { status: 'in'; email: string }
  | { status: 'recovery'; email: string }

const CACHE = 'ninho.auth.email'
/** Last account used on this phone: survives an expired session (cleared only by "Sair"). */
export const LAST_EMAIL = 'ninho.auth.last'

/**
 * iPhone/Android drop "session" cookies when the installed app is closed, and the Identity
 * library then treats the user as logged out even though the session is still saved in
 * localStorage. Re-write the cookies from that saved session, with a long expiry.
 */
const KEEP_S = 60 * 86_400
export function keepSession() {
  try {
    const saved = JSON.parse(localStorage.getItem('gotrue.user') ?? 'null') as { token?: { access_token?: string; refresh_token?: string } } | null
    const at = saved?.token?.access_token
    if (!at) return
    const opts = `; path=/; secure; samesite=lax; max-age=${KEEP_S}`
    document.cookie = `nf_jwt=${encodeURIComponent(at)}${opts}`
    if (saved.token?.refresh_token) document.cookie = `nf_refresh=${encodeURIComponent(saved.token.refresh_token)}${opts}`
  } catch { /* nothing saved */ }
}

/** Session for the whole app. Remembers the last e-mail so the app still opens offline. */
export function useAuth(): AuthState {
  const [state, setState] = useState<AuthState>({ status: 'loading' })

  useEffect(() => {
    let alive = true
    const set = (u: User | null, recovery = false) => {
      if (!alive) return
      if (u?.email) {
        localStorage.setItem(CACHE, u.email)
        localStorage.setItem(LAST_EMAIL, u.email)
        setState(recovery ? { status: 'recovery', email: u.email } : { status: 'in', email: u.email })
      } else {
        localStorage.removeItem(CACHE)
        setState({ status: 'out' })
      }
    }
    ;(async () => {
      try {
        const cb = await handleAuthCallback()
        if (cb) history.replaceState(null, '', location.pathname + location.search)
        if (cb?.user) return set(cb.user, cb.type === 'recovery')
      } catch { /* expired or used link: fall through to the normal session */ }
      try {
        keepSession()
        const u = await getUser()
        set(u)
        // Access token lasts 1h: renew it now if the app was closed longer than that.
        if (u) refreshSession().then(keepSession, () => null)
      } catch {
        const cached = localStorage.getItem(CACHE)
        if (alive) setState(cached ? { status: 'in', email: cached } : { status: 'out' })
      }
    })()
    const off = onAuthChange((event, u) => {
      if (event !== 'logout') keepSession()
      if (event === 'logout') set(null)
      else if (event === 'login' || event === 'user_updated') set(u)
    })
    return () => { alive = false; off() }
  }, [])

  return state
}

export async function logout() {
  try { await idLogout() } finally { localStorage.removeItem(CACHE); localStorage.removeItem(LAST_EMAIL); location.assign('/') }
}

let settingsP: ReturnType<typeof getSettings> | null = null
export const identitySettings = () => (settingsP ??= getSettings().catch(() => null as never))

/** Maps Identity API errors to an i18n key. */
export function authErrorKey(e: unknown): string {
  const err = AuthError.from(e)
  const m = (err.message || '').toLowerCase()
  if (m.includes('already') && m.includes('regist')) return 'auth.errExists'
  if (m.includes('not confirmed')) return 'auth.errUnconfirmed'
  if (m.includes('invalid') && (m.includes('password') || m.includes('grant') || m.includes('email'))) return 'auth.errInvalid'
  if (m.includes('password') && (m.includes('short') || m.includes('characters') || m.includes('length'))) return 'auth.errShort'
  if (m.includes('signup') && m.includes('disabled')) return 'auth.errClosed'
  if (err.status === 429) return 'auth.errMany'
  if (!navigator.onLine || m.includes('fetch')) return 'auth.errOffline'
  if (err.name === 'MissingIdentityError' || err.status === 404) return 'auth.errSetup'
  return 'auth.errGeneric'
}
