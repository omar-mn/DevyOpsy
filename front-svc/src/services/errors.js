import { ApiError } from './http'

// User-facing copy. Raw exceptions and status codes are never shown.
export const MESSAGES = {
  network: "We can't reach DevyOpsy right now. Check your connection and try again.",
  throttled: 'Too many attempts. Please wait a moment and try again.',
  server: 'Something went wrong on our side. Please try again in a moment.',
  unknown: 'Something went wrong. Please try again.',
}

function toMessages(value) {
  if (value == null) return []
  if (typeof value === 'string') return [value]
  if (Array.isArray(value)) return value.flatMap(toMessages)
  if (typeof value === 'object') return Object.values(value).flatMap(toMessages)
  return [String(value)]
}

/**
 * Turn an error thrown by a Django REST Framework service (Users, Deployment)
 * into something a form can render.
 *
 * DRF answers with {"field": ["msg"]}, {"detail": "msg"} or
 * {"non_field_errors": ["msg"]}; the shape is not guaranteed, so every branch
 * is defensive.
 *
 * @param error     whatever was thrown
 * @param fieldMap  API field name -> form field name, e.g. { password1: 'password' }
 * @returns {{ fieldErrors: Record<string, string>, formError: string }}
 */
export function parseDrfError(error, fieldMap = {}) {
  const none = {}
  if (!(error instanceof ApiError)) return { fieldErrors: none, formError: MESSAGES.unknown }
  if (error.kind === 'network') return { fieldErrors: none, formError: MESSAGES.network }
  if (error.kind === 'invalid_response') return { fieldErrors: none, formError: MESSAGES.unknown }
  if (error.status === 429) return { fieldErrors: none, formError: MESSAGES.throttled }
  if (error.status >= 500) return { fieldErrors: none, formError: MESSAGES.server }

  const data = error.data
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    return { fieldErrors: none, formError: MESSAGES.unknown }
  }

  const fieldErrors = {}
  const general = []
  for (const [key, value] of Object.entries(data)) {
    const messages = toMessages(value)
    if (messages.length === 0) continue
    if (key !== 'detail' && key !== 'non_field_errors' && key in fieldMap) {
      fieldErrors[fieldMap[key]] = messages.join(' ')
    } else {
      general.push(...messages)
    }
  }

  const formError = general.join(' ')
  if (!formError && Object.keys(fieldErrors).length === 0) {
    return { fieldErrors: none, formError: MESSAGES.unknown }
  }
  return { fieldErrors, formError }
}

/**
 * One user-facing sentence for any failed request, whichever service it came
 * from. Covers DRF bodies ({ detail }) and Application bodies
 * ({ error: { message } }); raw status codes are never shown.
 */
export function getErrorMessage(error) {
  if (!(error instanceof ApiError)) return MESSAGES.unknown
  if (error.kind === 'network') return MESSAGES.network
  if (error.kind === 'invalid_response') return MESSAGES.unknown
  if (error.status === 401) return 'Your session has expired. Please sign in again.'
  if (error.status === 429) return MESSAGES.throttled
  if (error.status >= 500) return MESSAGES.server
  const message = error.data?.error?.message ?? error.data?.detail
  return typeof message === 'string' && message ? message : MESSAGES.unknown
}

/**
 * Same job as parseDrfError for the Application service, whose errors look like
 *   { "error": { "code", "message", "fields"?: { field: "msg" | ["msg"] }, "request_id" } }
 *
 * Field messages are matched through `fieldMap` (API field -> form field);
 * anything that cannot be placed next to a field becomes the form-level error.
 *
 * @returns {{ fieldErrors: Record<string, string>, formError: string }}
 */
export function parseApplicationError(error, fieldMap = {}) {
  const none = {}
  if (!(error instanceof ApiError)) return { fieldErrors: none, formError: MESSAGES.unknown }
  if (error.kind === 'network') return { fieldErrors: none, formError: MESSAGES.network }
  if (error.kind === 'invalid_response') return { fieldErrors: none, formError: MESSAGES.unknown }
  if (error.status === 429) return { fieldErrors: none, formError: MESSAGES.throttled }
  if (error.status >= 500) return { fieldErrors: none, formError: MESSAGES.server }

  const body = error.data && typeof error.data === 'object' ? error.data.error : null
  const fieldErrors = {}
  const unplaced = []
  if (body?.fields && typeof body.fields === 'object' && !Array.isArray(body.fields)) {
    for (const [key, value] of Object.entries(body.fields)) {
      const messages = toMessages(value)
      if (messages.length === 0) continue
      if (key in fieldMap) fieldErrors[fieldMap[key]] = messages.join(' ')
      else unplaced.push(...messages)
    }
  }

  if (unplaced.length > 0) return { fieldErrors, formError: unplaced.join(' ') }
  if (Object.keys(fieldErrors).length > 0) {
    return { fieldErrors, formError: 'Please correct the highlighted fields.' }
  }
  const message = typeof body?.message === 'string' ? body.message : ''
  return { fieldErrors, formError: message || MESSAGES.unknown }
}
