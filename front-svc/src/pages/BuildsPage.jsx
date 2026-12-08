import { useCallback, useEffect, useRef, useState } from 'react'
import { useOutletContext, useSearchParams } from 'react-router-dom'
import { fetchApplication, fetchBuilds, triggerBuild } from '../applications/applicationsApi'
import { BUILD_STATUS } from '../applications/buildStatus'
import { BUILD_PAGE_SIZE, describeBuildError, isActiveBuild, shortId } from '../applications/builds'
import useBuildHistory from '../applications/useBuildHistory'
import '../applications/Applications.css'
import ArtifactItem from '../components/builds/ArtifactItem'
import DeploymentResult from '../components/deployments/DeploymentResult'
import BuildItem from '../components/builds/BuildItem'
import '../components/builds/Builds.css'
import FormAlert from '../components/forms/FormAlert'
import { ErrorBlock, LoadingBlock } from '../components/PageState'
import { fetchArtifacts } from '../deployments/deploymentApi'
import { byNewest } from '../deployments/deployments'
import useDevDeployment from '../deployments/useDevDeployment'
import { useDocumentTitle, useRequest } from '../hooks'
import { getErrorMessage } from '../services/errors'
import { toTimestamp } from '../utils/time'

// Toggle one id in a Set kept in state.
const toggled = (set, id) => {
  const next = new Set(set)
  if (next.has(id)) next.delete(id)
  else next.add(id)
  return next
}

