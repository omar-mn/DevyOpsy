// latest_build_status values from the Application service. This is the state of
// the most recent build only; it says nothing about deployments.
export const BUILD_STATUS = {
  NOT_BUILT: { label: 'Not built', tone: 'not-built' },
  QUEUED: { label: 'Queued', tone: 'queued' },
  BUILDING: { label: 'Building', tone: 'building' },
  READY: { label: 'Ready', tone: 'ready' },
  FAILED: { label: 'Failed', tone: 'failed' },
}

export const APPLICATION_TYPE_LABELS = {
  django: 'Django',
  flask: 'Flask',
  node: 'Node.js',
  react: 'React',
}
