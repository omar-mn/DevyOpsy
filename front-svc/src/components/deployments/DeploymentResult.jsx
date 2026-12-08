import { Link } from 'react-router-dom'
import { applicationAddress } from '../../deployments/applicationUrl'
import { getErrorMessage } from '../../services/errors'
import { applicationPath } from '../../routes'
import ApplicationAddress from './ApplicationAddress'
import DeploymentStatusBadge from './DeploymentStatusBadge'
import './Deployments.css'

// What came of a READY build on the Deployment service side. Nothing here is
// inferred: the status shown is the deployment's own, and the address is its `host`.
export default function DeploymentResult({ applicationId, watch }) {
  const { phase, deployment: d, error, checking, check } = watch

  let body
  if (phase === 'found') {
    body = (
      <>
        <div className="deploy-result-head">
          <span className="env-chip">dev</span>
          <DeploymentStatusBadge status={d.status} srPrefix="Deployment status: " />
          <Link className="inline-link" to={applicationPath(applicationId, `deployments/${d.id}`)}>View deployment #{d.id}</Link>
        </div>
        {d.status === 'FAILED' && (
          <div className="build-error"><strong>Deployment failed</strong>{d.error_message || 'No error message was reported.'}</div>
        )}
        {applicationAddress(d)
          ? <ApplicationAddress deployment={d} />
          : <p className="app-address-note">No hostname has been reported for this deployment yet.</p>}
        {d.status === 'SYNCING' || d.status === 'PENDING' ? (
          <p className="app-address-note">The deployment is still being applied; this updates automatically.</p>
        ) : null}
      </>
    )
  } else if (phase === 'timeout') {
    body = (
      <>
        <p className="panel-intro">The build is ready, but no deployment for it has appeared yet. Deployment processing may still be pending or delayed.</p>
        {d && <p className="app-address-note">The existing dev deployment (#{d.id}, {d.status.toLowerCase()}) is from an earlier build.</p>}
      </>
    )
  } else if (phase === 'error') {
    body = <p className="panel-intro">Couldn&rsquo;t check for the deployment. {getErrorMessage(error)}</p>
  } else {
    body = <p className="panel-intro" role="status">The build is ready. Waiting for the Deployment service to create or update the dev deployment. A ready build is not deployed until then.</p>
  }

  return (
    <section className="panel" aria-labelledby="deploy-result-title">
      <div className="panel-head">
        <h2 id="deploy-result-title">Deployment of the latest build</h2>
        <div className="head-actions">
          <button className="btn btn-secondary btn-sm" type="button" onClick={check} disabled={checking}>
            {checking ? 'Checking…' : 'Check again'}
          </button>
        </div>
      </div>
      <div className="panel-body stack" aria-live="polite">{body}</div>
    </section>
  )
}
