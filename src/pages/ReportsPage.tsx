import { useId, useState } from 'react'
import { useParams } from 'react-router'
import { BannerHeader } from '../components/layout/BannerHeader'
import { SchoolShell } from '../components/layout/SchoolShell'
import {
  MonthField,
  RegisterTable,
  monthDates,
  registerLegend,
  useRegister,
  weekDates,
} from '../components/workspace/ClassRegister'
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
  { value: 'monthly', label: 'Monthly Class Report' },
  { value: 'weekly', label: 'Weekly Class Report' },
  { value: 'daily', label: 'Daily Class Report' },
] as const
type ReportType = (typeof reportTypes)[number]['value']

const shortMonth = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-GB', { month: 'short', timeZone: 'UTC' })

const shortDate = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  })

/** /schools/:code/workspace/reports */
export function ReportsPage() {
  const school = useSchool(useParams().code)
  const classes = useClasses(school?.code)
  const students = useStudents(school?.code)
  const teachers = useTeachers(school?.code)
  const holidays = useHolidays(school?.code)
  const offDays = useOffDays(school?.code)
  const monthId = useId()
  const dateId = useId()
  const [type, setType] = useState<ReportType>('monthly')
  const [month, setMonth] = useState(() => todayIso().slice(0, 7))
  const [day, setDay] = useState(todayIso)
  // Start on the first class that has students, so the register isn't empty.
  const [classChoice, setClassChoice] = useState<string | null>(null)
  const defaultClass = classes.find((c) => students.some((s) => s.classId === c.id)) ?? classes[0]
  const cls = classes.find((c) => c.id === classChoice) ?? defaultClass

  const dates = type === 'monthly' ? monthDates(month) : type === 'weekly' ? weekDates(day) : [day]
  const register = useRegister(cls, { classes, students, teachers, holidays, offDays }, dates)

  if (!school) return <SchoolNotFound />
  const period =
    type === 'monthly' ? month : type === 'weekly' ? `${shortDate(dates[0])} – ${shortDate(dates[6])}` : shortDate(day)
  const reportName = reportTypes.find((r) => r.value === type)!.label
  const title = cls ? `${reportName} — Class ${classLabel(cls)} (${period})` : reportName

  const exportCsv = () => {
    if (!register || !cls) return
    // Weekday letters (M T W …) above the day numbers, as on screen.
    const weekdays = [
      '',
      '',
      ...register.dates.map((d) => 'SMTWTFS'[new Date(`${d}T00:00:00Z`).getUTCDay()]),
      '',
      '',
      '',
    ]
    const header = [
      'Name',
      'School ID',
      ...register.dates.map((d) => String(Number(d.slice(8)))),
      'Total',
      '%',
      'Absence Reasons',
    ]
    const lines = register.rows.map((r) => [
      r.student.name,
      r.student.id,
      // A× marks an absence with a reason, as on screen; the reasons are listed at the end.
      ...r.marks.map((m, i) => (r.reasons[i] ? `${m}×` : m)),
      `${r.present}/${r.taken}`,
      r.percent === null ? '' : `${r.percent}%`,
      register.dates
        .flatMap((d, i) => (r.reasons[i] ? [`${Number(d.slice(8))} ${shortMonth(d)}: ${r.reasons[i]}`] : []))
        .join('; '),
    ])
    const quote = (v: string) => `"${v.replace(/"/g, '""')}"`
    const csv = [[title], weekdays, header, ...lines].map((row) => row.map(quote).join(',')).join('\r\n')
    // BOM so Excel reads the "—" correctly.
    const url = URL.createObjectURL(new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' }))
    const a = document.createElement('a')
    a.href = url
    a.download = `${school.code}-${type}-report-${cls.id}-${type === 'monthly' ? month : type === 'weekly' ? `week-of-${dates[0]}` : day}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <SchoolShell school={school}>
      <BannerHeader
        title="Attendance Reports"
        description="Generate monthly, weekly and daily class attendance reports and export to Excel."
        actions={
          <Button
            variant="banner"
            size="lg"
            className="w-full sm:w-auto"
            onClick={exportCsv}
            disabled={!register?.rows.length}
          >
            <DownloadIcon />
            Export Excel
          </Button>
        }
      />

      <div className="mt-6 grid gap-4 rounded-card border border-line bg-surface p-4 sm:flex sm:flex-wrap sm:items-end sm:gap-6 sm:px-5.5 sm:py-5">
        <Select
          label="Report Type"
          showLabel
          options={[...reportTypes]}
          value={type}
          onChange={(e) => setType(e.target.value as ReportType)}
          className="sm:w-[236px]"
        />
        <Select
          label="Class-Section"
          showLabel
          options={classes.map((c) => ({ value: c.id, label: classLabel(c) }))}
          value={cls?.id ?? ''}
          onChange={(e) => setClassChoice(e.target.value)}
          className="sm:w-[95px]"
        />
        {type === 'monthly' ? (
          <MonthField id={monthId} value={month} onChange={setMonth} />
        ) : (
          <div className="flex flex-col gap-1">
            <label htmlFor={dateId} className="text-body font-medium text-copy">
              {type === 'weekly' ? 'Any Day in the Week' : 'Date'}
            </label>
            <input
              id={dateId}
              type="date"
              value={day}
              max={todayIso()}
              // Clearing the field would leave no date to show, so ignore that.
              onChange={(e) => e.target.value && setDay(e.target.value)}
              className="h-control-lg w-full rounded-control border border-line-subtle bg-surface px-3 text-body text-ink outline-none focus:border-link sm:w-[180px]"
            />
          </div>
        )}
      </div>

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
    </SchoolShell>
  )
}
