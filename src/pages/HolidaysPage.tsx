import { useMemo, useState } from 'react'
import { useParams } from 'react-router'
import { BannerHeader, BannerPlusIcon } from '../components/layout/BannerHeader'
import { SchoolShell } from '../components/layout/SchoolShell'
import { TrashIcon } from '../components/schools/SchoolTableParts'
import { Button } from '../components/ui/Button'
import { ConfirmDialog } from '../components/ui/ConfirmDialog'
import { notifySuccess } from '../components/ui/notify'
import { SearchInput } from '../components/ui/SearchInput'
import { Select } from '../components/ui/Select'
import { AddHolidayDialog } from '../components/workspace/AddHolidayDialog'
import { ImportDialog } from '../components/workspace/ImportDialog'
import { holidayImporter } from '../components/workspace/importers'
import { UploadIcon, WeekDayToggles } from '../components/workspace/WorkspaceParts'
import { useClasses } from '../data/classStore'
import {
  academicYearOptions,
  deleteHoliday,
  holidayDates,
  saveCalendarSettings,
  scopeLabel,
  setHolidayCancelled,
  useCalendarSettings,
  useHolidayAudit,
  useHolidays,
  useOffDays,
  type AuditAction,
  type AuditEntry,
  type Holiday,
  type WeekDay,
} from '../data/holidayStore'
import { useSchool } from '../data/schoolStore'
import { SchoolNotFound } from './SchoolWorkspacePage'

// Built from a screenshot (Figma's API limit was reached), so spacing is scaled
// from that image rather than read from the design file.

type Confirm = { kind: 'delete' | 'cancel' | 'restore'; holiday: Holiday }
const auditFilters: ('All' | AuditAction)[] = ['All', 'Added', 'Updated', 'Cancelled', 'Deleted']

