// Deployment service endpoints, as documented in FRONTEND_ENDPOINTS.md.
// Errors from this service are DRF-shaped ({ detail } / { field: [msg] }).

import { authedRequest } from '../auth/authedRequest'
import { DEPLOYMENT_API_URL } from '../config/env'
import { ApiError } from '../services/http'

const BASE = `${DEPLOYMENT_API_URL}/api`

function requireArtifact(data) {
  if (!data || typeof data !== 'object' || data.id == null) throw new ApiError({ kind: 'invalid_response' })
  return data
}

/** GET /artifacts/?application_id={id}  ->  Artifact[] (a plain array, not paginated) */
export async function fetchArtifacts(applicationId, { signal } = {}) {
  const data = await authedRequest(`${BASE}/artifacts/?application_id=${encodeURIComponent(applicationId)}`, { signal })
  if (!Array.isArray(data)) throw new ApiError({ kind: 'invalid_response' })
  return data.map(requireArtifact)
}

/** GET /artifacts/{id}/  ->  Artifact */
export async function fetchArtifact(id, { signal } = {}) {
  return requireArtifact(await authedRequest(`${BASE}/artifacts/${encodeURIComponent(id)}/`, { signal }))
}

function requireDeployment(data) {
  if (!data || typeof data !== 'object' || Array.isArray(data) || data.id == null) throw new ApiError({ kind: 'invalid_response' })
  return data
}

const deploymentUrl = (id) => `${BASE}/deployments/${encodeURIComponent(id)}/`

/** GET /deployments/?application_id={id}  ->  Deployment[] (a plain array, not paginated) */
export async function fetchDeployments(applicationId, { signal } = {}) {
  const data = await authedRequest(`${BASE}/deployments/?application_id=${encodeURIComponent(applicationId)}`, { signal })
  if (!Array.isArray(data)) throw new ApiError({ kind: 'invalid_response' })
  return data.map(requireDeployment)
}

/** GET /deployments/{id}/  ->  Deployment, with the nested `artifact` */
export async function fetchDeployment(id, { signal } = {}) {
  return requireDeployment(await authedRequest(deploymentUrl(id), { signal }))
}

/** GET /deployments/{id}/revisions/  ->  Revision[] in API order (newest first) */
export async function fetchRevisions(id, { signal } = {}) {
  const data = await authedRequest(`${deploymentUrl(id)}revisions/`, { signal })
  if (!Array.isArray(data)) throw new ApiError({ kind: 'invalid_response' })
  return data
}

/**
 * POST /deployments/  ->  202 with the deployment.
 * Manual deployments are for `prod` only; builds deploy to `dev` by themselves.
 */
export function createDeployment({ applicationId, artifactId }) {
  return authedRequest(`${BASE}/deployments/`, {
    method: 'POST',
    body: { application_id: Number(applicationId), environment: 'prod', artifact_id: Number(artifactId) },
  })
}

/** POST /deployments/{id}/redeploy/  (no body). Reapplies the current artifact with the latest env vars. */
export function redeployDeployment(id) {
  return authedRequest(`${deploymentUrl(id)}redeploy/`, { method: 'POST' })
}
