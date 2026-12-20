import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router'
import plusCircleIcon from '../assets/icons/plus-circle.svg'
import { PageHeader } from '../components/layout/AppShell'
import { SchoolShell, workspacePath } from '../components/layout/SchoolShell'
import { TrashIcon } from '../components/schools/SchoolTableParts'
import { UploadIcon, WeekDayToggles } from '../components/workspace/WorkspaceParts'
import { Button, buttonClasses } from '../components/ui/Button'
import { ConfirmDialog } from '../components/ui/ConfirmDialog'
import { Select } from '../components/ui/Select'
import {
  academicYearOptions,
  deleteHoliday,
  saveCalendarSettings,
  useCalendarSettings,
  useHolidays,
  type Holiday,
  type WeekDay,
} from '../data/holidayStore'
import { useSchool } from '../data/schoolStore'
import { AddHolidayDialog } from '../components/workspace/AddHolidayDialog'
import { ImportDialog } from '../components/workspace/ImportDialog'
import { holidayImporter } from '../components/workspace/importers'
import { SchoolNotFound } from './SchoolWorkspacePage'

// Built from a screenshot (Figma's API limit was reached), so spacing is scaled
// from that image rather than read from the design file.

/** /schools/:code/workspace/holidays */
export function HolidaysPage() {
  const school = useSchool(useParams().code)
  const holidays = useHolidays(school?.code)
  const [deleting, setDeleting] = useState<Holiday | null>(null)
  const [importing, setImporting] = useState(false)
  const [adding, setAdding] = useState(false)

  const sorted = useMemo(() => [...holidays].sort((a, b) => a.date.localeCompare(b.date)), [holidays])

  if (!school) return <SchoolNotFound />
  const base = workspacePath(school.code, 'holidays')

  return (
    <SchoolShell school={school}>
      <PageHeader
        title="Holidays & Academic Calendar"
        description={
          // Narrowed as in the design, so the buttons stay beside it on desktop.
          <span className="block max-w-[545px]">
            Configure academic year, weekly off days, and scheduled holidays. Attendance cannot be taken on weekly off
            days or holidays.
          </span>
        }
        actions={
          <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:gap-3">
            <Button variant="secondary" size="lg" onClick={() => setImporting(true)}>
              <UploadIcon />
              Import Excel
            </Button>
            <Button size="lg" onClick={() => setAdding(true)}>
              <img src={plusCircleIcon} alt="" />
              Add Holidays
            </Button>
          </div>
        }
      />

      {/* Remount when the school changes so the form starts from that school's settings. */}
      <CalendarSettingsCard key={school.code} schoolCode={school.code} defaultYear={school.academicYear} />

      <section className="mt-6 overflow-hidden rounded-card border border-line bg-surface">
        <h2 className="px-4 py-5 text-subheading font-semibold text-ink sm:px-4.75 sm:py-6">
          Holiday Calendar ({holidays.length})
        </h2>

        {/* Phones: one card per holiday instead of the wide table. */}
        <ul className="divide-y divide-line border-t-[0.5px] border-line md:hidden">
          {sorted.map((h) => (
            <li key={h.id} className="flex flex-col gap-3 p-4 text-caption text-copy">
              <div>
                <p className="text-body font-medium text-ink">{h.name}</p>
                <p className="text-muted">
                  {h.date} · {h.type}
                </p>
              </div>
              {h.description && <p>{h.description}</p>}
              <HolidayActions holiday={h} managePath={`${base}/${h.id}`} onDelete={() => setDeleting(h)} />
            </li>
          ))}
          {sorted.length === 0 && <li className="p-6 text-center text-body text-muted">No holidays scheduled yet.</li>}
        </ul>

        <div className="hidden overflow-x-auto md:block">
          <table className="w-full min-w-[820px] table-fixed text-left text-caption text-copy">
            <colgroup>
              <col className="w-[170px]" />
              <col className="w-[175px]" />
              <col className="w-[170px]" />
              <col />
              <col className="w-[200px]" />
            </colgroup>
            <thead className="border-y-[0.5px] border-line bg-canvas">
              <tr className="h-10 font-semibold">
                <th className="pl-4.75">Date</th>
                <th>Holiday Name</th>
                <th>Type</th>
                <th>Description</th>
                <th className="pr-4.75 text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {sorted.map((h) => (
                <tr key={h.id} className="h-16.5 border-b-[0.5px] border-line last:border-b-0">
                  <td className="pl-4.75 text-body font-medium text-ink">{h.date}</td>
                  <td className="truncate pr-4">{h.name}</td>
                  <td className="truncate pr-4">{h.type}</td>
                  <td className="truncate pr-4">{h.description}</td>
                  <td className="pr-4.75">
                    <HolidayActions holiday={h} managePath={`${base}/${h.id}`} onDelete={() => setDeleting(h)} />
                  </td>
                </tr>
              ))}
              {sorted.length === 0 && (
                <tr className="h-16.5">
                  <td colSpan={5} className="text-center text-body text-muted">
                    No holidays scheduled yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <ConfirmDialog
        open={deleting !== null}
        tone="danger"
        title={`Delete ${deleting?.name ?? 'holiday'}?`}
        confirmLabel="Delete Holiday"
        onConfirm={() => {
          // TODO: call the backend instead of the in-memory store.
          if (deleting) deleteHoliday(school.code, deleting.id)
          setDeleting(null)
        }}
        onCancel={() => setDeleting(null)}
      >
        {deleting?.date} will become a normal school day, and teachers will be able to take attendance on it.
      </ConfirmDialog>

      {adding && <AddHolidayDialog onClose={() => setAdding(false)} schoolCode={school.code} holidays={holidays} />}
      <ImportDialog open={importing} onClose={() => setImporting(false)} importer={holidayImporter(school.code, holidays)} />
    </SchoolShell>
  )
}

