import { useId, useRef, useState, type DragEvent } from 'react'
import { Button } from '../ui/Button'
import { Dialog } from '../ui/Dialog'
import { notifySuccess } from '../ui/notify'
import { DownloadIcon, UploadIcon } from './WorkspaceParts'

/** What one Import button imports: its template columns and how each row is checked and saved. */
export type Importer<T> = {
  title: string
  /** e.g. "classes" → files "classes-template.xlsx" and "classes-sample.csv". */
  templateName: string
  columns: string[]
  /** Example rows put in the template. */
  example: string[][]
  /** Check one row (keys are the column names). Return the item, or an error message. `accepted` = earlier rows of the file. */
  parse: (row: Record<string, string>, accepted: T[]) => T | string
  /** The record already in the system that this row refers to, if any. */
  findExisting: (item: T) => T | undefined
  /** Save new and updated records together; updated ones keep their existing id. */
  save: (items: T[]) => void
  /** "3 classes" */
  count: (n: number) => string
}

type Mode = 'skip' | 'fill' | 'overwrite'

const modes: { value: Mode; label: string; hint: string }[] = [
  { value: 'skip', label: 'Skip existing', hint: 'Add new only. Existing records stay untouched.' },
  { value: 'fill', label: 'Fill blank fields', hint: 'Updates only empty fields (e.g. pending email).' },
  { value: 'overwrite', label: 'Overwrite existing', hint: 'Overwrites with non-empty values from file.' },
]

const maxBytes = 10 * 1024 * 1024
const accepted = /\.(xlsx|xls|csv)$/i

type Result = { added: number; updated: number; unchanged: number }

