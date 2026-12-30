import { useState, type ReactNode } from 'react'
import { notifySuccess } from '../components/ui/notify'
import { Link, useParams } from 'react-router'
import editIcon from '../assets/icons/edit-dark.svg'
import powerDangerIcon from '../assets/icons/power-danger.svg'
import powerSuccessIcon from '../assets/icons/power-success.svg'
import userIcon from '../assets/icons/user-primary.svg'
import schoolLogo from '../assets/school-logo-placeholder.png'
import { AppShell, PageHeader } from '../components/layout/AppShell'
import { BackLink } from '../components/ui/BackLink'
import { Button, buttonClasses } from '../components/ui/Button'
import { ConfirmDialog } from '../components/ui/ConfirmDialog'
import { StatusBadge } from '../components/ui/StatusBadge'
import { StatusDot } from '../components/ui/StatusDot'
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
  // The card shows the main (first active, else first) principal.
  const principal = school.principals.find((p) => p.status === 'active') ?? school.principals[0]
  const [confirming, setConfirming] = useState(false)

  function confirmStatusChange() {
    setSchoolStatus(school.code, isActive ? 'inactive' : 'active')
    notifySuccess(
      isActive ? 'School Deactivated' : 'School Activated',
      `School ${school.name} was ${isActive ? 'deactivated' : 'activated'}.`,
    )
    setConfirming(false)
  }

  return (
    <>
      {/* Header */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-4">
          <span className="flex">
            <StatusDot status={school.status} />
          </span>
          <img
            src={school.logo ?? schoolLogo}
            alt=""
            className="size-12.5 shrink-0 rounded-control border border-line bg-surface object-contain p-0.5"
          />
          <div className="min-w-0">
            <h1 className="text-title font-semibold text-ink">{school.name}</h1>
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
          <Button variant={isActive ? 'danger-soft' : 'success-soft'} size="lg" onClick={() => setConfirming(true)}>
            <span className="flex size-5 items-center justify-center">
              <img src={isActive ? powerDangerIcon : powerSuccessIcon} alt="" />
            </span>
            {isActive ? 'Deactivate' : 'Activate'}
          </Button>
          <Link
            to={`/schools/${school.code}/workspace`}
            className="col-span-2 inline-flex h-control-lg items-center justify-center gap-3 rounded-control bg-linear-to-r from-primary to-[#1ba1e2] px-4 text-body font-semibold text-white shadow-[0_4px_12px_rgb(27_91_196/0.25)] transition-opacity hover:opacity-90"
          >
            Open School Workspace
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
              <path
                d="M3.5 10h13M12 5.5l4.5 4.5-4.5 4.5"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </Link>
        </div>
      </div>

      <SchoolHero school={school} />

      {/* Profile + summary */}
      <div className="mt-6 grid gap-5 lg:grid-cols-[598fr_340fr]">
        <InfoCard icon={<BuildingIcon />} title="School Profile">
          <InfoFields>
            <InfoField label="Academic Year">{school.academicYear}</InfoField>
            <InfoField label="Weekly Off Days">{school.weeklyOffDays}</InfoField>
            <InfoField label="Board & Affiliation">{school.board || '—'}</InfoField>
            <InfoField label="Established / Website">
              {[school.establishedYear, school.website].filter(Boolean).join(' · ') || '—'}
            </InfoField>
            <InfoField label="Address" wide>
              {school.address}
            </InfoField>
          </InfoFields>
        </InfoCard>

        <InfoCard title="School Data Summary">
          <dl className="mt-1 divide-y divide-line">
            <SummaryRow label="Classes & Sections" value={school.summary.classesAndSections} />
            <SummaryRow label="Teachers" value={school.summary.teachers} />
            <SummaryRow label="Students" value={school.summary.students} />
            <SummaryRow
              label="Absence Reminder Days"
              value={
                school.summary.absenceReminderDays
                  ? `${school.summary.absenceReminderDays} day${school.summary.absenceReminderDays === 1 ? '' : 's'}`
                  : 'Never'
              }
            />
          </dl>
        </InfoCard>
      </div>

      {/* Principal + director */}
      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <InfoCard icon={<UserCheckIcon />} title="Principal's Information" subtitle="Principal">
          {principal ? (
            <InfoFields>
              <InfoField label="Name">{principal.name}</InfoField>
              <InfoField label="Qualification">{principal.qualification || '—'}</InfoField>
              <InfoField label="Email">{principal.email}</InfoField>
              <InfoField label="Phone">{principal.phone || '—'}</InfoField>
            </InfoFields>
          ) : (
            <p className="mt-5 text-body text-copy">No principal account yet.</p>
          )}
        </InfoCard>

        <InfoCard
          icon={<UserCogIcon />}
          iconTone="success"
          title="Director's Information"
          subtitle={school.director?.designation || 'Director'}
        >
          {school.director ? (
            <InfoFields>
              <InfoField label="Name">{school.director.name}</InfoField>
              <InfoField label="Qualification">{school.director.qualification || '—'}</InfoField>
              <InfoField label="Email">{school.director.email || '—'}</InfoField>
              <InfoField label="Phone">{school.director.phone || '—'}</InfoField>
            </InfoFields>
          ) : (
            <p className="mt-5 text-body text-copy">No director details added yet.</p>
          )}
        </InfoCard>
      </div>

      {/* Principal accounts */}
      <section className="mt-5 overflow-hidden rounded-card border border-line bg-surface">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line py-3 pr-4 pl-4 sm:pr-4.75 sm:pl-6">
          <h2 className="text-subheading font-semibold text-ink">Principal Accounts ({school.principals.length})</h2>
          <Link to={`/principals/new?school=${school.code}`} className={buttonClasses({ variant: 'soft', size: 'lg' })}>
            <span className="flex size-4.5 items-center justify-center">
              <img src={userIcon} alt="" className="size-4" />
            </span>
            Add Principal
          </Link>
        </div>

        {/* Phones: one card per principal instead of a wide table. */}
        <ul className="divide-y divide-line md:hidden">
          {school.principals.map((principal) => (
            <li key={principal.email} className="flex flex-col gap-1.5 p-4 text-body text-copy">
              <div className="flex items-center justify-between gap-3">
                <span className="truncate text-body font-semibold text-ink-strong">{principal.name}</span>
                <StatusBadge status={principal.status} />
              </div>
              <p className="truncate">{principal.email}</p>
              <div className="flex items-center justify-between gap-3">
                <p className="text-muted">Created {principal.created}</p>
                <Link
                  to={`/principals/${encodeURIComponent(principal.email)}`}
                  className={buttonClasses({ variant: 'secondary', size: 'xs' })}
                  aria-label={`View profile of ${principal.name}`}
                >
                  View profile
                </Link>
              </div>
            </li>
          ))}
          {school.principals.length === 0 && (
            <li className="p-6 text-center text-body text-muted">No principal accounts yet.</li>
          )}
        </ul>

        <div className="hidden overflow-x-auto md:block">
          <table className="w-full min-w-[720px] table-fixed text-left text-body text-copy">
            <colgroup>
              <col className="w-[34%]" />
              <col className="w-[36%]" />
              <col />
              <col className="w-[150px]" />
            </colgroup>
            <thead className="border-b border-line bg-canvas">
              <tr className="h-11 font-semibold">
                <th className="pl-6">Principal Name</th>
                <th>Email (Login ID)</th>
                <th>Created</th>
                <th className="pr-4.75 text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {school.principals.map((principal) => (
                <tr key={principal.email} className="h-15 border-b-[0.5px] border-line last:border-b-0">
                  <td className="pl-6">
                    <div className="flex min-w-0 items-center gap-2">
                      <StatusDot status={principal.status} />
                      <span className="truncate text-label font-medium text-ink-strong">{principal.name}</span>
                    </div>
                  </td>
                  <td className="truncate">{principal.email}</td>
                  <td>{principal.created}</td>
                  <td className="pr-4.75 text-right">
                    <Link
                      to={`/principals/${encodeURIComponent(principal.email)}`}
                      className={buttonClasses({ variant: 'secondary', size: 'md' })}
                      aria-label={`View profile of ${principal.name}`}
                    >
                      View profile
                    </Link>
                  </td>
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
    <div className="flex h-12 items-center justify-between text-label">
      <dt className="text-copy">{label}</dt>
      <dd className="font-semibold text-ink-strong">{value}</dd>
    </div>
  )
}