/** /schools/:code/workspace/holidays */
export function HolidaysPage() {
  const school = useSchool(useParams().code)
  const holidays = useHolidays(school?.code)
  const classes = useClasses(school?.code)
  const [importing, setImporting] = useState(false)
  // Which pop-up is open: add a regular or extra holiday, or edit one.
  const [dialog, setDialog] = useState<{ extra?: boolean; editing?: Holiday } | null>(null)
  const [confirm, setConfirm] = useState<Confirm | null>(null)

  const sorted = useMemo(() => [...holidays].sort((a, b) => a.date.localeCompare(b.date)), [holidays])

  if (!school) return <SchoolNotFound />

  function confirmAction() {
    if (!confirm) return
    const { kind, holiday } = confirm
    // TODO: call the backend instead of the in-memory store.
    if (kind === 'delete') {
      deleteHoliday(school!.code, holiday.id)
      notifySuccess('Holiday Deleted', `Holiday ${holiday.name} was deleted.`)
    } else {
      setHolidayCancelled(school!.code, holiday.id, kind === 'cancel')
      notifySuccess(
        kind === 'cancel' ? 'Holiday Cancelled' : 'Holiday Restored',
        `Holiday ${holiday.name} was ${kind === 'cancel' ? 'cancelled' : 'restored'}.`,
      )
    }
    setConfirm(null)
  }

  return (
    <SchoolShell school={school}>
      <BannerHeader
        title="Holidays & Academic Calendar"
        description={
          <span className="block max-w-[480px]">
            Manage regular and extra holidays by single date or date range, class range, and section.
          </span>
        }
        actions={
          <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:gap-3">
            <Button variant="banner-ghost" size="lg" onClick={() => setImporting(true)}>
              <UploadIcon />
              Import Excel
            </Button>
            <Button variant="banner-ghost" size="lg" onClick={() => setDialog({})}>
              <BannerPlusIcon />
              Add Holiday
            </Button>
            <Button variant="banner" size="lg" className="col-span-2" onClick={() => setDialog({ extra: true })}>
              <BannerPlusIcon />
              Add Extra Holiday
            </Button>
          </div>
        }
      />

      {/* Remount when the school changes so the form starts from that school's settings. */}
      <CalendarSettingsCard key={school.code} schoolCode={school.code} defaultYear={school.academicYear} />

      <section className="mt-6 overflow-hidden rounded-card border border-line bg-surface">
        <h2 className="px-4 py-4.5 text-subheading font-semibold text-ink sm:px-5">
          Declared Holidays ({holidays.length})
        </h2>

        {/* Phones: one card per holiday. */}
        <ul className="divide-y divide-line border-t border-line md:hidden">
          {sorted.map((h) => (
            <li
              key={h.id}
              className={`flex flex-col gap-2 p-4 text-caption text-copy ${h.status === 'cancelled' ? 'opacity-60' : ''}`}
            >
              <HolidayName holiday={h} />
              <p className="font-mono text-ink">{holidayDates(h).replace(' to ', ' → ')}</p>
              <p>
                {h.category} · {scopeLabel(h.scope)}
              </p>
              <DocLink holiday={h} />
              <HolidayActions holiday={h} onEdit={() => setDialog({ editing: h })} onConfirm={setConfirm} />
            </li>
          ))}
          {sorted.length === 0 && <li className="p-6 text-center text-body text-muted">No holidays declared yet.</li>}
        </ul>

        <div className="hidden overflow-x-auto md:block">
          <table className="w-full min-w-[900px] table-fixed text-left text-caption text-copy">
            <colgroup>
              <col className="w-[200px]" />
              <col />
              <col className="w-[160px]" />
              <col className="w-[140px]" />
              <col className="w-[110px]" />
              <col className="w-[190px]" />
            </colgroup>
            <thead className="border-y border-line bg-canvas">
              <tr className="h-10 font-semibold">
                <th className="pl-5">Date Range</th>
                <th>Holiday Name</th>
                <th>Type / Reason</th>
                <th>Applicable Classes</th>
                <th>Order / Doc</th>
                <th className="pr-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {sorted.map((h) => (
                <tr
                  key={h.id}
                  className={`border-b border-line last:border-b-0 ${h.status === 'cancelled' ? 'bg-subtle/60 text-muted' : ''}`}
                >
                  <td className="py-3.5 pl-5 font-mono text-ink">{holidayDates(h).replace(' to ', ' → ')}</td>
                  <td className="py-3.5 pr-4">
                    <HolidayName holiday={h} />
                  </td>
                  <td className="pr-4">{h.category}</td>
                  <td className="truncate pr-4" title={scopeLabel(h.scope)}>
                    {scopeLabel(h.scope)}
                  </td>
                  <td className="pr-4">
                    <DocLink holiday={h} />
                  </td>
                  <td className="pr-5">
                    <HolidayActions holiday={h} onEdit={() => setDialog({ editing: h })} onConfirm={setConfirm} />
                  </td>
                </tr>
              ))}
              {sorted.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-6 text-center text-body text-muted">
                    No holidays declared yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <AuditTrail schoolCode={school.code} schoolName={school.name} />

      <ConfirmDialog
        open={confirm !== null}
        tone={confirm?.kind === 'restore' ? 'primary' : 'danger'}
        title={
          confirm
            ? `${confirm.kind === 'delete' ? 'Delete' : confirm.kind === 'cancel' ? 'Cancel' : 'Restore'} ${confirm.holiday.name}?`
            : ''
        }
        confirmLabel={
          confirm?.kind === 'delete'
            ? 'Delete Holiday'
            : confirm?.kind === 'cancel'
              ? 'Cancel Holiday'
              : 'Restore Holiday'
        }
        onConfirm={confirmAction}
        onCancel={() => setConfirm(null)}
      >
        {confirm?.kind === 'delete' &&
          `${holidayDates(confirm.holiday)} will become normal school days and the holiday is removed from the list. The audit trail keeps a record.`}
        {confirm?.kind === 'cancel' &&
          `${holidayDates(confirm.holiday)} will become normal school days, and teachers will be able to take attendance. The holiday stays listed as cancelled.`}
        {confirm?.kind === 'restore' &&
          `${holidayDates(confirm.holiday)} will be holidays again for ${scopeLabel(confirm.holiday.scope)}.`}
      </ConfirmDialog>

      {dialog && (
        <AddHolidayDialog
          onClose={() => setDialog(null)}
          schoolCode={school.code}
          holidays={holidays}
          classes={classes}
          extra={dialog.extra}
          editing={dialog.editing}
        />
      )}
      <ImportDialog
        open={importing}
        onClose={() => setImporting(false)}
        importer={holidayImporter(school.code, holidays, classes)}
      />
    </SchoolShell>
  )
}

