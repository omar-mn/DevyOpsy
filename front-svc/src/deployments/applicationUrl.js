import { APPLICATION_URL_SCHEME } from '../config/env'

// The deployed application's address comes only from a deployment's `host`.
// Nothing here builds a hostname, adds a port or path, or picks a scheme: the
// scheme is the configured one, and without it there is no link.

// Dot-separated DNS labels (letters, digits, inner hyphens). Rejects schemes,
// paths, ports, spaces and anything else that could make an unsafe or odd link.
const HOSTNAME = /^(?=.{1,253}$)[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?(\.[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?)*$/i

/** { host, url } for a deployment, or null when `host` is missing or not a hostname. `url` is null when no scheme is configured. */
export function applicationAddress(deployment, scheme = APPLICATION_URL_SCHEME) {
  const host = typeof deployment?.host === 'string' ? deployment.host.trim() : ''
  if (!HOSTNAME.test(host)) return null
  return { host, url: scheme ? `${scheme}://${host}` : null }
}
