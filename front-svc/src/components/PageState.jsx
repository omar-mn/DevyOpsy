import './dashboard/Dashboard.css'

// Loading and error blocks for private pages (same look as the dashboard panels).
export function LoadingBlock({ label = 'Loading…' }) {
  return (
    <div className="panel" role="status" aria-busy="true">
      <span className="sr-only">{label}</span>
      <div className="state" aria-hidden="true">
        <span className="skeleton" style={{ width: '40%', height: '1.1em' }} />
        <span className="skeleton" style={{ width: '65%' }} />
        <span className="skeleton" style={{ width: '55%' }} />
      </div>
    </div>
  )
}

export function ErrorBlock({ title, message, onRetry, children }) {
  return (
    <div className="panel" role="alert">
      <div className="state is-error">
        <h2>{title}</h2>
        <p>{message}</p>
        {onRetry && <button className="btn btn-secondary btn-sm" type="button" onClick={onRetry}>Try again</button>}
        {children}
      </div>
    </div>
  )
}
