import { useState } from 'react'
import { Link } from 'react-router'
import { AppShell } from '../components/layout/AppShell'
import { PlusIcon, SchoolCard } from '../components/schools/SchoolCard'
import { SearchInput } from '../components/ui/SearchInput'
import { useSchools } from '../data/schoolStore'

/** How many school cards the dashboard shows before "View All Schools". */
const previewCount = 4

export function DashboardPage() {
  const schools = useSchools()
  const [query, setQuery] = useState('')
  const activeCount = schools.filter((s) => s.status === 'active').length

  const q = query.trim().toLowerCase()
  const shown = q
    ? schools.filter((s) => `${s.name} ${s.code} ${s.address}`.toLowerCase().includes(q))
    : schools.slice(0, previewCount)

  return (
    <AppShell title="Dashboard">
      <div className="@container">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="min-w-0">
            <h1 className="text-display font-bold tracking-tight text-ink">Welcome, Super Admin</h1>
            <p className="mt-1 text-body text-copy">
              Monitor every registered campus, principal account, and school workspace from one clean hub
            </p>
          </div>
          <Link
            to="/schools/new"
            className="inline-flex h-control-lg items-center gap-2.5 rounded-control bg-linear-to-r from-primary to-[#3b82f6] px-5 text-body font-medium text-white shadow-[0_4px_12px_rgb(27_91_196/0.3)] transition-opacity hover:opacity-90 max-sm:w-full max-sm:justify-center"
          >
            <PlusIcon />
            Add School
          </Link>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-2.5 sm:gap-4 @2xl:grid-cols-4">
          <StatCard
            label="Total Schools"
            value={schools.length}
            caption="Registered institutions"
            className="from-[#2d55d6] to-[#142f7c]"
          />
          <StatCard
            label="Active Schools"
            value={activeCount}
            caption="Operational & accessible"
            className="from-[#16bb16] to-[#007200]"
          />
          <StatCard
            label="Inactive Schools"
            value={schools.length - activeCount}
            caption="Login blocked · Data retained"
            className="from-[#ec4b3c] to-[#a30d0d]"
          />
          <StatCard
            label="Active Principals"
            value={activeCount}
            caption={`Across ${schools.length} schools`}
            className="from-[#f8b62a] to-[#d27a0a]"
            to="/principals"
          />
        </div>

        <section className="mt-5 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 rounded-card border border-line bg-surface px-4 py-3 sm:px-4.5">
          <div className="min-w-0">
            <h2 className="text-subheading font-semibold text-ink">Registered Schools Overview</h2>
            <p className="mt-0.5 text-caption text-copy">
              Open any school to manage its classes, teachers, students, holidays, attendance, and reports.
            </p>
          </div>
          <SearchInput
            label="Search school"
            placeholder="Search school..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full @2xl:w-[322px]"
          />
        </section>

        {shown.length === 0 ? (
          <p className="mt-5 rounded-card border border-line bg-surface px-4 py-10 text-center text-body text-copy">
            No schools match “{query.trim()}”.
          </p>
        ) : (
          <ul className="mt-5 grid gap-4 @lg:grid-cols-2 @2xl:grid-cols-3 @4xl:grid-cols-4">
            {shown.map((school) => (
              <SchoolCard key={school.code} school={school} />
            ))}
          </ul>
        )}

        <div className="mt-6 text-center">
          <Link to="/schools" className="text-body font-medium text-primary hover:underline">
            View All Schools
          </Link>
        </div>
      </div>
    </AppShell>
  )
}

function StatCard({
  label,
  value,
  caption,
  className,
  to,
}: {
  label: string
  value: number
  caption: string
  /** Gradient colours: `from-… to-…`. */
  className: string
  /** Makes the whole card a link. */
  to?: string
}) {
  const body = (
    <>
      <p className="text-caption font-medium text-white/90">{label}</p>
      <p className="mt-2.5 text-title leading-none font-bold">{value}</p>
      <p className="mt-2.5 text-caption text-white/90">{caption}</p>
    </>
  )
  const classes = `block min-w-0 rounded-control bg-linear-to-br px-4 pt-4 pb-4 text-white sm:px-4.5 ${className}`
  return to ? (
    <Link to={to} className={`${classes} transition-opacity hover:opacity-95`}>
      {body}
    </Link>
  ) : (
    <div className={classes}>{body}</div>
  )
}
