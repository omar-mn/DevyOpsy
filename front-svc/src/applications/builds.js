import { ApiError } from '../services/http'
import { MESSAGES, parseApplicationError } from '../services/errors'

// A build request that has not reached a final state yet.
const ACTIVE = new Set(['QUEUED', 'BUILDING'])
export const isActiveBuild = (build) => ACTIVE.has(build.status)

export const BUILD_PAGE_SIZE = 10
export const POLL_INTERVAL_MS = 5000

export const shortSha = (sha) => (typeof sha === 'string' ? sha.slice(0, 7) : '')
export const shortId = (id) => (typeof id === 'string' ? id.slice(0, 8) : '')

/** Message for a failed POST /build/ (409 active_build, 429, 503 build_publish_failed, ...). */
export function describeBuildError(error) {
  if (error instanceof ApiError) {
    const body = error.data?.error
    if (error.status === 409) {
      return body?.message || 'A build is already queued or running for this application.'
    }
    if (error.status === 429) return MESSAGES.throttled
    if (error.status === 503 && body?.code === 'build_publish_failed') {
      return body.message || "The build request couldn't be delivered to the build service. Try again in a moment."
    }
  }
  return parseApplicationError(error).formError
}
