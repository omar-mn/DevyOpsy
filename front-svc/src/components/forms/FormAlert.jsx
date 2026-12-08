import './FormAlert.css'

// Form-level feedback. Errors use role="alert" so screen readers announce them
// when they appear; success messages use role="status".
export default function FormAlert({ children, tone = 'error' }) {
  if (!children) return null
  return (
    <div className={`form-alert${tone === 'success' ? ' is-success' : ''}`} role={tone === 'success' ? 'status' : 'alert'}>
      {children}
    </div>
  )
}
