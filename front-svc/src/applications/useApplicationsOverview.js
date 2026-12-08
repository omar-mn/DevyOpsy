import { useCallback, useEffect, useState } from 'react'
import { getErrorMessage } from '../services/errors'
import { fetchApplications, MAX_PAGE_SIZE } from './applicationsApi'
import { buildOverview } from './overview'

const LOADING = { status: 'loading', overview: null, error: '' }

/**
 * One request for the dashboard: the largest page the API allows, so the total,
 * recent list and status breakdown all come from the same response.
 * Returns { status: 'loading' | 'ready' | 'error', overview, error, retry }.
 */
export default function useApplicationsOverview() {
  const [state, setState] = useState(LOADING)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    fetchApplications({ limit: MAX_PAGE_SIZE, signal: controller.signal })
      .then((page) => setState({ status: 'ready', overview: buildOverview(page), error: '' }))
      .catch((error) => {
        if (controller.signal.aborted) return // unmounted or superseded
        setState({ status: 'error', overview: null, error: getErrorMessage(error) })
      })
    return () => controller.abort()
  }, [attempt])

  const retry = useCallback(() => {
    setState(LOADING)
    setAttempt((n) => n + 1)
  }, [])

  return { ...state, retry }
}
