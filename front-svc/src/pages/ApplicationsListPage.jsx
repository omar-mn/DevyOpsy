import { useCallback } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { fetchApplications } from '../applications/applicationsApi'
import { shortRepository } from '../applications/format'
import { APPLICATION_TYPE_LABELS } from '../applications/buildStatus'
import '../applications/Applications.css'
import BuildStatusBadge from '../components/BuildStatusBadge'
import FormAlert from '../components/forms/FormAlert'
import { ErrorBlock, LoadingBlock } from '../components/PageState'
import '../components/dashboard/Dashboard.css'
import { useDocumentTitle, useFlashNotice, useRequest } from '../hooks'
import { ROUTES, applicationPath } from '../routes'
import { getErrorMessage } from '../services/errors'
import { formatRelativeTime } from '../utils/time'

const PAGE_SIZE = 20

export default function ApplicationsListPage() {
  useDocumentTitle('Applications — DevyOpsy')
  const notice = useFlashNotice()
  const [params, setParams] = useSearchParams()
  const page = Math.max(1, Number.parseInt(params.get('page') ?? '1', 10) || 1)
  const offset = (page - 1) * PAGE_SIZE

  const load = useCallback((signal) => fetchApplications({ limit: PAGE_SIZE, offset, signal }), [offset])
  const { status, data, error, retry } = useRequest(load, String(offset))

  const goTo = (next) => setParams(next <= 1 ? {} : { page: String(next) })

  let body
  if (status === 'loading') body = <LoadingBlock label="Loading applications…" />
  else if (status === 'error') {
    body = <ErrorBlock title="Couldn't load your applications" message={getErrorMessage(error)} onRetry={retry} />
  } else if (data.count === 0) {
    body = (
      <div className="panel">
        <div className="state">
          <h2>No applications yet</h2>
          <p>Create your first application to connect a repository and start building.</p>
          <Link className="btn btn-primary btn-sm" to={ROUTES.createApplication}>Create Application</Link>
        </div>
      </div>
    )
  } else if (data.results.length === 0) {
    // e.g. a bookmarked page that no longer exists after deletions
    body = (
      <div className="panel">
        <div className="state">
          <h2>This page is empty</h2>
          <p>There are {data.count} applications, but none on page {page}.</p>
          <button className="btn btn-secondary btn-sm" type="button" onClick={() => goTo(1)}>Go to the first page</button>
        </div>
      </div>
    )
  } else {
    const first = offset + 1
    const last = offset + data.results.length
    body = (
      <section className="panel" aria-labelledby="apps-title">
        <div className="panel-head">
          <h2 id="apps-title">{data.count} {data.count === 1 ? 'application' : 'applications'}</h2>
        </div>
        <ul className="app-list">
          {data.results.map((app) => {
            const type = APPLICATION_TYPE_LABELS[app.application_type] ?? app.application_type
            const updated = formatRelativeTime(app.updated_at || app.created_at)
            return (
              <li key={app.id}>
                <div>
                  <Link className="app-name app-row-link" to={applicationPath(app.id)}>{app.name}</Link>
                  <div className="app-sub">
                    {[type, shortRepository(app.repository_url), app.branch && `branch ${app.branch}`, updated && `updated ${updated}`]
                      .filter(Boolean)
                      .join(' · ')}
                  </div>
                </div>
                <BuildStatusBadge status={app.latest_build_status} />
              </li>
            )
          })}
        </ul>
        {(data.previous || data.next) && (
          <nav className="pager" aria-label="Pagination">
            <span>Showing {first}–{last} of {data.count}</span>
            <div className="pager-actions">
              <button className="btn btn-secondary btn-sm" type="button" disabled={!data.previous} onClick={() => goTo(page - 1)}>Previous</button>
              <button className="btn btn-secondary btn-sm" type="button" disabled={!data.next} onClick={() => goTo(page + 1)}>Next</button>
            </div>
          </nav>
        )}
      </section>
    )
  }

  return (
    <div>
      <header className="page-head">
        <div>
          <p className="eyebrow">Applications</p>
          <h1>Your applications</h1>
        </div>
        <div className="page-head-actions">
          <Link className="btn btn-primary btn-sm" to={ROUTES.createApplication}>Create Application</Link>
        </div>
      </header>
      <FormAlert tone="success">{notice}</FormAlert>
      <div className="stack" role="region" aria-label="Applications" aria-live="polite">{body}</div>
    </div>
  )
}
