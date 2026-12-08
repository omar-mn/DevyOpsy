// Minimal fetch wrapper shared by every backend service.
// It only knows about HTTP; token handling lives in src/auth.

export class ApiError extends Error {
  /**
   * kind:
   *   'http'             the server answered with a non-2xx status
   *   'network'          the request never got a response (offline, CORS, service down)
   *   'invalid_response' a 2xx answer that does not match the documented contract
   */
  constructor({ status = 0, data = null, kind = 'http' } = {}) {
    super(`API request failed (${kind}${status ? ` ${status}` : ''})`)
    this.name = 'ApiError'
    this.status = status
    this.data = data
    this.kind = kind
  }
}

export async function request(url, { method = 'GET', body, token, signal } = {}) {
  const headers = { Accept: 'application/json' }
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  if (token) headers.Authorization = `Bearer ${token}`

  let response
  try {
    response = await fetch(url, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal,
    })
  } catch (cause) {
    if (cause?.name === 'AbortError') throw cause
    throw new ApiError({ kind: 'network' })
  }

  let data = null
  if (response.status !== 204) {
    const text = await response.text()
    if (text) {
      try {
        data = JSON.parse(text)
      } catch {
        data = null // non-JSON body, e.g. an HTML error page from a proxy
      }
    }
  }

  if (!response.ok) throw new ApiError({ status: response.status, data })
  return data
}
