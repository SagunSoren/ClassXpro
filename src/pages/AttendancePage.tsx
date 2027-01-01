import { Link, useParams, useSearchParams } from 'react-router'
import { BannerHeader } from '../components/layout/BannerHeader'
import { SchoolShell, workspacePath } from '../components/layout/SchoolShell'
import {
  AbsentBadge,
  CheckedInBadge,
  NoSchoolBadge,
  NotTakenBadge,
  SubmittedBadge,
} from '../components/workspace/WorkspaceParts'
import { buttonClasses } from '../components/ui/Button'
import { GradientStatCard } from '../components/ui/GradientStatCard'
import { Select } from '../components/ui/Select'
import {
  classRecord,
  teacherCheckIn,
  useAttendanceVersion,
  type CheckIn,
  type ClassRecord,
} from '../data/attendanceStore'
import { classLabel, useClasses } from '../data/classStore'
import { noSchoolReason, useHolidays, useOffDays } from '../data/holidayStore'
import { todayIso } from '../data/schoolDay'
import { useSchool } from '../data/schoolStore'
import { useStudents } from '../data/studentStore'
import { useTeachers, type Teacher } from '../data/teacherStore'
import { DayNavigator, SchoolNotFound } from './SchoolWorkspacePage'

// Built from a screenshot (Figma's API limit was reached), so spacing is scaled
// from that image rather than read from the design file.

const sections = [
  { value: 'students', label: 'Student Attendance' },
  { value: 'teachers', label: 'Teacher Attendance' },
]

