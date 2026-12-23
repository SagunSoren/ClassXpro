import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import plusCircleIcon from '../assets/icons/plus-circle.svg'
import { AppShell, PageHeader } from '../components/layout/AppShell'
import { OpenSchoolLink, SchoolIdentity, TrashIcon } from '../components/schools/SchoolTableParts'
import { Button, buttonClasses } from '../components/ui/Button'
import { ConfirmDialog } from '../components/ui/ConfirmDialog'
import { SearchInput } from '../components/ui/SearchInput'
import { Select } from '../components/ui/Select'
import { StatusDot } from '../components/ui/StatusDot'
import { deleteSchool, useSchools } from '../data/schoolStore'
import type { School } from '../data/schools'

// Built from a screenshot while Figma's API limit was reached; spacing is
// scaled from that image rather than read from the design file.

export function SchoolsPage() {
  const schools = useSchools()
  const [query, setQuery] = useState('')
  const [yearFilter, setYearFilter] = useState('all')
  const [deleting, setDeleting] = useState<School | null>(null)

  const yearOptions = useMemo(() => {
    const years = [...new Set(schools.map((s) => s.academicYear))].sort().reverse()
    return [{ value: 'all', label: 'All Academic Years' }, ...years.map((y) => ({ value: y, label: y }))]
  }, [schools])

  const visibleSchools = useMemo(() => {
    const q = query.trim().toLowerCase()
    return schools.filter(
      (s) =>
        (yearFilter === 'all' || s.academicYear === yearFilter) &&
        (!q ||
          [s.name, s.code, primaryContact(s), s.phone].some((field) => field.toLowerCase().includes(q))),
    )
  }, [schools, query, yearFilter])

  return (
    <AppShell title="School Management">
      <PageHeader
        title="All Schools"
        description="View, add, edit, activate/deactivate, or open any school workspace."
        actions={
          <Link to="/schools/new" className={`${buttonClasses({ size: 'lg' })} w-[149px]`}>
            <img src={plusCircleIcon} alt="" />
            Add Schools
          </Link>
        }
      />

      <div className="mt-6.75 flex flex-wrap items-center justify-between gap-3 rounded-card border border-line bg-surface p-4 sm:gap-4 sm:py-4.75 sm:pr-4.75 sm:pl-6">
        <SearchInput
          label="Search schools"
          placeholder="Search by school name, code or contact"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="w-full max-w-[442px]"
        />
        <Select
          label="Filter by academic year"
          options={yearOptions}
          value={yearFilter}
          onChange={(e) => setYearFilter(e.target.value)}
          className="w-full sm:w-55"
        />
      </div>

      <section className="mt-6 overflow-hidden rounded-card border border-line bg-surface sm:mt-9.25">
        {/* Phones: one card per school instead of a wide table. */}
        <ul className="divide-y divide-line md:hidden">
          {visibleSchools.map((school) => (
            <li key={school.code} className="flex flex-col gap-3 p-4 text-caption text-copy">
              <div className="flex items-center gap-2">
                <StatusDot status={school.status} />
                <SchoolIdentity name={school.name} logo={school.logo} detail={school.address} />
              </div>
              <dl className="grid grid-cols-2 gap-x-4 gap-y-1">
                <dt className="text-muted">Code</dt>
                <dd>{school.code}</dd>
                <dt className="text-muted">Primary Contact</dt>
                <dd className="truncate">{primaryContact(school)}</dd>
                <dt className="text-muted">Phone</dt>
                <dd>{school.phone || '—'}</dd>
                <dt className="text-muted">Academic Year</dt>
                <dd>{school.academicYear}</dd>
              </dl>
              <SchoolActions school={school} onDelete={() => setDeleting(school)} />
            </li>
          ))}
          {visibleSchools.length === 0 && <li className="p-6 text-center text-body text-muted">No schools match your search.</li>}
        </ul>

        <div className="hidden overflow-x-auto md:block">
          <table className="w-full min-w-[1040px] table-fixed text-left text-caption text-copy">
            <colgroup>
              {/* School takes the spare width; the rest follow the design's column widths. */}
              <col />
              <col className="w-[102px]" />
              <col className="w-[199px]" />
              <col className="w-[130px]" />
              {/* Wide enough for Delete + Manage School + Open on one line. */}
              <col className="w-[350px]" />
            </colgroup>
            <thead className="border-b-[0.5px] border-line bg-canvas">
              <tr className="h-9.75 font-semibold">
                <th className="pl-6">School</th>
                <th>Code</th>
                <th>Primary Contact (Principal)</th>
                <th>Academic Year</th>
                <th className="pr-4.75 text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {visibleSchools.map((school) => (
                <tr key={school.code} className="h-16.5 border-b-[0.5px] border-line last:border-b-0">
                  <td className="pl-6">
                    <div className="flex min-w-0 items-center gap-2">
                      <StatusDot status={school.status} />
                      <SchoolIdentity name={school.name} logo={school.logo} detail={school.address} />
                    </div>
                  </td>
                  <td>{school.code}</td>
                  <td className="pr-4">
                    <p className="truncate font-medium">{primaryContact(school)}</p>
                    <p className="mt-1 truncate">{school.phone || '—'}</p>
                  </td>
                  <td>{school.academicYear}</td>
                  <td className="pr-4.75">
                    <SchoolActions school={school} onDelete={() => setDeleting(school)} />
                  </td>
                </tr>
              ))}
              {visibleSchools.length === 0 && (
                <tr className="h-16.5">
                  <td colSpan={5} className="text-center text-body text-muted">
                    No schools match your search.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <ConfirmDialog
        open={deleting !== null}
        tone="danger"
        title={`Delete ${deleting?.name ?? 'school'}?`}
        confirmLabel="Delete School"
        onConfirm={() => {
          // TODO: call the backend instead of the in-memory store.
          if (deleting) deleteSchool(deleting.code)
          setDeleting(null)
        }}
        onCancel={() => setDeleting(null)}
      >
        This permanently removes {deleting?.name} and its principal accounts. This cannot be undone.
      </ConfirmDialog>
    </AppShell>
  )
}

/** The school's principal is its primary contact; falls back to the contact person if it has none. */
function primaryContact(school: School) {
  return school.principals[0]?.name ?? school.contactPerson
}

function SchoolActions({ school, onDelete }: { school: School; onDelete: () => void }) {
  return (
    // Phones: Delete full width on top, Manage + Open side by side. Desktop: one right-aligned row.
    <div className="grid grid-cols-2 gap-2 md:flex md:items-center md:justify-end">
      {/* Only inactive schools can be deleted, so an active school can't be removed by mistake. */}
      {school.status === 'inactive' && (
        <Button
          variant="danger-soft"
          size="sm"
          className="col-span-2"
          onClick={onDelete}
          aria-label={`Delete ${school.name}`}
        >
          <TrashIcon />
          Delete
        </Button>
      )}
      <Link
        to={`/schools/${school.code}`}
        className={buttonClasses({ variant: 'secondary', size: 'sm' })}
        aria-label={`Manage ${school.name}`}
      >
        Manage School
      </Link>
      <OpenSchoolLink
        code={school.code}
        name={school.name}
        to={`/schools/${school.code}/workspace`}
        className="md:w-[85px]"
      />
    </div>
  )
}
