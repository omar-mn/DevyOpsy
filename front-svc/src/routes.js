// Route paths in one place.
export const ROUTES = {
  home: '/',
  login: '/login',
  register: '/register',
  // Authenticated workspace (see layouts/navigation.js).
  dashboard: '/dashboard',
  applications: '/applications',
  createApplication: '/applications/new',
  accountSettings: '/settings',
}

// Where a user lands after signing in or registering.
export const POST_AUTH_PATH = ROUTES.dashboard

// Per-application pages: /applications/:id, /applications/:id/env, /applications/:id/edit
export const applicationPath = (id, section = '') =>
  `${ROUTES.applications}/${encodeURIComponent(id)}${section ? `/${section}` : ''}`
