import { Link, useNavigate } from 'react-router-dom'
import { createApplication } from '../applications/applicationsApi'
import { EMPTY_VALUES, buildCreatePayload } from '../applications/applicationForm'
import ApplicationForm from '../applications/ApplicationForm'
import '../applications/Applications.css'
import { useDocumentTitle } from '../hooks'
import { ROUTES, applicationPath } from '../routes'

export default function CreateApplicationPage() {
  useDocumentTitle('Create application — DevyOpsy')
  const navigate = useNavigate()

  // On success, open the new application's page.
  const handleSubmit = async (values) => {
    const application = await createApplication(buildCreatePayload(values))
    navigate(applicationPath(application.id), { state: { notice: 'Application created.' } })
  }

  return (
    <div>
      <header className="page-head">
        <div>
          <Link className="back-link" to={ROUTES.applications}>← Applications</Link>
          <p className="eyebrow">New application</p>
          <h1>Create Application</h1>
          <p className="page-lede">Point DevyOpsy at a repository and tell it how the application runs.</p>
        </div>
      </header>
      <div className="panel form-panel">
        <div className="panel-body">
          <ApplicationForm
            mode="create"
            initialValues={EMPTY_VALUES}
            onSubmit={handleSubmit}
            submitLabel="Create Application"
            loadingLabel="Creating…"
            cancelTo={ROUTES.applications}
          />
        </div>
      </div>
    </div>
  )
}
