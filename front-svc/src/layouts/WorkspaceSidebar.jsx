import { Link, useLocation } from 'react-router-dom'
import Avatar from '../components/Avatar'
import Logo from '../components/Logo'
import { CloseIcon, NavIcon } from '../components/icons'
import { displayName } from '../auth/userDisplay'
import { ROUTES } from '../routes'
import { NAV_ITEMS } from './navigation'

function NavItem({ item, pathname, onNavigate }) {
  const content = (
    <>
      <NavIcon name={item.icon} />
      <span className="nav-label">{item.label}</span>
    </>
  )

  if (!item.available) {
    return (
      <li>
        <span className="nav-item is-disabled" aria-disabled="true">
          {content}
          <span className="nav-soon">Soon</span>
        </span>
      </li>
    )
  }

  const active = item.isActive(pathname)
  return (
    <li>
      <Link className={`nav-item${active ? ' is-active' : ''}`} to={item.to} aria-current={active ? 'page' : undefined} onClick={onNavigate}>
        {content}
      </Link>
    </li>
  )
}

// Sidebar content: static column on desktop, off-canvas drawer below 1024px
// (the layout owns the open state and the CSS does the rest).
export default function WorkspaceSidebar({ id, open, user, closeRef, onClose, onLogout }) {
  const { pathname } = useLocation()
  const name = displayName(user)

  return (
    <aside id={id} className={`ws-sidebar${open ? ' is-open' : ''}`} aria-label="Sidebar">
      <div className="ws-sidebar-head">
        <Logo href={ROUTES.dashboard} />
        <button ref={closeRef} className="ws-icon-btn ws-close" type="button" aria-label="Close menu" onClick={onClose}>
          <CloseIcon />
        </button>
      </div>

      <nav className="ws-nav" aria-label="Workspace">
        <ul>
          {NAV_ITEMS.map((item) => (
            <NavItem key={item.key} item={item} pathname={pathname} onNavigate={onClose} />
          ))}
        </ul>
      </nav>

      <div className="ws-account">
        <div className="ws-user">
          <Avatar name={name} src={user?.profileImage} />
          <div className="ws-user-text">
            <div className="ws-user-name">{name || 'Your account'}</div>
            {user?.email && name !== user.email && <div className="ws-user-email">{user.email}</div>}
          </div>
        </div>
        <button className="nav-item nav-logout" type="button" onClick={onLogout}>
          <NavIcon name="logout" />
          <span className="nav-label">Logout</span>
        </button>
      </div>
    </aside>
  )
}
