import { useCallback, useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'

export function useDocumentTitle(title) {
  useEffect(() => {
    document.title = title
  }, [title])
}

/**
 * Run `load(signal)` on mount and whenever `key` changes (or retry() is called).
 * Returns { status: 'loading' | 'ready' | 'error', data, error, retry, setData }.
 * `load` must be stable (useCallback); `key` identifies what is being loaded.
 */
export function useRequest(load, key = '') {
  const [attempt, setAttempt] = useState(0)
  const requestKey = `${key}#${attempt}`
  const [result, setResult] = useState({ key: null })

  useEffect(() => {
    const controller = new AbortController()
    load(controller.signal)
      .then((data) => setResult({ key: requestKey, status: 'ready', data, error: null }))
      .catch((error) => {
        if (controller.signal.aborted) return // superseded or unmounted
        setResult({ key: requestKey, status: 'error', data: null, error })
      })
    return () => controller.abort()
  }, [load, requestKey])

  const retry = useCallback(() => setAttempt((n) => n + 1), [])
  const setData = useCallback((data) => setResult((r) => ({ ...r, data })), [])
  const current = result.key === requestKey ? result : { status: 'loading', data: null, error: null }
  return { ...current, retry, setData }
}

/**
 * One-off message handed over through navigation state (e.g. "Application
 * created."). Read once, then removed from history so a reload does not repeat it.
 */
export function useFlashNotice() {
  const location = useLocation()
  const navigate = useNavigate()
  const [notice] = useState(() => location.state?.notice ?? '')
  useEffect(() => {
    // Once the state is cleared this is a no-op, so it cannot loop.
    if (location.state?.notice) navigate(`${location.pathname}${location.search}`, { replace: true, state: null })
  }, [location, navigate])
  return notice
}
