import './SubmitButton.css'

export default function SubmitButton({ loading, loadingLabel, children }) {
  return (
    <button className="btn btn-primary submit-btn" type="submit" disabled={loading} aria-busy={loading}>
      {loading && <span className="spinner" aria-hidden="true" />}
      {loading ? loadingLabel : children}
    </button>
  )
}
