import { useCallback, useEffect, useState } from 'react'
import { POLL_INTERVAL_MS } from './deployments'

const LOADING = { status: 'loading', data: null, error: null, refreshError: null }

/**
 * Like useRequest, but reload() refetches in place (current data stays on
 * screen) and, while `active` is true, it reloads itself every few seconds.
 * Changing `key` shows the loading state again. `load` must be stable.
 * Returns { status, data, error, refreshError, refreshing, reload }.
 */
export default function useLiveRequest(load, key, active = false) {
  const [state, setState] = useState({ key: null })
  const [reloads, setReloads] = useState(0)
  const reload = useCallback(() => setReloads((n) => n + 1), [])

  useEffect(() => {
    const controller = new AbortController()
    load(controller.signal)
      .then((data) => setState({ key, reloads, status: 'ready', data, error: null, refreshError: null }))
      .catch((error) => {
        if (controller.signal.aborted) return
        // A failed refresh keeps what is on screen and says so.
        setState((prev) => (prev.key === key && prev.data ? { ...prev, reloads, refreshError: error } : { key, reloads, status: 'error', data: null, error, refreshError: null }))
      })
    return () => controller.abort()
  }, [load, key, reloads])

  const current = state.key === key ? state : LOADING
  const refreshing = current.status === 'ready' && state.reloads !== reloads

  useEffect(() => {
    if (!active) return undefined
    const timer = setTimeout(reload, POLL_INTERVAL_MS)
    return () => clearTimeout(timer)
  }, [active, state, reload])

  return { ...current, refreshing, reload }
}
