import { useMemo, useState, type FocusEvent, type MouseEvent } from 'react'
import { absenceReason, classRecord, studentMark, useAttendanceVersion } from '../../data/attendanceStore'
import type { SchoolClass } from '../../data/classStore'
import { noSchoolReason, type Holiday, type WeekDay } from '../../data/holidayStore'
import { todayIso } from '../../data/schoolDay'
import { compareRolls, type Student } from '../../data/studentStore'
import type { Teacher } from '../../data/teacherStore'

export type Mark = 'P' | 'A' | 'H' | '-'
type DayState = 'future' | 'closed' | 'not-taken' | 'taken'

export type Register = {
  dates: string[]
  dayStates: DayState[]
  rows: {
    student: Student
    marks: Mark[]
    /** The parent's reason for each absent day, where one was given. */
    reasons: (string | undefined)[]
    present: number
    taken: number
    percent: number | null
  }[]
}

const markStyles: Record<Mark, string> = {
  P: 'bg-success-bg/60 text-success',
  A: 'bg-danger-bg text-danger',
  H: 'bg-subtle text-copy',
  '-': 'text-muted',
}

/** Attendance below this percentage is shown in bold red. */
export const lowAttendancePercent = 40

export const registerLegend =
  'P: Present · A: Absent · A×: Absent with reason (hover to see) · H: Holiday/Off · -: Not taken'

/** Every date of a month, e.g. "2026-12" → 2026-12-01 … 2026-12-31. */
export function monthDates(month: string) {
  const [y, m] = month.split('-').map(Number)
  const dayCount = new Date(Date.UTC(y, m, 0)).getUTCDate()
  return Array.from({ length: dayCount }, (_, i) => `${month}-${String(i + 1).padStart(2, '0')}`)
}

/** Monday to Sunday of the week that contains `date`. */
export function weekDates(date: string) {
  const d = new Date(`${date}T00:00:00Z`)
  const monday = new Date(d.getTime() - ((d.getUTCDay() + 6) % 7) * 86_400_000)
  return Array.from({ length: 7 }, (_, i) => new Date(monday.getTime() + i * 86_400_000).toISOString().slice(0, 10))
}

/** Marks for a class over the given dates, built from the sample records plus any corrections. */
export function useRegister(
  cls: SchoolClass | undefined,
  data: {
    classes: readonly SchoolClass[]
    students: readonly Student[]
    teachers: readonly Teacher[]
    holidays: readonly Holiday[]
    offDays: readonly WeekDay[]
  },
  dates: readonly string[],
): Register | null {
  const version = useAttendanceVersion()
  const { classes, students, teachers, holidays, offDays } = data
  const dateKey = dates.join(',')
  return useMemo(() => {
    void version // recompute when a correction is saved
    if (!cls) return null
    const dates = dateKey.split(',')
    const classIndex = classes.indexOf(cls)
    const teacher = teachers.find((t) => t.classIds.includes(cls.id))?.name
    const today = todayIso()
    const dayStates = dates.map((d): DayState => {
      if (d > today) return 'future'
      if (noSchoolReason(d, offDays, holidays, cls)) return 'closed'
      return classRecord(cls.id, classIndex, cls.students, teacher, d).kind === 'submitted' ? 'taken' : 'not-taken'
    })
    const rows = students
      .filter((s) => s.classId === cls.id)
      .sort((a, b) => compareRolls(a.roll, b.roll))
      .map((s) => {
        const marks = dates.map((d, i): Mark => {
          const state = dayStates[i]
          if (state === 'closed') return 'H'
          return state === 'taken' ? studentMark(cls.id, s.id, d) : '-'
        })
        const reasons = marks.map((m, i) => (m === 'A' ? absenceReason(cls.id, s.id, dates[i]) : undefined))
        const present = marks.filter((x) => x === 'P').length
        const taken = present + marks.filter((x) => x === 'A').length
        return {
          student: s,
          marks,
          reasons,
          present,
          taken,
          percent: taken ? Math.round((present / taken) * 100) : null,
        }
      })
    return { dates, dayStates, rows }
  }, [cls, classes, students, teachers, holidays, offDays, dateKey, version])
}

const longDate = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' })

const dayLetters = ['S', 'M', 'T', 'W', 'T', 'F', 'S']
const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
/** Day of the week (0 = Sunday) for an ISO date like 2026-12-23. */
const weekdayOf = (iso: string) => new Date(`${iso}T00:00:00`).getDay()

/**
 * The register grid. With `onToggle`, school days up to today become buttons:
 * P switches to A, A to P, and a day not taken yet is marked P.
 */
