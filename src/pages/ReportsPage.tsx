import { useId, useMemo, useState } from 'react'
import { useParams } from 'react-router'
import { PageHeader } from '../components/layout/AppShell'
import { SchoolShell } from '../components/layout/SchoolShell'
import { DownloadIcon } from '../components/workspace/WorkspaceParts'
import { Button } from '../components/ui/Button'
import { Select } from '../components/ui/Select'
import { classRecord, studentMark } from '../data/attendanceStore'
import { classLabel, useClasses } from '../data/classStore'
import { noSchoolReason, useHolidays, useOffDays } from '../data/holidayStore'
import { todayIso } from '../data/schoolDay'
import { useSchool } from '../data/schoolStore'
import { useStudents } from '../data/studentStore'
import { useTeachers } from '../data/teacherStore'
import { SchoolNotFound } from './SchoolWorkspacePage'

// Built from a screenshot (Figma's API limit was reached), so spacing is scaled
// from that image rather than read from the design file.

type Mark = 'P' | 'A' | 'H' | '-'

const reportTypes = [
  { value: 'register', label: 'Monthly Class Register' },
  { value: 'daily', label: 'Daily Report' },
  { value: 'student', label: 'Student Report' },
  { value: 'teacher', label: 'Teacher Attendance' },
]

const markStyles: Record<Mark, string> = {
  P: 'bg-success-bg/60 text-success',
  A: 'bg-danger-bg text-danger',
  H: 'bg-subtle text-copy',
  '-': 'text-muted',
}

