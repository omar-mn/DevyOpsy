import './Dashboard.css'
import { Link } from 'react-router-dom'

// Error and empty states for dashboard panels.
export function ErrorPanel({ message, onRetry }) {
  return (
    <section className="panel" role="alert">
      <div className="state is-error">
        <h2>Couldn&rsquo;t load your applications</h2>
        <p>{message}</p>
        <button className="btn btn-secondary btn-sm" type="button" onClick={onRetry}>Try again</button>
      </div>
    </section>
  )
}

export function EmptyPanel({ createPath }) {
  return (
    <section className="panel">
      <div className="state">
        <h2>No applications yet</h2>
        <p>Applications you create will show up here, along with the status of their latest build.</p>
        {createPath && <Link className="btn btn-primary btn-sm" to={createPath}>Create Application</Link>}
      </div>
    </section>
  )
}
