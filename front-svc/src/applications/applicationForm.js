// Rules and payload mapping for the create/edit application forms. The rules
// mirror what FRONTEND_ENDPOINTS.md documents for POST/PATCH /applications/;
// the backend stays the authority and its errors are shown next to the fields.

export const APPLICATION_TYPES = ['django', 'flask', 'node', 'react']

// Optional text fields: the API accepts null for "not set".
const NULLABLE = ['source_directory', 'requirements_file', 'run_command']

// API field -> form field. Backend errors may name the repository either way.
export const FIELD_MAP = {
  name: 'name',
  repository: 'repository',
  repository_url: 'repository',
  branch: 'branch',
  application_type: 'application_type',
  source_directory: 'source_directory',
  requirements_file: 'requirements_file',
  port: 'port',
  run_command: 'run_command',
}

export const EMPTY_VALUES = {
  name: '',
  application_type: '',
  repository: '',
  branch: '',
  port: '',
  source_directory: '',
  requirements_file: '',
  run_command: '',
}

/** Application (GET response) -> form values. Note `repository_url` here vs `repository` in requests. */
export function toFormValues(app) {
  return {
    name: app.name ?? '',
    application_type: app.application_type ?? '',
    repository: app.repository_url ?? '',
    branch: app.branch ?? '',
    port: app.port == null ? '' : String(app.port),
    source_directory: app.source_directory ?? '',
    requirements_file: app.requirements_file ?? '',
    run_command: app.run_command ?? '',
  }
}

export function validateApplication(values, { requireBranch = false } = {}) {
  const errors = {}
  const name = values.name.trim()
  if (!name) errors.name = 'Enter a name.'
  else if (name.length < 3 || name.length > 100) errors.name = 'Use 3 to 100 characters.'
  else if (!/^[a-z0-9-]+$/.test(name)) errors.name = 'Use lowercase letters, numbers and hyphens only.'

  if (!APPLICATION_TYPES.includes(values.application_type)) errors.application_type = 'Choose an application type.'

  const repository = values.repository.trim()
  if (!repository) errors.repository = 'Enter the repository URL.'
  else {
    let url = null
    try {
      url = new URL(repository)
    } catch {
      // handled below
    }
    if (!url || url.protocol !== 'https:' || !url.hostname) errors.repository = 'Enter a valid https:// URL.'
  }

  if (requireBranch && !values.branch.trim()) errors.branch = 'Enter a branch.'

  const port = values.port.trim()
  if (!port) errors.port = 'Enter a port.'
  else if (!/^\d+$/.test(port) || Number(port) < 1024 || Number(port) > 65535) {
    errors.port = 'Use a whole number from 1024 to 65535.'
  }
  return errors
}

/** POST body. Optional fields are left out when empty so the backend applies its defaults. */
export function buildCreatePayload(values) {
  const payload = {
    name: values.name.trim(),
    repository: values.repository.trim(),
    application_type: values.application_type,
    port: Number(values.port.trim()),
  }
  for (const key of ['branch', ...NULLABLE]) {
    const value = values[key].trim()
    if (value) payload[key] = value
  }
  return payload
}

/** PATCH body: only the fields that differ from the application as loaded. */
export function buildPatch(values, application) {
  const before = toFormValues(application)
  const patch = {}
  for (const key of Object.keys(EMPTY_VALUES)) {
    const value = values[key].trim()
    if (value === before[key].trim()) continue
    if (key === 'port') patch.port = Number(value)
    else if (NULLABLE.includes(key)) patch[key] = value === '' ? null : value
    else patch[key] = value
  }
  return patch
}
