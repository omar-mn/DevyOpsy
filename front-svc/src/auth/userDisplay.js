// Presentation helpers for the User object (GET /user/).

const clean = (value) => (typeof value === 'string' ? value.trim() : '')

export function displayName(user) {
  if (!user) return ''
  return clean(user.full_name) || clean(`${clean(user.first_name)} ${clean(user.last_name)}`) || clean(user.username) || clean(user.email)
}

/** Short name for greetings. */
export function greetingName(user) {
  if (!user) return ''
  return clean(user.first_name) || clean(user.username) || clean(user.full_name) || ''
}

export function initials(name) {
  const parts = clean(name).split(/\s+/).filter(Boolean)
  if (parts.length === 0) return '?'
  const letters = parts.length === 1 ? parts[0].slice(0, 2) : parts[0][0] + parts[parts.length - 1][0]
  return letters.toUpperCase()
}
