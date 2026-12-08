// Service configuration. Components and services import from here instead of
// reading import.meta.env or hardcoding URLs.

const stripTrailingSlash = (url) => {
  let end = url.length
  while (end > 0 && url[end - 1] === '/') end--
  return url.slice(0, end)
}

// Users (Auth) service. Default matches the local compose setup documented in
// FRONTEND_ENDPOINTS.md.
export const USERS_API_URL = stripTrailingSlash(
  import.meta.env.VITE_USERS_API_URL || 'http://localhost:8001',
)

// Application service (applications, builds, env vars). Same default as the
// local compose setup in FRONTEND_ENDPOINTS.md.
export const APPLICATION_API_URL = stripTrailingSlash(
  import.meta.env.VITE_APPLICATION_API_URL || 'http://localhost:3000',
)

// Deployment service (artifacts, deployments). Same default as the local
// compose setup in FRONTEND_ENDPOINTS.md.
export const DEPLOYMENT_API_URL = stripTrailingSlash(
  import.meta.env.VITE_DEPLOYMENT_API_URL || 'http://localhost:8000',
)

// URL scheme used to OPEN a deployed application ("http" or "https"). The
// Deployment service returns only a hostname, and nothing documents which scheme
// the cluster serves, so none is assumed: when unset, hostnames are shown and
// copyable but not linked. This is unrelated to DEPLOYMENT_API_URL above.
const scheme = (import.meta.env.VITE_APPLICATION_URL_SCHEME || '')
  .trim()
  .toLowerCase()
  .split(':')[0]
export const APPLICATION_URL_SCHEME = scheme === 'http' || scheme === 'https' ? scheme : ''