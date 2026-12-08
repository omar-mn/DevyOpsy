import { formatDateTime, formatRelativeTime } from '../../utils/time'

// One label/value row inside a <dl className="details">. Missing values are
// shown as such rather than hidden, so absent data is visible, not mistaken for a bug.
// Pass `time` (an ISO timestamp or null) instead of children for date fields.
export function Detail({ label, children, time, mono = true }) {
  const content = time !== undefined ? (time ? <Time value={time} /> : null) : children
  const empty = content == null || content === ''
  return (
    <>
      <dt>{label}</dt>
      <dd className={`${mono && time === undefined ? 'mono' : ''}${empty ? ' is-empty' : ''}`}>{empty ? 'Not available' : content}</dd>
    </>
  )
}

export function Time({ value }) {
  if (!value) return null
  const relative = formatRelativeTime(value)
  return <time dateTime={value} title={formatDateTime(value)}>{formatDateTime(value)}{relative && ` (${relative})`}</time>
}

export function Chevron() {
  return (
    <svg className="build-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <path d="M6 9l6 6 6-6" />
    </svg>
  )
}
