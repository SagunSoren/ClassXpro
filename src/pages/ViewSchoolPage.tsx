import { useState } from 'react'
import { notifySuccess } from '../components/ui/notify'
import { Link, useParams } from 'react-router'
import arrowRightWhiteIcon from '../assets/icons/arrow-right-white.svg'
import editIcon from '../assets/icons/edit-dark.svg'
import powerDangerIcon from '../assets/icons/power-danger.svg'
import powerSuccessIcon from '../assets/icons/power-success.svg'
import userIcon from '../assets/icons/user-primary.svg'
import schoolLogo from '../assets/school-logo-placeholder.png'
import { AppShell, PageHeader } from '../components/layout/AppShell'
import { BackLink } from '../components/ui/BackLink'
import { Button, buttonClasses } from '../components/ui/Button'
import { ConfirmDialog } from '../components/ui/ConfirmDialog'
import { DetailCard, DetailField, DetailFields } from '../components/ui/DetailCard'
import { StatusBadge } from '../components/ui/StatusBadge'
import { setSchoolStatus, useSchool } from '../data/schoolStore'
import type { School } from '../data/schools'

// Built from a screenshot while Figma's API limit was reached; spacing is
// scaled from that image rather than read from the design file.

export function ViewSchoolPage() {
  const { code } = useParams()
  const school = useSchool(code)

  return (
    <AppShell title="School Management">
      <BackLink to="/schools" label="Back to All Schools" className="mt-4" />
      {school ? (
        <SchoolDetails school={school} />
      ) : (
        <div className="mt-6">
          <PageHeader title="School not found" description={`There is no school with the code "${code}".`} />
        </div>
      )}
    </AppShell>
  )
}