/** Blue banner with the big logo, status/code/board badges, name, address and contact links. */
function SchoolHero({ school }: { school: School }) {
  const board = [school.board, school.affiliationNumber].filter(Boolean).join(' · ')
  const website = school.website
    ? school.website.startsWith('http')
      ? school.website
      : `https://${school.website}`
    : ''
  return (
    <section
      className="mt-6 flex flex-col gap-5 rounded-card p-4 text-white shadow-[0_6px_16px_rgb(27_91_196/0.25)] sm:flex-row sm:items-center sm:p-3.5"
      style={{
        backgroundImage:
          'radial-gradient(rgb(255 255 255 / 0.14) 1px, transparent 1px), linear-gradient(to right, var(--color-primary), #3b82f6)',
        backgroundSize: '14px 14px, auto',
      }}
    >
      <div className="flex size-28 shrink-0 items-center justify-center rounded-card bg-surface p-2.5 max-sm:mx-auto sm:size-32">
        <img src={school.logo ?? schoolLogo} alt="" className="max-h-full max-w-full object-contain" />
      </div>
      <div className="min-w-0">
        <div className="flex flex-wrap gap-2 text-caption font-semibold">
          <span className="inline-flex items-center gap-1.5 rounded-control border border-white/40 bg-white/15 px-2 py-0.5">
            <span
              aria-hidden="true"
              className={`size-2 rounded-full ${school.status === 'active' ? 'bg-success-border' : 'bg-danger-solid'}`}
            />
            {school.status === 'active' ? 'Active' : 'Inactive'}
          </span>
          <span className="rounded-control border border-white/40 bg-white/15 px-2 py-0.5">{school.code}</span>
          {board && <span className="rounded-control border border-white/40 bg-white/15 px-2 py-0.5">{board}</span>}
        </div>
        <h2 className="mt-2 text-title leading-tight font-bold">{school.name}</h2>
        <p className="mt-1.5 text-body text-white/90">{school.address}</p>
        <div className="mt-3 flex flex-wrap gap-x-7 gap-y-2 text-body">
          {school.phone && (
            <a
              href={`tel:${school.phone.replace(/\s/g, '')}`}
              className="inline-flex items-center gap-2 hover:underline"
            >
              <PhoneIcon />
              {school.phone}
            </a>
          )}
          {school.email && (
            <a href={`mailto:${school.email}`} className="inline-flex min-w-0 items-center gap-2 hover:underline">
              <MailIcon />
              <span className="truncate">{school.email}</span>
            </a>
          )}
          {website && (
            <a
              href={website}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-w-0 items-center gap-2 font-semibold hover:underline"
            >
              <GlobeIcon />
              <span className="truncate">{school.website}</span>
            </a>
          )}
        </div>
      </div>
    </section>
  )
}

