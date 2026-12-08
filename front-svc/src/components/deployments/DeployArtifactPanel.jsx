import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { shortSha } from '../../applications/builds'
import { applicationPath } from '../../routes'
import { createDeployment } from '../../deployments/deploymentApi'
import { byNewest, describeDeploymentError, failureText, imageName } from '../../deployments/deployments'
import { formatRelativeTime } from '../../utils/time'
import { Detail } from '../builds/Detail'
import FormAlert from '../forms/FormAlert'
import SelectField from '../forms/SelectField'
import { ErrorBlock, LoadingBlock } from '../PageState'
import { getErrorMessage } from '../../services/errors'
import './Deployments.css'

const FIELD_MAP = { artifact_id: 'artifact', artifact: 'artifact', environment: 'artifact' }

const optionLabel = (a) =>
  [`Artifact #${a.id}`, imageName(a) || 'image not reported', a.commit_sha && `commit ${shortSha(a.commit_sha)}`, formatRelativeTime(a.created_at)]
    .filter(Boolean)
    .join(' · ')

// Manual deployment of an existing artifact to prod. Builds deploy to dev on
// their own, so there is deliberately no environment choice here.
// `artifacts` is the useRequest result for GET /artifacts/?application_id= (as on the Builds tab).
export default function DeployArtifactPanel({ application, artifacts, onSubmitted }) {
  const [selected, setSelected] = useState('')
  const [fieldError, setFieldError] = useState('')
  const [formError, setFormError] = useState('')
  const [notice, setNotice] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const inFlight = useRef(false)

  let body
  if (artifacts.status === 'loading') body = <LoadingBlock label="Loading artifacts…" />
  else if (artifacts.status === 'error') {
    body = <ErrorBlock title="Couldn't load artifacts" message={getErrorMessage(artifacts.error)} onRetry={artifacts.retry} />
  } else if (artifacts.data.length === 0) {
    body = (
      <div className="state">
        <h2>No artifacts to deploy</h2>
        <p>Build the application first; successful builds produce the artifacts you can deploy to prod.</p>
        <Link className="btn btn-secondary btn-sm" to={applicationPath(application.id, 'builds')}>Go to Builds</Link>
      </div>
    )
  } else {
    const sorted = [...artifacts.data].sort(byNewest)
    const artifact = sorted.find((a) => String(a.id) === selected)

    const handleSubmit = async (event) => {
      event.preventDefault()
      if (inFlight.current) return
      if (!artifact) {
        setFieldError('Choose the artifact to deploy.')
        return
      }
      inFlight.current = true
      setSubmitting(true)
      setFieldError('')
      setFormError('')
      setNotice('')
      try {
        const created = await createDeployment({ applicationId: application.id, artifactId: artifact.id })
        const failure = created?.status === 'FAILED' ? failureText(created) || 'No error message was reported.' : ''
        if (failure) setFormError(`The deployment was created but failed: ${failure}`)
        else setNotice(`Deployment${created?.id != null ? ` #${created.id}` : ''} to prod accepted for artifact #${artifact.id}. Its status updates below while it rolls out.`)
      } catch (error) {
        const { fieldErrors, formError: message } = describeDeploymentError(error, FIELD_MAP)
        setFieldError(fieldErrors.artifact ?? '')
        setFormError(message)
      } finally {
        inFlight.current = false
        setSubmitting(false)
        onSubmitted() // refresh the list whatever happened: a failed deployment can still be recorded
      }
    }

    body = (
      <form className="deploy-form" onSubmit={handleSubmit} noValidate aria-label="Deploy an artifact to prod">
        <FormAlert tone="success">{notice}</FormAlert>
        <FormAlert>{formError}</FormAlert>
        <div className="deploy-fixed">
          <span>Environment</span><span className="env-chip is-prod">prod</span>
          <span>Builds deploy to <span className="mono">dev</span> automatically.</span>
        </div>
        <SelectField
          id="deploy-artifact"
          label="Artifact"
          value={selected}
          error={fieldError}
          disabled={submitting}
          onChange={(event) => {
            setSelected(event.target.value)
            setFieldError('')
            setFormError('')
            setNotice('')
          }}
        >
          <option value="">Select an artifact…</option>
          {sorted.map((a) => <option key={a.id} value={a.id}>{optionLabel(a)}</option>)}
        </SelectField>

        {artifact && (
          <div className="deploy-preview" aria-live="polite">
            <dl className="details">
              <Detail label="Artifact ID">{artifact.id}</Detail>
              <Detail label="Image repository">{artifact.image_repository}</Detail>
              <Detail label="Image tag">{artifact.image_tag}</Detail>
              <Detail label="Image digest">{artifact.image_digest}</Detail>
              <Detail label="Commit">{artifact.commit_sha}</Detail>
            </dl>
          </div>
        )}

        <div className="form-actions">
          <button className="btn btn-primary btn-sm" type="submit" disabled={submitting} aria-busy={submitting}>
            {submitting && <span className="spinner" aria-hidden="true" />}
            {submitting ? 'Deploying…' : 'Deploy to prod'}
          </button>
        </div>
      </form>
    )
  }

  return (
    <section className="panel" aria-labelledby="deploy-title">
      <div className="panel-head"><h2 id="deploy-title">Deploy to prod</h2></div>
      <div aria-live="polite">{body}</div>
    </section>
  )
}
