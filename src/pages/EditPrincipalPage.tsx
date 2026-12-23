import { useNavigate, useParams } from 'react-router'
import { notifySuccess } from '../components/ui/notify'
import { AppShell, PageHeader } from '../components/layout/AppShell'
import { PrincipalForm } from '../components/principals/PrincipalForm'
import { BackLink } from '../components/ui/BackLink'
import { updatePrincipal, usePrincipal } from '../data/schoolStore'

// Built from a screenshot while Figma's API limit was reached; spacing is
// scaled from that image rather than read from the design file.

const principalPath = (email: string) => `/principals/${encodeURIComponent(email)}`

export function EditPrincipalPage() {
  const navigate = useNavigate()
  const { email } = useParams()
  const match = usePrincipal(email)

  if (!match) {
    return (
      <AppShell title="Principal Management">
        <BackLink to="/principals" label="Back to Principal Listing" className="mt-4" />
        <div className="mt-6">
          <PageHeader title="Principal not found" description={`There is no principal account with the login "${email}".`} />
        </div>
      </AppShell>
    )
  }

  const { principal, school } = match
  const detailsPath = principalPath(principal.email)

  return (
    <AppShell title="Principal Management">
      <BackLink to={detailsPath} label="Back to Principal Details" className="mt-4" />
      <div className="mt-5.5">
        <PageHeader title="Edit Principal" description="Update principal details and school mapping." />
      </div>

      <PrincipalForm
        // Keyed so the form resets if you navigate straight to another principal's edit page.
        key={principal.email}
        initialValues={{ schoolCode: school.code, name: principal.name, email: principal.email }}
        withPassword={false}
        plain
        currentEmail={principal.email}
        submitLabel="Save Changes"
        cancelTo={detailsPath}
        onSubmit={(v) => {
          // TODO: send to the backend instead of the in-memory store.
          updatePrincipal(principal.email, v.schoolCode, { name: v.name, email: v.email })
          notifySuccess('Principal Updated', `Principal ${v.name} was updated.`)
          navigate(principalPath(v.email))
        }}
      />
    </AppShell>
  )
}
