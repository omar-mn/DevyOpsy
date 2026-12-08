// Application service endpoints, as documented in FRONTEND_ENDPOINTS.md.
// Every call goes through authedRequest, so tokens and 401 handling stay in
// src/auth.

import { authedRequest } from '../auth/authedRequest'
import { APPLICATION_API_URL } from '../config/env'
import { ApiError } from '../services/http'

const BASE = `${APPLICATION_API_URL}/applications`
const appUrl = (id, suffix = '/') => `${BASE}/${encodeURIComponent(id)}${suffix}`

export const MAX_PAGE_SIZE = 100 // the API accepts limit 1-100

/** GET /applications/?limit=&offset=  ->  { count, next, previous, results } */
export async function fetchApplications({ limit = 20, offset = 0, signal } = {}) {
  const data = await authedRequest(`${APPLICATION_API_URL}/applications/?limit=${limit}&offset=${offset}`, { signal })
  if (!data || !Array.isArray(data.results) || typeof data.count !== 'number') {
    throw new ApiError({ kind: 'invalid_response' })
  }
  return data
}

function requireApplication(data) {
  if (!data || typeof data !== 'object' || data.id == null || typeof data.name !== 'string') {
    throw new ApiError({ kind: 'invalid_response' })
  }
  return data
}

/** GET /applications/{id}/ */
export async function fetchApplication(id, { signal } = {}) {
  return requireApplication(await authedRequest(appUrl(id), { signal }))
}

/**
 * POST /applications/  ->  201 Application
 * Note the asymmetry: the request field is `repository`, the response field is
 * `repository_url`.
 */
export async function createApplication(payload) {
  return requireApplication(await authedRequest(`${BASE}/`, { method: 'POST', body: payload }))
}

/** PATCH /applications/{id}/ with any non-empty subset of the POST fields  ->  200 Application */
export async function updateApplication(id, patch) {
  return requireApplication(await authedRequest(appUrl(id), { method: 'PATCH', body: patch }))
}

/** DELETE /applications/{id}/  ->  204, no body */
export async function deleteApplication(id) {
  await authedRequest(appUrl(id), { method: 'DELETE' })
}

function requireVars(data) {
  if (!data || typeof data.vars !== 'object' || data.vars === null || Array.isArray(data.vars)) {
    throw new ApiError({ kind: 'invalid_response' })
  }
  return data.vars
}

/** GET /applications/{id}/env/  ->  { vars } */
export async function fetchEnvVars(id, { signal } = {}) {
  return requireVars(await authedRequest(appUrl(id, '/env/'), { signal }))
}

/** PUT /applications/{id}/env/  ->  { vars }. Replaces the whole set; it is not a merge. */
export async function saveEnvVars(id, vars) {
  return requireVars(await authedRequest(appUrl(id, '/env/'), { method: 'PUT', body: { vars } }))
}

function requireBuild(data) {
  if (!data || typeof data !== 'object' || typeof data.request_id !== 'string' || typeof data.status !== 'string') {
    throw new ApiError({ kind: 'invalid_response' })
  }
  return data
}

/**
 * POST /applications/{id}/build/  ->  202 { request_id, application_id, status }
 * 202 means the request was accepted and queued, not that a build ran.
 * Errors: 409 active_build, 429 rate limited, 503 build_publish_failed.
 */
export async function triggerBuild(id) {
  return requireBuild(await authedRequest(appUrl(id, '/build/'), { method: 'POST', body: {} }))
}

/**
 * GET /applications/{id}/builds/?limit=&offset=  ->  { count, next, previous, results }
 * Each result is a build request: request_id, build_id (null until the build
 * starts), status, delivery_uncertain, image_*, commit_sha, error_message,
 * started_at, finished_at, created_at. Most of those can be null.
 */
export async function fetchBuilds(id, { limit = 10, offset = 0, signal } = {}) {
  const data = await authedRequest(`${appUrl(id, '/builds/')}?limit=${limit}&offset=${offset}`, { signal })
  if (!data || !Array.isArray(data.results) || typeof data.count !== 'number') {
    throw new ApiError({ kind: 'invalid_response' })
  }
  data.results.forEach(requireBuild)
  return data
}
