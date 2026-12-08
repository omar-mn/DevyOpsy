import { useCallback, useState } from 'react'
import { Link } from 'react-router-dom'
import { applicationAddress } from '../../deployments/applicationUrl'
import { fetchDeployments } from '../../deployments/deploymentApi'
import { isInProgress, latestDevDeployment } from '../../deployments/deployments'
import useLiveRequest from '../../deployments/useLiveRequest'
import { applicationPath } from '../../routes'
import { getErrorMessage } from '../../services/errors'
import FormAlert from '../forms/FormAlert'
import { ErrorBlock, LoadingBlock } from '../PageState'
import ApplicationAddress from './ApplicationAddress'
import DeploymentStatusBadge from './DeploymentStatusBadge'
import './Deployments.css'

// The application's address on the Application Overview page: the host of its
// latest `dev` deployment, as reported by the Deployment service. Nothing is
// inferred; ApplicationAddress owns the hostname, link and copy behavior.
export default function ApplicationUrlPanel({ applicationId }) {
  const load = useCallback((signal) => fetchDeployments(applicationId, { signal }), [applicationId])
  // Reloads itself every few seconds while the dev deployment is PENDING or SYNCING.
  const [inProgress, setInProgress] = useState(false)
  const list = useLiveRequest(load, String(applicationId), inProgress)
  const deployment = list.data ? latestDevDeployment(list.data) : null
  const nowInProgress = isInProgress(deployment)
  if (nowInProgress !== inProgress) setInProgress(nowInProgress)

  let body
  if (list.status === 'loading') {
    return <LoadingBlock label="Loading application URL…" />
  } else if (list.status === 'error') {
    return <ErrorBlock title="Couldn't load the application URL" message={getErrorMessage(list.error)} onRetry={list.reload} />
  } else if (!deployment) {
    body = (
      <p className="panel-intro">
        No dev deployment exists yet, so there is no application URL. A successful build deploys to <span className="mono">dev</span> automatically.
      </p>
    )
  } else {
    body = (
      <>
        <div className="deploy-result-head">
          <span className="env-chip">dev</span>
          <DeploymentStatusBadge status={deployment.status} srPrefix="Deployment status: " />
          <Link className="inline-link" to={applicationPath(applicationId, `deployments/${deployment.id}`)}>View deployment #{deployment.id}</Link>
        </div>
        {deployment.status === 'FAILED' && (
          <div className="build-error"><strong>Deployment failed</strong>{deployment.error_message || 'No error message was reported.'}</div>
        )}
        {applicationAddress(deployment)
          ? <ApplicationAddress deployment={deployment} />
          : <p className="app-address-note">No valid hostname has been reported for this deployment{nowInProgress ? ' yet' : ''}.</p>}
        {nowInProgress && <p className="app-address-note">The deployment is still being applied; this updates automatically.</p>}
      </>
    )
  }

  return (
    <section className="panel" aria-labelledby="app-url-title">
      <div className="panel-head">
        <h2 id="app-url-title">Application URL</h2>
        <div className="head-actions">
          <button className="btn btn-secondary btn-sm" type="button" onClick={list.reload} disabled={list.refreshing}>
            {list.refreshing ? 'Refreshing…' : 'Refresh'}
          </button>
        </div>
      </div>
      <div className="panel-body stack" aria-live="polite">
        {list.refreshError && <FormAlert>Couldn&rsquo;t refresh. Showing the last data received.</FormAlert>}
        {body}
      </div>
    </section>
  )
}
