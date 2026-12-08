import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useOutletContext, useParams } from 'react-router-dom'
import '../applications/Applications.css'
import { shortSha } from '../applications/builds'
import { Detail } from '../components/builds/Detail'
import '../components/builds/Builds.css'
import ConfirmDialog from '../components/ConfirmDialog'
import '../components/deployments/Deployments.css'
import ApplicationAddress from '../components/deployments/ApplicationAddress'
import DeploymentStatusBadge from '../components/deployments/DeploymentStatusBadge'
import FormAlert from '../components/forms/FormAlert'
import { ErrorBlock, LoadingBlock } from '../components/PageState'
import { fetchDeployment, fetchRevisions, redeployDeployment } from '../deployments/deploymentApi'
import {
  artifactIdOf, commitSha, describeDeploymentError, imageDigest, imageRepository, imageTag, isInProgress, shortDigest,
} from '../deployments/deployments'
import { applicationAddress } from '../deployments/applicationUrl'
import useLiveRequest from '../deployments/useLiveRequest'
import { useDocumentTitle } from '../hooks'
import { applicationPath } from '../routes'
import { getErrorMessage } from '../services/errors'
import { formatRelativeTime } from '../utils/time'

function ErrorMessage({ children }) {
  return (
    <div className="build-error">
      <strong>Error</strong>
      {children}
    </div>
  )
}

function Revisions({ revisions }) {
  let body
  if (revisions.status === 'loading') body = <LoadingBlock label="Loading revisions…" />
  else if (revisions.status === 'error') {
    body = <ErrorBlock title="Couldn't load revisions" message={getErrorMessage(revisions.error)} onRetry={revisions.reload} />
  } else if (revisions.data.length === 0) {
    body = <div className="state"><h2>No revisions yet</h2><p>Revisions appear once this deployment has been applied.</p></div>
  } else {
    body = (
      <>
        {revisions.refreshError && <FormAlert>Couldn&rsquo;t refresh. Showing the last data received.</FormAlert>}
        {/* Order is the API's: newest first. */}
        <ul className="build-list">
          {revisions.data.map((r, index) => {
            const tag = imageTag(r)
            const digest = imageDigest(r)
            return (
              <li key={r.id ?? index} className="build-item revision">
                <div className="revision-head">
                  <span className="deploy-id">Revision #{r.id}</span>
                  <DeploymentStatusBadge status={r.status} srPrefix="Revision status: " />
                  {r.created_at && <span className="build-meta">{formatRelativeTime(r.created_at)}</span>}
                </div>
                {r.error_message && <ErrorMessage>{r.error_message}</ErrorMessage>}
                <dl className="details">
                  <Detail label="Revision ID">{r.id}</Detail>
                  <Detail label="Artifact ID">{artifactIdOf(r)}</Detail>
                  <Detail label="Commit">{commitSha(r)}</Detail>
                  <Detail label="Image tag">{tag}</Detail>
                  <Detail label="Image digest">{digest}</Detail>
                  <Detail label="Status" mono={false}><DeploymentStatusBadge status={r.status} srPrefix="" /></Detail>
                  <Detail label="Created" time={r.created_at} />
                </dl>
              </li>
            )
          })}
        </ul>
      </>
    )
  }
  return (
    <section className="panel" aria-labelledby="revisions-title">
      <div className="panel-head">
        <h2 id="revisions-title">Revisions{revisions.status === 'ready' ? ` (${revisions.data.length})` : ''}</h2>
        <div className="head-actions">
          <button className="btn btn-secondary btn-sm" type="button" onClick={revisions.reload} disabled={revisions.status === 'loading' || revisions.refreshing}>
            {revisions.refreshing ? 'Refreshing…' : 'Refresh'}
          </button>
        </div>
      </div>
      <div aria-live="polite">{body}</div>
    </section>
  )
}

