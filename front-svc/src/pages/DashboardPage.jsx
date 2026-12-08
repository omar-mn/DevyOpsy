import './DashboardPage.css'
import { EmptyPanel, ErrorPanel } from '../components/dashboard/StatePanel'
import RecentApplications, { RecentSkeleton } from '../components/dashboard/RecentApplications'
import StatsPanel, { StatsSkeleton } from '../components/dashboard/StatsPanel'
import useApplicationsOverview from '../applications/useApplicationsOverview'
import { greetingName } from '../auth/userDisplay'
import useAuth from '../auth/useAuth'
import { useDocumentTitle } from '../hooks'
import { getNavItem } from '../layouts/navigation'

// Links to pages from later groups appear only once those pages are available.
const pathIfAvailable = (key) => {
  const item = getNavItem(key)
  return item?.available ? item.to : null
}

export default function DashboardPage() {
  useDocumentTitle('Overview — DevyOpsy')
  const { user } = useAuth()
  const { status, overview, error, retry } = useApplicationsOverview()
  const name = greetingName(user)

  let body
  if (status === 'loading') {
    body = (
      <>
        <StatsSkeleton />
        <RecentSkeleton />
      </>
    )
  } else if (status === 'error') {
    body = <ErrorPanel message={error} onRetry={retry} />
  } else if (overview.total === 0) {
    body = <EmptyPanel createPath={pathIfAvailable('create')} />
  } else {
    body = (
      <>
        <StatsPanel overview={overview} />
        <RecentApplications overview={overview} listPath={pathIfAvailable('applications')} />
      </>
    )
  }

  return (
    <div className="dash">
      <header className="dash-head">
        <p className="eyebrow">Overview</p>
        <h1>{name ? `Welcome back, ${name}.` : 'Welcome back.'}</h1>
        {user?.bio && <p className="dash-bio">{user.bio}</p>}
      </header>
      <div role="region" aria-label="Applications" aria-live="polite">{body}</div>
    </div>
  )
}
