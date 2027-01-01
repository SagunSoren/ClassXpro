import { useState } from 'react'
import { notifySuccess } from '../components/ui/notify'
import { useParams } from 'react-router'
import { BannerHeader } from '../components/layout/BannerHeader'
import { SchoolShell } from '../components/layout/SchoolShell'
import { LogoPicker, useLogoUpload } from '../components/schools/SchoolFormParts'
import { WeekDayToggles } from '../components/workspace/WorkspaceParts'
import { Button } from '../components/ui/Button'
import { ConfirmDialog } from '../components/ui/ConfirmDialog'
import { Select } from '../components/ui/Select'
import {
  academicYearOptions,
  defaultReminderDays,
  saveCalendarSettings,
  useCalendarSettings,
  useOffDays,
  weekDays,
  type WeekDay,
} from '../data/holidayStore'
import { updateSchool, useSchool } from '../data/schoolStore'
import type { School } from '../data/schools'
import { SchoolNotFound } from './SchoolWorkspacePage'

// Built from a screenshot (Figma's API limit was reached), so spacing is scaled
// from that image rather than read from the design file.

const reminderOptions = Array.from({ length: 8 }, (_, n) => ({
  value: String(n),
  label: `${n === 0 ? 'Never' : `Every ${n} day${n === 1 ? '' : 's'}`}${n === defaultReminderDays ? ' (default)' : ''}`,
}))

/** /schools/:code/workspace/settings */
export function SchoolSettingsPage() {
  const school = useSchool(useParams().code)
  if (!school) return <SchoolNotFound />
  return (
    <SchoolShell school={school}>
      <BannerHeader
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
  // A clicked off-day change waits here until it is confirmed in the pop-up.
  const [pendingOffDays, setPendingOffDays] = useState<WeekDay[] | null>(null)

  const yearOptions = academicYearOptions(school.academicYear).map((y) => ({ value: y, label: y }))
  if (!yearOptions.some((o) => o.value === year)) yearOptions.unshift({ value: year, label: year })

  // Any edit hides the "saved" message until the next save.
  const edited =
    <T,>(set: (v: T) => void) =>
    (v: T) => {
      set(v)
    }
  const logoChanged = upload.logo !== school.logo

  return (
    <>
      <form
        className="mt-8 flex w-full flex-col gap-6"
        onSubmit={(e) => {
          e.preventDefault()
          // TODO: call the backend instead of the in-memory stores.
          if (logoChanged) {
            upload.keep()
            updateSchool(school.code, { logo: upload.logo })
          }
          saveCalendarSettings(school.code, { academicYear: year, offDays, reminderDays: Number(reminderDays) })
          notifySuccess('School Settings Updated', `School settings for ${school.name} were updated.`)
        }}
      >
        <LogoPicker upload={upload} white />

        <div className="grid gap-4 sm:grid-cols-2 sm:gap-x-8">
          <Select
            label="Academic Year"
            showLabel
            options={yearOptions}
            value={year}
            onChange={(e) => edited(setYear)(e.target.value)}
          />
          <Select
            label="Absence Reminder Repeat Days"
            showLabel
            options={reminderOptions}
            value={reminderDays}
            onChange={(e) => edited(setReminderDays)(e.target.value)}
          />
        </div>

        <WeekDayToggles value={offDays} onChange={setPendingOffDays} />

        <div className="mt-1 flex flex-col-reverse items-stretch gap-2 border-t border-line-strong/40 pt-9 sm:flex-row sm:items-center sm:justify-end sm:gap-4">
          <Button type="submit" variant="gradient" size="lg" className="rounded-card px-5">
            Save School Settings
          </Button>
        </div>
      </form>
      <OffDaysConfirm
        before={offDays}
        after={pendingOffDays}
        onCancel={() => setPendingOffDays(null)}
        onConfirm={() => {
          if (!pendingOffDays) return
          // Saved straight away; the academic year keeps its saved value until "Save School Settings".
          // TODO: call the backend instead of the in-memory store.
          saveCalendarSettings(school.code, {
            academicYear: saved?.academicYear ?? school.academicYear,
            offDays: pendingOffDays,
          })
          setOffDays(pendingOffDays)
          setPendingOffDays(null)
          notifySuccess('Weekly Off Days Updated', `Weekly off days for ${school.name} were updated.`)
        }}
      />
    </>
  )
}

/** "Save changes?" pop-up for one clicked weekday. */
function OffDaysConfirm({
  before,
  after,
  onCancel,
  onConfirm,
}: {
  before: readonly WeekDay[]
  after: readonly WeekDay[] | null
  onCancel: () => void
  onConfirm: () => void
}) {
  const added = after?.find((d) => !before.includes(d))
  const removed = before.find((d) => after && !after.includes(d))
  const day = added ?? removed ?? ''
  const list = after?.length ? weekDays.filter((d) => after.includes(d)).join(', ') : 'none'
  return (
    <ConfirmDialog
      open={after !== null}
      tone="primary"
      title="Save changes to weekly off days?"
      confirmLabel="Save Changes"
      onConfirm={onConfirm}
      onCancel={onCancel}
    >
      {added ? `${day} will become a weekly off day.` : `${day} will become a school day.`} Weekly off days will be:{' '}
      {list}. Attendance cannot be taken on weekly off days.
    </ConfirmDialog>
  )
}