function HolidayName({ holiday: h }: { holiday: Holiday }) {
  return (
    <div className="min-w-0">
      <p className="flex flex-wrap items-center gap-2 text-body font-medium text-ink">
        <span className={h.status === 'cancelled' ? 'line-through' : ''}>{h.name}</span>
        {h.extra && (
          <span className="rounded-full bg-success-bg px-2 py-0.5 text-micro font-semibold text-success">Extra</span>
        )}
        {h.status === 'cancelled' && (
          <span className="rounded-full bg-warning-bg px-2 py-0.5 text-micro font-semibold text-warning">
            Cancelled
          </span>
        )}
      </p>
      {h.description && <p className="truncate text-caption text-copy">{h.description}</p>}
      <p className="text-micro text-muted">
        By {h.createdBy.name} · {h.createdAt}
      </p>
    </div>
  )
}

function DocLink({ holiday }: { holiday: Holiday }) {
  if (!holiday.document) return <span>—</span>
  return (
    <a
      href={holiday.document.url}
      target="_blank"
      rel="noreferrer"
      title={holiday.document.name}
      className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        className="size-4"
        aria-hidden="true"
      >
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z" />
        <path d="M14 2v6h6" />
      </svg>
      View
    </a>
  )
}

function HolidayActions({
  holiday,
  onEdit,
  onConfirm,
}: {
  holiday: Holiday
  onEdit: () => void
  onConfirm: (c: Confirm) => void
}) {
  const cancelled = holiday.status === 'cancelled'
  const iconButton =
    'flex size-control shrink-0 cursor-pointer items-center justify-center rounded-control transition-colors'
  return (
    <div className="flex items-center gap-1 md:justify-end">
      <button
        type="button"
        onClick={onEdit}
        aria-label={`Edit ${holiday.name}`}
        title="Edit"
        className={`${iconButton} text-copy hover:bg-subtle hover:text-ink`}
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinejoin="round"
          className="size-4.5"
          aria-hidden="true"
        >
          <path d="M17 3a2.8 2.8 0 0 1 4 4L7.5 20.5 2 22l1.5-5.5Z" />
        </svg>
      </button>
      <button
        type="button"
        onClick={() => onConfirm({ kind: 'delete', holiday })}
        aria-label={`Delete ${holiday.name}`}
        title="Delete"
        className={`${iconButton} text-copy hover:bg-danger-bg hover:text-danger [&>svg]:size-4.5`}
      >
        <TrashIcon />
      </button>
      <Button
        variant="secondary"
        size="sm"
        onClick={() => onConfirm({ kind: cancelled ? 'restore' : 'cancel', holiday })}
        className={`ml-1 w-20 ${cancelled ? 'border-primary/40! text-primary!' : 'border-[#d9a400]! text-warning! hover:bg-warning-bg!'}`}
      >
        {cancelled ? 'Restore' : 'Cancel'}
      </Button>
    </div>
  )
}

