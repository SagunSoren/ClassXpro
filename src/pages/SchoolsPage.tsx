import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import plusCircleIcon from '../assets/icons/plus-circle.svg'
import { AppShell, PageHeader } from '../components/layout/AppShell'
import { OpenSchoolLink, SchoolIdentity } from '../components/schools/SchoolTableParts'
import { buttonClasses } from '../components/ui/Button'
import { SearchInput } from '../components/ui/SearchInput'
import { Select } from '../components/ui/Select'
import { StatusBadge } from '../components/ui/StatusBadge'
import { useSchools } from '../data/schoolStore'
import type { SchoolStatus } from '../data/schools'

type StatusFilter = 'all' | SchoolStatus

const statusOptions: { value: StatusFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Inactive' },
]

export function SchoolsPage() {
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')

  const schools = useSchools()
  const visibleSchools = useMemo(() => {
    const q = query.trim().toLowerCase()
    return schools.filter(
      (s) =>
        (statusFilter === 'all' || s.status === statusFilter) &&
        (!q || [s.name, s.code, s.contactPerson, s.phone].some((field) => field.toLowerCase().includes(q))),
    )
  }, [schools, query, statusFilter])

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

      <div className="mt-6.75 flex flex-wrap items-center justify-between gap-4 rounded-card border border-line bg-surface py-[19px] pr-4.75 pl-6">
        <SearchInput
          label="Search schools"
          placeholder="Search by school name, code or contact"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="w-full max-w-[442px]"
        />
        <Select
          label="Filter by status"
          options={statusOptions}
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
          className="w-55"
        />
      </div>

      <section className="mt-9.25 overflow-hidden rounded-card border border-line bg-surface">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1000px] table-fixed text-left text-caption text-copy">
            <colgroup>
              {/* School takes the spare width; the rest match the Figma column widths. */}
              <col />
              <col className="w-[102px]" />
              <col className="w-[172px]" />
              <col className="w-[158px]" />
              <col className="w-[136px]" />
              <col className="w-[213px]" />
            </colgroup>
            <thead className="border-b-[0.5px] border-line bg-canvas">
              <tr className="h-9.75 font-semibold">
                <th className="pl-6">School</th>
                <th>Code</th>
                <th>Contact</th>
                <th>Academic Year</th>
                <th>Status</th>
                <th className="pr-4.75 text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {visibleSchools.map((school) => (
                <tr key={school.code} className="h-16.5 border-b-[0.5px] border-line last:border-b-0">
                  <td className="pl-6">
                    <SchoolIdentity name={school.name} logo={school.logo} detail={school.address} />
                  </td>
                  <td>{school.code}</td>
                  <td>
                    <p className="truncate font-medium">{school.contactPerson}</p>
                    <p className="mt-1 truncate">{school.phone}</p>
                  </td>
                  <td>{school.academicYear}</td>
                  <td>
                    <StatusBadge status={school.status} />
                  </td>
                  <td className="pr-4.75 text-right">
                    <OpenSchoolLink code={school.code} name={school.name} />
                  </td>
                </tr>
              ))}
              {visibleSchools.length === 0 && (
                <tr className="h-16.5">
                  <td colSpan={6} className="text-center text-body text-muted">
                    No schools match your search.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </AppShell>
  )
}
