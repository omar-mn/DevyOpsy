import { useEffect, useId, useRef } from 'react'
import './ConfirmDialog.css'

// Modal confirmation built on the native <dialog>: focus is trapped, Escape and
// the backdrop cancel (`tone="primary"` for non-destructive actions), and focus starts on Cancel so a stray Enter is safe.
export default function ConfirmDialog({ open, title, children, confirmLabel, busy, error, onConfirm, onCancel, tone = 'danger' }) {
  const ref = useRef(null)
  const titleId = useId()

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  return (
    <dialog
      ref={ref}
      className="confirm"
      aria-labelledby="confirm-title"
      onCancel={(event) => {
        event.preventDefault() // we close it ourselves via `open`
        if (!busy) onCancel()
      }}
      onClick={(event) => {
        if (event.target === ref.current && !busy) onCancel()
      }}
    >
      <h2 id={titleId}>{title}</h2>
      <div className="confirm-body">{children}</div>
      {error && <p className="confirm-error" role="alert">{error}</p>}
      <div className="confirm-actions">
        <button className="btn btn-secondary btn-sm" type="button" onClick={onCancel} disabled={busy} autoFocus>
          Cancel
        </button>
        <button className={`btn ${tone === 'primary' ? 'btn-primary' : 'btn-danger'} btn-sm`} type="button" onClick={onConfirm} disabled={busy} aria-busy={busy}>
          {busy && <span className="spinner" aria-hidden="true" />}
          {confirmLabel}
        </button>
      </div>
    </dialog>
  )
}
