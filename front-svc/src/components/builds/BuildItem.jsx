import BuildStatusBadge from '../BuildStatusBadge'
import { shortId, shortSha } from '../../applications/builds'
import { formatRelativeTime } from '../../utils/time'
import { Chevron, Detail } from './Detail'

export const DELIVERY_NOTE =
  'Delivery of this build request could not be confirmed, so its status may be out of date. This is not the same as a failed build.'

// One entry of GET /applications/{id}/builds/. Everything beyond request_id and
// status can be null, and is shown as unavailable when it is.
export default function BuildItem({ build, expanded, onToggle }) {
  const detailId = `build-${build.request_id}`
  const created = formatRelativeTime(build.created_at)
  const summary = [
    build.commit_sha ? `commit ${shortSha(build.commit_sha)}` : null,
    build.build_id ? `build ${shortId(build.build_id)}` : `request ${shortId(build.request_id)}`,
    created ? `created ${created}` : null,
  ].filter(Boolean).join(' · ')

  return (
    <li className="build-item">
      <button className="build-summary" type="button" aria-expanded={expanded} aria-controls={detailId} onClick={onToggle}>
        <span className="build-main">
          <BuildStatusBadge status={build.status} srPrefix="Build status: " />
          {build.delivery_uncertain && <span className="chip-uncertain" title={DELIVERY_NOTE}>Delivery uncertain</span>}
        </span>
        <span className="build-meta">{summary}</span>
        <Chevron />
        <span className="sr-only">{expanded ? 'Hide details' : 'Show details'}</span>
      </button>

      {expanded && (
        <div className="build-detail" id={detailId}>
          {build.delivery_uncertain && <p className="build-note">{DELIVERY_NOTE}</p>}
          {build.error_message && (
            <div className="build-error">
              <strong>Error</strong>
              {build.error_message}
            </div>
          )}
          {build.status === 'FAILED' && !build.error_message && (
            <p className="build-note">This build failed, and no error message was reported.</p>
          )}
          <dl className="details">
            <Detail label="Request ID">{build.request_id}</Detail>
            <Detail label="Build ID">{build.build_id ?? (build.status === 'QUEUED' ? 'Not assigned yet' : null)}</Detail>
            <Detail label="Status" mono={false}><BuildStatusBadge status={build.status} srPrefix="" /></Detail>
            <Detail label="Commit">{build.commit_sha}</Detail>
            <Detail label="Image repository">{build.image_repository}</Detail>
            <Detail label="Image tag">{build.image_tag}</Detail>
            <Detail label="Image digest">{build.image_digest}</Detail>
            <Detail label="Created" time={build.created_at} />
            <Detail label="Started" time={build.started_at} />
            <Detail label="Finished" time={build.finished_at} />
          </dl>
        </div>
      )}
    </li>
  )
}
