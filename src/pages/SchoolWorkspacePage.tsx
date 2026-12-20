import { useState } from 'react'
import { Link, useParams } from 'react-router'
import arrowRightIcon from '../assets/icons/arrow-right.svg'
import arrowRightSmIcon from '../assets/icons/arrow-right-sm.svg'
import { PageHeader } from '../components/layout/AppShell'
import { SchoolShell, schoolSections, workspacePath } from '../components/layout/SchoolShell'
import { buttonClasses } from '../components/ui/Button'
import { DateField, NotTakenBadge } from '../components/workspace/WorkspaceParts'
import { useSchool } from '../data/schoolStore'
import { getSchoolDay, todayIso } from '../data/schoolDay'

// Built from a screenshot (Figma's API limit was reached), so spacing is scaled
// from that image rather than read from the design file.

/** /schools/:code/workspace – the school's daily attendance dashboard. */
export function SchoolWorkspacePage() {
  const school = useSchool(useParams().code ?? '')
  const [date, setDate] = useState(todayIso)
  if (!school) return <SchoolNotFound />

  const day = getSchoolDay(school.code, date)
  const attendancePath = `${workspacePath(school.code, 'attendance')}?date=${date}`

  return (
    <SchoolShell school={school}>
      <PageHeader
        title={`Dashboard - ${date === todayIso() ? 'Today' : date}`}
        description={`${school.name} · Date: ${date} · Academic Year: ${school.academicYear}`}
        actions={
          // Phones: date on its own row, the two buttons side by side below it.
          <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:gap-3">
            <DateField value={date} onChange={setDate} className="col-span-2" />
            <Link to={workspacePath(school.code, 'students')} className={buttonClasses({ variant: 'secondary', size: 'lg' })}>
              Students
            </Link>
            <Link to={workspacePath(school.code, 'reports')} className={buttonClasses({ size: 'lg' })}>
              View Report
            </Link>
          </div>
        }
      />

      <div className="mt-6 grid grid-cols-2 gap-2 sm:gap-3.75 xl:grid-cols-4">
        <DayStat value={String(day.studentsPresent)} label="Students present" />
        <DayStat value={String(day.studentsAbsent).padStart(2, '0')} label="Students absent" valueClassName="text-danger" />
        <DayStat value={`${day.classesSubmitted}/${day.classesTotal}`} label="Classes submitted" />
        <DayStat value={`${day.teachersCheckedIn}/${day.teachersTotal}`} label="Teachers checked in" />
      </div>

      <section className="mt-6 overflow-hidden rounded-card border border-line bg-surface">
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-line px-4 py-4 sm:pr-5 sm:pl-6">
          <div className="min-w-0">
            <h2 className="text-subheading font-semibold text-ink">Pending classes</h2>
            <p className="mt-0.5 text-caption text-copy">
              Classes whose daily attendance has not been submitted yet for {date}.
            </p>
          </div>
          <Link to={attendancePath} className="flex shrink-0 items-center gap-0.5 text-body font-medium text-primary hover:underline">
            All Attendance
            <span className="flex size-6 items-center justify-center">
              <img src={arrowRightIcon} alt="" className="rotate-90" />
            </span>
          </Link>
        </div>

        {day.pendingClasses.length === 0 ? (
          <p className="p-6 text-center text-body text-muted">Every class has submitted attendance.</p>
        ) : (
          <>
            {/* Phones: one row per class instead of the table. */}
            <ul className="divide-y divide-line md:hidden">
              {day.pendingClasses.map((c) => (
                <li key={c.name} className="flex items-center gap-3 px-4 py-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className="text-body font-medium text-ink">{c.name}</p>
                      <NotTakenBadge />
                    </div>
                    <p className="mt-0.5 truncate text-caption text-copy">{c.teacher}</p>
                  </div>
                  <OpenAttendanceLink to={attendancePath} classLabel={c.name} />
                </li>
              ))}
            </ul>

            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[720px] table-fixed text-left text-caption text-copy">
                <colgroup>
                  <col className="w-[190px]" />
                  <col className="w-[300px]" />
                  <col />
                  <col className="w-[200px]" />
                </colgroup>
                <thead className="border-b-[0.5px] border-line bg-canvas">
                  <tr className="h-10 font-semibold">
                    <th className="pl-6">Class</th>
                    <th>Teacher</th>
                    <th>Status</th>
                    <th className="pr-4.75 text-right">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {day.pendingClasses.map((c) => (
                    <tr key={c.name} className="h-16.5 border-b-[0.5px] border-line last:border-b-0">
                      <td className="pl-6 text-body font-medium text-ink">{c.name}</td>
                      <td className="truncate pr-4">{c.teacher}</td>
                      <td>
                        <NotTakenBadge />
                      </td>
                      <td className="pr-4.75 text-right">
                        <OpenAttendanceLink to={attendancePath} classLabel={c.name} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>
    </SchoolShell>
  )
}

/** Placeholder for workspace pages that aren't built yet; `title` defaults to the section's name. */
export function SchoolSectionPage({ title }: { title?: string }) {
  const params = useParams()
  const school = useSchool(params.code ?? '')
  if (!school) return <SchoolNotFound />
  const section = schoolSections.find((s) => s.path === params.section)
  return (
    <SchoolShell school={school}>
      <PageHeader title={title ?? section?.label ?? 'Not found'} description="This page has not been built yet." />
    </SchoolShell>
  )
}

export function SchoolNotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-canvas p-6 text-center">
      <h1 className="text-title font-semibold text-ink">School not found</h1>
      <Link to="/schools" className={buttonClasses({ variant: 'secondary', size: 'sm' })}>
        Back to All Schools
      </Link>
    </div>
  )
}

function DayStat({ value, label, valueClassName = 'text-ink' }: { value: string; label: string; valueClassName?: string }) {
  return (
    <div className="min-w-0 rounded-card border border-line bg-surface px-3.5 py-5 sm:px-6 sm:py-6">
      <p className={`text-display font-bold ${valueClassName}`}>{value}</p>
      <p className="mt-2 text-caption text-copy sm:text-body">{label}</p>
    </div>
  )
}

/** "Open Attendance →" for one class, e.g. classLabel "5 - A". */
function OpenAttendanceLink({ to, classLabel }: { to: string; classLabel: string }) {
  return (
    <Link
      to={to}
      aria-label={`Open attendance for class ${classLabel}`}
      className={buttonClasses({ variant: 'soft', size: 'xs' })}
    >
      Open Attendance
      <span className="flex size-3.75 items-center justify-center">
        <img src={arrowRightSmIcon} alt="" className="rotate-90" />
      </span>
    </Link>
  )
}
