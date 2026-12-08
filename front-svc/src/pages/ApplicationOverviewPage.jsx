import { useState } from 'react'
import { useNavigate, useOutletContext } from 'react-router-dom'
import { deleteApplication } from '../applications/applicationsApi'
import { APPLICATION_TYPE_LABELS } from '../applications/buildStatus'
import '../applications/Applications.css'
import BuildStatusBadge from '../components/BuildStatusBadge'
import ConfirmDialog from '../components/ConfirmDialog'
import ApplicationUrlPanel from '../components/deployments/ApplicationUrlPanel'
import FormAlert from '../components/forms/FormAlert'
import { useFlashNotice } from '../hooks'
import { ROUTES } from '../routes'
import { parseApplicationError } from '../services/errors'
import { formatDateTime, formatRelativeTime } from '../utils/time'

function Detail({ label, children, mono = true }) {
  const empty = children == null || children === ''
  return (
    <>
      <dt>{label}</dt>
      <dd className={`${mono ? 'mono' : ''}${empty ? ' is-empty' : ''}`}>{empty ? 'Not set' : children}</dd>
    </>
  )
}

const isHttps = (value) => {
  try {
    return new URL(value).protocol === 'https:'
  } catch {
    return false
  }
}

function When({ value }) {
  const relative = formatRelativeTime(value)
  return value ? <time dateTime={value} title={formatDateTime(value)}>{formatDateTime(value)}{relative && ` (${relative})`}</time> : null
}

export default function ApplicationOverviewPage() {
  const { application: app } = useOutletContext()
  const notice = useFlashNotice()
  const navigate = useNavigate()
  const [confirming, setConfirming] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState('')

  // The application stays on screen until the server confirms the deletion.
  const handleDelete = async () => {
    setDeleting(true)
    setDeleteError('')
    try {
      await deleteApplication(app.id)
      navigate(ROUTES.applications, { replace: true, state: { notice: `Deleted ${app.name}.` } })
    } catch (error) {
      setDeleteError(parseApplicationError(error).formError)
      setDeleting(false)
    }
  }

  return (
    <div className="stack">
      <FormAlert tone="success">{notice}</FormAlert>

      <ApplicationUrlPanel applicationId={app.id} />

      <section className="panel" aria-labelledby="config-title">
        <div className="panel-head"><h2 id="config-title">Configuration</h2></div>
        <dl className="details">
          <Detail label="Repository">
            {isHttps(app.repository_url)
              ? <a className="inline-link" href={app.repository_url} target="_blank" rel="noopener noreferrer">{app.repository_url}</a>
              : app.repository_url}
          </Detail>
          <Detail label="Branch">{app.branch}</Detail>
          <Detail label="Type">{APPLICATION_TYPE_LABELS[app.application_type] ?? app.application_type}</Detail>
          <Detail label="Port">{app.port}</Detail>
          <Detail label="Source directory">{app.source_directory}</Detail>
          <Detail label="Requirements file">{app.requirements_file}</Detail>
          <Detail label="Run command">{app.run_command}</Detail>
        </dl>
      </section>

      <section className="panel" aria-labelledby="status-title">
        <div className="panel-head"><h2 id="status-title">Status</h2></div>
        <dl className="details">
          <Detail label="Latest build" mono={false}><BuildStatusBadge status={app.latest_build_status} /></Detail>
          <Detail label="Created" mono={false}><When value={app.created_at} /></Detail>
          <Detail label="Updated" mono={false}><When value={app.updated_at} /></Detail>
        </dl>
      </section>

      <section className="panel danger-panel" aria-labelledby="danger-title">
        <div className="panel-head"><h2 id="danger-title">Danger zone</h2></div>
        <div className="danger-row">
          <p>Deleting an application is permanent and cannot be undone.</p>
          <button className="btn btn-danger btn-sm" type="button" onClick={() => setConfirming(true)}>Delete application</button>
        </div>
      </section>

      <ConfirmDialog
        open={confirming}
        title="Delete this application?"
        confirmLabel="Delete permanently"
        busy={deleting}
        error={deleteError}
        onConfirm={handleDelete}
        onCancel={() => {
          setConfirming(false)
          setDeleteError('')
        }}
      >
        <p>You are about to delete <strong>{app.name}</strong>. This is permanent and cannot be undone.</p>
      </ConfirmDialog>
    </div>
  )
}