function CalendarSettingsCard({ schoolCode, defaultYear }: { schoolCode: string; defaultYear: string }) {
  const saved = useCalendarSettings(schoolCode)
  const [year, setYear] = useState(saved?.academicYear ?? defaultYear)
  const [offDays, setOffDays] = useState<WeekDay[]>(saved?.offDays ?? ['Sunday'])
  const [justSaved, setJustSaved] = useState(false)

  const yearOptions = academicYearOptions(defaultYear).map((y) => ({
    value: y,
    label: y,
  }))
  if (!yearOptions.some((o) => o.value === year)) yearOptions.unshift({ value: year, label: year })

  return (
    <section
      aria-label="Academic calendar settings"
      className="mt-6 grid gap-5 rounded-card border border-line bg-surface p-4 sm:grid-cols-[1fr_auto] sm:px-4.75 sm:py-5"
    >
      <Select
        label="Academic Year"
        showLabel
        options={yearOptions}
        value={year}
        onChange={(e) => {
          setYear(e.target.value)
          setJustSaved(false)
        }}
        className="w-full sm:w-[178px]"
      />

      <div className="flex flex-col items-stretch gap-1 max-sm:order-last sm:items-end sm:justify-end sm:pr-7.5">
        <Button
          size="lg"
          className="sm:w-[115px]"
          onClick={() => {
            saveCalendarSettings(schoolCode, { academicYear: year, offDays })
            setJustSaved(true)
          }}
        >
          Save Calendar
        </Button>
        <p role="status" className="min-h-4 text-caption text-success">
          {justSaved ? 'Calendar saved.' : ''}
        </p>
      </div>

      <WeekDayToggles
        value={offDays}
        onChange={(days) => {
          setOffDays(days)
          setJustSaved(false)
        }}
        className="sm:col-span-2"
      />
    </section>
  )
}

function HolidayActions({
  holiday,
  managePath,
  onDelete,
}: {
  holiday: Holiday
  managePath: string
  onDelete: () => void
}) {
  return (
    // Phones: full-width buttons. Desktop: one right-aligned row.
    <div className="grid grid-cols-2 gap-2 md:flex md:items-center md:justify-end">
      <Button variant="danger-soft" size="sm" onClick={onDelete} aria-label={`Delete ${holiday.name}`}>
        <TrashIcon />
        Delete
      </Button>
      <Link
        to={managePath}
        aria-label={`Manage ${holiday.name}`}
        className={buttonClasses({ variant: 'secondary', size: 'sm' })}
      >
        Manage
      </Link>
    </div>
  )
}
