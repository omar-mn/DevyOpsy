import { useCallback, useEffect, useState } from 'react'
import { fetchDeployments } from './deploymentApi'
import { POLL_INTERVAL_MS, byNewest, isInProgress } from './deployments'

// A build turning READY is not a deployment: the Deployment service creates or
// updates the application's `dev` deployment a little later. After a READY build
// this polls GET /deployments/ every few seconds, for a bounded time, until the
// matching dev deployment shows up and has settled.
export const WATCH_LIMIT_MS = 2 * 60 * 1000

/** Is this dev deployment the result of `build`? Commit first; else "updated since the build finished". */
export function isDeploymentOfBuild(deployment, build) {
  if (build.commit_sha && deployment.commit_sha) return deployment.commit_sha === build.commit_sha
  const finished = Date.parse(build.finished_at)
  const updated = Date.parse(deployment.updated_at)
  return Number.isNaN(finished) || Number.isNaN(updated) ? true : updated >= finished
}

/**
 * Watches for the dev deployment of `build` (a READY build, or null).
 * phase: 'waiting' | 'found' | 'timeout' | 'error'. `deployment` is the matching one when
 * found; on timeout it is the newest dev deployment, which belongs to an earlier build.
 * check() starts a fresh bounded watch. Returns { phase, deployment, error, checking, check }.
 */
export default function useDevDeployment(applicationId, build) {
  const [runs, setRuns] = useState(0)
  const check = useCallback(() => setRuns((n) => n + 1), [])
  const key = build ? `${applicationId}:${build.request_id}:${runs}` : null
  const [state, setState] = useState({ key: null })

  useEffect(() => {
    if (!key) return undefined
    const controller = new AbortController()
    const started = Date.now()
    let timer
    let listed = false // at least one successful response
    let latest = null

    const tick = async () => {
      let settled = false
      try {
        const list = await fetchDeployments(applicationId, { signal: controller.signal })
        if (controller.signal.aborted) return
        listed = true
        const dev = list.filter((d) => d.environment === 'dev').sort(byNewest)
        const match = dev.find((d) => isDeploymentOfBuild(d, build)) ?? null
        latest = { phase: match ? 'found' : 'waiting', deployment: match ?? dev[0] ?? null, error: null }
        settled = Boolean(match) && !isInProgress(match)
      } catch (error) {
        if (controller.signal.aborted) return
        latest = { phase: latest?.phase ?? 'waiting', deployment: latest?.deployment ?? null, error }
      }
      const expired = Date.now() - started >= WATCH_LIMIT_MS
      let phase = latest.phase
      if (!settled && expired && phase !== 'found') phase = listed ? 'timeout' : 'error'
      setState({ key, ...latest, phase, done: settled || expired })
      if (!settled && !expired) timer = setTimeout(tick, POLL_INTERVAL_MS)
    }
    void tick()
    return () => {
      controller.abort()
      clearTimeout(timer)
    }
    // `build` is identified by `key`; its fields don't change for a settled build.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, applicationId])

  const current = state.key === key && key ? state : { phase: 'waiting', deployment: null, error: null, done: false }
  return { phase: current.phase, deployment: current.deployment, error: current.error, checking: Boolean(key) && !current.done, check }
}
