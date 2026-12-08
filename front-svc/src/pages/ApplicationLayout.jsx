import { useCallback } from 'react'
import { Link, NavLink, Outlet, useLocation, useParams } from 'react-router-dom'
import { fetchApplication } from '../applications/applicationsApi'
import { APPLICATION_TYPE_LABELS } from '../applications/buildStatus'
import '../applications/Applications.css'
import BuildStatusBadge from '../components/BuildStatusBadge'
import { ErrorBlock, LoadingBlock } from '../components/PageState'
import { useDocumentTitle, useRequest } from '../hooks'
import { ROUTES, applicationPath } from '../routes'
import { getErrorMessage } from '../services/errors'

// Shell for /applications/:id/*: loads the application once, shows its header
// and section tabs, and hands the data to the section pages through the outlet
// context.
export default function ApplicationLayout() {
  const { id } = useParams()
  const { pathname } = useLocation()
  const load = useCallback((signal) => fetchApplication(id, { signal }), [id])
  const { status, data: application, error, retry, setData } = useRequest(load, id)
  useDocumentTitle(application ? `${application.name} — DevyOpsy` : 'Application — DevyOpsy')

  const back = <Link className="back-link" to={ROUTES.applications}>← Applications</Link>

  if (status === 'loading') return <div>{back}<LoadingBlock label="Loading application…" /></div>
  if (status === 'error') {
    const missing = error?.status === 404
    return (
      <div>
        {back}
        <ErrorBlock
          title={missing ? 'Application not found' : "Couldn't load this application"}
          message={missing ? 'It may have been deleted, or the link is wrong.' : getErrorMessage(error)}
          onRetry={missing ? undefined : retry}
        />
      </div>
    )
  }

  const editing = pathname.endsWith('/edit')
  const type = APPLICATION_TYPE_LABELS[application.application_type] ?? application.application_type

  return (
    <div>
      <header className="page-head">
        <div>
          {back}
          <p className="eyebrow">Application</p>
          <h1 className="mono-title">{application.name}</h1>
          <div className="page-sub">
            <span>{type}</span>
            <BuildStatusBadge status={application.latest_build_status} />
          </div>
        </div>
        {!editing && (
          <div className="page-head-actions">
            <Link className="btn btn-secondary btn-sm" to={applicationPath(application.id, 'edit')}>Edit</Link>
          </div>
        )}
      </header>

      {!editing && (
        <nav className="app-tabs" aria-label="Application sections">
          <NavLink className="app-tab" to={applicationPath(application.id)} end>Overview</NavLink>
          <NavLink className="app-tab" to={applicationPath(application.id, 'env')}>Environment</NavLink>
          <NavLink className="app-tab" to={applicationPath(application.id, 'builds')}>Builds</NavLink>
          <NavLink className="app-tab" to={applicationPath(application.id, 'deployments')}>Deployments</NavLink>
        </nav>
      )}

      <Outlet context={{ application, setApplication: setData }} />
    </div>
  )
}