function SchoolDetails({ school }: { school: School }) {
  const isActive = school.status === 'active'
  const [confirming, setConfirming] = useState(false)

  function confirmStatusChange() {
    setSchoolStatus(school.code, isActive ? 'inactive' : 'active')
    notifySuccess(isActive ? 'School Deactivated' : 'School Activated', `School ${school.name} was ${isActive ? 'deactivated' : 'activated'}.`)
    setConfirming(false)
  }

  return (
    <>
      {/* Header */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-4">
          <img
            src={school.logo ?? schoolLogo}
            alt=""
            className="size-12.5 shrink-0 rounded-control border border-line bg-surface object-contain p-0.5"
          />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <h1 className="text-title font-semibold text-ink">{school.name}</h1>
              <StatusBadge status={school.status} />
            </div>
            <p className="mt-0.5 text-body text-copy">
              Code: {school.code} · Academic Year: {school.academicYear}
            </p>
          </div>
        </div>

        {/* Phones: Edit + Deactivate side by side, Open Workspace full width below. */}
        <div className="grid w-full grid-cols-2 gap-3 sm:flex sm:w-auto sm:flex-wrap sm:gap-3.75">
          <Link to={`/schools/${school.code}/edit`} className={buttonClasses({ variant: 'secondary', size: 'lg' })}>
            <span className="flex size-5 items-center justify-center">
              <img src={editIcon} alt="" />
            </span>
            Edit School
          </Link>
          <Button
            variant={isActive ? 'danger-soft' : 'success-soft'}
            size="lg"
            onClick={() => setConfirming(true)}
          >
            <span className="flex size-5 items-center justify-center">
              <img src={isActive ? powerDangerIcon : powerSuccessIcon} alt="" />
            </span>
            {isActive ? 'Deactivate' : 'Activate'}
          </Button>
          <Link to={`/schools/${school.code}/workspace`} className={`${buttonClasses({ size: 'lg' })} col-span-2`}>
            Open School Workspace
            <span className="flex size-6 items-center justify-center">
              <img src={arrowRightWhiteIcon} alt="" className="rotate-90" />
            </span>
          </Link>
        </div>
      </div>

      {/* Profile + summary */}
      <div className="mt-6 grid gap-5.5 lg:grid-cols-[598fr_480fr]">
        <DetailCard title="School Profile" className="lg:min-h-68.5">
          <DetailFields>
            <DetailField label="Contact Person">{school.contactPerson}</DetailField>
            <DetailField label="Phone">{school.phone || '—'}</DetailField>
            <DetailField label="Email">{school.email}</DetailField>
            <DetailField label="Weekly Off Days">{school.weeklyOffDays}</DetailField>
            <DetailField label="Address">{school.address}</DetailField>
          </DetailFields>
        </DetailCard>

        <DetailCard title="School Data Summary" className="lg:min-h-68.5">
          <dl className="mt-3">
            <SummaryRow label="Classes & Sections" value={school.summary.classesAndSections} />
            <SummaryRow label="Teachers" value={school.summary.teachers} />
            <SummaryRow label="Students" value={school.summary.students} />
            <SummaryRow label="Absence Reminder Days" value={school.summary.absenceReminderDays || 'Never'} />
          </dl>
        </DetailCard>
      </div>

      {/* Principal accounts */}
      <section className="mt-5.5 overflow-hidden rounded-card border border-line bg-surface">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line py-3 pr-4 pl-4 sm:pr-4.75 sm:pl-6">
          <h2 className="text-subheading font-semibold text-ink">Principal Accounts ({school.principals.length})</h2>
          <Link
            to={`/principals/new?school=${school.code}`}
            className={buttonClasses({ variant: 'soft', size: 'lg-caption' })}
          >
            <span className="flex size-4.5 items-center justify-center">
              <img src={userIcon} alt="" className="size-4" />
            </span>
            Add Principal
          </Link>
        </div>

        {/* Phones: one card per principal instead of a wide table. */}
        <ul className="divide-y divide-line md:hidden">
          {school.principals.map((principal) => (
            <li key={principal.email} className="flex flex-col gap-1.5 p-4 text-caption text-copy">
              <div className="flex items-center justify-between gap-3">
                <span className="truncate text-body font-semibold text-ink-strong">{principal.name}</span>
                <StatusBadge status={principal.status} />
              </div>
              <p className="truncate">{principal.email}</p>
              <p className="text-muted">Created {principal.created}</p>
            </li>
          ))}
          {school.principals.length === 0 && <li className="p-6 text-center text-body text-muted">No principal accounts yet.</li>}
        </ul>

        <div className="hidden overflow-x-auto md:block">
          <table className="w-full min-w-[720px] table-fixed text-left text-caption text-copy">
            <colgroup>
              <col className="w-[329px]" />
              <col className="w-[323px]" />
              <col />
              <col className="w-[160px]" />
            </colgroup>
            <thead className="border-b border-line bg-canvas">
              <tr className="h-9.5 font-semibold">
                <th className="pl-6">Principal Name</th>
                <th>Email (Login ID)</th>
                <th>Status</th>
                <th className="pr-4.75 text-right">Created</th>
              </tr>
            </thead>
            <tbody>
              {school.principals.map((principal) => (
                <tr key={principal.email} className="h-13 border-b-[0.5px] border-line last:border-b-0">
                  <td className="truncate pl-6 text-body font-semibold text-ink-strong">{principal.name}</td>
                  <td className="truncate">{principal.email}</td>
                  <td>
                    <StatusBadge status={principal.status} />
                  </td>
                  <td className="pr-4.75 text-right">{principal.created}</td>
                </tr>
              ))}
              {school.principals.length === 0 && (
                <tr className="h-13">
                  <td colSpan={4} className="text-center text-body text-muted">
                    No principal accounts yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <ConfirmDialog
        open={confirming}
        tone={isActive ? 'danger' : 'primary'}
        title={`${isActive ? 'Deactivate' : 'Activate'} ${school.name}?`}
        confirmLabel={isActive ? 'Deactivate School' : 'Activate School'}
        onConfirm={confirmStatusChange}
        onCancel={() => setConfirming(false)}
      >
        {isActive
          ? 'Deactivating this school prevents its Principal, Teachers, and Students from logging in. All existing school data and attendance records will be retained.'
          : 'Activating this school will restore login access for active Principals, Teachers, and Students.'}
      </ConfirmDialog>
    </>
  )
}

function SummaryRow({ label, value }: { label: string; value: number | string }) {
  return (
    <div className="flex h-10.5 items-center justify-between border-b border-line text-body-sm last:border-b-0">
      <dt className="text-copy">{label}</dt>
      <dd className="text-ink-strong">{value}</dd>
    </div>
  )
}
