import { useNavigate, useOutletContext } from 'react-router-dom'
import { updateApplication } from '../applications/applicationsApi'
import { buildPatch, toFormValues } from '../applications/applicationForm'
import ApplicationForm from '../applications/ApplicationForm'
import '../applications/Applications.css'
import { NoChangesError } from '../auth/useAuthForm'
import { useDocumentTitle } from '../hooks'
import { applicationPath } from '../routes'

export default function EditApplicationPage() {
  const { application, setApplication } = useOutletContext()
  useDocumentTitle(`Edit ${application.name} — DevyOpsy`)
  const navigate = useNavigate()

  // Sends only the fields that changed, then refreshes the shared application
  // data with the response before returning to the details page.
  const handleSubmit = async (values) => {
    const patch = buildPatch(values, application)
    if (Object.keys(patch).length === 0) throw new NoChangesError()
    const updated = await updateApplication(application.id, patch)
    setApplication(updated)
    navigate(applicationPath(application.id), { state: { notice: 'Changes saved.' } })
  }

  return (
    <div className="panel form-panel">
      <div className="panel-head"><h2>Edit application</h2></div>
      <div className="panel-body">
        <ApplicationForm
          mode="edit"
          initialValues={toFormValues(application)}
          onSubmit={handleSubmit}
          submitLabel="Save changes"
          loadingLabel="Saving…"
          cancelTo={applicationPath(application.id)}
        />
      </div>
    </div>
  )
}
