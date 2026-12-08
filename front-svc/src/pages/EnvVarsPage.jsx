import { useCallback, useEffect, useRef, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { fetchEnvVars, saveEnvVars } from '../applications/applicationsApi'
import '../applications/Applications.css'
import FormAlert from '../components/forms/FormAlert'
import { EyeIcon, EyeOffIcon } from '../components/icons'
import { ErrorBlock, LoadingBlock } from '../components/PageState'
import '../components/forms/Field.css'
import '../components/dashboard/Dashboard.css'
import { useRequest } from '../hooks'
import { getErrorMessage, parseApplicationError } from '../services/errors'

const MAX_VARS = 100 // documented backend limit

let nextRowId = 0
const makeRow = (key = '', value = '', fresh = false) => ({ id: ++nextRowId, key, value, visible: false, fresh })
const toRows = (vars) => Object.entries(vars).map(([key, value]) => makeRow(key, typeof value === 'string' ? value : String(value ?? '')))
const signature = (rows) => JSON.stringify(rows.map((row) => [row.key.trim(), row.value]))

// Empty and duplicate names are the only name rules the backend documents.
function validateRows(rows) {
  const errors = {}
  const seen = new Map()
  for (const row of rows) {
    const key = row.key.trim()
    if (!key) {
      errors[row.id] = 'Enter a name.'
      continue
    }
    if (seen.has(key)) {
      errors[row.id] = 'Names must be unique.'
      errors[seen.get(key)] = errors[seen.get(key)] || 'Names must be unique.'
    } else seen.set(key, row.id)
  }
  return errors
}

function EnvEditor({ applicationId, initialVars }) {
  const [rows, setRows] = useState(() => toRows(initialVars))
  const [savedSignature, setSavedSignature] = useState(() => signature(toRows(initialVars)))
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')
  const [justSaved, setJustSaved] = useState(false)
  const inFlight = useRef(false)
  const dirty = signature(rows) !== savedSignature

  // Closing or reloading the tab with unsaved edits asks for confirmation.
  // (In-app navigation is not intercepted; see the README.)
  useEffect(() => {
    if (!dirty) return undefined
    const warn = (event) => {
      event.preventDefault()
      event.returnValue = ''
    }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])

  const update = (id, patch) => {
    setRows((current) => current.map((row) => (row.id === id ? { ...row, ...patch, fresh: false } : row)))
    setErrors((current) => {
      if (!(id in current)) return current
      const { [id]: _cleared, ...rest } = current
      return rest
    })
    setFormError('')
  }

  const addRow = () => {
    setRows((current) => [...current, makeRow('', '', true)])
    setFormError('')
  }
  const removeRow = (id) => {
    setRows((current) => current.filter((row) => row.id !== id))
    setErrors({})
    setFormError('')
  }

  // PUT replaces the whole set, so the complete current list is always sent.
  const save = async () => {
    if (inFlight.current) return
    const found = validateRows(rows)
    if (Object.keys(found).length > 0) {
      setErrors(found)
      setFormError('')
      return
    }
    const vars = {}
    for (const row of rows) vars[row.key.trim()] = row.value

    inFlight.current = true
    setSaving(true)
    setFormError('')
    setJustSaved(false)
    try {
      const stored = await saveEnvVars(applicationId, vars)
      const next = toRows(stored)
      setRows(next)
      setSavedSignature(signature(next))
      setErrors({})
      setJustSaved(true)
    } catch (error) {
      setFormError(parseApplicationError(error).formError)
    } finally {
      inFlight.current = false
      setSaving(false)
    }
  }

  const atLimit = rows.length >= MAX_VARS

  return (
    <section className="panel" aria-labelledby="env-title">
      <div className="panel-head">
        <h2 id="env-title">Environment variables</h2>
        <span className="panel-meta">{rows.length} of {MAX_VARS}</span>
      </div>
      <div className="panel-body stack">
        <p className="panel-intro">
          Saving replaces the application&rsquo;s entire set of variables with the list below. Changes are stored
          now but are not applied to a running deployment until it is redeployed.
        </p>
        <FormAlert>{formError}</FormAlert>
        <FormAlert tone="success">{justSaved && !dirty ? 'Environment variables saved.' : ''}</FormAlert>

        {rows.length === 0 ? (
          <p className="env-empty">No environment variables yet.</p>
        ) : (
          <ul className="env-list">
            {rows.map((row, index) => {
              const error = errors[row.id]
              return (
                <li key={row.id} className="env-row">
                  <div className={`field${error ? ' has-error' : ''}`}>
                    <label className="sr-only" htmlFor={`env-key-${row.id}`}>Name of variable {index + 1}</label>
                    <div className="field-control">
                      <input
                        id={`env-key-${row.id}`}
                        className="mono"
                        value={row.key}
                        placeholder="NAME"
                        autoComplete="off"
                        autoCapitalize="none"
                        spellCheck={false}
                        autoFocus={row.fresh}
                        aria-invalid={error ? 'true' : undefined}
                        aria-describedby={error ? `env-err-${row.id}` : undefined}
                        disabled={saving}
                        onChange={(event) => update(row.id, { key: event.target.value })}
                      />
                    </div>
                    {error && <p className="field-error" id={`env-err-${row.id}`}>{error}</p>}
                  </div>
                  <div className="field has-trailing">
                    <label className="sr-only" htmlFor={`env-value-${row.id}`}>Value of variable {index + 1}</label>
                    <div className="field-control">
                      <input
                        id={`env-value-${row.id}`}
                        className="mono"
                        type={row.visible ? 'text' : 'password'}
                        value={row.value}
                        placeholder="value"
                        autoComplete="off"
                        spellCheck={false}
                        disabled={saving}
                        onChange={(event) => update(row.id, { value: event.target.value })}
                      />
                      <button
                        className="field-toggle"
                        type="button"
                        aria-label={`${row.visible ? 'Hide' : 'Show'} value of ${row.key.trim() || `variable ${index + 1}`}`}
                        aria-pressed={row.visible}
                        onClick={() => setRows((current) => current.map((r) => (r.id === row.id ? { ...r, visible: !r.visible } : r)))}
                      >
                        {row.visible ? <EyeOffIcon /> : <EyeIcon />}
                      </button>
                    </div>
                  </div>
                  <button className="btn btn-secondary btn-sm env-remove" type="button" disabled={saving} onClick={() => removeRow(row.id)}>
                    Remove<span className="sr-only"> {row.key.trim() || `variable ${index + 1}`}</span>
                  </button>
                </li>
              )
            })}
          </ul>
        )}

        <div className="env-footer">
          <button className="btn btn-secondary btn-sm" type="button" onClick={addRow} disabled={saving || atLimit}>
            Add variable
          </button>
          {atLimit && <span className="panel-meta">Limit of {MAX_VARS} variables reached.</span>}
        </div>
      </div>
      <div className="env-save">
        <button className="btn btn-primary btn-sm" type="button" onClick={save} disabled={saving || !dirty} aria-busy={saving}>
          {saving && <span className="spinner" aria-hidden="true" />}
          {saving ? 'Saving…' : 'Save changes'}
        </button>
        {dirty && !saving && <span className="panel-meta">Unsaved changes</span>}
      </div>
    </section>
  )
}

export default function EnvVarsPage() {
  const { application } = useOutletContext()
  const load = useCallback((signal) => fetchEnvVars(application.id, { signal }), [application.id])
  const { status, data, error, retry } = useRequest(load, String(application.id))

  if (status === 'loading') return <LoadingBlock label="Loading environment variables…" />
  if (status === 'error') {
    return <ErrorBlock title="Couldn't load environment variables" message={getErrorMessage(error)} onRetry={retry} />
  }
  return <EnvEditor applicationId={application.id} initialVars={data} />
}
