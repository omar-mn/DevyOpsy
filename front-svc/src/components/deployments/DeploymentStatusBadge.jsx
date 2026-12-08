import '../BuildStatusBadge.css'
import { DEPLOYMENT_STATUS } from '../../deployments/deployments'

// Deployment status (PENDING, SYNCING, HEALTHY, FAILED), same visual language as
// the build badge but its own labels. Text always carries the meaning.
export default function DeploymentStatusBadge({ status, srPrefix = 'Deployment status: ' }) {
  const known = DEPLOYMENT_STATUS[status]
  return (
    <span className={`build-status is-${known ? known.tone : 'unknown'}`}>
      {srPrefix && <span className="sr-only">{srPrefix}</span>}
      {known ? known.label : status || 'Unknown'}
    </span>
  )
}
