import { useCallback, useState } from 'react'
import { Link, useOutletContext } from 'react-router-dom'
import '../applications/Applications.css'
import { shortSha } from '../applications/builds'
import '../components/builds/Builds.css'
import DeployArtifactPanel from '../components/deployments/DeployArtifactPanel'
import '../components/deployments/Deployments.css'
import ApplicationAddress from '../components/deployments/ApplicationAddress'
import DeploymentStatusBadge from '../components/deployments/DeploymentStatusBadge'
import FormAlert from '../components/forms/FormAlert'
import { ErrorBlock, LoadingBlock } from '../components/PageState'
import { fetchArtifacts, fetchDeployments } from '../deployments/deploymentApi'
import { byNewest, commitSha, imageDigest, imageName, isInProgress, shortDigest } from '../deployments/deployments'
import useLiveRequest from '../deployments/useLiveRequest'
import { useDocumentTitle, useRequest } from '../hooks'
import { applicationPath } from '../routes'
import { getErrorMessage } from '../services/errors'
import { formatRelativeTime } from '../utils/time'

function DeploymentRow({ deployment: d, artifact, applicationId }) {
  // The list carries only artifact_id; the image name comes from the artifact already fetched.
  const image = imageName(d) || imageName(artifact ?? {})
  const digest = shortDigest(imageDigest(d))
  const commit = commitSha(d)
  const meta = [
    commit && `commit ${shortSha(commit)}`,
    digest && `digest ${digest}`,
    d.created_at && `created ${formatRelativeTime(d.created_at)}`,
    d.updated_at && `updated ${formatRelativeTime(d.updated_at)}`,
  ].filter(Boolean).join(' · ')

  return (
    <li className="build-item">
      <Link className="build-summary" to={applicationPath(applicationId, `deployments/${d.id}`)}>
        <span className="build-main">
          <span className="deploy-id">Deployment #{d.id}</span>
          <span className={`env-chip${d.environment === 'prod' ? ' is-prod' : ''}`}>{d.environment ?? 'unknown'}</span>
          <DeploymentStatusBadge status={d.status} srPrefix="Status: " />
          <span className="artifact-image">{image || (d.artifact_id != null ? `Artifact #${d.artifact_id}` : 'Image not reported')}</span>
        </span>
        <span className="build-meta">{meta}</span>
        <span className="sr-only">Open deployment details</span>
      </Link>
      {/* Outside the details link: a link can't contain another link. */}
      <div className="app-address-line"><ApplicationAddress deployment={d} compact /></div>
    </li>
  )
}

export default function DeploymentsPage() {
  const { application } = useOutletContext()
  useDocumentTitle(`Deployments · ${application.name} — DevyOpsy`)

  const loadDeployments = useCallback((signal) => fetchDeployments(application.id, { signal }), [application.id])
  const loadArtifacts = useCallback((signal) => fetchArtifacts(application.id, { signal }), [application.id])
  const artifacts = useRequest(loadArtifacts, String(application.id))

  // Reloads itself every few seconds while any deployment is PENDING or SYNCING.
  const [inProgress, setInProgress] = useState(false)
  const list = useLiveRequest(loadDeployments, String(application.id), inProgress)
  const listInProgress = list.data?.some(isInProgress) ?? false
  if (listInProgress !== inProgress) setInProgress(listInProgress)

  const artifactsById = new Map((artifacts.data ?? []).map((a) => [a.id, a]))

  let listBody
  if (list.status === 'loading') listBody = <LoadingBlock label="Loading deployments…" />
  else if (list.status === 'error') {
    listBody = <ErrorBlock title="Couldn't load deployments" message={getErrorMessage(list.error)} onRetry={list.reload} />
  } else if (list.data.length === 0) {
    listBody = (
      <div className="state">
        <h2>No deployments yet</h2>
        <p>A successful build deploys to <span className="mono">dev</span> automatically. You can deploy an artifact to <span className="mono">prod</span> above.</p>
      </div>
    )
  } else {
    listBody = (
      <>
        {list.refreshError && <FormAlert>Couldn&rsquo;t refresh. Showing the last data received.</FormAlert>}
        <ul className="build-list">
          {[...list.data].sort(byNewest).map((d) => <DeploymentRow key={d.id} deployment={d} artifact={artifactsById.get(d.artifact_id)} applicationId={application.id} />)}
        </ul>
      </>
    )
  }

  return (
    <div className="stack">
      <DeployArtifactPanel application={application} artifacts={artifacts} onSubmitted={list.reload} />

      <section className="panel" aria-labelledby="deployments-title">
        <div className="panel-head">
          <h2 id="deployments-title">Deployments{list.status === 'ready' ? ` (${list.data.length})` : ''}</h2>
          <div className="head-actions">
            <button className="btn btn-secondary btn-sm" type="button" onClick={list.reload} disabled={list.status === 'loading' || list.refreshing}>
              {list.refreshing ? 'Refreshing…' : 'Refresh'}
            </button>
          </div>
        </div>
        <div aria-live="polite">{listBody}</div>
      </section>
    </div>
  )
}
