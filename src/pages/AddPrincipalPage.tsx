import { useNavigate, useSearchParams } from 'react-router'
import { notifySuccess } from '../components/ui/notify'
import { AppShell, PageHeader } from '../components/layout/AppShell'
import { PrincipalForm } from '../components/principals/PrincipalForm'
import { BackLink } from '../components/ui/BackLink'
import { addPrincipal, useSchools } from '../data/schoolStore'

// Built from a screenshot while Figma's API limit was reached; spacing is
// scaled from that image rather than read from the design file.

export function AddPrincipalPage() {
  const navigate = useNavigate()
  const schools = useSchools()
  // "Add Principal" on a school's page links here with ?school=CODE to preselect it.
  const [searchParams] = useSearchParams()
  const preselected = schools.find((s) => s.code === searchParams.get('school'))?.code ?? ''

  return (
    <AppShell title="Principal Management">
      <BackLink to="/principals" label="Back to Principal Listing" className="mt-4" />
      <div className="mt-5.5">
        <PageHeader title="Add Principal" description="Create a principal login account linked to a school." />
      </div>

      <PrincipalForm
        initialValues={{ schoolCode: preselected, name: '', email: '' }}
        withPassword
        plain
        submitLabel="Create Principal Account"
        cancelTo="/principals"
        onSubmit={(v) => {
          // TODO: send to the backend instead of the in-memory store.
          addPrincipal(v.schoolCode, {
            name: v.name,
            email: v.email,
            status: 'active',
            created: new Date().toISOString().slice(0, 10),
          })
          notifySuccess('Principal Added', `Principal ${v.name} was added.`)
          navigate('/principals')
        }}
      />
    </AppShell>
  )
}
