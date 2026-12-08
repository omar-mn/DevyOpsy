import { useEffect, useRef, useState } from 'react'
import { applicationAddress } from '../../deployments/applicationUrl'
import { DEPLOYMENT_STATUS } from '../../deployments/deployments'
import './Deployments.css'

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    return false
  }
}

function CopyButton({ text, label }) {
  const [state, setState] = useState('idle') // idle | copied | failed
  const timer = useRef(null)
  useEffect(() => () => clearTimeout(timer.current), [])

  const copy = async () => {
    setState((await copyText(text)) ? 'copied' : 'failed')
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setState('idle'), 2000)
  }
  return (
    <button className="btn btn-secondary btn-sm" type="button" onClick={copy}>
      {state === 'copied' ? 'Copied' : state === 'failed' ? 'Copy failed' : label}
    </button>
  )
}

/**
 * The deployment's application address, straight from its `host`.
 * Renders nothing when the host is missing or invalid.
 * `compact`: hostname + Open link only (lists). Otherwise adds Copy and a status caveat.
 */
export default function ApplicationAddress({ deployment, compact = false }) {
  const address = applicationAddress(deployment)
  if (!address) return null
  const { host, url } = address
  const status = DEPLOYMENT_STATUS[deployment.status]
  const notHealthy = deployment.status !== 'HEALTHY'

  return (
    <div className={`app-address${compact ? ' is-compact' : ''}`}>
      <div className="app-address-row">
        <span className="app-address-host">{host}</span>
        {url && (
          <a className="btn btn-secondary btn-sm" href={url} target="_blank" rel="noopener noreferrer">
            Open application<span className="sr-only"> {host} (opens in a new tab)</span>
          </a>
        )}
        {!compact && <CopyButton text={url ?? host} label={url ? 'Copy URL' : 'Copy hostname'} />}
      </div>
      {!compact && notHealthy && (
        <p className="app-address-note">
          This hostname has been assigned, but the deployment is {status ? status.label.toLowerCase() : deployment.status}, so the application may not be reachable yet.
        </p>
      )}
      {!compact && !url && (
        <p className="app-address-note">Opening applications from here isn&rsquo;t configured, so the hostname is shown without a link.</p>
      )}
    </div>
  )
}
