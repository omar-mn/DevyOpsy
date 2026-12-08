import { useRef, useState } from 'react'
import { parseDrfError } from '../services/errors'

/** Throw from `submit` when there is nothing to send; the form shows "No changes to save." */
export class NoChangesError extends Error {}

/**
 * Shared behaviour for the login and registration forms: controlled values,
 * client validation, API error mapping, single submission, focus on the first
 * error.
 *
 * @param initialValues  { fieldName: '' } - its key order is the focus order
 * @param validate       (values) => { fieldName: 'message' }, empty when valid
 * @param submit         async (values) => void; throws on failure
 * @param fieldMap       API field name -> form field name
 * @param parseError     (error, fieldMap) => { fieldErrors, formError }; defaults to
 *                       the DRF parser, pass parseApplicationError for the Application service
 */
export default function useAuthForm({ initialValues, validate, submit, fieldMap, parseError = parseDrfError }) {
  const [values, setValues] = useState(initialValues)
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const inFlight = useRef(false)
  const fields = useRef({})

  const focusFirstError = (found) => {
    const first = Object.keys(initialValues).find((name) => found[name])
    if (first) fields.current[first]?.focus()
  }

  const fieldProps = (name) => ({
    name,
    value: values[name],
    error: errors[name],
    inputRef: (node) => {
      fields.current[name] = node
    },
    onChange: (event) => {
      const { value } = event.target
      setValues((current) => ({ ...current, [name]: value }))
      setErrors((current) => {
        if (!current[name]) return current
        const { [name]: _removed, ...rest } = current
        return rest
      })
      setFormError('')
    },
  })

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (inFlight.current) return

    const clientErrors = validate(values)
    if (Object.keys(clientErrors).length > 0) {
      setErrors(clientErrors)
      setFormError('')
      focusFirstError(clientErrors)
      return
    }

    inFlight.current = true
    setSubmitting(true)
    setErrors({})
    setFormError('')
    try {
      await submit(values)
    } catch (error) {
      if (error instanceof NoChangesError) {
        setFormError('No changes to save.')
        return
      }
      const parsed = parseError(error, fieldMap)
      setErrors(parsed.fieldErrors)
      setFormError(parsed.formError)
      focusFirstError(parsed.fieldErrors)
    } finally {
      inFlight.current = false
      setSubmitting(false)
    }
  }

  // Back to a clean form (e.g. clear password fields after success).
  const reset = (next = initialValues) => {
    setValues(next)
    setErrors({})
    setFormError('')
  }

  return { values, fieldProps, handleSubmit, formError, submitting, reset }
}
