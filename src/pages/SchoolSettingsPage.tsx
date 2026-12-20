import { useState } from 'react'
import { useParams } from 'react-router'
import { PageHeader } from '../components/layout/AppShell'
import { SchoolShell } from '../components/layout/SchoolShell'
import { LogoPicker, useLogoUpload } from '../components/schools/SchoolFormParts'
import { WeekDayToggles } from '../components/workspace/WorkspaceParts'
import { Button } from '../components/ui/Button'
import { Select } from '../components/ui/Select'
import {
  academicYearOptions,
  defaultReminderDays,
  saveCalendarSettings,
  useCalendarSettings,
  useOffDays,
  type WeekDay,
} from '../data/holidayStore'
import { updateSchool, useSchool } from '../data/schoolStore'
import type { School } from '../data/schools'
import { SchoolNotFound } from './SchoolWorkspacePage'

// Built from a screenshot (Figma's API limit was reached), so spacing is scaled
// from that image rather than read from the design file.

const reminderOptions = Array.from({ length: 7 }, (_, i) => {
  const n = i + 1
  return { value: String(n), label: `Every ${n} day${n === 1 ? '' : 's'}${n === defaultReminderDays ? ' (default)' : ''}` }
})

/** /schools/:code/workspace/settings */
export function SchoolSettingsPage() {
  const school = useSchool(useParams().code)
  if (!school) return <SchoolNotFound />
  return (
    <SchoolShell school={school}>
      <PageHeader
        title="School Settings"
        description="Configure school logo, academic year, weekly off days, and absence-reason reminder repeat days for parents."
      />
      {/* Remount per school so the form starts from that school's saved values. */}
      <SettingsForm key={school.code} school={school} />
    </SchoolShell>
  )
}

function SettingsForm({ school }: { school: School }) {
  const saved = useCalendarSettings(school.code)
  const savedOffDays = useOffDays(school.code)
  const upload = useLogoUpload(school.logo)
  const [year, setYear] = useState(saved?.academicYear ?? school.academicYear)
  const [reminderDays, setReminderDays] = useState(String(saved?.reminderDays ?? defaultReminderDays))
  const [offDays, setOffDays] = useState<WeekDay[]>(savedOffDays)
  const [justSaved, setJustSaved] = useState(false)

  const yearOptions = academicYearOptions(school.academicYear).map((y) => ({ value: y, label: y }))
  if (!yearOptions.some((o) => o.value === year)) yearOptions.unshift({ value: year, label: year })

  // Any edit hides the "saved" message until the next save.
  const edited = <T,>(set: (v: T) => void) => (v: T) => {
    set(v)
    setJustSaved(false)
  }
  const logoChanged = upload.logo !== school.logo
  if (logoChanged && justSaved) setJustSaved(false)

  return (
    <form
      className="mt-6 flex max-w-[675px] flex-col gap-6 rounded-card border border-line bg-surface p-4 sm:p-4.5"
      onSubmit={(e) => {
        e.preventDefault()
        // TODO: call the backend instead of the in-memory stores.
        if (logoChanged) {
          upload.keep()
          updateSchool(school.code, { logo: upload.logo })
        }
        saveCalendarSettings(school.code, { academicYear: year, offDays, reminderDays: Number(reminderDays) })
        setJustSaved(true)
      }}
    >
      <LogoPicker upload={upload} />

      <div className="grid gap-4 sm:grid-cols-2 sm:gap-6">
        <Select
          label="Academic Year"
          showLabel
          options={yearOptions}
          value={year}
          onChange={(e) => edited(setYear)(e.target.value)}
        />
        <Select
          label={`Absence Reminder Repeat Days (Default ${defaultReminderDays})`}
          showLabel
          options={reminderOptions}
          value={reminderDays}
          onChange={(e) => edited(setReminderDays)(e.target.value)}
        />
      </div>

      <WeekDayToggles value={offDays} onChange={edited(setOffDays)} />

      <div className="flex flex-col-reverse items-stretch gap-2 sm:flex-row sm:items-center sm:justify-end sm:gap-4">
        <p role="status" className="text-center text-caption text-success sm:text-right">
          {justSaved ? 'School settings saved.' : ''}
        </p>
        <Button type="submit" size="lg">
          Save School Settings
        </Button>
      </div>
    </form>
  )
}
