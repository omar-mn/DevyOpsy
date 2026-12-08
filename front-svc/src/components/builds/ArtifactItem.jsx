import { useCallback } from 'react'
import { shortSha } from '../../applications/builds'
import { fetchArtifact } from '../../deployments/deploymentApi'
import { useRequest } from '../../hooks'
import { getErrorMessage } from '../../services/errors'
import { formatRelativeTime } from '../../utils/time'
import BuildStatusBadge from '../BuildStatusBadge'
import { Chevron, Detail } from './Detail'

const imageName = (a) => [a.image_repository, a.image_tag].filter(Boolean).join(':')

// Full artifact, fetched with GET /artifacts/{id}/ when the row is opened.
// `build` is the matching entry from the loaded build history, if it is on the
// current page; the artifact itself only carries build_id.
function ArtifactDetails({ id, build }) {
  const load = useCallback((signal) => fetchArtifact(id, { signal }), [id])
  const { status, data: a, error, retry } = useRequest(load, String(id))

  if (status === 'loading') {
    return (
      <div className="state" role="status" aria-busy="true">
        <span className="sr-only">Loading artifact…</span>
        <span className="skeleton" style={{ width: '55%' }} aria-hidden="true" />
        <span className="skeleton" style={{ width: '40%' }} aria-hidden="true" />
      </div>
    )
  }
  if (status === 'error') {
    return (
      <div className="state is-error" role="alert">
        <p>{getErrorMessage(error)}</p>
        <button className="btn btn-secondary btn-sm" type="button" onClick={retry}>Try again</button>
      </div>
    )
  }
  return (
    <dl className="details">
      <Detail label="Artifact ID">{a.id}</Detail>
      <Detail label="Image repository">{a.image_repository}</Detail>
      <Detail label="Image tag">{a.image_tag}</Detail>
      <Detail label="Image digest">{a.image_digest}</Detail>
      <Detail label="Commit">{a.commit_sha}</Detail>
      <Detail label="Build ID">{a.build_id}</Detail>
      {build && <Detail label="Build status" mono={false}><BuildStatusBadge status={build.status} srPrefix="" /></Detail>}
      <Detail label="Type">{a.application_type}</Detail>
      <Detail label="Port">{a.port}</Detail>
      <Detail label="Created" time={a.created_at} />
    </dl>
  )
}

// One image produced by a build. The numeric id is shown prominently because
// deployments refer to artifacts by it (`artifact_id`); keeping each artifact
// a self-contained row keyed by id lets the Deployment group offer the same
// rows as a picker.
export default function ArtifactItem({ artifact, build, expanded, onToggle }) {
  const detailId = `artifact-${artifact.id}`
  const created = formatRelativeTime(artifact.created_at)
  const summary = [
    artifact.commit_sha ? `commit ${shortSha(artifact.commit_sha)}` : null,
    artifact.image_digest ? `digest ${artifact.image_digest.replace(/^sha256:/, '').slice(0, 12)}` : null,
    created ? `created ${created}` : null,
  ].filter(Boolean).join(' · ')

  return (
    <li className="build-item" data-artifact-id={artifact.id}>
      <button className="build-summary" type="button" aria-expanded={expanded} aria-controls={detailId} onClick={onToggle}>
        <span className="build-main">
          <span className="artifact-id">Artifact #{artifact.id}</span>
          <span className="artifact-image">{imageName(artifact) || 'Image not reported'}</span>
        </span>
        <span className="build-meta">{summary}</span>
        <Chevron />
        <span className="sr-only">{expanded ? 'Hide details' : 'Show details'}</span>
      </button>
      {expanded && (
        <div className="build-detail" id={detailId}>
          <ArtifactDetails id={artifact.id} build={build} />
        </div>
      )}
    </li>
  )
}
