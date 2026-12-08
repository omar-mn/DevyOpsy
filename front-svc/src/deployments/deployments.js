import { ApiError } from '../services/http'
import { MESSAGES, parseDrfError } from '../services/errors'

// Deployment status is its own thing: it says nothing about builds.
export const DEPLOYMENT_STATUS = {
  PENDING: { label: 'Pending', tone: 'queued' },
  SYNCING: { label: 'Syncing', tone: 'building' },
  HEALTHY: { label: 'Healthy', tone: 'ready' },
  FAILED: { label: 'Failed', tone: 'failed' },
}
export const ENVIRONMENT_LABELS = { dev: 'dev', prod: 'prod' }

// Still moving towards a final state: the UI refreshes itself while any is in it.
const IN_PROGRESS = new Set(['PENDING', 'SYNCING'])
export const isInProgress = (deployment) => IN_PROGRESS.has(deployment?.status)

export const POLL_INTERVAL_MS = 5000

// commit_sha and image_digest are on the deployment; the image repository and tag
// exist only on the nested `artifact` (details) or on the matching artifact record.
const pick = (item, key) => item?.[key] ?? item?.artifact?.[key] ?? null
export const imageRepository = (d) => pick(d, 'image_repository')
export const imageTag = (d) => pick(d, 'image_tag')
export const imageDigest = (d) => pick(d, 'image_digest')
export const commitSha = (d) => pick(d, 'commit_sha')
export const artifactIdOf = (d) => d?.artifact_id ?? d?.artifact?.id ?? null
export const imageName = (d) => [imageRepository(d), imageTag(d)].filter(Boolean).join(':')
export const shortDigest = (digest) => (typeof digest === 'string' ? digest.replace(/^sha256:/, '').slice(0, 12) : '')

/** Newest first; the list endpoint's own order is not documented. */
export const byNewest = (a, b) => (Date.parse(b.created_at) || 0) - (Date.parse(a.created_at) || 0)

/** The newest `dev` deployment in a list, or null. Never returns a prod deployment. */
export const latestDevDeployment = (list) => list.filter((d) => d.environment === 'dev').sort(byNewest)[0] ?? null

/**
 * Failed-deployment text from a response body. Covers a 2xx body that reports
 * status FAILED and an error body that carries a deployment's `error_message`.
 */
export const failureText = (body) =>
  body && typeof body === 'object' && typeof body.error_message === 'string' && body.error_message ? body.error_message : ''

/**
 * Turn a failed deploy/redeploy request into { fieldErrors, formError }.
 * `fieldMap` maps API fields (artifact_id, environment, ...) to form fields.
 */
export function describeDeploymentError(error, fieldMap = {}) {
  // 502: the body is the Deployment itself, with status FAILED and its error_message.
  const fromBody = error instanceof ApiError ? failureText(error.data) : ''
  if (fromBody) return { fieldErrors: {}, formError: `The deployment failed: ${fromBody}` }
  if (error instanceof ApiError && error.status === 502 && error.data?.status === 'FAILED') {
    return { fieldErrors: {}, formError: 'The deployment failed, and no error message was reported.' }
  }
  if (error instanceof ApiError && (error.status === 403 || error.status === 404)) {
    const detail = typeof error.data?.detail === 'string' ? error.data.detail : ''
    return { fieldErrors: {}, formError: detail || "This deployment or artifact couldn't be found for your account." }
  }
  const parsed = parseDrfError(error, fieldMap)
  return parsed.formError || Object.keys(parsed.fieldErrors).length ? parsed : { fieldErrors: {}, formError: MESSAGES.unknown }
}
