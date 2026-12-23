import { useId, useState } from 'react'
import { useParams, useSearchParams } from 'react-router'
import { PageHeader } from '../components/layout/AppShell'
import { SchoolShell, workspacePath } from '../components/layout/SchoolShell'
import { BackLink } from '../components/ui/BackLink'
import { MonthField, RegisterTable, monthDates, registerLegend, useRegister } from '../components/workspace/ClassRegister'
import { notifySuccess } from '../components/ui/notify'
import { correctMark } from '../data/attendanceStore'
import { classLabel, useClasses } from '../data/classStore'
import { useHolidays, useOffDays } from '../data/holidayStore'
import { todayIso } from '../data/schoolDay'
import { useSchool } from '../data/schoolStore'
import { useStudents } from '../data/studentStore'
import { useTeachers } from '../data/teacherStore'
import { SchoolNotFound } from './SchoolWorkspacePage'

/**
 * /schools/:code/workspace/attendance/:classId?date=YYYY-MM-DD
 * The monthly register from Reports, with each school day's P / A clickable.
 */
export function CorrectAttendancePage() {
  const { code, classId } = useParams()
  const [params] = useSearchParams()
  const school = useSchool(code)
  const classes = useClasses(school?.code)
  const students = useStudents(school?.code)
  const teachers = useTeachers(school?.code)
  const holidays = useHolidays(school?.code)
  const offDays = useOffDays(school?.code)
  const monthId = useId()

  const asked = params.get('date') ?? ''
  const date = /^\d{4}-\d{2}-\d{2}$/.test(asked) && asked <= todayIso() ? asked : todayIso()
  const [month, setMonth] = useState(date.slice(0, 7))

  const cls = classes.find((c) => c.id === classId)
  // For now every class shows a register: a class with no students yet borrows the
  // sample list from the first class that has some. TODO: remove once real students exist.
  const sample = cls && !students.some((s) => s.classId === cls.id)
  const shown = sample
    ? students
        .filter((s) => s.classId === students[0]?.classId)
        .map((s) => ({ ...s, classId: cls.id }))
    : students
  const register = useRegister(cls, { classes, students: shown, teachers, holidays, offDays }, monthDates(month))

  if (!school) return <SchoolNotFound />
  const base = workspacePath(school.code, 'attendance')
  const fromClass = params.get('class')
  const backPath = `${base}?date=${date}${fromClass ? `&class=${encodeURIComponent(fromClass)}` : ''}`

  const toggle = (studentId: string, day: string, next: 'P' | 'A') => {
    if (!cls) return
    // TODO: send to the backend, which keeps the audit history.
    correctMark(cls.id, studentId, day, next)
    const name = students.find((s) => s.id === studentId)?.name
    const when = new Date(`${day}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' })
    notifySuccess('Attendance Updated', `Attendance for ${name} on ${when} was updated to ${next === 'P' ? 'present' : 'absent'}.`)
  }

  return (
    <SchoolShell school={school}>
      <BackLink to={backPath} label="Back to Attendance" />
      <div className="mt-5.5">
        <PageHeader
          title="View / Correct Attendance"
          description="Click a P or A to switch it between present and absent. Changes save straight away."
        />
      </div>

      <div className="mt-6 grid gap-4 rounded-card border border-line bg-surface p-4 sm:flex sm:flex-wrap sm:items-end sm:gap-6 sm:px-5.5 sm:py-5">
        <MonthField id={monthId} value={month} onChange={setMonth} />
      </div>

      <section className="mt-6 overflow-hidden rounded-card border border-line bg-surface">
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 px-4 py-5 sm:px-5.5 sm:py-6">
          <h2 className="text-subheading font-semibold text-ink">
            {cls ? `Class Register — Class ${classLabel(cls)} (${month})` : 'Class Register'}
          </h2>
          <p className="text-micro text-copy">{registerLegend}</p>
        </div>

        {!cls ? (
          <p className="border-t-[0.5px] border-line p-6 text-center text-body text-muted">This class was not found.</p>
        ) : !register || register.rows.length === 0 ? (
          <p className="border-t-[0.5px] border-line p-6 text-center text-body text-muted">
            No students in class {classLabel(cls)} yet.
          </p>
        ) : (
          <RegisterTable register={register} highlightDate={date} onToggle={toggle} />
        )}
      </section>
    </SchoolShell>
  )
}