/** /schools/:code/workspace/attendance?date=YYYY-MM-DD */
export function AttendancePage() {
  const school = useSchool(useParams().code)
  const classes = useClasses(school?.code)
  const teachers = useTeachers(school?.code)
  const students = useStudents(school?.code)
  const holidays = useHolidays(school?.code)
  const offDays = useOffDays(school?.code)
  const [params, setParams] = useSearchParams()
  useAttendanceVersion() // show corrections straight away

  // The date lives in the URL so the dashboard can link to a given day.
  const asked = params.get('date') ?? ''
  const date = /^\d{4}-\d{2}-\d{2}$/.test(asked) && asked <= todayIso() ? asked : todayIso()
  // The section is in the URL too, so a link can open teacher attendance directly.
  const section = sections.some((s) => s.value === params.get('section')) ? params.get('section')! : 'students'
  const setParam = (key: string, value: string) =>
    setParams(
      (p) => {
        const next = new URLSearchParams(p)
        next.set(key, value)
        return next
      },
      { replace: true },
    )
  const setDate = (d: string) => setParam('date', d)

  // Class filter (grade, e.g. "1"); kept in the URL so Back from View / Correct keeps it.
  const grades = [...new Set(classes.map((c) => c.grade))].sort((a, b) =>
    a.localeCompare(b, undefined, { numeric: true }),
  )
  const grade = grades.includes(params.get('class') ?? '') ? params.get('class')! : ''
  const gradeOptions = [{ value: '', label: 'All Classes' }, ...grades.map((g) => ({ value: g, label: `Class ${g}` }))]

  if (!school) return <SchoolNotFound />
  const base = workspacePath(school.code, 'attendance')
  const closed = noSchoolReason(date, offDays, holidays)

  const rows = classes.flatMap((c, i) => {
    if (grade && c.grade !== grade) return []
    const names = teachers.filter((t) => t.classIds.includes(c.id)).map((t) => t.name)
    return [
      {
        cls: c,
        label: classLabel(c).replace(' - ', '-'),
        teacher: names.join(', ') || '—',
        // Holidays for only some classes close just those rows.
        closed: closed ?? noSchoolReason(date, offDays, holidays, c),
        record:
          (closed ?? noSchoolReason(date, offDays, holidays, c))
            ? null
            : classRecord(
                c.id,
                i,
                c.students,
                names[0],
                date,
                students.filter((s) => s.classId === c.id).map((s) => s.id),
              ),
      },
    ]
  })

  // Totals for the tiles, over the classes shown (and open) on this day.
  const open = rows.filter((r) => !r.closed)
  const submitted = open.flatMap((r) => (r.record?.kind === 'submitted' ? [r.record] : []))
  const present = submitted.reduce((n, r) => n + r.present, 0)
  const absent = submitted.reduce((n, r) => n + r.absent, 0)
  const overall = present + absent ? Math.round((present / (present + absent)) * 100) : null

  return (
    <SchoolShell school={school}>
      <BannerHeader
        title="Attendance Management"
        description={
          <span className="block max-w-[650px]">
            View daily attendance, open View / Correct to toggle P or A for any student, and manage teacher check-ins.
          </span>
        }
        actions={
          <div className="rounded-card bg-surface p-2 shadow-card">
            <DayNavigator date={date} onChange={setDate} />
          </div>
        }
      />

      <div className="mt-6 flex flex-col gap-2 rounded-card border border-line bg-surface p-4 sm:flex-row sm:items-center sm:gap-3.5 sm:px-5.5 sm:py-4.5">
        <label htmlFor="attendance-section" className="text-body text-copy">
          Attendance Section:
        </label>
        <Select
          id="attendance-section"
          label="Attendance Section"
          options={sections}
          value={section}
          onChange={(e) => setParam('section', e.target.value)}
          className="w-full sm:w-[230px]"
        />
        {section === 'students' && grades.length > 0 && (
          <>
            <label htmlFor="attendance-class" className="text-body text-copy sm:ml-4">
              Class:
            </label>
            <Select
              id="attendance-class"
              label="Class"
              options={gradeOptions}
              value={grade}
              onChange={(e) => setParam('class', e.target.value)}
              className="w-full sm:w-[180px]"
            />
          </>
        )}
      </div>

      {section === 'students' && (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <GradientStatCard
            tone="blue"
            label="Classes Submitted"
            value={`${submitted.length} / ${open.length}`}
            caption={closed ? 'No school on this day' : `${open.length - submitted.length} not taken yet`}
          />
          <GradientStatCard
            tone="green"
            label={`Students Present (${date})`}
            value={present}
            caption="From submitted classes"
          />
          <GradientStatCard
            tone="red"
            label={`Students Absent (${date})`}
            value={absent}
            caption="From submitted classes"
          />
          <GradientStatCard
            tone="orange"
            label="Overall Attendance %"
            value={overall === null ? '—' : `${overall}%`}
            caption={grade ? `Class ${grade}` : 'All classes'}
          />
        </div>
      )}

      {section === 'teachers' ? (
        <TeacherCheckIns
          teachers={teachers.filter((t) => t.status === 'active')}
          date={date}
          closed={closed}
          base={base}
        />
      ) : (
        <section className="mt-6 overflow-hidden rounded-card border border-line bg-surface">
          <h2 className="px-4 py-5 text-subheading font-semibold text-ink sm:px-5.5 sm:py-6">
            Class-wise Attendance Overview ({date})
          </h2>
          {closed && (
            <p className="mx-4 mb-4 rounded-control border border-line bg-subtle px-3 py-2 text-caption text-copy sm:mx-5.5">
              No school on {date}: {closed}. Attendance cannot be taken on weekly off days or holidays.
            </p>
          )}

          {/* Phones: one card per class instead of the wide table. */}
          <ul className="divide-y divide-line border-t-[0.5px] border-line md:hidden">
            {rows.map((r) => (
              <li key={r.cls.id} className="flex flex-col gap-3 p-4 text-caption text-copy">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-body font-medium text-ink">{r.label}</p>
                  <RecordBadge record={r.record} closed={r.closed} />
                </div>
                <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
                  <dt className="text-muted">Teacher</dt>
                  <dd>{r.teacher}</dd>
                  <dt className="text-muted">Present / Absent</dt>
                  <dd>
                    <Counts record={r.record} />
                  </dd>
                  <dt className="text-muted">Last Modified</dt>
                  <dd>{lastModified(r.record)}</dd>
                </dl>
                <ViewCorrectLink
                  to={`${base}/${r.cls.id}?date=${date}${grade ? `&class=${grade}` : ''}`}
                  label={r.label}
                />
              </li>
            ))}
            {rows.length === 0 && (
              <li className="p-6 text-center text-body text-muted">This school has no classes yet.</li>
            )}
          </ul>

          <div className="hidden overflow-x-auto md:block">
            <table className="w-full min-w-[900px] table-fixed text-left text-caption text-copy">
              <colgroup>
                <col className="w-[100px]" />
                <col className="w-[150px]" />
                <col className="w-[112px]" />
                <col className="w-[108px]" />
                <col className="w-[154px]" />
                <col />
                <col className="w-[130px]" />
              </colgroup>
              <thead className="border-y-[0.5px] border-line bg-canvas">
                <tr className="h-10 font-semibold">
                  <th className="pl-5.5">Class</th>
                  <th>Assigned Teacher</th>
                  <th>Present</th>
                  <th>Absent</th>
                  <th>Status</th>
                  <th>Last Modified</th>
                  <th className="pr-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.cls.id} className="h-14.5 border-b-[0.5px] border-line last:border-b-0">
                    <td className="pl-5.5 text-body font-semibold text-ink">{r.label}</td>
                    <td className="truncate pr-4">{r.teacher}</td>
                    <td className={r.record?.kind === 'submitted' ? 'text-success' : 'text-muted'}>
                      {r.record?.kind === 'submitted' ? r.record.present : '-'}
                    </td>
                    <td className={r.record?.kind === 'submitted' ? 'text-danger' : 'text-muted'}>
                      {r.record?.kind === 'submitted' ? r.record.absent : '-'}
                    </td>
                    <td>
                      <RecordBadge record={r.record} closed={r.closed} />
                    </td>
                    <td className="truncate pr-4">{lastModified(r.record)}</td>
                    <td className="pr-4 text-right">
                      <ViewCorrectLink
                        to={`${base}/${r.cls.id}?date=${date}${grade ? `&class=${grade}` : ''}`}
                        label={r.label}
                      />
                    </td>
                  </tr>
                ))}
                {rows.length === 0 && (
                  <tr className="h-14.5">
                    <td colSpan={7} className="text-center text-body text-muted">
                      This school has no classes yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </SchoolShell>
  )
}

function RecordBadge({ record, closed }: { record: ClassRecord | null; closed: string | null }) {
  if (closed) return <NoSchoolBadge label={closed.endsWith('(weekly off day)') ? 'Off Day' : 'Holiday'} />
  return record?.kind === 'submitted' ? <SubmittedBadge /> : <NotTakenBadge />
}

function Counts({ record }: { record: ClassRecord | null }) {
  if (record?.kind !== 'submitted') return <span className="text-muted">-</span>
  return (
    <>
      <span className="text-success">{record.present}</span> / <span className="text-danger">{record.absent}</span>
    </>
  )
}

const lastModified = (record: ClassRecord | null) =>
  record?.kind === 'submitted' ? `${record.by} · ${record.at}` : '—'

function ViewCorrectLink({ to, label }: { to: string; label: string }) {
  return (
    <Link
      to={to}
      aria-label={`View or correct attendance for class ${label}`}
      className={buttonClasses({ variant: 'soft', size: 'sm' })}
    >
      View / Correct
    </Link>
  )
}

/** "Teacher Attendance" section: one row per active teacher for the chosen day. */
function TeacherCheckIns({
  teachers,
  date,
  closed,
  base,
}: {
  teachers: Teacher[]
  date: string
  closed: string | null
  base: string
}) {
  const rows = teachers.map((t) => ({ teacher: t, record: closed ? null : teacherCheckIn(t.id, date) }))
  const correctPath = (t: Teacher) => `${base}/teachers/${t.id}?date=${date}`

  return (
    <section className="mt-6 overflow-hidden rounded-card border border-line bg-surface">
      <div className="px-4 py-5 sm:px-5 sm:pt-3.5 sm:pb-3">
        <h2 className="text-subheading font-semibold text-ink">Teacher Check-Ins ({date})</h2>
        <p className="text-caption text-copy">
          Teacher check-in is recorded once per working day and can be corrected here.
        </p>
      </div>
      {closed && (
        <p className="mx-4 mb-4 rounded-control border border-line bg-subtle px-3 py-2 text-caption text-copy sm:mx-5">
          No school on {date}: {closed}. Teachers don&apos;t check in on weekly off days or holidays.
        </p>
      )}

      {/* Phones: one card per teacher instead of the wide table. */}
      <ul className="divide-y divide-line border-t-[0.5px] border-line md:hidden">
        {rows.map(({ teacher, record }) => (
          <li key={teacher.id} className="flex flex-col gap-3 p-4 text-caption text-copy">
            <div className="flex items-center justify-between gap-2">
              <p className="truncate text-body font-medium text-ink">{teacher.name}</p>
              <CheckInBadge record={record} closed={closed} />
            </div>
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
              <dt className="text-muted">Check-In Time</dt>
              <dd>
                <CheckInTime record={record} />
              </dd>
              <dt className="text-muted">Note</dt>
              <dd>{noteOf(record)}</dd>
              <dt className="text-muted">Last Modified</dt>
              <dd>{checkInModified(teacher, record)}</dd>
            </dl>
            <CorrectLink to={correctPath(teacher)} name={teacher.name} />
          </li>
        ))}
        {rows.length === 0 && (
          <li className="p-6 text-center text-body text-muted">This school has no active teachers.</li>
        )}
      </ul>

      <div className="hidden overflow-x-auto md:block">
        <table className="w-full min-w-[880px] table-fixed text-left text-caption text-copy">
          <colgroup>
            <col className="w-[172px]" />
            <col className="w-[122px]" />
            <col className="w-[114px]" />
            <col className="w-[136px]" />
            <col />
            <col className="w-[110px]" />
          </colgroup>
          <thead className="border-y-[0.5px] border-line bg-canvas">
            <tr className="h-10 font-semibold">
              <th className="pl-5">Teacher Name</th>
              <th className="text-center">Check-In Time</th>
              <th>Status</th>
              <th>Note</th>
              <th>Last Modified</th>
              <th className="pr-3.5 text-right">Action</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ teacher, record }) => (
              <tr key={teacher.id} className="h-14.5 border-b-[0.5px] border-line last:border-b-0">
                <td className="truncate pl-5 text-body font-medium text-ink">{teacher.name}</td>
                <td className="text-center">
                  <CheckInTime record={record} />
                </td>
                <td>
                  <CheckInBadge record={record} closed={closed} />
                </td>
                <td className="truncate pr-4">{noteOf(record)}</td>
                <td className="truncate pr-4">{checkInModified(teacher, record)}</td>
                <td className="pr-3.5 text-right">
                  <CorrectLink to={correctPath(teacher)} name={teacher.name} />
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr className="h-14.5">
                <td colSpan={6} className="text-center text-body text-muted">
                  This school has no active teachers.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  )
}