function InfoCard({
  icon,
  iconTone = 'primary',
  title,
  subtitle,
  children,
}: {
  icon?: ReactNode
  iconTone?: 'primary' | 'success'
  title: string
  subtitle?: string
  children: ReactNode
}) {
  return (
    <section className="rounded-card border border-line bg-surface px-5 pt-4 pb-6 sm:px-6">
      <div className="flex items-center gap-3 border-b border-line pb-3.5">
        {icon && (
          <span
            className={`flex size-9 shrink-0 items-center justify-center rounded-control ${iconTone === 'success' ? 'bg-success-bg text-success' : 'bg-primary-50 text-primary'}`}
          >
            {icon}
          </span>
        )}
        <div className="min-w-0">
          <h2 className="text-subheading font-semibold text-ink">{title}</h2>
          {subtitle && <p className="truncate text-caption text-copy">{subtitle}</p>}
        </div>
      </div>
      {children}
    </section>
  )
}

function InfoFields({ children }: { children: ReactNode }) {
  return <dl className="mt-5 grid gap-x-6 gap-y-5 sm:grid-cols-2">{children}</dl>
}

function InfoField({ label, children, wide = false }: { label: string; children: ReactNode; wide?: boolean }) {
  return (
    <div className={`min-w-0 ${wide ? 'sm:col-span-2' : ''}`}>
      <dt className="text-micro font-medium tracking-wide text-copy uppercase">{label}</dt>
      <dd className="mt-1 text-body font-medium break-words text-ink-strong">{children}</dd>
    </div>
  )
}

const iconProps = {
  width: 18,
  height: 18,
  viewBox: '0 0 20 20',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.5,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true,
}

function BuildingIcon() {
  return (
    <svg {...iconProps}>
      <path d="M3.5 17.5v-12l6-3v15M9.5 6.5l7 2.5v8.5M2 17.5h16M6 8h1M6 11h1M6 14h1M12.5 11h1.5M12.5 14h1.5" />
    </svg>
  )
}

function UserCheckIcon() {
  return (
    <svg {...iconProps}>
      <circle cx="8" cy="6.5" r="3.25" />
      <path d="M2.5 17c0-3 2.5-5.25 5.5-5.25 1.2 0 2.3.35 3.2.95M12.75 15l1.75 1.75 3.5-3.5" />
    </svg>
  )
}

function UserCogIcon() {
  return (
    <svg {...iconProps}>
      <circle cx="8" cy="6.5" r="3.25" />
      <path d="M2.5 17c0-3 2.5-5.25 5.5-5.25 1 0 1.9.25 2.7.7" />
      <circle cx="15" cy="14.5" r="1.6" />
      <path d="M15 11.25v1.65M15 16.1v1.65M12.2 12.9l1.4.8M16.4 15.3l1.4.8M12.2 16.1l1.4-.8M16.4 13.7l1.4-.8" />
    </svg>
  )
}

function PhoneIcon() {
  return (
    <svg {...iconProps}>
      <path d="M4.5 2.75h3l1.5 4-2 1.25a9 9 0 0 0 5 5l1.25-2 4 1.5v3a1.75 1.75 0 0 1-1.75 1.75A14.5 14.5 0 0 1 2.75 4.5 1.75 1.75 0 0 1 4.5 2.75Z" />
    </svg>
  )
}

function MailIcon() {
  return (
    <svg {...iconProps}>
      <rect x="2.5" y="4.25" width="15" height="11.5" rx="2" />
      <path d="m3 5.5 7 5 7-5" />
    </svg>
  )
}

function GlobeIcon() {
  return (
    <svg {...iconProps}>
      <circle cx="10" cy="10" r="7.25" />
      <path d="M2.75 10h14.5M10 2.75c2 2 3 4.5 3 7.25s-1 5.25-3 7.25c-2-2-3-4.5-3-7.25s1-5.25 3-7.25Z" />
    </svg>
  )
}
