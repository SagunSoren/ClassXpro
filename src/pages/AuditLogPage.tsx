import { useMemo, useState } from 'react'
import { useParams } from 'react-router'
import { BannerHeader } from '../components/layout/BannerHeader'
import { SchoolShell } from '../components/layout/SchoolShell'
import { Button } from '../components/ui/Button'
import { SearchInput } from '../components/ui/SearchInput'
import { Select } from '../components/ui/Select'
import { TextField } from '../components/ui/TextField'
import { attendanceAudit, useAttendanceVersion, type AttendanceAuditEntry } from '../data/attendanceStore'
import { useClasses } from '../data/classStore'
import { useSchool } from '../data/schoolStore'
import { useStudents } from '../data/studentStore'
import { SchoolNotFound } from './SchoolWorkspacePage'

// Built from a screenshot (Figma's API limit was reached), so spacing is scaled
// from that image rather than read from the design file.

/** "2027-01-01 10:04" in the browser's time zone. */
function stamp(iso: string) {
  const d = new Date(iso)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`
}

type Row = AttendanceAuditEntry & { name: string }

/** /schools/:code/workspace/audit-log */
export function AuditLogPage() {
  const school = useSchool(useParams().code)
  const students = useStudents(school?.code)
  const classes = useClasses(school?.code)
  const version = useAttendanceVersion()
  const [query, setQuery] = useState('')
  const [classId, setClassId] = useState('all')
  const [by, setBy] = useState('all')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')

  const rows = useMemo<Row[]>(() => {
    void version // pick up new corrections
    return attendanceAudit().map((e) => ({
      ...e,
      // A student deleted since keeps their admission number in the log.
      name: students.find((s) => s.id === e.studentId)?.name ?? '(removed student)',
    }))
  }, [students, version])

  const people = [...new Set(rows.map((r) => r.by.name))].sort()
  const classOptions = [
    { value: 'all', label: 'All Classes' },
    ...[...classes]
      .sort(
        (a, b) => a.grade.localeCompare(b.grade, undefined, { numeric: true }) || a.section.localeCompare(b.section),
      )
      .map((c) => ({ value: c.id, label: c.id })),
  ]

  const q = query.trim().toLowerCase()
  const shown = rows.filter(
    (r) =>
      (classId === 'all' || r.classId === classId) &&
      (by === 'all' || r.by.name === by) &&
      (!from || r.attDate >= from) &&
      (!to || r.attDate <= to) &&
      (!q || [r.name, r.studentId, r.by.name, r.by.email].some((v) => v.toLowerCase().includes(q))),
  )

  if (!school) return <SchoolNotFound />
  const fileBase = `${school.name.replace(/[^\w]+/g, '-').toLowerCase()}-attendance-audit`
  const header = [
    'Date & Time',
    'Att. Date',
    'Admission No.',
    'Student Name',
    'Class',
    'Previous',
    'New',
    'Updated By',
    'Role',
    'Source',
  ]
  const table = shown.map((r) => [
    stamp(r.at),
    r.attDate,
    r.studentId,
    r.name,
    r.classId,
    r.from ?? '-',
    r.to,
    r.by.name,
    r.by.role,
    r.source,
  ])

  async function exportExcel() {
    const XLSX = await import('xlsx')
    const book = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(book, XLSX.utils.aoa_to_sheet([header, ...table]), 'Attendance Audit Log')
    XLSX.writeFile(book, `${fileBase}.xlsx`)
  }

  /** Opens a printable copy; choose "Save as PDF" in the print dialog. */
  function exportPdf() {
    const esc = (v: string) =>
      v.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!)
    const html = `<!doctype html><html><head><meta charset="utf-8"><title>${esc(fileBase)}</title>
<style>body{font:12px system-ui,sans-serif;margin:24px;color:#111}h1{font-size:18px;margin:0 0 4px}p{margin:0 0 16px;color:#555}
table{width:100%;border-collapse:collapse}th,td{border:1px solid #ddd;padding:6px 8px;text-align:left}th{background:#f3f6fb}</style></head>
<body><h1>${esc(school!.name)} · Attendance Audit Log</h1><p>Exported ${esc(stamp(new Date().toISOString()))} · ${shown.length} entries</p>
<table><thead><tr>${header.map((h) => `<th>${esc(h)}</th>`).join('')}</tr></thead>
<tbody>${table.map((r) => `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></body></html>`
    const win = window.open('', '_blank')
    if (!win) return
    win.document.write(html)
    win.document.close()
    win.focus()
    win.print()
  }

  return (
    <SchoolShell school={school}>
      <BannerHeader
        title="Attendance Audit Log"
        description={
          <span className="block max-w-[600px]">
            Change history recording who modified each student&rsquo;s attendance status and when. Logs cannot be edited
            or deleted.
          </span>
        }
        actions={
          <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:gap-3">
            <Button variant="banner-ghost" size="lg" onClick={exportExcel} disabled={!shown.length}>
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                className="size-4.5"
                aria-hidden="true"
              >
                <path d="M12 3v12M7 10l5 5 5-5M4 19h16" />
              </svg>
              Export Excel
            </Button>
            <Button variant="banner" size="lg" onClick={exportPdf} disabled={!shown.length}>
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                className="size-4.5"
                aria-hidden="true"
              >
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z" />
                <path d="M14 2v6h6M8 13h8M8 17h5" />
              </svg>
              Export PDF
            </Button>
          </div>
        }
      />

      <div className="mt-6 grid gap-4 rounded-card border border-line bg-surface p-4 sm:grid-cols-2 sm:p-5 lg:grid-cols-5">
        <div className="flex flex-col gap-1.5">
          <span className="text-body font-medium text-copy">Search Student / ID</span>
          <SearchInput
            label="Search student, admission number or who updated"
            placeholder="Name, ID, teacher..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <FilterSelect
          id="audit-class"
          label="Class & Section"
          options={classOptions}
          value={classId}
          onChange={setClassId}
        />
        <FilterSelect
          id="audit-by"
          label="Updated By"
          options={[{ value: 'all', label: 'All Users' }, ...people.map((p) => ({ value: p, label: p }))]}
          value={by}
          onChange={setBy}
        />
        <TextField
          label="From Date"
          type="date"
          value={from}
          max={to || undefined}
          onChange={(e) => setFrom(e.target.value)}
        />
        <TextField
          label="To Date"
          type="date"
          value={to}
          min={from || undefined}
          onChange={(e) => setTo(e.target.value)}
        />
      </div>

      <section className="mt-6 overflow-hidden rounded-card border border-line bg-surface">
        <div className="relative overflow-x-auto">
          <table className="w-full min-w-[980px] table-fixed text-left text-caption text-copy">
            <colgroup>
              <col className="w-[130px]" />
              <col className="w-[100px]" />
              <col className="w-[120px]" />
              <col />
              <col className="w-[70px]" />
              <col className="w-[140px]" />
              <col className="w-[170px]" />
              <col className="w-[120px]" />
            </colgroup>
            <thead className="border-b border-line bg-canvas">
              <tr className="h-11 font-semibold">
                <th className="pl-5">Date &amp; Time</th>
                <th>Att. Date</th>
                <th>Admission No.</th>
                <th>Student Name</th>
                <th>Class</th>
                <th>Change (Prev → New)</th>
                <th>Updated By</th>
                <th className="pr-5">Source</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((r) => (
                <tr key={r.id} className="border-b border-line last:border-b-0">
                  <td className="py-3.5 pl-5 text-micro">{stamp(r.at)}</td>
                  <td className="text-ink">{r.attDate}</td>
                  <td className="truncate pr-3 text-ink">{r.studentId}</td>
                  <td className="truncate pr-3 text-ink">{r.name}</td>
                  <td className="text-ink">{r.classId}</td>
                  <td>
                    <span className="flex items-center gap-2">
                      <MarkChip mark={r.from} />
                      <span aria-hidden="true">→</span>
                      <span className="sr-only">changed to</span>
                      <MarkChip mark={r.to} />
                    </span>
                  </td>
                  <td className="py-3 pr-3">
                    <p className="truncate font-medium text-ink">{r.by.name}</p>
                    <p className="text-micro text-muted">{r.by.role}</p>
                  </td>
                  <td className="pr-5 text-micro text-muted">{r.source}</td>
                </tr>
              ))}
              {shown.length === 0 && (
                <tr>
                  <td colSpan={8} className="py-6 text-center text-body text-muted">
                    {rows.length ? 'No changes match these filters.' : 'No attendance changes have been recorded yet.'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </SchoolShell>
  )
}

function FilterSelect({
  id,
  label,
  options,
  value,
  onChange,
}: {
  id: string
  label: string
  options: { value: string; label: string }[]
  value: string
  onChange: (v: string) => void
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-body font-medium text-copy">
        {label}
      </label>
      <Select id={id} label={label} options={options} value={value} onChange={(e) => onChange(e.target.value)} />
    </div>
  )
}

function MarkChip({ mark }: { mark: 'P' | 'A' | null }) {
  if (!mark) return <span className="w-6 text-center text-muted">-</span>
  return (
    <span
      className={`inline-flex size-6 items-center justify-center rounded-control border text-micro font-bold ${mark === 'P' ? 'border-success-border bg-success-bg text-success' : 'border-danger bg-danger-bg text-danger'}`}
      title={mark === 'P' ? 'Present' : 'Absent'}
    >
      {mark}
    </span>
  )
}