function CalendarSettingsCard({ schoolCode, defaultYear }: { schoolCode: string; defaultYear: string }) {
  const saved = useCalendarSettings(schoolCode)
  const savedOffDays = useOffDays(schoolCode)
  const [year, setYear] = useState(saved?.academicYear ?? defaultYear)
  const [offDays, setOffDays] = useState<WeekDay[]>(savedOffDays)

  const yearOptions = academicYearOptions(defaultYear).map((y) => ({ value: y, label: y }))
  if (!yearOptions.some((o) => o.value === year)) yearOptions.unshift({ value: year, label: year })

  return (
    <section
      aria-label="Academic calendar settings"
      className="mt-6 flex flex-wrap items-start justify-between gap-5 rounded-card border border-line bg-surface p-4 sm:p-5"
    >
      <div className="flex min-w-0 flex-col gap-4">
        <Select
          label="Academic Year"
          showLabel
          options={yearOptions}
          value={year}
          onChange={(e) => setYear(e.target.value)}
          className="w-full sm:w-[220px]"
        />
        <WeekDayToggles value={offDays} onChange={setOffDays} />
      </div>
      <Button
        variant="gradient"
        size="lg"
        className="w-full rounded-card px-5 sm:mt-6 sm:w-auto"
        onClick={() => {
          saveCalendarSettings(schoolCode, { academicYear: year, offDays })
          notifySuccess('Calendar Updated', 'Academic year and weekly off days were updated.')
        }}
      >
        Save Calendar Settings
      </Button>
    </section>
  )
}

const actionStyles: Record<AuditAction, string> = {
  Added: 'border-success-border/40 bg-success-bg text-success',
  Updated: 'border-primary/30 bg-primary-50 text-primary',
  Cancelled: 'border-[#d9a400]/40 bg-warning-bg text-warning',
  Deleted: 'border-danger/40 bg-danger-bg text-danger',
}

