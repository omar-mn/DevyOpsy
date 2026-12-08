import { toTimestamp } from '../utils/time'

export const RECENT_LIMIT = 5

/**
 * Reduce one page of GET /applications/ to what the dashboard shows.
 *
 * `total` is the API's own count. The recent list and the status breakdown come
 * from the applications actually returned, so the breakdown is only reported
 * (`byStatus`) when that page holds every application; otherwise it would
 * describe a subset as if it were the whole.
 */
export function buildOverview(page) {
  const apps = page.results
  const complete = page.next == null && apps.length === page.count

  const recent = [...apps]
    .sort((a, b) => toTimestamp(b.updated_at || b.created_at) - toTimestamp(a.updated_at || a.created_at))
    .slice(0, RECENT_LIMIT)

  let byStatus = null
  if (complete) {
    byStatus = { NOT_BUILT: 0, QUEUED: 0, BUILDING: 0, READY: 0, FAILED: 0 }
    for (const app of apps) {
      if (app.latest_build_status in byStatus) byStatus[app.latest_build_status] += 1
    }
  }

  return { total: page.count, complete, shown: apps.length, byStatus, recent }
}
