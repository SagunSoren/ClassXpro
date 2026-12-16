import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import plusCircleIcon from '../assets/icons/plus-circle.svg'
import viewIcon from '../assets/icons/view.svg'
import schoolLogo from '../assets/school-logo-placeholder.png'
import { AppShell, PageHeader } from '../components/layout/AppShell'
import { buttonClasses } from '../components/ui/Button'
import { SearchInput } from '../components/ui/SearchInput'
import { StatusBadge } from '../components/ui/StatusBadge'
import { useSchools } from '../data/schoolStore'

// Built from a screenshot while Figma's API limit was reached; spacing is
// scaled from that image rather than read from the design file.

export function PrincipalsPage() {
  const schools = useSchools()
  const [query, setQuery] = useState('')

  // One row per principal account, with the school it belongs to.
  const principals = useMemo(
    () => schools.flatMap((school) => school.principals.map((principal) => ({ ...principal, school }))),
    [schools],
  )

  const visiblePrincipals = useMemo(() => {
    const q = query.trim().toLowerCase()
    return principals.filter((p) => !q || p.name.toLowerCase().includes(q) || p.email.toLowerCase().includes(q))
  }, [principals, query])

  return (
    <AppShell title="Principal Management">
      <PageHeader
        title="Principal Accounts"
        description="Create, edit, reset passwords, and manage principal accounts mapped to schools."
        actions={
          <Link to="/principals/new" className={`${buttonClasses({ size: 'lg' })} w-[149px]`}>
            <img src={plusCircleIcon} alt="" />
            Add Principal
          </Link>
        }
      />

      <div className="mt-6.75 flex flex-wrap items-center justify-between gap-4 rounded-card border border-line bg-surface p-4 sm:py-4.75 sm:pr-4.75 sm:pl-6">
        <SearchInput
          label="Search principals"
          placeholder="Search principal name or email..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="w-full max-w-110.5"
        />
      </div>

      <section className="mt-6 overflow-hidden rounded-card border border-line bg-surface sm:mt-9.25">
        {/* Phones: one tappable card per principal instead of a wide table. */}
        <ul className="divide-y divide-line md:hidden">
          {visiblePrincipals.map((principal) => (
            <li key={principal.email}>
              <Link
                to={`/principals/${encodeURIComponent(principal.email)}`}
                aria-label={`View ${principal.name}`}
                className="flex items-center gap-3 p-4 text-caption text-copy transition-colors active:bg-subtle"
              >
                <div className="flex min-w-0 flex-1 flex-col gap-2">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-1.5">
                      <span
                        aria-hidden="true"
                        className={`size-1.5 shrink-0 rounded-full ${principal.status === 'active' ? 'bg-success-border' : 'bg-danger-solid'}`}
                      />
                      <span className="truncate text-body font-semibold text-ink-strong">{principal.name}</span>
                    </div>
                    <StatusBadge status={principal.status} />
                  </div>
                  <p className="truncate">{principal.email}</p>
                  <div className="flex items-center gap-2">
                    <img
                      src={principal.school.logo ?? schoolLogo}
                      alt=""
                      className="size-6 shrink-0 rounded-sm border border-line bg-surface object-contain"
                    />
                    <span className="truncate">{principal.school.name}</span>
                  </div>
                </div>
                <img src={viewIcon} alt="" className="shrink-0" />
              </Link>
            </li>
          ))}
          {visiblePrincipals.length === 0 && (
            <li className="p-6 text-center text-body text-muted">No principals match your search.</li>
          )}
        </ul>

        <div className="hidden overflow-x-auto md:block">
          <table className="w-full min-w-200 table-fixed text-left text-caption text-copy">
            <colgroup>
              <col className="w-61" />
              <col className="w-62.5" />
              <col className="w-63.25" />
              <col />
              <col className="w-25" />
            </colgroup>
            <thead className="border-b-[0.5px] border-line bg-canvas">
              <tr className="h-9.75 font-semibold">
                <th className="pl-6">Principal Name</th>
                <th>Email (Login ID)</th>
                <th>School</th>
                <th>Status</th>
                <th className="pr-4.75 text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {visiblePrincipals.map((principal) => (
                <tr key={principal.email} className="h-16.5 border-b-[0.5px] border-line last:border-b-0">
                  <td className="pl-3.75">
                    <div className="flex items-center gap-1">
                      <span
                        aria-hidden="true"
                        className={`size-1.5 shrink-0 rounded-full ${principal.status === 'active' ? 'bg-success-border' : 'bg-danger-solid'}`}
                      />
                      <span className="truncate text-body font-semibold text-ink-strong">{principal.name}</span>
                    </div>
                  </td>
                  <td className="truncate pr-4">{principal.email}</td>
                  <td>
                    <div className="flex items-center gap-3">
                      <img
                        src={principal.school.logo ?? schoolLogo}
                        alt=""
                        className="size-9 shrink-0 rounded-control border border-line bg-surface object-contain"
                      />
                      <span className="truncate">{principal.school.name}</span>
                    </div>
                  </td>
                  <td>
                    <StatusBadge status={principal.status} />
                  </td>
                  <td className="pr-3.75">
                    <Link
                      to={`/principals/${encodeURIComponent(principal.email)}`}
                      className="ml-auto flex size-8 items-center justify-center rounded-control transition-colors hover:bg-segment focus-visible:outline-2 focus-visible:outline-primary"
                      aria-label={`View ${principal.name}`}
                      title="View"
                    >
                      <img src={viewIcon} alt="" />
                    </Link>
                  </td>
                </tr>
              ))}
              {visiblePrincipals.length === 0 && (
                <tr className="h-16.5">
                  <td colSpan={5} className="text-center text-body text-muted">
                    No principals match your search.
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
