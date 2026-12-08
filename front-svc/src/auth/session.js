// Single place that owns the auth tokens and the stored user.
//
// Storage: localStorage, so a page reload keeps the user signed in for as long
// as the access token stays valid. Trade-off: any script running on this
// origin can read it (XSS). Moving tokens into httpOnly cookies would need
// backend support. Everything storage-related is in this file, so changing the
// strategy later touches nothing else.
//
// Refresh tokens: login currently returns refresh: "" (documented backend
// issue). An empty value is stored as null ("no refresh token"), and
// updateTokens() never replaces a real refresh token with an empty one.

const STORAGE_KEY = 'devyopsy.auth.session'

function readStorage() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (!parsed || typeof parsed.access !== 'string' || parsed.access === '') return null
    return {
      access: parsed.access,
      refresh: typeof parsed.refresh === 'string' && parsed.refresh !== '' ? parsed.refresh : null,
      user: parsed.user ?? null,
    }
  } catch {
    return null // storage unavailable or corrupt: behave as signed out
  }
}

function writeStorage(session) {
  try {
    if (session) window.localStorage.setItem(STORAGE_KEY, JSON.stringify(session))
    else window.localStorage.removeItem(STORAGE_KEY)
  } catch {
    // Storage blocked (private mode, quota): the session lives in memory only.
  }
}

let session = readStorage()
const listeners = new Set()

function commit(next) {
  session = next
  writeStorage(next)
  listeners.forEach((listener) => listener())
}

/** Current session, or null. The returned object is replaced (never mutated) on change. */
export const getSession = () => session

export function subscribe(listener) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/**
 * Begin a new session from a login or registration response. Replaces
 * everything, including any older refresh token: it may belong to another
 * account, and a login response must not inherit it.
 */
export function startSession({ access, refresh, user }) {
  commit({
    access,
    refresh: typeof refresh === 'string' && refresh !== '' ? refresh : null,
    user: user ?? null,
  })
}

/** Apply tokens from /token/refresh/. An empty or missing value keeps the existing one. */
export function updateTokens({ access, refresh }) {
  if (!session) return
  commit({
    ...session,
    access: access || session.access,
    refresh: refresh || session.refresh,
  })
}

export function setUser(user) {
  if (!session) return
  commit({ ...session, user })
}

export function clearSession() {
  if (session) commit(null)
}

// Keep several tabs in agreement (sign-in or sign-out in another tab).
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (event) => {
    if (event.key !== STORAGE_KEY) return
    session = readStorage()
    listeners.forEach((listener) => listener())
  })
}
