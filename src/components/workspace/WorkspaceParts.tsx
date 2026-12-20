import { useId } from 'react'
import { Link } from 'react-router'
import { weekDays, type WeekDay } from '../../data/holidayStore'
import { todayIso } from '../../data/schoolDay'
import schoolLogoPlaceholder from '../../assets/school-logo-placeholder.png'
import type { School } from '../../data/schools'

/** School logo + name in blue, linking to its School Details page (used in page descriptions). */
export function SchoolNameLink({ school }: { school: School }) {
  return (
    <Link
      to={`/schools/${school.code}`}
      className="inline-flex items-center gap-1.5 align-middle font-medium text-primary hover:underline"
    >
      <img
        src={school.logo ?? schoolLogoPlaceholder}
        alt=""
        className="size-5 rounded-sm border border-line bg-surface object-contain"
      />
      {school.name}
    </Link>
  )
}

/** Upload arrow for "Import Excel" buttons; takes the text colour. */
export function UploadIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path
        d="M10 12.5V3.5M6.5 7 10 3.5 13.5 7M3.5 12.5v2A2 2 0 0 0 5.5 16.5h9a2 2 0 0 0 2-2v-2"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

/** "Date [2026-12-15]" picker; future dates can't be chosen. */
export function DateField({ value, onChange, className = '' }: { value: string; onChange: (date: string) => void; className?: string }) {
  const id = useId()
  return (
    <div className={`flex h-control-lg items-center gap-2 rounded-control border border-line bg-surface pr-2 pl-3 focus-within:border-primary ${className}`}>
      <label htmlFor={id} className="text-micro text-muted">
        Date
      </label>
      {/* Native picker: keyboard and screen-reader support for free. */}
      <input
        id={id}
        type="date"
        value={value}
        max={todayIso()}
        // Clearing the field would leave no date to show, so ignore that.
        onChange={(e) => e.target.value && onChange(e.target.value)}
        className="min-w-0 flex-1 bg-transparent text-caption text-ink outline-none"
      />
    </div>
  )
}

const badgeClasses = 'inline-flex h-5.5 shrink-0 items-center rounded-sm border-[0.5px] px-2 text-micro font-medium'

export function NotTakenBadge() {
  return <span className={`${badgeClasses} border-warning bg-warning-bg text-warning`}>Not Taken</span>
}

export function SubmittedBadge() {
  return <span className={`${badgeClasses} border-success-border bg-success-bg text-success`}>Submitted</span>
}

export function CheckedInBadge() {
  return <span className={`${badgeClasses} border-success-border bg-success-bg text-success`}>Checked In</span>
}

export function AbsentBadge() {
  return <span className={`${badgeClasses} border-danger bg-danger-bg text-danger`}>Absent</span>
}

/** Grey badge for days without school, e.g. "Holiday" or "Off Day". */
export function NoSchoolBadge({ label }: { label: string }) {
  return <span className={`${badgeClasses} border-line-strong bg-subtle text-muted`}>{label}</span>
}

export function DownloadIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path
        d="M10 3.5v9M6.5 9 10 12.5 13.5 9M3.5 12.5v2A2 2 0 0 0 5.5 16.5h9a2 2 0 0 0 2-2v-2"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

/** "Weekly Off Days": one on/off button per day. */
export function WeekDayToggles({
  value,
  onChange,
  className = '',
}: {
  value: WeekDay[]
  onChange: (days: WeekDay[]) => void
  className?: string
}) {
  return (
    <fieldset className={className}>
      <legend className="mb-2.5 text-body font-medium text-copy">Weekly Off Days</legend>
      <div className="flex flex-wrap gap-2">
        {weekDays.map((day) => {
          const on = value.includes(day)
          return (
            <button
              key={day}
              type="button"
              aria-pressed={on}
              onClick={() => onChange(on ? value.filter((d) => d !== day) : [...value, day])}
              className={`h-8 rounded-control border px-3.5 text-caption transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:w-[84px] sm:px-0 ${
                on ? 'border-primary bg-primary text-white' : 'border-line-strong bg-surface text-ink hover:bg-subtle'
              }`}
            >
              {day}
            </button>
          )
        })}
      </div>
    </fieldset>
  )
}