function CheckInBadge({ record, closed }: { record: CheckIn | null; closed: string | null }) {
  if (closed) return <NoSchoolBadge label={closed.endsWith('(weekly off day)') ? 'Off Day' : 'Holiday'} />
  if (record?.kind === 'checked-in') return <CheckedInBadge />
  if (record?.kind === 'absent') return <AbsentBadge />
  return <NoSchoolBadge label="Not Yet" />
}

function CheckInTime({ record }: { record: CheckIn | null }) {
  if (record?.kind !== 'checked-in') return <span className="text-muted">-</span>
  return (
    <span className="inline-flex items-center gap-1.5">
      <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
        <circle cx="7" cy="7" r="5.75" stroke="currentColor" strokeWidth="1.2" />
        <path d="M7 4v3l2 1.25" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
      </svg>
      {record.time}
    </span>
  )
}

const noteOf = (record: CheckIn | null) => (record?.kind === 'absent' ? record.note : '-')

const checkInModified = (teacher: Teacher, record: CheckIn | null) =>
  record && record.kind !== 'not-yet' ? `${teacher.name} · ${record.modifiedAt}` : '—'

function CorrectLink({ to, name }: { to: string; name: string }) {
  return (
    <Link
      to={to}
      aria-label={`Correct check-in for ${name}`}
      className={buttonClasses({ variant: 'soft', size: 'sm' })}
    >
      Correct
    </Link>
  )
}
