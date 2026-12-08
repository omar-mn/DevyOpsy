// Request helper for endpoints that need `Authorization: Bearer <access>`.
// Any future service client (Application, Deployment) should go through this.
//
// On a 401 it can renew the access token, but only when a real refresh token
// exists. Sessions started by login have none today, so for them a 401 simply
// ends the session.

import { ApiError, request } from '../services/http'
import { refreshTokens } from './authApi'
import { clearSession, getSession, updateTokens } from './session'

let refreshInFlight = null

// One refresh at a time, even if several requests hit a 401 together.
function renewAccessToken(refreshToken) {
  if (!refreshInFlight) {
    refreshInFlight = refreshTokens(refreshToken)
      .then((tokens) => {
        updateTokens(tokens)
        return tokens.access
      })
      .finally(() => {
        refreshInFlight = null
      })
  }
  return refreshInFlight
}

export async function authedRequest(url, options = {}) {
  const used = getSession()
  if (!used) throw new ApiError({ status: 401 })

  try {
    return await request(url, { ...options, token: used.access })
  } catch (error) {
    if (!(error instanceof ApiError) || error.status !== 401) throw error

    let access
    const current = getSession()
    if (!current) throw error
    if (current.access !== used.access) {
      access = current.access // another request already renewed it
    } else if (current.refresh) {
      try {
        access = await renewAccessToken(current.refresh)
      } catch (refreshError) {
        // Network or server trouble says nothing about the session; keep it.
        // A rejected refresh token means the session is over.
        if (refreshError instanceof ApiError && refreshError.status >= 400 && refreshError.status < 500) {
          clearSession()
          throw error
        }
        throw refreshError
      }
    } else {
      clearSession() // no refresh token to try: the access token is spent
      throw error
    }

    try {
      return await request(url, { ...options, token: access })
    } catch (retryError) {
      if (retryError instanceof ApiError && retryError.status === 401) clearSession()
      throw retryError
    }
  }
}
