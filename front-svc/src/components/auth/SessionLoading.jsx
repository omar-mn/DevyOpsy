import './SessionLoading.css'

// Shown only while a stored session is being checked on first load.
export default function SessionLoading() {
  return (
    <div className="session-loading" role="status">
      <span className="spinner" aria-hidden="true" />
      Checking your session…
    </div>
  )
}
