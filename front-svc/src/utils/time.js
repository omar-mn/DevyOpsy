const relative = new Intl.RelativeTimeFormat('en', { numeric: 'auto' })
const dateFormat = new Intl.DateTimeFormat('en', { year: 'numeric', month: 'short', day: 'numeric' })

export const toTimestamp = (value) => {
  const time = Date.parse(value)
  return Number.isNaN(time) ? 0 : time
}

/** "just now", "3 hours ago", "yesterday", or a date once it is over a week old. '' if unparseable. */
export function formatRelativeTime(value, now = Date.now()) {
  const time = Date.parse(value)
  if (Number.isNaN(time)) return ''
  const seconds = Math.round((time - now) / 1000)
  const abs = Math.abs(seconds)
  if (abs < 45) return 'just now'
  if (abs < 3600) return relative.format(Math.round(seconds / 60), 'minute')
  if (abs < 86400) return relative.format(Math.round(seconds / 3600), 'hour')
  if (abs < 7 * 86400) return relative.format(Math.round(seconds / 86400), 'day')
  return dateFormat.format(time)
}

const dateTimeFormat = new Intl.DateTimeFormat('en', { year: 'numeric', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })

/** "Nov 6, 2026, 3:04 PM", or '' if unparseable. */
export function formatDateTime(value) {
  const time = Date.parse(value)
  return Number.isNaN(time) ? '' : dateTimeFormat.format(time)
}
