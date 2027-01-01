import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import arrowRightWhite from '../assets/icons/arrow-right-white.svg'
import editIcon from '../assets/icons/edit-dark.svg'
import { SchoolShell, workspacePath } from '../components/layout/SchoolShell'
import { TrashIcon } from '../components/schools/SchoolTableParts'
import { BackLink } from '../components/ui/BackLink'
import { Button, buttonClasses } from '../components/ui/Button'
import { ConfirmDialog } from '../components/ui/ConfirmDialog'
import { notifySuccess } from '../components/ui/notify'
import { SearchInput } from '../components/ui/SearchInput'
import { StatusDot } from '../components/ui/StatusDot'
import { lowAttendancePercent, monthDates, useRegister } from '../components/workspace/ClassRegister'
import { EditClassDialog } from '../components/workspace/EditClassDialog'
import { SchoolNameLink } from '../components/workspace/WorkspaceParts'
import { classRecord, useAttendanceVersion } from '../data/attendanceStore'
import { deleteClass, useClasses } from '../data/classStore'
import { noSchoolReason, useHolidays, useOffDays } from '../data/holidayStore'
import { todayIso } from '../data/schoolDay'
import { useSchool } from '../data/schoolStore'
import { compareRolls, guardianName, useStudents } from '../data/studentStore'
import { unassignClass, useTeachers } from '../data/teacherStore'
import { SchoolNotFound } from './SchoolWorkspacePage'

// Built from a screenshot (Figma's API limit was reached), so spacing is scaled
// from that image rather than read from the design file.

/** "9845011221" → "+91 98450 11221" */
const indianPhone = (digits: string) =>
  /^\d{10}$/.test(digits) ? `+91 ${digits.slice(0, 5)} ${digits.slice(5)}` : digits || '—'