export default function DeploymentDetailsPage() {
  const { application } = useOutletContext()
  const { deploymentId } = useParams()
  useDocumentTitle(`Deployment #${deploymentId} · ${application.name} — DevyOpsy`)

  const loadDeployment = useCallback((signal) => fetchDeployment(deploymentId, { signal }), [deploymentId])
  const [polling, setPolling] = useState(false)
  const deployment = useLiveRequest(loadDeployment, deploymentId, polling)
  const d = deployment.data
  const inProgress = d ? isInProgress(d) : false
  if (inProgress !== polling) setPolling(inProgress)

  const loadRevisions = useCallback((signal) => fetchRevisions(deploymentId, { signal }), [deploymentId])
  const revisions = useLiveRequest(loadRevisions, deploymentId, false)

  // A new revision appears when the status moves, so refresh revisions then.
  const status = d?.status
  const lastStatus = useRef(status)
  const { reload: reloadRevisions } = revisions
  useEffect(() => {
    if (lastStatus.current !== undefined && status !== undefined && lastStatus.current !== status) reloadRevisions()
    lastStatus.current = status
  }, [status, reloadRevisions])

  // --- Redeploy ---------------------------------------------------------------
  const [confirming, setConfirming] = useState(false)
  const [busy, setBusy] = useState(false)
  const [dialogError, setDialogError] = useState('')
  const [notice, setNotice] = useState('')
  const inFlight = useRef(false)

  const handleRedeploy = async () => {
    if (inFlight.current) return
    inFlight.current = true
    setBusy(true)
    setDialogError('')
    try {
      await redeployDeployment(deploymentId)
      setConfirming(false)
      setNotice('Redeploy requested. The current artifact is being reapplied with the latest environment variables.')
    } catch (error) {
      setDialogError(describeDeploymentError(error).formError) // keep the dialog open: nothing was triggered
    } finally {
      inFlight.current = false
      setBusy(false)
    }
    deployment.reload()
    revisions.reload()
  }

  const back = <Link className="back-link" to={applicationPath(application.id, 'deployments')}>← Deployments</Link>

  if (deployment.status === 'loading') return <div className="stack">{back}<LoadingBlock label="Loading deployment…" /></div>
  const notYours = d && d.application_id != null && String(d.application_id) !== String(application.id)
  if (deployment.status === 'error' || notYours) {
    const missing = notYours || deployment.error?.status === 404
    return (
      <div className="stack">
        {back}
        <ErrorBlock
          title={missing ? 'Deployment not found' : "Couldn't load this deployment"}
          message={missing ? 'It may not exist, or it belongs to a different application.' : getErrorMessage(deployment.error)}
          onRetry={missing ? undefined : deployment.reload}
        />
      </div>
    )
  }

  const digest = imageDigest(d)

  return (
    <div className="stack">
      {back}
      <FormAlert tone="success">{notice}</FormAlert>

      <section className="panel" aria-labelledby="deployment-title">
        <div className="deploy-head">
          <h2 id="deployment-title">Deployment #{d.id}</h2>
          <span className={`env-chip${d.environment === 'prod' ? ' is-prod' : ''}`}>{d.environment ?? 'unknown'}</span>
          <DeploymentStatusBadge status={d.status} srPrefix="Status: " />
          <button className="btn btn-primary btn-sm" type="button" onClick={() => { setNotice(''); setConfirming(true) }}>Redeploy</button>
        </div>

        {deployment.refreshError && <FormAlert>Couldn&rsquo;t refresh. Showing the last data received.</FormAlert>}
        {d.status === 'FAILED' && (d.error_message
          ? <ErrorMessage>{d.error_message}</ErrorMessage>
          : <p className="build-note">This deployment failed, and no error message was reported.</p>)}

        <div className="deploy-body">
          <h3 className="detail-section-title">Application URL</h3>
          {applicationAddress(d)
            ? <ApplicationAddress deployment={d} />
            : <p className="build-note">{d.host ? 'The reported host is not a valid hostname, so no address is shown.' : 'No hostname has been reported for this deployment yet.'}</p>}

          <dl className="details">
            <Detail label="Deployment ID">{d.id}</Detail>
            <Detail label="Environment">{d.environment}</Detail>
            <Detail label="Status" mono={false}><DeploymentStatusBadge status={d.status} srPrefix="" /></Detail>
            <Detail label="Commit">{commitSha(d)}</Detail>
            <Detail label="Created" time={d.created_at} />
            <Detail label="Updated" time={d.updated_at} />
          </dl>

          <h3 className="detail-section-title">Image</h3>
          <dl className="details">
            <Detail label="Artifact ID">{artifactIdOf(d)}</Detail>
            <Detail label="Image repository">{imageRepository(d)}</Detail>
            <Detail label="Image tag">{imageTag(d)}</Detail>
            <Detail label="Image digest">{digest}</Detail>
          </dl>

          <h3 className="detail-section-title">Kubernetes resources</h3>
          <dl className="details">
            <Detail label="Namespace">{d.namespace}</Detail>
            <Detail label="Resource name">{d.resource_name}</Detail>
          </dl>
        </div>
      </section>

      <Revisions revisions={revisions} />

      <ConfirmDialog
        open={confirming}
        tone="primary"
        title="Redeploy this deployment?"
        confirmLabel={busy ? 'Redeploying…' : 'Redeploy'}
        busy={busy}
        error={dialogError}
        onConfirm={handleRedeploy}
        onCancel={() => { setConfirming(false); setDialogError('') }}
      >
        <p>
          This reapplies the current artifact{imageTag(d) ? <> (<span className="mono">{imageTag(d)}</span>{commitSha(d) ? <>, commit <span className="mono">{shortSha(commitSha(d))}</span></> : null})</> : null} to
          {' '}<strong>{d.environment}</strong> using the latest environment variables. It does not build anything new{digest ? <> and keeps digest <span className="mono">{shortDigest(digest)}</span></> : null}.
        </p>
      </ConfirmDialog>
    </div>
  )
}