/** /schools/:code/workspace/reports */
export function ReportsPage() {
  const school = useSchool(useParams().code)
  const classes = useClasses(school?.code)
  const students = useStudents(school?.code)
  const teachers = useTeachers(school?.code)
  const holidays = useHolidays(school?.code)
  const offDays = useOffDays(school?.code)
  const monthId = useId()
  const [type, setType] = useState('register')
  const [month, setMonth] = useState(() => todayIso().slice(0, 7))
  // Start on the first class that has students, so the register isn't empty.
  const [classChoice, setClassChoice] = useState<string | null>(null)
  const defaultClass = classes.find((c) => students.some((s) => s.classId === c.id)) ?? classes[0]
  const cls = classes.find((c) => c.id === classChoice) ?? defaultClass

  const register = useMemo(() => {
    if (!cls) return null
    const [y, m] = month.split('-').map(Number)
    const dayCount = new Date(Date.UTC(y, m, 0)).getUTCDate()
    const dates = Array.from({ length: dayCount }, (_, i) => `${month}-${String(i + 1).padStart(2, '0')}`)
    const classIndex = classes.indexOf(cls)
    const teacher = teachers.find((t) => t.classIds.includes(cls.id))?.name
    const today = todayIso()
    const dayStates = dates.map((d): 'future' | 'closed' | 'not-taken' | 'taken' => {
      if (d > today) return 'future'
      if (noSchoolReason(d, offDays, holidays)) return 'closed'
      return classRecord(cls.id, classIndex, cls.students, teacher, d).kind === 'submitted' ? 'taken' : 'not-taken'
    })
    const rows = students
      .filter((s) => s.classId === cls.id)
      .sort((a, b) => a.roll - b.roll)
      .map((s) => {
        const marks = dates.map((d, i): Mark => {
          const state = dayStates[i]
          if (state === 'closed') return 'H'
          return state === 'taken' ? studentMark(s.id, d) : '-'
        })
        const present = marks.filter((x) => x === 'P').length
        const taken = present + marks.filter((x) => x === 'A').length
        return { student: s, marks, present, taken, percent: taken ? Math.round((present / taken) * 100) : null }
      })
    return { days: dates.length, rows }
  }, [cls, classes, students, teachers, holidays, offDays, month])

  if (!school) return <SchoolNotFound />
  const title = cls ? `Monthly Class Register — Class ${classLabel(cls)} (${month})` : 'Monthly Class Register'

  const exportCsv = () => {
    if (!register || !cls) return
    const header = ['Name', 'School ID', ...Array.from({ length: register.days }, (_, i) => String(i + 1)), 'Total', '%']
    const lines = register.rows.map((r) => [
      r.student.name,
      r.student.id,
      ...r.marks,
      `${r.present}/${r.taken}`,
      r.percent === null ? '' : `${r.percent}%`,
    ])
    const quote = (v: string) => `"${v.replace(/"/g, '""')}"`
    const csv = [[title], header, ...lines].map((row) => row.map(quote).join(',')).join('\r\n')
    // BOM so Excel reads the "—" correctly.
    const url = URL.createObjectURL(new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' }))
    const a = document.createElement('a')
    a.href = url
    a.download = `${school.code}-register-${cls.id}-${month}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <SchoolShell school={school}>
      <PageHeader
        title="Attendance Reports"
        description="Generate daily, monthly register, student, and teacher attendance reports and export to Excel."
        actions={
          <Button size="lg" className="w-full sm:w-auto" onClick={exportCsv} disabled={type !== 'register' || !register?.rows.length}>
            <DownloadIcon />
            Export Excel
          </Button>
        }
      />

      <div className="mt-6 grid gap-4 rounded-card border border-line bg-surface p-4 sm:flex sm:flex-wrap sm:items-end sm:gap-6 sm:px-5.5 sm:py-5">
        <Select
          label="Report Type"
          showLabel
          options={reportTypes}
          value={type}
          onChange={(e) => setType(e.target.value)}
          className="sm:w-[236px]"
        />
        <Select
          label="Class-Section"
          showLabel
          options={classes.map((c) => ({ value: c.id, label: classLabel(c) }))}
          value={cls?.id ?? ''}
          onChange={(e) => setClassChoice(e.target.value)}
          disabled={type !== 'register'}
          className="sm:w-[95px]"
        />
        <div className="flex flex-col gap-1">
          <label htmlFor={monthId} className="text-body font-medium text-copy">
            Month
          </label>
          <input
            id={monthId}
            type="month"
            value={month}
            max={todayIso().slice(0, 7)}
            disabled={type !== 'register'}
            // Clearing the field would leave no month to show, so ignore that.
            onChange={(e) => e.target.value && setMonth(e.target.value)}
            className="h-control-lg w-full rounded-control border border-line-subtle bg-surface px-3 text-body text-ink outline-none focus:border-link sm:w-[162px]"
          />
        </div>
      </div>

      {type !== 'register' ? (
        <section className="mt-6 rounded-card border border-line bg-surface p-6 text-center text-body text-muted">
          {reportTypes.find((r) => r.value === type)?.label} is not built yet.
        </section>
      ) : (
        <section className="mt-6 overflow-hidden rounded-card border border-line bg-surface">
          <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 px-4 py-5 sm:px-5.5 sm:py-6">
            <h2 className="text-subheading font-semibold text-ink">{title}</h2>
            <p className="text-micro text-copy">P: Present · A: Absent · H: Holiday/Off · -: Not taken</p>
          </div>

          {!register || register.rows.length === 0 ? (
            <p className="border-t-[0.5px] border-line p-6 text-center text-body text-muted">
              {cls ? `No students in class ${classLabel(cls)} yet.` : 'This school has no classes yet.'}
            </p>
          ) : (
            // A register is a grid by nature, so it scrolls sideways on small screens
            // with the name column pinned.
            <div className="overflow-x-auto border-t-[0.5px] border-line">
              <table className="w-full border-collapse text-center text-caption text-copy">
                <thead className="border-b-[0.5px] border-line bg-canvas">
                  <tr className="h-10">
                    <th className="sticky left-0 z-10 min-w-[120px] bg-canvas pl-4 text-left font-semibold sm:pl-5.5">Name</th>
                    {Array.from({ length: register.days }, (_, i) => (
                      <th key={i} className="min-w-6 px-0.5 text-body font-normal text-ink">
                        {i + 1}
                      </th>
                    ))}
                    <th className="px-3 font-semibold">Total</th>
                    <th className="pr-4 pl-2 font-semibold sm:pr-5.5">%</th>
                  </tr>
                </thead>
                <tbody>
                  {register.rows.map((r) => (
                    <tr key={r.student.id} className="h-14.5 border-b-[0.5px] border-line last:border-b-0">
                      <th scope="row" className="sticky left-0 z-10 bg-surface pl-4 text-left font-normal sm:pl-5.5">
                        <span className="block text-caption whitespace-nowrap text-ink">{r.student.name}</span>
                        <span className="block text-micro text-copy">{r.student.id}</span>
                      </th>
                      {r.marks.map((mark, i) => (
                        <td key={i} className={`text-body ${markStyles[mark]}`}>
                          {mark}
                        </td>
                      ))}
                      <td className="px-3 text-body whitespace-nowrap text-ink">
                        {r.present}/{r.taken}
                      </td>
                      <td className="pr-4 pl-2 text-body text-ink sm:pr-5.5">{r.percent === null ? '—' : `${r.percent}%`}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </SchoolShell>
  )
}
