import { Link } from 'react-router-dom'
import FormAlert from '../components/forms/FormAlert'
import SelectField from '../components/forms/SelectField'
import SubmitButton from '../components/forms/SubmitButton'
import TextField from '../components/forms/TextField'
import useAuthForm from '../auth/useAuthForm'
import { parseApplicationError } from '../services/errors'
import { FIELD_MAP, validateApplication } from './applicationForm'
import { APPLICATION_TYPE_LABELS } from './buildStatus'
import './Applications.css'

// Shared by Create and Edit: the same fields, the same rules. Only the initial
// values, the branch rule and what `onSubmit` sends differ.
export default function ApplicationForm({ mode, initialValues, onSubmit, submitLabel, loadingLabel, cancelTo }) {
  const editing = mode === 'edit'
  const { fieldProps, handleSubmit, formError, submitting } = useAuthForm({
    initialValues,
    fieldMap: FIELD_MAP,
    parseError: parseApplicationError,
    validate: (values) => validateApplication(values, { requireBranch: editing }),
    submit: onSubmit,
  })
  const common = { disabled: submitting }

  return (
    <form className="form" onSubmit={handleSubmit} noValidate aria-label={editing ? 'Edit application' : 'Create application'}>
      <FormAlert>{formError}</FormAlert>
      <div className="form-grid">
        <TextField
          id="app-name"
          label="Name"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          placeholder="my-app"
          hint="3–100 characters: lowercase letters, numbers and hyphens."
          {...common}
          {...fieldProps('name')}
        />
        <SelectField id="app-type" label="Application type" {...common} {...fieldProps('application_type')}>
          <option value="">Select a type</option>
          {Object.entries(APPLICATION_TYPE_LABELS).map(([value, label]) => (
            <option key={value} value={value}>{label}</option>
          ))}
        </SelectField>

        <div className="span-2">
          <TextField
            id="app-repository"
            label="Repository URL"
            type="url"
            autoComplete="off"
            spellCheck={false}
            placeholder="https://github.com/owner/repo"
            hint="HTTPS only."
            {...common}
            {...fieldProps('repository')}
          />
        </div>

        <TextField
          id="app-branch"
          label={editing ? 'Branch' : 'Branch (optional)'}
          autoComplete="off"
          spellCheck={false}
          placeholder="main"
          hint={editing ? undefined : 'Defaults to main.'}
          {...common}
          {...fieldProps('branch')}
        />
        <TextField
          id="app-port"
          label="Port"
          inputMode="numeric"
          autoComplete="off"
          placeholder="8000"
          hint="1024–65535."
          {...common}
          {...fieldProps('port')}
        />
        <TextField
          id="app-source-directory"
          label="Source directory (optional)"
          autoComplete="off"
          spellCheck={false}
          {...common}
          {...fieldProps('source_directory')}
        />
        <TextField
          id="app-requirements-file"
          label="Requirements file (optional)"
          autoComplete="off"
          spellCheck={false}
          {...common}
          {...fieldProps('requirements_file')}
        />
        <div className="span-2">
          <TextField
            id="app-run-command"
            label="Run command (optional)"
            autoComplete="off"
            spellCheck={false}
            {...common}
            {...fieldProps('run_command')}
          />
        </div>
      </div>

      <div className="form-actions">
        <SubmitButton loading={submitting} loadingLabel={loadingLabel}>{submitLabel}</SubmitButton>
        <Link className="btn btn-secondary" to={cancelTo}>Cancel</Link>
      </div>
    </form>
  )
}