/** "2026-12-30 15:01:35" in the browser's time zone, plus the UTC time underneath. */
function formatStamp(iso: string) {
  const d = new Date(iso)
  const pad = (n: number) => String(n).padStart(2, '0')
  return {
    local: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`,
    utc: `UTC ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}:${pad(d.getUTCSeconds())} Z`,
  }
}

function AuditTrail({ schoolCode, schoolName }: { schoolCode: string; schoolName: string }) {
  const audit = useHolidayAudit(schoolCode)
  const [filter, setFilter] = useState<(typeof auditFilters)[number]>('All')
  const [query, setQuery] = useState('')

  const q = query.trim().toLowerCase()
  const shown = audit.filter(
    (e) =>
      (filter === 'All' || e.action === filter) &&
      (!q ||
        [
          e.holidayName,
          e.holidayId,
          e.summary,
          e.by.name,
          e.by.email,
          ...e.changes.flatMap((c) => [c.field, c.from, c.to]),
        ].some((v) => v.toLowerCase().includes(q))),
  )

  async function exportExcel() {
    const XLSX = await import('xlsx')
    const rows = shown.map((e: AuditEntry) => [
      formatStamp(e.at).local,
      e.action,
      e.holidayName,
      e.holidayId,
      e.summary,
      e.changes.map((c) => `${c.field}: ${c.from || '—'} → ${c.to || '—'}`).join('; '),
      e.by.name,
      e.by.role,
      e.by.email,
    ])
    const sheet = XLSX.utils.aoa_to_sheet([
      ['Timestamp', 'Action', 'Holiday', 'Holiday ID', 'Details', 'Field Changes', 'Administrator', 'Role', 'Email'],
      ...rows,
    ])
    const book = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(book, sheet, 'Holiday Audit Trail')
    XLSX.writeFile(book, `${schoolName.replace(/[^\w]+/g, '-').toLowerCase()}-holiday-audit.xlsx`)
  }

  return (
    <section className="mt-6 overflow-hidden rounded-card border border-line bg-surface">
      <div className="flex flex-wrap items-start justify-between gap-3 p-4 sm:p-5">
        <div className="min-w-0">
          <h2 className="flex items-center gap-2 text-subheading font-semibold text-ink">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              className="size-5 text-primary"
              aria-hidden="true"
            >
              <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
              <path d="M3 3v5h5M12 7v5l3 2" />
            </svg>
            Holiday Audit Trail ({audit.length})
          </h2>
          <p className="mt-1 text-caption text-copy">
            Permanent record of every holiday creation, modification, cancellation, bulk import, and deletion with
            administrator identity and timestamp.
          </p>
        </div>
        <Button variant="secondary" size="lg" className="rounded-card" onClick={exportExcel} disabled={!shown.length}>
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            className="size-4.5 text-primary"
            aria-hidden="true"
          >
            <path d="M12 3v12M7 10l5 5 5-5M4 19h16" />
          </svg>
          Export Excel
        </Button>
      </div>

      <div className="flex flex-col gap-3 px-4 pb-4 sm:px-5">
        <div role="tablist" aria-label="Filter by action" className="flex flex-wrap gap-2">
          {auditFilters.map((f) => {
            const n = f === 'All' ? audit.length : audit.filter((e) => e.action === f).length
            return (
              <button
                key={f}
                type="button"
                role="tab"
                aria-selected={filter === f}
                onClick={() => setFilter(f)}
                className={`cursor-pointer rounded-control border px-2.5 py-1 text-caption font-medium transition-colors ${filter === f ? 'border-[#111827] bg-[#111827] text-white' : 'border-line bg-surface text-copy hover:bg-subtle'}`}
              >
                {f} ({n})
              </button>
            )
          })}
        </div>
        <SearchInput
          label="Search the audit trail"
          placeholder="Search holiday, administrator name/email, or change..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="w-full max-w-[442px]"
        />
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[980px] table-fixed text-left text-caption text-copy">
          <colgroup>
            <col className="w-[170px]" />
            <col className="w-[100px]" />
            <col className="w-[150px]" />
            <col />
            <col className="w-[240px]" />
          </colgroup>
          <thead className="border-y border-line bg-primary-50/60 text-primary">
            <tr className="h-10 font-semibold">
              <th className="pl-5">Timestamp</th>
              <th>Action</th>
              <th>Holiday</th>
              <th>Details &amp; Field Changes</th>
              <th className="pr-5">Administrator</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((e) => {
              const t = formatStamp(e.at)
              return (
                <tr key={e.id} className="border-b border-line align-top last:border-b-0">
                  <td className="py-3.5 pl-5">
                    <p className="font-semibold text-ink">{t.local}</p>
                    <p className="text-micro text-muted">{t.utc}</p>
                  </td>
                  <td className="py-3.5">
                    <span
                      className={`inline-block rounded-control border px-2 py-0.5 text-micro font-semibold ${actionStyles[e.action]}`}
                    >
                      {e.action}
                    </span>
                  </td>
                  <td className="py-3.5 pr-3">
                    <p className="truncate font-semibold text-ink">{e.holidayName}</p>
                    <p className="truncate text-micro text-muted">{e.holidayId}</p>
                  </td>
                  <td className="py-3.5 pr-4">
                    <p className="text-ink">{e.summary}</p>
                    {e.changes.length > 0 && (
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        {e.changes.map((c) => (
                          <span key={c.field} className="rounded-control bg-subtle px-2 py-0.5 text-micro">
                            <span className="font-semibold text-ink">{c.field}:</span>{' '}
                            {c.from && <span className="text-muted line-through">{c.from}</span>}
                            {c.from && ' → '}
                            <span className="font-medium text-primary">{c.to || '—'}</span>
                          </span>
                        ))}
                      </div>
                    )}
                  </td>
                  <td className="py-3.5 pr-5">
                    <p className="flex flex-wrap items-center gap-1.5 font-semibold text-ink">
                      {e.by.name}
                      <span className="rounded-control bg-primary-50 px-1.5 py-0.5 text-micro font-medium text-primary">
                        {e.by.role}
                      </span>
                    </p>
                    <p className="truncate text-micro text-muted">{e.by.email}</p>
                  </td>
                </tr>
              )
            })}
            {shown.length === 0 && (
              <tr>
                <td colSpan={5} className="py-6 text-center text-body text-muted">
                  No audit entries match.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  )
}
