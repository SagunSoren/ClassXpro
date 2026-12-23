import { useState } from 'react'
import { notifySuccess } from '../components/ui/notify'
import { Link, useParams } from 'react-router'
import editIcon from '../assets/icons/edit-dark.svg'
import powerDangerIcon from '../assets/icons/power-danger.svg'
import powerSuccessIcon from '../assets/icons/power-success.svg'
import schoolLogo from '../assets/school-logo-placeholder.png'
import { AppShell, PageHeader } from '../components/layout/AppShell'
import { ResetPasswordDialog } from '../components/principals/ResetPasswordDialog'
import { BackLink } from '../components/ui/BackLink'
import { Button, buttonClasses } from '../components/ui/Button'
import { ConfirmDialog } from '../components/ui/ConfirmDialog'
import { DetailCard, DetailField, DetailFields } from '../components/ui/DetailCard'
import { setPrincipalStatus, usePrincipal } from '../data/schoolStore'

// Built from a screenshot while Figma's API limit was reached; spacing is
// scaled from that image rather than read from the design file.

export function ViewPrincipalPage() {
  const { email } = useParams()
  const match = usePrincipal(email)

  return (
    <AppShell title="Principal Management">
      <BackLink to="/principals" label="Back to Principal Listing" className="mt-4" />
      {match ? (
        <PrincipalDetails {...match} />
      ) : (
        <div className="mt-6">
          <PageHeader title="Principal not found" description={`There is no principal account with the login "${email}".`} />
        </div>
      )}
    </AppShell>
  )
}

function PrincipalDetails({ principal, school }: NonNullable<ReturnType<typeof usePrincipal>>) {
  const isActive = principal.status === 'active'
  const [confirming, setConfirming] = useState(false)
  const [resettingPassword, setResettingPassword] = useState(false)
  const basePath = `/principals/${encodeURIComponent(principal.email)}`

  function confirmStatusChange() {
    setPrincipalStatus(principal.email, isActive ? 'inactive' : 'active')
    notifySuccess(isActive ? 'Principal Deactivated' : 'Principal Activated', `Principal ${principal.name} was ${isActive ? 'deactivated' : 'activated'}.`)
    setConfirming(false)
  }

  return (
    <div>
      {/* Header: name + actions, aligned to the card below */}
      <div className="mt-5.5 flex flex-wrap items-center justify-between gap-x-4 gap-y-7 sm:gap-y-4">
        <div className="relative min-w-0">
          <div className="flex items-center gap-2.5">
            <span
              className={`size-2 shrink-0 rounded-full ${isActive ? 'bg-success' : 'bg-danger'}`}
              title={isActive ? 'Active' : 'Inactive'}
            >
              <span className="sr-only">{isActive ? 'Active' : 'Inactive'}</span>
            </span>
            <h1 className="truncate text-title font-semibold text-ink">{principal.name}</h1>
          </div>
          <p className="mt-0.5 truncate pl-4.5 text-body text-copy">{principal.email}</p>
        </div>

        <div className="grid w-full grid-cols-2 gap-3 sm:flex sm:w-auto sm:flex-wrap">
          <Link to={`${basePath}/edit`} className={`${buttonClasses({ variant: 'secondary', size: 'lg' })} min-w-30.75`}>
            <span className="flex size-5 items-center justify-center">
              <img src={editIcon} alt="" />
            </span>
            Edit
          </Link>
          <Button variant="secondary" size="lg" className="min-w-30.75" onClick={() => setResettingPassword(true)}>
            Reset Password
          </Button>
          <Button variant={isActive ? 'danger-soft' : 'success-soft'} size="lg" className="col-span-2" onClick={() => setConfirming(true)}>
            <span className="flex size-5 items-center justify-center">
              <img src={isActive ? powerDangerIcon : powerSuccessIcon} alt="" />
            </span>
            {isActive ? 'Deactivate' : 'Activate'}
          </Button>
        </div>
      </div>

      <DetailCard variant="plain" title="Principal Account Information" className="mt-8">
        <DetailFields>
          <DetailField label="Full Name">{principal.name}</DetailField>
          <DetailField label="Login Email">{principal.email}</DetailField>
          <DetailField label="Mapped School">
            <Link to={`/schools/${school.code}`} className="inline-flex max-w-full items-center gap-1.5 hover:underline">
              <img src={school.logo ?? schoolLogo} alt="" className="size-4.5 shrink-0 object-contain" />
              <span className="truncate">
                {school.name} ({school.code})
              </span>
            </Link>
          </DetailField>
          <DetailField label="Created Date">{principal.created}</DetailField>
        </DetailFields>
      </DetailCard>

      <ResetPasswordDialog
        open={resettingPassword}
        accountName={principal.name}
        onClose={() => setResettingPassword(false)}
        onUpdate={() => {
          // TODO: send the new password to the backend; it is not stored in the browser.
          notifySuccess('Password Updated', `Password for principal ${principal.name} was updated.`)
        }}
      />

      <ConfirmDialog
        open={confirming}
        tone={isActive ? 'danger' : 'primary'}
        title={`${isActive ? 'Deactivate' : 'Activate'} ${principal.name}?`}
        confirmLabel={isActive ? 'Deactivate Principal' : 'Activate Principal'}
        onConfirm={confirmStatusChange}
        onCancel={() => setConfirming(false)}
      >
        {isActive
          ? `Deactivating this principal account prevents ${principal.name} from logging in. Their account and records will be retained.`
          : `Activating this principal account will restore login access for ${principal.name}.`}
      </ConfirmDialog>
    </div>
  )
}