export default function BuildsPage() {
  const { application, setApplication } = useOutletContext()
  useDocumentTitle(`Builds · ${application.name} — DevyOpsy`)

  const [params, setParams] = useSearchParams()
  const page = Math.max(1, Number.parseInt(params.get('page') ?? '1', 10) || 1)
  const offset = (page - 1) * BUILD_PAGE_SIZE
  const goTo = (next) => setParams(next <= 1 ? {} : { page: String(next) })

  const history = useBuildHistory(application.id, offset)
  const loadArtifacts = useCallback((signal) => fetchArtifacts(application.id, { signal }), [application.id])
  const artifacts = useRequest(loadArtifacts, String(application.id))

  // The latest completed build, read once on load (independent of the page being viewed), so a
  // build that finished before this page opened still gets its deployment result.
  const loadLatestBuilds = useCallback((signal) => fetchBuilds(application.id, { limit: BUILD_PAGE_SIZE, offset: 0, signal }), [application.id])
  const latestBuilds = useRequest(loadLatestBuilds, String(application.id))
  const latestCompleted = latestBuilds.data?.results.filter((b) => !isActiveBuild(b)).sort(byNewest)[0]
  const alreadyReady = latestCompleted?.status === 'READY' ? latestCompleted : null

  const [openBuilds, setOpenBuilds] = useState(() => new Set())
  const [openArtifacts, setOpenArtifacts] = useState(() => new Set())

  // --- Trigger ---------------------------------------------------------------
  const [triggering, setTriggering] = useState(false)
  const [notice, setNotice] = useState('')
  const [triggerError, setTriggerError] = useState('')
  const inFlight = useRef(false)

  const handleBuild = async () => {
    if (inFlight.current) return
    inFlight.current = true
    setTriggering(true)
    setNotice('')
    setTriggerError('')
    try {
      const accepted = await triggerBuild(application.id)
      const label = BUILD_STATUS[accepted.status]?.label ?? accepted.status
      // The 202 only says the request was accepted; the status shown is whatever it reported.
      setNotice(`Build request ${shortId(accepted.request_id)} accepted. Status: ${label}. This list updates while the build runs.`)
      setApplication({ ...application, latest_build_status: accepted.status })
      if (page === 1) history.reload()
      else goTo(1)
    } catch (error) {
      setTriggerError(describeBuildError(error))
    } finally {
      inFlight.current = false
      setTriggering(false)
    }
  }

  // --- When a running build settles, refresh what depends on it ---------------
  const builds = history.data?.results
  const active = builds?.some(isActiveBuild) ?? false
  // A build that was queued/running and is now READY starts the watch for its dev deployment.
  const activeIds = builds ? builds.filter(isActiveBuild).map((b) => b.request_id).join(',') : null
  const [seenActive, setSeenActive] = useState({ app: application.id, ids: null, ready: null })
  const sameApp = seenActive.app === application.id
  if (activeIds !== null && (activeIds !== seenActive.ids || !sameApp)) {
    const before = new Set(sameApp ? (seenActive.ids ?? '').split(',').filter(Boolean) : [])
    const nowReady = builds.find((b) => before.has(b.request_id) && b.status === 'READY')
    setSeenActive({ app: application.id, ids: activeIds, ready: nowReady ?? (sameApp ? seenActive.ready : null) })
  }
  // A READY transition seen on this page wins; otherwise the latest completed build, if READY.
  const readyBuild = (sameApp ? seenActive.ready : null) ?? alreadyReady
  const watch = useDevDeployment(application.id, readyBuild)

  const wasActive = useRef(false)
  const { retry: reloadArtifacts } = artifacts
  useEffect(() => {
    if (wasActive.current && !active) {
      reloadArtifacts() // a finished build may have produced an artifact
      fetchApplication(application.id).then(setApplication).catch(() => {}) // keep the header badge current
    }
    wasActive.current = active
  }, [active, application.id, setApplication, reloadArtifacts])

  // --- Build history panel -----------------------------------------------------
  let historyBody
  if (history.status === 'loading') historyBody = <LoadingBlock label="Loading builds…" />
  else if (history.status === 'error') {
    historyBody = <ErrorBlock title="Couldn't load build history" message={getErrorMessage(history.error)} onRetry={history.reload} />
  } else if (history.data.count === 0) {
    historyBody = (
      <div className="state">
        <h2>No builds yet</h2>
        <p>Use Build application to build <span className="mono">{application.branch}</span> from the repository.</p>
      </div>
    )
  } else if (history.data.results.length === 0) {
    historyBody = (
      <div className="state">
        <h2>This page is empty</h2>
        <p>There are {history.data.count} builds, but none on page {page}.</p>
        <button className="btn btn-secondary btn-sm" type="button" onClick={() => goTo(1)}>Go to the first page</button>
      </div>
    )
  } else {
    const { count, previous, next, results } = history.data
    historyBody = (
      <>
        {history.refreshError && <FormAlert>Couldn&rsquo;t refresh. Showing the last data received.</FormAlert>}
        <ul className="build-list">
          {results.map((build) => (
            <BuildItem
              key={build.request_id}
              build={build}
              expanded={openBuilds.has(build.request_id)}
              onToggle={() => setOpenBuilds((s) => toggled(s, build.request_id))}
            />
          ))}
        </ul>
        {(previous || next) && (
          <nav className="pager" aria-label="Build history pagination">
            <span>Showing {offset + 1}–{offset + results.length} of {count}</span>
            <div className="pager-actions">
              <button className="btn btn-secondary btn-sm" type="button" disabled={!previous} onClick={() => goTo(page - 1)}>Previous</button>
              <button className="btn btn-secondary btn-sm" type="button" disabled={!next} onClick={() => goTo(page + 1)}>Next</button>
            </div>
          </nav>
        )}
      </>
    )
  }

  // --- Artifacts panel -----------------------------------------------------------
  let artifactsBody
  if (artifacts.status === 'loading') artifactsBody = <LoadingBlock label="Loading artifacts…" />
  else if (artifacts.status === 'error') {
    artifactsBody = <ErrorBlock title="Couldn't load artifacts" message={getErrorMessage(artifacts.error)} onRetry={artifacts.retry} />
  } else if (artifacts.data.length === 0) {
    artifactsBody = (
      <div className="state">
        <h2>No artifacts yet</h2>
        <p>Artifacts are the images produced by builds. None exist for this application yet.</p>
      </div>
    )
  } else {
    const byBuildId = new Map((builds ?? []).filter((b) => b.build_id).map((b) => [b.build_id, b]))
    const sorted = [...artifacts.data].sort((a, b) => toTimestamp(b.created_at) - toTimestamp(a.created_at))
    artifactsBody = (
      <ul className="build-list">
        {sorted.map((artifact) => (
          <ArtifactItem
            key={artifact.id}
            artifact={artifact}
            build={byBuildId.get(artifact.build_id)}
            expanded={openArtifacts.has(artifact.id)}
            onToggle={() => setOpenArtifacts((s) => toggled(s, artifact.id))}
          />
        ))}
      </ul>
    )
  }

  return (
    <div className="stack">
      <FormAlert tone="success">{notice}</FormAlert>
      <FormAlert>{triggerError}</FormAlert>
      {readyBuild && <DeploymentResult applicationId={application.id} watch={watch} />}

      <section className="panel" aria-labelledby="builds-title">
        <div className="panel-head">
          <h2 id="builds-title">Build history{history.status === 'ready' ? ` (${history.data.count})` : ''}</h2>
          <div className="head-actions">
            <button className="btn btn-secondary btn-sm" type="button" onClick={history.reload} disabled={history.status === 'loading' || history.refreshing}>
              {history.refreshing && history.status === 'ready' ? 'Refreshing…' : 'Refresh'}
            </button>
            <button className="btn btn-primary btn-sm" type="button" onClick={handleBuild} disabled={triggering} aria-busy={triggering}>
              {triggering ? 'Requesting build…' : 'Build application'}
            </button>
          </div>
        </div>
        <p className="panel-intro-row">
          Builds branch <span className="mono">{application.branch}</span> of the repository into an image.
        </p>
        <div aria-live="polite">{historyBody}</div>
      </section>

      <section className="panel" aria-labelledby="artifacts-title">
        <div className="panel-head">
          <h2 id="artifacts-title">Artifacts{artifacts.status === 'ready' ? ` (${artifacts.data.length})` : ''}</h2>
          <div className="head-actions">
            <button className="btn btn-secondary btn-sm" type="button" onClick={artifacts.retry} disabled={artifacts.status === 'loading'}>Refresh</button>
          </div>
        </div>
        <p className="panel-intro-row">Images produced by this application&rsquo;s builds, from the Deployment service.</p>
        <div aria-live="polite">{artifactsBody}</div>
      </section>
    </div>
  )
}
