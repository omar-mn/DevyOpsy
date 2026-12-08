import { ROUTES } from '../routes'

// Workspace navigation, in display order. Logout is an action, not a route, so
// the sidebar renders it separately.
//
// `available: false` items are shown disabled ("Soon") because their page does
// not exist yet. To light one up, build its page, register its <Route> inside
// the WorkspaceLayout route in App.jsx, and flip `available` to true.

const trim = (path) => path.replace(/\/+$/, '') || '/'

export const NAV_ITEMS = [
  {
    key: 'overview',
    label: 'Overview',
    to: ROUTES.dashboard,
    icon: 'overview',
    available: true,
    isActive: (path) => trim(path) === ROUTES.dashboard,
  },
  {
    key: 'applications',
    label: 'Applications',
    to: ROUTES.applications,
    icon: 'applications',
    available: true,
    // Includes the detail pages (/applications/:id/...) but not the create page.
    isActive: (path) => {
      const p = trim(path)
      return p === ROUTES.applications || (p.startsWith(`${ROUTES.applications}/`) && p !== ROUTES.createApplication)
    },
  },
  {
    key: 'create',
    label: 'Create Application',
    to: ROUTES.createApplication,
    icon: 'create',
    available: true,
    isActive: (path) => trim(path) === ROUTES.createApplication,
  },
  {
    key: 'settings',
    label: 'Account Settings',
    to: ROUTES.accountSettings,
    icon: 'settings',
    available: true,
    isActive: (path) => trim(path) === ROUTES.accountSettings,
  },
]

export const getNavItem = (key) => NAV_ITEMS.find((item) => item.key === key)
