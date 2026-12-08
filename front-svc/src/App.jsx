import { useEffect } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import GuestOnly from './auth/GuestOnly'
import RequireAuth from './auth/RequireAuth'
import useAuth from './auth/useAuth'
import SessionLoading from './components/auth/SessionLoading'
import WorkspaceLayout from './layouts/WorkspaceLayout'
import AccountSettingsPage from './pages/AccountSettingsPage'
import ApplicationLayout from './pages/ApplicationLayout'
import ApplicationOverviewPage from './pages/ApplicationOverviewPage'
import ApplicationsListPage from './pages/ApplicationsListPage'
import BuildsPage from './pages/BuildsPage'
import CreateApplicationPage from './pages/CreateApplicationPage'
import DashboardPage from './pages/DashboardPage'
import DeploymentDetailsPage from './pages/DeploymentDetailsPage'
import DeploymentsPage from './pages/DeploymentsPage'
import EditApplicationPage from './pages/EditApplicationPage'
import EnvVarsPage from './pages/EnvVarsPage'
import LandingPage from './pages/LandingPage'
import LoginPage from './pages/LoginPage'
import RegisterPage from './pages/RegisterPage'
import { ROUTES } from './routes'

// Client-side navigation keeps the scroll position; start new pages at the top
// (in-page #anchors are left to the browser).
function ScrollToTop() {
  const { pathname, hash } = useLocation()
  useEffect(() => {
    if (!hash) window.scrollTo(0, 0)
  }, [pathname, hash])
  return null
}

// Unknown paths (including workspace pages that do not exist yet): signed-in
// users go to their dashboard, everyone else to the landing page.
function FallbackRedirect() {
  const { status } = useAuth()
  if (status === 'loading') return <SessionLoading />
  return <Navigate to={status === 'authenticated' ? ROUTES.dashboard : ROUTES.home} replace />
}

export default function App() {
  return (
    <>
      <ScrollToTop />
      <Routes>
        <Route path={ROUTES.home} element={<LandingPage />} />
        <Route element={<GuestOnly />}>
          <Route path={ROUTES.login} element={<LoginPage />} />
          <Route path={ROUTES.register} element={<RegisterPage />} />
        </Route>
        <Route element={<RequireAuth />}>
          {/* Every private page nests inside the shared workspace layout. */}
          <Route element={<WorkspaceLayout />}>
            <Route path={ROUTES.dashboard} element={<DashboardPage />} />
            <Route path={ROUTES.applications} element={<ApplicationsListPage />} />
            <Route path={ROUTES.createApplication} element={<CreateApplicationPage />} />
            <Route path={`${ROUTES.applications}/:id`} element={<ApplicationLayout />}>
              <Route index element={<ApplicationOverviewPage />} />
              <Route path="env" element={<EnvVarsPage />} />
              <Route path="builds" element={<BuildsPage />} />
              <Route path="edit" element={<EditApplicationPage />} />
              <Route path="deployments" element={<DeploymentsPage />} />
              <Route path="deployments/:deploymentId" element={<DeploymentDetailsPage />} />
            </Route>
            <Route path={ROUTES.accountSettings} element={<AccountSettingsPage />} />
          </Route>
        </Route>
        <Route path="*" element={<FallbackRedirect />} />
      </Routes>
    </>
  )
}