/** /schools/:code/workspace/classes/:classId */
export function ViewClassPage() {
  const { code, classId } = useParams()
  const navigate = useNavigate()
  const school = useSchool(code)
  const classes = useClasses(school?.code)
  const teachers = useTeachers(school?.code)
  const students = useStudents(school?.code)
  const holidays = useHolidays(school?.code)
  const offDays = useOffDays(school?.code)
  const version = useAttendanceVersion()
  const [query, setQuery] = useState('')
  const [editing, setEditing] = useState(false)
  const [deleting, setDeleting] = useState(false)

  const cls = classes.find((c) => c.id === classId)
  const today = todayIso()
  const month = today.slice(0, 7)
  const classStudents = useMemo(
    () => students.filter((s) => s.classId === cls?.id).sort((a, b) => compareRolls(a.roll, b.roll)),
    [students, cls],
  )
  const register = useRegister(cls, { classes, students, teachers, holidays, offDays }, monthDates(month))

  // Today's figures and this month's overall percentage, from the class's daily records.
  const stats = useMemo(() => {
    void version // recompute when a correction is saved
    if (!cls) return null
    const index = classes.indexOf(cls)
    const teacher = teachers.find((t) => t.classIds.includes(cls.id))?.name
    const ids = classStudents.map((s) => s.id)
    const closedToday = noSchoolReason(today, offDays, holidays)
    const todayRecord = closedToday ? null : classRecord(cls.id, index, cls.students, teacher, today, ids)
    let present = 0
    let total = 0
    for (const d of monthDates(month)) {
      if (d > today || noSchoolReason(d, offDays, holidays)) continue
      const r = classRecord(cls.id, index, cls.students, teacher, d, ids)
      if (r.kind === 'submitted') {
        present += r.present
        total += r.present + r.absent
      }
    }
    return {
      closedToday,
      today: todayRecord?.kind === 'submitted' ? todayRecord : null,
      overall: total ? Math.round((present / total) * 100) : null,
    }
  }, [cls, classes, teachers, classStudents, offDays, holidays, today, month, version])

  if (!school) return <SchoolNotFound />
  const listPath = workspacePath(school.code, 'classes')

  if (!cls || !stats)
    return (
      <SchoolShell school={school}>
        <BackLink to={listPath} label="Back to Classes & Sections" />
        <h1 className="mt-5.5 text-title font-semibold text-ink">Class not found</h1>
        <p className="mt-1 text-body text-copy">This class may have been deleted or renamed.</p>
      </SchoolShell>
    )

  const name = `Class ${cls.id}`
  const assigned = teachers.filter((t) => t.classIds.includes(cls.id))
  const marks = new Map(register?.rows.map((r) => [r.student.id, r]))
  const q = query.trim().toLowerCase()
  const shown = q
    ? classStudents.filter((s) =>
        [s.name, s.id, s.roll, s.guardian ? guardianName(s.guardian) : ''].some((v) => v.toLowerCase().includes(q)),
      )
    : classStudents
  const todayNote = stats.closedToday ? 'No school today' : stats.today ? '' : 'Not taken yet'
  const isActive = cls.status === 'active'

  return (
    <SchoolShell school={school}>
      <BackLink to={listPath} label="Back to Classes & Sections" />

      <div className="mt-5.5 flex flex-wrap items-center justify-between gap-x-4 gap-y-6">
        <div className="min-w-0">
          <div className="flex items-center gap-2.5">
            <span
              className={`size-2 shrink-0 rounded-full ${isActive ? 'bg-success' : 'bg-danger'}`}
              title={isActive ? 'Active' : 'Inactive'}
            >
              <span className="sr-only">{isActive ? 'Active' : 'Inactive'}</span>
            </span>
            <h1 className="truncate text-title font-semibold text-ink">{name}</h1>
          </div>
          <p className="mt-1 pl-4.5 text-body">
            <SchoolNameLink school={school} />
          </p>
        </div>

        <div className="grid w-full grid-cols-2 gap-3 sm:flex sm:w-auto">
          <Button variant="secondary" size="lg" onClick={() => setEditing(true)}>
            <span className="flex size-5 items-center justify-center">
              <img src={editIcon} alt="" />
            </span>
            Edit Class
          </Button>
          <Button variant="danger-soft" size="lg" onClick={() => setDeleting(true)}>
            <TrashIcon />
            Delete
          </Button>
          <Link
            to={`${workspacePath(school.code, 'attendance')}/${cls.id}?date=${today}`}
            className={`${buttonClasses({ size: 'lg' })} col-span-2 gap-2`}
          >
            Open Attendance
            <span className="flex size-6 items-center justify-center">
              <img src={arrowRightWhite} alt="" className="rotate-90" />
            </span>
          </Link>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-3.5">
        <StatCard value={String(cls.students)} label="Total Students" />
        <StatCard
          value={stats.today ? String(stats.today.absent).padStart(2, '0') : '—'}
          label={`Students Absent${todayNote ? ` (${todayNote})` : ''}`}
          valueClassName="text-danger"
        />
        <StatCard
          value={stats.today ? String(stats.today.present).padStart(2, '0') : '—'}
          label={`Present Today (${today})`}
          valueClassName="text-success"
        />
        <StatCard
          value={stats.overall === null ? '—' : `${stats.overall}%`}
          label="Overall Attendance Percentage"
          title="This month so far"
        />
      </div>

      <section className="mt-6 overflow-hidden rounded-card border border-line bg-surface">
        <div className="px-4 py-4 sm:px-5.5">
          <h2 className="text-subheading font-semibold text-ink">Assigned Teacher(s)</h2>
          <p className="mt-0.5 text-micro text-copy">Teachers who take the daily attendance for {name}.</p>
        </div>
        {assigned.length === 0 ? (
          <p className="border-t-[0.5px] border-line p-6 text-center text-body text-muted">
            No teacher is assigned to this class yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-caption text-copy">
              <thead className="border-y-[0.5px] border-line bg-canvas">
                <tr className="h-10">
                  <th className="pl-4 font-semibold sm:pl-5.5">Name</th>
                  <th className="font-semibold">Email (Login ID)</th>
                  <th className="font-semibold">Phone</th>
                  <th className="pr-4 text-right font-semibold sm:pr-5.5">Action</th>
                </tr>
              </thead>
              <tbody>
                {assigned.map((t) => (
                  <tr key={t.id} className="h-14.5 border-b-[0.5px] border-line last:border-b-0">
                    <td className="pl-4 sm:pl-5.5">
                      <span className="flex items-center gap-1.5">
                        <StatusDot status={t.status} />
                        <span className="text-body font-medium text-ink">{t.name}</span>
                      </span>
                      {(t.designation || t.subjects?.length) && (
                        <span className="block pl-3.5 text-micro text-copy">
                          {[t.designation, t.subjects?.join(', ')].filter(Boolean).join(' · ')}
                        </span>
                      )}
                    </td>
                    <td>{t.email}</td>
                    <td className="whitespace-nowrap">{indianPhone(t.phone ?? '')}</td>
                    <td className="pr-4 text-right sm:pr-5.5">
                      <Link
                        to={`${workspacePath(school.code, 'teachers')}/${t.id}`}
                        aria-label={`Manage ${t.name}`}
                        className={`${buttonClasses({ variant: 'secondary', size: 'sm' })} min-w-19`}
                      >
                        Manage
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="mt-6 overflow-hidden rounded-card border border-line bg-surface">
        <div className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5.5">
          <h2 className="text-subheading font-semibold text-ink">
            Students in {name} ({classStudents.length})
          </h2>
          <SearchInput
            label="Search students"
            placeholder="Search name, ID, roll..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full sm:w-[260px]"
          />
        </div>
        {shown.length === 0 ? (
          <p className="border-t-[0.5px] border-line p-6 text-center text-body text-muted">
            {classStudents.length === 0 ? 'No students in this class yet.' : `No students match "${query.trim()}".`}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] text-left text-caption text-copy">
              <thead className="border-y-[0.5px] border-line bg-canvas">
                <tr className="h-10">
                  <th className="pl-4 font-semibold sm:pl-5.5">Roll</th>
                  <th className="font-semibold">School ID</th>
                  <th className="font-semibold">Student Name</th>
                  <th className="font-semibold">Parent / Guardian</th>
                  <th className="font-semibold">Phone</th>
                  <th className="font-semibold" title="Days present / days attendance was taken this month">
                    Present / Working
                  </th>
                  <th className="font-semibold">Attendance %</th>
                  <th className="pr-4 text-right font-semibold sm:pr-5.5">Action</th>
                </tr>
              </thead>
              <tbody>
                {shown.map((s) => {
                  const r = marks.get(s.id)
                  const percent = r?.percent ?? null
                  return (
                    <tr key={s.id} className="h-14.5 border-b-[0.5px] border-line last:border-b-0">
                      <td className="pl-4 sm:pl-5.5">{s.roll}</td>
                      <td>{s.id}</td>
                      <td>
                        <span className="flex items-center gap-1.5">
                          <StatusDot status={s.status} />
                          <span className="font-semibold text-ink">{s.name}</span>
                        </span>
                      </td>
                      <td>{s.guardian ? guardianName(s.guardian) : '—'}</td>
                      <td className="whitespace-nowrap">{indianPhone(s.guardian?.mobile ?? '')}</td>
                      <td>{r ? `${r.present}/${r.taken}` : '—'}</td>
                      <td
                        className={
                          percent !== null && percent < lowAttendancePercent
                            ? 'font-bold text-danger'
                            : 'font-semibold text-ink'
                        }
                      >
                        {percent === null ? '—' : `${percent}%`}
                      </td>
                      <td className="pr-4 text-right sm:pr-5.5">
                        <Link
                          to={`${workspacePath(school.code, 'students')}/${encodeURIComponent(s.id)}`}
                          aria-label={`Manage ${s.name}`}
                          className={`${buttonClasses({ variant: 'secondary', size: 'sm' })} min-w-19`}
                        >
                          Manage
                        </Link>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {editing && (
        <EditClassDialog
          schoolCode={school.code}
          schoolClass={cls}
          classes={classes}
          onClose={() => setEditing(false)}
          onSaved={(id) => {
            setEditing(false)
            if (id !== cls.id) navigate(`${listPath}/${id}`, { replace: true })
          }}
        />
      )}

      <ConfirmDialog
        open={deleting}
        tone="danger"
        title={`Delete ${name}?`}
        confirmLabel="Delete Class"
        onConfirm={() => {
          // TODO: call the backend. Students keep their records; teachers are unassigned.
          unassignClass(school.code, cls.id)
          deleteClass(school.code, cls.id)
          notifySuccess('Class Deleted', `${name} was deleted.`)
          navigate(listPath)
        }}
        onCancel={() => setDeleting(false)}
      >
        This permanently removes {name} from {school.name} and unassigns its teachers. This cannot be undone.
      </ConfirmDialog>
    </SchoolShell>
  )
}

function StatCard({
  value,
  label,
  valueClassName = 'text-ink',
  title,
}: {
  value: string
  label: string
  valueClassName?: string
  title?: string
}) {
  return (
    <div className="min-w-0 rounded-card border border-line bg-surface px-4 py-5 sm:px-4.5 sm:py-6" title={title}>
      <p className={`text-display font-bold ${valueClassName}`}>{value}</p>
      <p className="mt-2 text-caption text-copy">{label}</p>
    </div>
  )
}
