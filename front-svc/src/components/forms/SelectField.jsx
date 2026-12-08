import './Field.css'

// Labelled <select> with the same error/hint treatment as TextField.
export default function SelectField({ id, label, error, hint, inputRef, children, ...selectProps }) {
  const hintId = hint ? `${id}-hint` : undefined
  const errorId = error ? `${id}-error` : undefined
  const describedBy = [hintId, errorId].filter(Boolean).join(' ') || undefined

  return (
    <div className={`field${error ? ' has-error' : ''}`}>
      <label htmlFor={id}>{label}</label>
      <div className="field-control">
        <select id={id} ref={inputRef} aria-invalid={error ? 'true' : undefined} aria-describedby={describedBy} {...selectProps}>
          {children}
        </select>
      </div>
      {hint && !error && <p className="field-hint" id={hintId}>{hint}</p>}
      {error && <p className="field-error" id={errorId}>{error}</p>}
    </div>
  )
}
