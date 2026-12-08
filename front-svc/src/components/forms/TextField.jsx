import './Field.css'

// Labelled input with inline error text. `trailing` is an optional control
// placed inside the input (the password visibility toggle).
export default function TextField({ id, label, error, hint, trailing, inputRef, multiline = false, ...inputProps }) {
  const Control = multiline ? 'textarea' : 'input'
  const hintId = hint ? `${id}-hint` : undefined
  const errorId = error ? `${id}-error` : undefined
  const describedBy = [hintId, errorId].filter(Boolean).join(' ') || undefined

  return (
    <div className={`field${error ? ' has-error' : ''}${trailing ? ' has-trailing' : ''}`}>
      <label htmlFor={id}>{label}</label>
      <div className="field-control">
        <Control
          id={id}
          ref={inputRef}
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={describedBy}
          {...inputProps}
        />
        {trailing}
      </div>
      {hint && !error && <p className="field-hint" id={hintId}>{hint}</p>}
      {error && <p className="field-error" id={errorId}>{error}</p>}
    </div>
  )
}
