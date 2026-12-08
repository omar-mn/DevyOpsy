import './AuthLayout.css'
import { Link } from 'react-router-dom'
import Logo from '../Logo'
import { ROUTES } from '../../routes'

const FLOW = ['Repository', 'Container image', 'Registry', 'Kubernetes via GitOps']

// Shared shell for the login and registration pages: intro on the left,
// form panel on the right (stacked on small screens).
export default function AuthLayout({ eyebrow, title, lede, footer, children }) {
  return (
    <div className="auth-page">
      <a className="skip-link" href="#main">Skip to content</a>
      <header className="auth-header">
        <div className="container auth-header-inner">
          <Logo href={ROUTES.home} />
          <Link className="auth-back" to={ROUTES.home}>Back to home</Link>
        </div>
      </header>

      <main id="main" className="container auth-main">
        <div className="auth-intro">
          <p className="eyebrow">{eyebrow}</p>
          <h1>{title}</h1>
          <p className="lede">{lede}</p>
          <ol className="auth-flow" aria-hidden="true">
            {FLOW.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
        </div>

        <div className="auth-panel">
          {children}
          <p className="auth-switch">{footer}</p>
        </div>
      </main>
    </div>
  )
}
