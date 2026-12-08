import { Navigate, Outlet, useLocation } from 'react-router-dom'
import SessionLoading from '../components/auth/SessionLoading'
import { POST_AUTH_PATH } from '../routes'
import useAuth from './useAuth'

// Wraps routes meant for signed-out visitors (login, register). Signed-in
// users are sent on, back to where RequireAuth sent them from if known.
export default function GuestOnly() {
  const { status } = useAuth()
  const location = useLocation()

  if (status === 'loading') return <SessionLoading />
  if (status === 'authenticated') {
    const from = location.state?.from
    return <Navigate to={from?.pathname ? from : POST_AUTH_PATH} replace />
  }
  return <Outlet />
}
