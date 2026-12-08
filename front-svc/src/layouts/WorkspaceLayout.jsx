import { useEffect, useRef, useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import './WorkspaceLayout.css'
import { MenuIcon } from '../components/icons'
import Logo from '../components/Logo'
import useAuth from '../auth/useAuth'
import { ROUTES } from '../routes'
import WorkspaceSidebar from './WorkspaceSidebar'

const SIDEBAR_ID = 'workspace-sidebar'
const DESKTOP = '(min-width: 1024px)'

// Shell shared by every authenticated page: sidebar (drawer on small screens),
// top bar for the menu button, and the page outlet. Mount it once, under
// <RequireAuth />, and nest private pages inside it.
export default function WorkspaceLayout() {
  const { user, logout, refreshUser } = useAuth()
  const { pathname } = useLocation()

  // The drawer is "open for" one pathname, so navigating anywhere closes it.
  const [openAt, setOpenAt] = useState(null)
  const open = openAt === pathname
  const menuRef = useRef(null)
  const closeRef = useRef(null)

  const openMenu = () => setOpenAt(pathname)
  const closeMenu = () => setOpenAt(null)

  // Login/registration responses may carry a thinner user than GET /user/.
  // If the name fields are missing, fetch the full profile once.
  const profileRequested = useRef(false)
  useEffect(() => {
    if (!user || user.full_name !== undefined || profileRequested.current) return
    profileRequested.current = true
    refreshUser().catch(() => {}) // the sidebar falls back to username/email
  }, [user, refreshUser])

  // Close on Escape; leaving drawer mode (resize to desktop) also closes it.
  useEffect(() => {
    if (!open) return undefined
    const onKey = (event) => {
      if (event.key === 'Escape') setOpenAt(null)
    }
    const menuButton = menuRef.current
    const mq = window.matchMedia(DESKTOP)
    const onChange = () => mq.matches && setOpenAt(null)
    document.addEventListener('keydown', onKey)
    mq.addEventListener('change', onChange)
    closeRef.current?.focus()
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      mq.removeEventListener('change', onChange)
      document.body.style.overflow = previousOverflow
      // Cleanup runs after the drawer has closed and the page is no longer
      // inert, so focus can go back to the button that opened it.
      menuButton?.focus()
    }
  }, [open])

  // logout() ends the session (and revokes server-side when a refresh token
  // exists); RequireAuth then sends the user to the landing page.
  const handleLogout = () => {
    logout()
  }

  return (
    <div className="ws">
      <a className="skip-link" href="#main">Skip to content</a>

      <WorkspaceSidebar
        id={SIDEBAR_ID}
        open={open}
        user={user}
        closeRef={closeRef}
        onClose={closeMenu}
        onLogout={handleLogout}
      />
      <button className={`ws-scrim${open ? ' is-open' : ''}`} type="button" tabIndex={-1} aria-hidden="true" onClick={closeMenu} />

      <div className="ws-content" inert={open}>
        <header className="ws-topbar">
          <button
            ref={menuRef}
            className="ws-icon-btn"
            type="button"
            aria-label="Open menu"
            aria-expanded={open}
            aria-controls={SIDEBAR_ID}
            onClick={openMenu}
          >
            <MenuIcon />
          </button>
          <Logo href={ROUTES.dashboard} />
        </header>
        <main id="main" className="ws-main" tabIndex={-1}>
          <Outlet />
        </main>
      </div>
    </div>
  )
}
