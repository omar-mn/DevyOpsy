import './Dashboard.css'

const CELLS = (overview) => [
  { key: 'total', label: 'Applications', value: overview.total, total: true },
  ...(overview.byStatus
    ? [
        { key: 'ready', label: 'Build ready', value: overview.byStatus.READY },
        { key: 'progress', label: 'Build in progress', value: overview.byStatus.QUEUED + overview.byStatus.BUILDING },
        { key: 'failed', label: 'Build failed', value: overview.byStatus.FAILED },
        { key: 'not-built', label: 'Not built', value: overview.byStatus.NOT_BUILT },
      ]
    : []),
]

export function StatsSkeleton() {
  return (
    <div className="panel" aria-busy="true">
      <div className="stats">
        {[0, 1, 2, 3, 4].map((i) => (
          <div className="stat" key={i}>
            <span className="skeleton" style={{ width: '60%', height: '0.7em' }} />
            <span className="skeleton" style={{ width: '36%', height: '1.6rem', marginTop: 10 }} />
          </div>
        ))}
      </div>
    </div>
  )
}

// Total comes straight from the API's `count`. The status breakdown is derived
// from the returned applications and only shown when they are all there.
export default function StatsPanel({ overview }) {
  const cells = CELLS(overview)
  return (
    <section className="panel" aria-label="Applications summary">
      <div className="stats" style={{ '--stat-count': cells.length }}>
        {cells.map((cell) => (
          <div className={`stat${cell.total ? ' is-total' : ''}`} key={cell.key}>
            <div className="stat-k">{cell.label}</div>
            <div className="stat-v">{cell.value}</div>
          </div>
        ))}
      </div>
      {!overview.byStatus && (
        <p className="panel-note">
          Build breakdown is hidden: only the first {overview.shown} of {overview.total} applications were loaded.
        </p>
      )}
    </section>
  )
}