/** Import pop-up: download a template, drop or choose a file, pick what happens to existing records, import. */
export function ImportDialog<T>({
  open,
  onClose,
  importer,
}: {
  open: boolean
  onClose: () => void
  importer: Importer<T>
}) {
  const inputRef = useRef<HTMLInputElement>(null)
  const modeName = useId()
  const [file, setFile] = useState<File | null>(null)
  const [mode, setMode] = useState<Mode>('skip')
  const [dragging, setDragging] = useState(false)
  const [preview, setPreview] = useState(false)
  const [errors, setErrors] = useState<string[]>([])
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState<Result | null>(null)
  const what = importer.title.replace(/^Import /, '')

  const close = () => {
    setFile(null)
    setMode('skip')
    setPreview(false)
    setErrors([])
    setResult(null)
    onClose()
  }

  const pick = (f: File | undefined | null) => {
    if (!f) return
    setErrors([])
    if (!accepted.test(f.name)) return setErrors(['Choose an .xlsx, .xls or .csv file.'])
    if (f.size > maxBytes) return setErrors(['Choose a file under 10 MB.'])
    setFile(f)
  }

  const onDrop = (e: DragEvent) => {
    e.preventDefault()
    setDragging(false)
    pick(e.dataTransfer.files?.[0])
  }

  const fileName = importer.templateName.replace(/\s+/g, '-')

  const downloadXlsx = async () => {
    const XLSX = await import('xlsx')
    const sheet = XLSX.utils.aoa_to_sheet([importer.columns, ...importer.example])
    sheet['!cols'] = importer.columns.map((c) => ({ wch: Math.max(c.length + 2, 14) }))
    const book = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(book, sheet, what.slice(0, 31))
    XLSX.writeFile(book, `${fileName}-template.xlsx`)
  }

  const downloadCsv = () => {
    const csv = [importer.columns, ...importer.example].map((row) => row.map(csvCell).join(',')).join('\r\n')
    const url = URL.createObjectURL(new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' }))
    const a = document.createElement('a')
    a.href = url
    a.download = `${fileName}-sample.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  const runImport = async () => {
    if (!file) return setErrors(['Choose a file to import.'])
    setBusy(true)
    try {
      const rows = (await readRows(file)).filter((r) => r.some((c) => c.trim()))
      const [header, ...lines] = rows
      const names = (header ?? []).map((h) => h.trim().toLowerCase())
      const missing = importer.columns.filter((c) => !names.includes(c.toLowerCase()))
      if (!header || missing.length)
        return setErrors([
          `The file is missing these columns: ${(header ? missing : importer.columns).join(', ')}. Use the template.`,
        ])
      if (lines.length === 0) return setErrors(['The file has no rows to import.'])

      const parsed: T[] = []
      const problems: string[] = []
      lines.forEach((cells, i) => {
        const row = Object.fromEntries(
          importer.columns.map((c) => [c, (cells[names.indexOf(c.toLowerCase())] ?? '').trim()]),
        )
        const item = importer.parse(row, parsed)
        if (typeof item === 'string') problems.push(`Row ${i + 2}: ${item}`)
        else parsed.push(item)
      })
      // All or nothing, so a half-imported file never needs cleaning up.
      if (problems.length) return setErrors(['Nothing was imported. Fix these rows and try again:', ...problems])

      const toSave: T[] = []
      const tally: Result = { added: 0, updated: 0, unchanged: 0 }
      for (const item of parsed) {
        const existing = importer.findExisting(item)
        if (!existing) {
          toSave.push(item)
          tally.added++
        } else if (mode === 'skip') {
          tally.unchanged++
        } else {
          const merged = merge(existing, item, mode)
          if (JSON.stringify(merged) === JSON.stringify(existing)) tally.unchanged++
          else {
            toSave.push(merged)
            tally.updated++
          }
        }
      }
      if (toSave.length) importer.save(toSave)
      const parts = [
        tally.added && `${importer.count(tally.added)} added`,
        tally.updated && `${importer.count(tally.updated)} updated`,
        tally.unchanged && `${importer.count(tally.unchanged)} already up to date`,
      ].filter(Boolean)
      if (tally.added || tally.updated) notifySuccess(`${what} Imported`, `${parts.join(', ')}.`)
      setResult(tally)
    } catch {
      setErrors(['This file couldn’t be read. Check it opens in Excel, or save it as .xlsx or .csv and try again.'])
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog
      open={open}
      wide
      title={importer.title}
      description="Upload Excel (.xlsx) or CSV (.csv) to add new records or bulk-update existing ones."
      icon={
        <span className="flex size-10 shrink-0 items-center justify-center self-start rounded-control bg-primary-50 text-primary">
          <UploadIcon />
        </span>
      }
      onClose={close}
      footer={
        result ? (
          <Button size="lg-caption" onClick={close} autoFocus>
            Done
          </Button>
        ) : (
          <>
            <p className="text-caption text-muted sm:mr-auto sm:self-center max-sm:text-center">
              Supported: .xlsx, .xls, .csv · Max 10 MB
            </p>
            <Button variant="secondary" size="lg" onClick={close}>
              Cancel
            </Button>
            <Button variant="gradient" size="lg" className="px-7" onClick={runImport} disabled={!file || busy}>
              {busy ? 'Importing…' : 'Import'}
            </Button>
          </>
        )
      }
    >
      {result ? (
        <div role="status" className="flex flex-col gap-1 text-body">
          <p className="text-subheading font-semibold text-ink">Import complete</p>
          <p className="text-success">{importer.count(result.added)} added</p>
          {mode !== 'skip' && <p className="text-primary">{importer.count(result.updated)} updated</p>}
          {result.unchanged > 0 && (
            <p className="text-copy">
              {importer.count(result.unchanged)}{' '}
              {mode === 'skip' ? 'skipped (already in the system)' : 'already up to date'}
            </p>
          )}
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="text-body font-medium text-ink">Download template:</span>
            <Button variant="soft" size="sm" className="border-line-subtle! font-semibold" onClick={downloadXlsx}>
              <DownloadIcon />
              Template (.xlsx)
            </Button>
            <Button variant="soft" size="sm" className="border-line-subtle! font-semibold" onClick={downloadCsv}>
              <DownloadIcon />
              Standard Sample CSV (.csv)
            </Button>
            <Button
              variant="soft"
              size="sm"
              className="border-line-subtle! font-semibold sm:ml-auto"
              aria-expanded={preview}
              onClick={() => setPreview((p) => !p)}
            >
              <EyeIcon />
              {preview ? 'Hide sample upload' : 'Preview sample upload'}
            </Button>
          </div>

          {preview && (
            <div className="overflow-x-auto rounded-card border border-line">
              <table className="w-full text-left text-caption text-copy">
                <thead className="bg-canvas">
                  <tr>
                    {importer.columns.map((c) => (
                      <th key={c} className="px-3 py-2 font-semibold whitespace-nowrap text-ink">
                        {c}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {importer.example.map((row, i) => (
                    <tr key={i} className="border-t border-line">
                      {row.map((cell, j) => (
                        <td key={j} className="px-3 py-2 whitespace-nowrap">
                          {cell || <span className="text-muted">—</span>}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Drop zone: drag a file here, or click anywhere in it to browse. */}
          <div
            onDragOver={(e) => {
              e.preventDefault()
              setDragging(true)
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={onDrop}
            onClick={() => inputRef.current?.click()}
            className={`flex cursor-pointer flex-col items-center justify-center rounded-card border px-4 py-8 text-center transition-colors ${dragging ? 'border-primary bg-primary-50' : 'border-line-subtle bg-canvas hover:bg-subtle'}`}
          >
            <input
              ref={inputRef}
              type="file"
              accept=".xlsx,.xls,.csv,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel"
              className="sr-only"
              tabIndex={-1}
              onClick={(e) => e.stopPropagation()}
              onChange={(e) => {
                pick(e.target.files?.[0])
                e.target.value = '' // allow choosing the same file again
              }}
            />
            <Button
              variant="secondary"
              size="lg"
              onClick={(e) => {
                e.stopPropagation()
                inputRef.current?.click()
              }}
            >
              <UploadIcon />
              {file ? 'Change File' : 'Choose File'}
            </Button>
            {file ? (
              <>
                <p className="mt-3 text-label font-semibold text-ink">{file.name}</p>
                <p className="text-caption text-copy">{formatSize(file.size)} · ready to import</p>
              </>
            ) : (
              <>
                <p className="mt-3 text-label font-semibold text-ink">Drag &amp; drop your file here</p>
                <p className="text-caption text-muted">or click to browse — .xlsx, .xls, or .csv accepted</p>
              </>
            )}
          </div>

          <fieldset>
            <legend className="text-body font-semibold text-ink">
              When an uploaded record already exists in the system:
            </legend>
            <div className="mt-2.5 grid gap-3 sm:grid-cols-3">
              {modes.map((m) => (
                <label
                  key={m.value}
                  className={`flex cursor-pointer items-start gap-3 rounded-card border px-4 py-3 transition-colors ${mode === m.value ? 'border-primary bg-primary-50' : 'border-line bg-canvas hover:bg-subtle'}`}
                >
                  <input
                    type="radio"
                    name={modeName}
                    value={m.value}
                    checked={mode === m.value}
                    onChange={() => setMode(m.value)}
                    className="mt-1 size-4 shrink-0 accent-primary"
                  />
                  <span>
                    <span className="block text-label font-semibold text-ink">{m.label}</span>
                    <span className="block text-caption text-copy">{m.hint}</span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>

          {errors.length > 0 && (
            <div
              role="alert"
              className="max-h-40 overflow-y-auto rounded-control bg-danger-bg px-3 py-2 text-caption text-danger"
            >
              {errors.map((e, i) => (
                <p key={i}>{e}</p>
              ))}
            </div>
          )}
        </div>
      )}
    </Dialog>
  )
}

/** Rows of cells as text. CSV is read here; Excel files with SheetJS, loaded only when needed. */
async function readRows(file: File): Promise<string[][]> {
  if (/\.csv$/i.test(file.name)) return parseCsv(await file.text())
  const XLSX = await import('xlsx')
  const book = XLSX.read(await file.arrayBuffer(), { type: 'array', cellDates: true })
  const sheet = book.Sheets[book.SheetNames[0]]
  return XLSX.utils.sheet_to_json<string[]>(sheet, { header: 1, raw: false, defval: '', dateNF: 'yyyy-mm-dd' })
}

const isBlank = (v: unknown) =>
  v === undefined || v === null || v === '' || v === 0 || (Array.isArray(v) && v.length === 0)
const isPlainObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v)

/**
 * Combine an existing record with the file's version. `fill` only sets fields that are empty now;
 * `overwrite` sets every field the file has a value for. The id and status are always kept.
 */
function merge<T>(existing: T, incoming: T, mode: 'fill' | 'overwrite'): T {
  const out: Record<string, unknown> = { ...(existing as Record<string, unknown>) }
  for (const [key, value] of Object.entries(incoming as Record<string, unknown>)) {
    if (key === 'id' || key === 'status') continue
    const current = out[key]
    if (isPlainObject(value) && isPlainObject(current)) out[key] = merge(current, value, mode)
    else if (mode === 'fill' ? isBlank(current) && !isBlank(value) : !isBlank(value)) out[key] = value
  }
  return out as T
}

function formatSize(bytes: number) {
  return bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`
}

function EyeIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path
        d="M10 15.5c3.9 0 6.8-3.4 7.9-5 .3-.3.3-.7 0-1-1.1-1.6-4-5-7.9-5S3.2 7.9 2.1 9.5c-.3.3-.3.7 0 1 1.1 1.6 4 5 7.9 5Z"
        stroke="currentColor"
        strokeWidth="1.4"
      />
      <circle cx="10" cy="10" r="2.5" stroke="currentColor" strokeWidth="1.4" />
    </svg>
  )
}

const csvCell = (v: string) => (/[",\r\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v)

/** Minimal CSV reader: quoted fields, "" escapes, commas and line breaks inside quotes. */
function parseCsv(text: string): string[][] {
  const rows: string[][] = []
  let row: string[] = []
  let cell = ''
  let quoted = false
  text = text.replace(/^\uFEFF/, '')
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') ((cell += '"'), i++)
      else if (ch === '"') quoted = false
      else cell += ch
    } else if (ch === '"') quoted = true
    else if (ch === ',') (row.push(cell), (cell = ''))
    else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++
      ;(row.push(cell), rows.push(row), (row = []), (cell = ''))
    } else cell += ch
  }
  if (cell || row.length) (row.push(cell), rows.push(row))
  return rows
}
