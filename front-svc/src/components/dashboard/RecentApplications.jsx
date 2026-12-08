import './Dashboard.css'
import { Link } from 'react-router-dom'
import { APPLICATION_TYPE_LABELS } from '../../applications/buildStatus'
import { applicationPath } from '../../routes'
import { formatRelativeTime } from '../../utils/time'
import BuildStatusBadge from '../BuildStatusBadge'

export function RecentSkeleton() {
  return (
    <div className="panel" aria-busy="true">
      <div className="panel-head"><span className="skeleton" style={{ width: 140, height: '0.8em' }} /></div>
      <ul className="app-list">
        {[0, 1, 2].map((i) => (
          <li key={i}>
            <div>
              <span className="skeleton" style={{ width: '45%', height: '0.9em' }} />
              <span className="skeleton" style={{ width: '30%', height: '0.7em', marginTop: 8 }} />
            </div>
            <span className="skeleton" style={{ width: 84, height: '1.5rem', borderRadius: 999 }} />
          </li>
        ))}
      </ul>
    </div>
  )
}

// Most recently updated applications from the returned data. `listPath` is set
// only when the full Applications page exists.
export default function RecentApplications({ overview, listPath }) {
  return (
    <section className="panel" aria-labelledby="recent-title">
      <div className="panel-head">
        <h2 id="recent-title">Recently updated</h2>
        {listPath && <Link className="panel-link" to={listPath}>View all</Link>}
      </div>
      <ul className="app-list">
        {overview.recent.map((app) => {
          const type = APPLICATION_TYPE_LABELS[app.application_type] ?? app.application_type
          const updated = formatRelativeTime(app.updated_at || app.created_at)
          return (
            <li key={app.id}>
              <div>
                <Link className="app-name app-row-link" to={applicationPath(app.id)}>{app.name}</Link>
                <div className="app-sub">
                  {[type, app.branch, updated && `updated ${updated}`].filter(Boolean).join(' · ')}
                </div>
              </div>
              <BuildStatusBadge status={app.latest_build_status} />
            </li>
          )
        })}
      </ul>
    </section>
  )
}