export function RegisterTable({
  register,
  highlightDate,
  onToggle,
}: {
  register: Register
  highlightDate?: string
  onToggle?: (studentId: string, date: string, next: 'P' | 'A') => void
}) {
  // Reason tooltip. Fixed position so the table's sideways scroll doesn't clip it.
  const [tip, setTip] = useState<{ title: string; detail?: string; x: number; y: number } | null>(null)
  const showTip = (title: string, detail?: string) => (e: MouseEvent<HTMLElement> | FocusEvent<HTMLElement>) => {
    const box = e.currentTarget.getBoundingClientRect()
    setTip({ title, detail, x: box.left + box.width / 2, y: box.top })
  }
  const hideTip = () => setTip(null)

  return (
    // A register is a grid by nature, so it scrolls sideways on small screens
    // with the name column pinned.
    <div className="overflow-x-auto border-t-[0.5px] border-line" onScroll={hideTip}>
      {tip && (
        <div
          role="tooltip"
          className="pointer-events-none fixed z-50 max-w-60 -translate-x-1/2 -translate-y-full rounded-control bg-ink px-3 py-2 text-left text-caption text-surface shadow-modal"
          style={{ left: tip.x, top: tip.y - 6 }}
        >
          <p className="font-semibold">{tip.title}</p>
          {tip.detail && <p className="mt-0.5 text-micro opacity-80">{tip.detail}</p>}
        </div>
      )}
      <table className="w-full border-collapse text-center text-caption text-copy">
        <thead className="border-b-[0.5px] border-line bg-canvas">
          <tr className="h-14">
            <th className="sticky left-0 z-10 min-w-[120px] bg-canvas pl-4 text-left font-semibold sm:pl-5.5">Name</th>
            {register.dates.map((d) => (
              <th
                key={d}
                className={`min-w-6 px-0.5 text-body font-normal text-ink ${d === highlightDate ? 'font-semibold text-link' : ''}`}
                aria-current={d === highlightDate ? 'date' : undefined}
              >
                <span
                  aria-hidden="true"
                  className={`block text-caption font-bold ${weekdayOf(d) === 0 ? 'text-danger' : 'text-copy'}`}
                >
                  {/* A single day (daily report) has room for the full name. */}
                  {register.dates.length === 1 ? dayNames[weekdayOf(d)] : dayLetters[weekdayOf(d)]}
                </span>
                {Number(d.slice(8))}
                <span className="sr-only">, {dayNames[weekdayOf(d)]}</span>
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
              {r.marks.map((mark, i) => {
                const date = register.dates[i]
                const state = register.dayStates[i]
                const reason = r.reasons[i]
                const editable = onToggle && (state === 'taken' || state === 'not-taken')
                const shown = (
                  <>
                    {mark}
                    {reason && (
                      <>
                        <sup aria-hidden="true" className="ml-px font-bold">
                          ×
                        </sup>
                        <span className="sr-only">, reason: {reason}</span>
                      </>
                    )}
                  </>
                )
                if (!editable)
                  return (
                    <td
                      key={date}
                      className={`text-body ${markStyles[mark]} ${reason ? 'cursor-help' : ''}`}
                      onMouseEnter={reason ? showTip(`Reason: ${reason}`) : undefined}
                      onMouseLeave={reason ? hideTip : undefined}
                    >
                      {shown}
                    </td>
                  )
                const next = mark === 'P' ? 'A' : 'P'
                const now = mark === 'P' ? 'present' : mark === 'A' ? 'absent' : 'not taken'
                return (
                  <td key={date} className={`p-0 text-body ${markStyles[mark]}`}>
                    <button
                      type="button"
                      onClick={() => {
                        hideTip()
                        onToggle(r.student.id, date, next)
                      }}
                      aria-label={`${r.student.name}, ${longDate(date)}: ${now}${reason ? ` (reason: ${reason})` : ''}. Mark ${next === 'P' ? 'present' : 'absent'}.`}
                      title={reason ? undefined : `Mark ${next === 'P' ? 'present' : 'absent'}`}
                      onMouseEnter={reason ? showTip(`Reason: ${reason}`, 'Click to mark present') : undefined}
                      onMouseLeave={reason ? hideTip : undefined}
                      onFocus={reason ? showTip(`Reason: ${reason}`, 'Press Enter to mark present') : undefined}
                      onBlur={reason ? hideTip : undefined}
                      className="h-14.5 w-full cursor-pointer outline-none hover:ring-1 hover:ring-line-strong hover:ring-inset focus-visible:ring-2 focus-visible:ring-link focus-visible:ring-inset"
                    >
                      {shown}
                    </button>
                  </td>
                )
              })}
              <td className="px-3 text-body whitespace-nowrap text-ink">
                {r.present}/{r.taken}
              </td>
              <td
                className={`pr-4 pl-2 text-body sm:pr-5.5 ${r.percent !== null && r.percent < lowAttendancePercent ? 'font-bold text-danger' : 'text-ink'}`}
              >
                {r.percent === null ? '—' : `${r.percent}%`}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

/** The Month picker shared by Reports and View / Correct. */
export function MonthField({
  id,
  value,
  onChange,
  disabled,
}: {
  id: string
  value: string
  onChange: (month: string) => void
  disabled?: boolean
}) {
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-body font-medium text-copy">
        Month
      </label>
      <input
        id={id}
        type="month"
        value={value}
        max={todayIso().slice(0, 7)}
        disabled={disabled}
        // Clearing the field would leave no month to show, so ignore that.
        onChange={(e) => e.target.value && onChange(e.target.value)}
        className="h-control-lg w-full rounded-control border border-line-subtle bg-surface px-3 text-body text-ink outline-none focus:border-link sm:w-[162px]"
      />
    </div>
  )
}
