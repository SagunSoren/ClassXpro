import { useRef, useState } from 'react'
import { Link, useParams } from 'react-router'
import arrowRightIcon from '../assets/icons/arrow-right.svg'
import arrowRightSmIcon from '../assets/icons/arrow-right-sm.svg'
import { BannerHeader } from '../components/layout/BannerHeader'
import { SchoolShell, schoolSections, workspacePath } from '../components/layout/SchoolShell'
import { buttonClasses } from '../components/ui/Button'
import { NotTakenBadge } from '../components/workspace/WorkspaceParts'
import { GradientStatCard } from '../components/ui/GradientStatCard'
import { eventTime, latestNotices, upcomingEvents, useEvents, useNotices } from '../data/eventStore'
import { useSchool } from '../data/schoolStore'
import { getSchoolDay, todayIso } from '../data/schoolDay'

// Built from a screenshot (Figma's API limit was reached), so spacing is scaled
// from that image rather than read from the design file.

/** /schools/:code/workspace – the school's daily attendance dashboard. */
export function SchoolWorkspacePage() {
  const school = useSchool(useParams().code ?? '')
  const [date, setDate] = useState(todayIso)
  const allEvents = useEvents(school?.code)
  const allNotices = useNotices(school?.code)
  if (!school) return <SchoolNotFound />

  const day = getSchoolDay(school.code, date)
  const attendancePath = `${workspacePath(school.code, 'attendance')}?date=${date}`

  const isToday = date === todayIso()
  const studentsTotal = day.studentsPresent + day.studentsAbsent
  const events = upcomingEvents(allEvents, date)
  const notices = latestNotices(allNotices, todayIso())

  return (
    <SchoolShell school={school}>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <Link to={`/schools/${school.code}`} className="text-body font-semibold text-primary hover:underline">
            {school.name}
          </Link>
          <h1 className="mt-1 text-display font-bold tracking-tight text-ink">Welcome, Platform Super Admin</h1>
          <p className="mt-1 text-body text-copy">
            Today&rsquo;s attendance, pending classes, events and notices for this school, in one place.
          </p>
        </div>
        <DayNavigator date={date} onChange={setDate} />
      </div>

      <div className="mt-6 grid grid-cols-2 gap-2.5 sm:gap-4 xl:grid-cols-4">
        <GradientStatCard
          tone="blue"
          label="Total Students"
          value={studentsTotal}
          caption="Active enrolled"
          to={workspacePath(school.code, 'students')}
        />
        <GradientStatCard
          tone="green"
          label={isToday ? 'Students Present Today' : 'Students Present'}
          value={day.studentsPresent}
          caption={`${Math.round((day.studentsPresent / Math.max(studentsTotal, 1)) * 100)}% attendance`}
          to={attendancePath}
        />
        <GradientStatCard
          tone="red"
          label={isToday ? 'Students Absent Today' : 'Students Absent'}
          value={day.studentsAbsent}
          caption="Marked absent"
          to={attendancePath}
        />
        <GradientStatCard
          tone="orange"
          label="Teachers In"
          value={`${day.teachersCheckedIn}/${day.teachersTotal}`}
          caption={isToday ? 'Checked in today' : 'Checked in'}
          to={`${attendancePath}&section=teachers`}
        />
      </div>

      <section className="mt-6 overflow-hidden rounded-card border border-line bg-surface">
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-line px-4 py-4 sm:pr-5 sm:pl-6">
          <div className="min-w-0">
            <h2 className="text-subheading font-semibold text-ink">Pending classes</h2>
            <p className="mt-0.5 text-caption text-copy">
              Classes whose daily attendance has not been submitted yet for {date}.
            </p>
          </div>
          <Link
            to={attendancePath}
            className="flex shrink-0 items-center gap-0.5 text-body font-medium text-primary hover:underline"
          >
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
              <table className="w-full min-w-[720px] table-fixed text-left text-body text-copy">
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
                      <td className="pl-6 text-label font-semibold text-ink">{c.name}</td>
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

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <FeedCard
          icon="events"
          title="Upcoming Events"
          viewAllTo={workspacePath(school.code, 'events')}
          empty="No upcoming events."
          items={events.map((e) => ({
            id: e.id,
            title: e.title,
            detail: [e.date, eventTime(e), e.venue].filter(Boolean).join(' · '),
          }))}
        />
        <FeedCard
          icon="notices"
          title="Notice Board"
          viewAllTo={workspacePath(school.code, 'notices')}
          empty="No notices yet."
          items={notices.map((n) => ({ id: n.id, title: n.title, detail: `Published ${n.published}` }))}
        />
      </div>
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
      <BannerHeader title={title ?? section?.label ?? 'Not found'} description="This page has not been built yet." />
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

/** ‹ [date] › : step a day back or forward, or click the date to pick one. Future dates are not allowed. */
/** ‹ date › stepper with a date picker; no future dates. */
export function DayNavigator({ date, onChange }: { date: string; onChange: (date: string) => void }) {
  const inputRef = useRef<HTMLInputElement>(null)
  const today = todayIso()
  const shift = (days: number) => {
    const d = new Date(`${date}T00:00:00Z`)
    d.setUTCDate(d.getUTCDate() + days)
    const next = d.toISOString().slice(0, 10)
    if (next <= today) onChange(next)
  }
  const label = new Date(`${date}T00:00:00Z`).toLocaleDateString('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  })
  const squareClasses =
    'flex size-control-lg items-center justify-center rounded-control border border-line-subtle bg-surface text-ink transition-colors hover:bg-subtle disabled:cursor-not-allowed disabled:opacity-40'

  return (
    <div className="flex items-center gap-2">
      <button type="button" onClick={() => shift(-1)} aria-label="Previous day" className={squareClasses}>
        <svg width="18" height="18" viewBox="0 0 20 20" fill="none" aria-hidden="true">
          <path
            d="M12.5 5 7.5 10l5 5"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>
      <label className="relative flex h-control-lg cursor-pointer items-center gap-2 rounded-control border border-line-subtle bg-surface px-3.5 text-body text-ink transition-colors hover:bg-subtle">
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          aria-hidden="true"
          className="text-primary"
        >
          <rect x="3.5" y="5" width="17" height="15.5" rx="2.5" />
          <path d="M8 3v4M16 3v4M3.5 10h17M8 14h8M8 17.5h5" />
        </svg>
        {label}
        <span className="sr-only">, change date</span>
        {/* Native picker, invisible over the chip; clicking the chip opens it. */}
        <input
          ref={inputRef}
          type="date"
          value={date}
          max={today}
          onChange={(e) => e.target.value && onChange(e.target.value)}
          onClick={() => inputRef.current?.showPicker?.()}
          className="absolute inset-0 cursor-pointer opacity-0"
        />
      </label>
      <button
        type="button"
        onClick={() => shift(1)}
        disabled={date >= today}
        aria-label="Next day"
        className={squareClasses}
      >
        <svg width="18" height="18" viewBox="0 0 20 20" fill="none" aria-hidden="true">
          <path
            d="M7.5 5 12.5 10l-5 5"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>
    </div>
  )
}

/** Card listing a few events or notices, with "View all". */
function FeedCard({
  icon,
  title,
  viewAllTo,
  items,
  empty,
}: {
  icon: 'events' | 'notices'
  title: string
  viewAllTo: string
  items: { id: string; title: string; detail: string }[]
  empty: string
}) {
  return (
    <section className="overflow-hidden rounded-card border border-line bg-surface">
      <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3.5 sm:px-5">
        <div className="flex items-center gap-3">
          <span className="flex size-8 items-center justify-center rounded-control bg-primary-50 text-primary">
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              {icon === 'events' ? (
                <>
                  <rect x="3.5" y="5" width="17" height="15.5" rx="2.5" />
                  <path d="M8 3v4M16 3v4M3.5 10h17" />
                  <circle cx="12" cy="15" r="2.25" />
                </>
              ) : (
                <>
                  <path d="M4 10v4a1 1 0 0 0 1 1h2l5 4V5L7 9H5a1 1 0 0 0-1 1Z" />
                  <path d="M16 8.5a4.5 4.5 0 0 1 0 7M18.5 6a8 8 0 0 1 0 12" />
                </>
              )}
            </svg>
          </span>
          <h2 className="text-subheading font-semibold text-ink">{title}</h2>
        </div>
        <Link to={viewAllTo} className="text-body font-semibold text-primary hover:underline">
          View all
        </Link>
      </div>
      {items.length === 0 ? (
        <p className="px-5 py-6 text-body text-muted">{empty}</p>
      ) : (
        <ul className="divide-y divide-line">
          {items.map((item) => (
            <li key={item.id} className="px-4 py-3.5 sm:px-5">
              <p className="text-label font-medium text-ink">{item.title}</p>
              <p className="mt-0.5 text-caption text-copy">{item.detail}</p>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
