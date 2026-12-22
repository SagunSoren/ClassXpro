import { useId, useState } from 'react'
import { useParams } from 'react-router'
import { PageHeader } from '../components/layout/AppShell'
import { SchoolShell } from '../components/layout/SchoolShell'
import { MonthField, RegisterTable, registerLegend, useRegister } from '../components/workspace/ClassRegister'
import { DownloadIcon } from '../components/workspace/WorkspaceParts'
import { Button } from '../components/ui/Button'
import { Select } from '../components/ui/Select'
import { classLabel, useClasses } from '../data/classStore'
import { useHolidays, useOffDays } from '../data/holidayStore'
import { todayIso } from '../data/schoolDay'
import { useSchool } from '../data/schoolStore'
import { useStudents } from '../data/studentStore'
import { useTeachers } from '../data/teacherStore'
import { SchoolNotFound } from './SchoolWorkspacePage'

// Built from a screenshot (Figma's API limit was reached), so spacing is scaled
// from that image rather than read from the design file.

const reportTypes = [
  { value: 'register', label: 'Monthly Class Register' },
  { value: 'daily', label: 'Daily Report' },
  { value: 'student', label: 'Student Report' },
  { value: 'teacher', label: 'Teacher Attendance' },
]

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

  const register = useRegister(cls, { classes, students, teachers, holidays, offDays }, month)

  if (!school) return <SchoolNotFound />
  const title = cls ? `Monthly Class Register — Class ${classLabel(cls)} (${month})` : 'Monthly Class Register'

  const exportCsv = () => {
    if (!register || !cls) return
    const header = ['Name', 'School ID', ...register.dates.map((d) => String(Number(d.slice(8)))), 'Total', '%']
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
        <MonthField id={monthId} value={month} onChange={setMonth} disabled={type !== 'register'} />
      </div>

      {type !== 'register' ? (
        <section className="mt-6 rounded-card border border-line bg-surface p-6 text-center text-body text-muted">
          {reportTypes.find((r) => r.value === type)?.label} is not built yet.
        </section>
      ) : (
        <section className="mt-6 overflow-hidden rounded-card border border-line bg-surface">
          <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 px-4 py-5 sm:px-5.5 sm:py-6">
            <h2 className="text-subheading font-semibold text-ink">{title}</h2>
            <p className="text-micro text-copy">{registerLegend}</p>
          </div>

          {!register || register.rows.length === 0 ? (
            <p className="border-t-[0.5px] border-line p-6 text-center text-body text-muted">
              {cls ? `No students in class ${classLabel(cls)} yet.` : 'This school has no classes yet.'}
            </p>
          ) : (
            <RegisterTable register={register} />
          )}
        </section>
      )}
    </SchoolShell>
  )
}
