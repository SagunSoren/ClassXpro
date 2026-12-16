import type { ReactNode } from 'react'
import { Link } from 'react-router'
import arrowRightIcon from '../assets/icons/arrow-right.svg'
import plusCircleIcon from '../assets/icons/plus-circle.svg'
import schoolIcon from '../assets/icons/school.svg'
import userCheckIcon from '../assets/icons/user-check.svg'
import { AppShell, PageHeader } from '../components/layout/AppShell'
import { OpenSchoolLink, SchoolIdentity } from '../components/schools/SchoolTableParts'
import { buttonClasses } from '../components/ui/Button'
import { StatusBadge } from '../components/ui/StatusBadge'
import { useSchools } from '../data/schoolStore'

export function DashboardPage() {
  const schools = useSchools()
  const activeCount = schools.filter((s) => s.status === 'active').length

  return (
    <AppShell title="Dashboard">
      <PageHeader
        title="Super Admin Dashboard"
        description="Platform overview of registered schools, statuses, and principal accounts."
        actions={
          <>
            <Link to="/schools" className={`${buttonClasses({ variant: 'secondary', size: 'lg' })} w-[149px]`}>
              <img src={schoolIcon} alt="" />
              View Schools
            </Link>
            <Link to="/schools/new" className={`${buttonClasses({ size: 'lg' })} w-[149px]`}>
              <img src={plusCircleIcon} alt="" />
              Add Schools
            </Link>
          </>
        }
      />

      <div className="mt-6 grid grid-cols-2 gap-3.75 xl:grid-cols-4">
        <StatCard label="Total Schools" value={schools.length} caption="Registered institutions" />
        <StatCard label="Active Schools" value={activeCount} valueClassName="text-success" caption="Operational & accessible" />
        <StatCard
          label="Inactive Schools"
          value={schools.length - activeCount}
          valueClassName="text-danger"
          caption="Login blocked · Data retained"
        />
        <StatCard
          label="Active Principals"
          value={activeCount}
          caption={`Across ${schools.length} schools`}
          action={
            <Link to="/principals" className="text-caption font-medium text-info hover:underline">
              Manage
            </Link>
          }
        />
      </div>

      <section className="mt-6 overflow-hidden rounded-card border border-line bg-surface">
        <div className="flex items-center justify-between gap-4 border-b border-line py-4 pr-5 pl-6">
          <div>
            <h2 className="text-subheading font-semibold text-ink">Registered Schools Overview</h2>
            <p className="mt-0.5 text-caption text-copy">
              Open any school to manage its classes, teachers, students, holidays, attendance, and reports.
            </p>
          </div>
          <Link to="/schools" className="flex shrink-0 items-center gap-0.5 text-body font-medium text-primary hover:underline">
            All Schools
            <span className="flex size-6 items-center justify-center">
              <img src={arrowRightIcon} alt="" className="rotate-90" />
            </span>
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[960px] table-fixed text-left text-caption text-copy">
            <colgroup>
              {/* School takes the spare width; the rest match the Figma column widths. */}
              <col />
              <col className="w-[87px]" />
              <col className="w-[152px]" />
              <col className="w-[209px]" />
              <col className="w-[177px]" />
              <col className="w-[104px]" />
            </colgroup>
            <thead className="border-b-[0.5px] border-line bg-canvas">
              <tr className="h-10 font-semibold">
                <th className="pl-6">School</th>
                <th>Code</th>
                <th>Academic Year</th>
                <th>Principals</th>
                <th>Status</th>
                <th className="pr-4.75 text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {schools.map((school) => (
                <tr key={school.code} className="h-16.5 border-b-[0.5px] border-line last:border-b-0">
                  <td className="pl-6">
                    <SchoolIdentity name={school.name} logo={school.logo} detail={`${school.contactPerson} · ${school.email}`} />
                  </td>
                  <td>{school.code}</td>
                  <td>{school.academicYear}</td>
                  <td>
                    <div className="flex items-center gap-1.5">
                      <span className="flex size-6 shrink-0 items-center justify-center">
                        <img src={userCheckIcon} alt="" />
                      </span>
                      <span>{school.principals.length}</span>
                      <span className="ml-0.5 truncate">({school.principals.map((p) => p.name).join(', ')})</span>
                    </div>
                  </td>
                  <td>
                    <StatusBadge status={school.status} />
                  </td>
                  <td className="pr-4.75 text-right">
                    <OpenSchoolLink code={school.code} name={school.name} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </AppShell>
  )
}

type StatCardProps = {
  label: string
  value: number
  caption: string
  valueClassName?: string
  action?: ReactNode
}

function StatCard({ label, value, caption, valueClassName = 'text-ink', action }: StatCardProps) {
  return (
    <div className="h-[122px] rounded-card border border-line bg-surface px-6 pt-5">
      <div className="flex items-center justify-between">
        <p className="text-caption font-medium text-copy">{label}</p>
        {action}
      </div>
      <p className={`mt-1.5 text-display font-bold ${valueClassName}`}>{value}</p>
      <p className="mt-1.5 text-caption text-copy">{caption}</p>
    </div>
  )
}
