import { useCallback, useEffect, useState } from 'react'
import { fetchBuilds } from './applicationsApi'
import { BUILD_PAGE_SIZE, POLL_INTERVAL_MS, isActiveBuild } from './builds'

const LOADING = { status: 'loading', data: null, error: null, refreshError: null }

/**
 * One page of build history. Changing application or page shows the loading
 * state; reload() refetches in place (the current rows stay visible), and the
 * list refreshes itself every few seconds while any build is queued or running.
 * Returns { status, data, error, refreshError, refreshing, reload }.
 */
export default function useBuildHistory(applicationId, offset, limit = BUILD_PAGE_SIZE) {
  const key = `${applicationId}:${offset}`
  const [state, setState] = useState({ key: null })
  const [reloads, setReloads] = useState(0)
  const reload = useCallback(() => setReloads((n) => n + 1), [])

  useEffect(() => {
    const controller = new AbortController()
    fetchBuilds(applicationId, { limit, offset, signal: controller.signal })
      .then((data) => setState({ key, reloads, status: 'ready', data, error: null, refreshError: null }))
      .catch((error) => {
        if (controller.signal.aborted) return
        // A failed refresh keeps the rows already on screen and says so.
        setState((prev) => (prev.key === key && prev.data ? { ...prev, reloads, refreshError: error } : { key, reloads, status: 'error', data: null, error, refreshError: null }))
      })
    return () => controller.abort()
  }, [applicationId, offset, limit, key, reloads])

  const current = state.key === key ? state : LOADING
  // A reload is pending until its result is stored.
  const refreshing = current.status === 'ready' && state.reloads !== reloads
  const active = current.data?.results.some(isActiveBuild) ?? false

  useEffect(() => {
    if (!active) return undefined
    const timer = setTimeout(reload, POLL_INTERVAL_MS)
    return () => clearTimeout(timer)
  }, [active, state, reload])

  return { ...current, refreshing, reload }
}
