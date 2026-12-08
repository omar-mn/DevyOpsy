// Users (Auth) service endpoints, as documented in FRONTEND_ENDPOINTS.md.
// Plain request functions: no state, no storage. Session handling is in
// session.js and AuthProvider.jsx.

import { USERS_API_URL } from '../config/env'
import { ApiError, request } from '../services/http'

export const AUTH_URL = `${USERS_API_URL}/api/auth`

// A 2xx without an access token means the contract changed; fail loudly
// instead of creating a half-authenticated session.
function requireAccess(data) {
  if (!data || typeof data.access !== 'string' || data.access === '') {
    throw new ApiError({ kind: 'invalid_response' })
  }
  return data
}

/** POST /registration/  ->  201 { access, refresh, user } */
export async function registerUser({ email, username, password1, password2 }) {
  const data = await request(`${AUTH_URL}/registration/`, {
    method: 'POST',
    body: { email, username, password1, password2 },
  })
  return requireAccess(data)
}

/**
 * POST /login/  ->  200 { access, refresh, user }
 * Known backend issue: `refresh` is "" on login today. Callers must treat an
 * empty string as "no refresh token", never store or use it.
 */
export async function loginUser({ email, password }) {
  const data = await request(`${AUTH_URL}/login/`, {
    method: 'POST',
    body: { email, password },
  })
  return requireAccess(data)
}

/** POST /token/refresh/  ->  200 { access, refresh }. Requires a non-empty refresh token. */
export async function refreshTokens(refresh) {
  if (!refresh) {
    throw new Error('refreshTokens() needs a non-empty refresh token; login does not issue one.')
  }
  const data = await request(`${AUTH_URL}/token/refresh/`, {
    method: 'POST',
    body: { refresh },
  })
  return requireAccess(data)
}

/** POST /logout/ (auth)  ->  200 { detail }. Needs a refresh token to revoke. */
export function logoutUser({ access, refresh }) {
  return request(`${AUTH_URL}/logout/`, {
    method: 'POST',
    token: access,
    body: { refresh },
  })
}
