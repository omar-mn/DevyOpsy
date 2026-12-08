import './BuildStatusBadge.css'
import { BUILD_STATUS } from '../applications/buildStatus'

// Latest *build* status of an application (NOT_BUILT, QUEUED, BUILDING, READY,
// FAILED). Deployment status is a different thing and gets its own component.
// The label is always text, so meaning never depends on colour alone.
// `srPrefix` is the screen-reader-only lead-in; pass '' where the context already says it.
export default function BuildStatusBadge({ status, srPrefix = 'Latest build: ' }) {
  const known = BUILD_STATUS[status]
  const tone = known ? known.tone : 'unknown'
  return (
    <span className={`build-status is-${tone}`}>
      {srPrefix && <span className="sr-only">{srPrefix}</span>}
      {known ? known.label : 'Unknown'}
    </span>
  )
}
