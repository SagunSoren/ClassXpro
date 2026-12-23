import { useId, useRef, useState } from 'react'
import { notifySuccess } from '../ui/notify'
import { Button } from '../ui/Button'
import { Dialog } from '../ui/Dialog'
import { DownloadIcon, UploadIcon } from './WorkspaceParts'

/** What one "Import Excel" button imports: its template columns and how each row is checked and saved. */
export type Importer<T> = {
  title: string
  /** e.g. "classes" → "Download classes template", file "classes-template.csv". */
  templateName: string
  columns: string[]
  /** Example rows put in the template. */
  example: string[][]
  /** Check one row (keys are the column names). Return the item, or an error message. `accepted` = earlier rows of the file. */
  parse: (row: Record<string, string>, accepted: T[]) => T | string
  save: (items: T[]) => void
  /** "3 classes" */
  count: (n: number) => string
}

const maxBytes = 2 * 1024 * 1024

/**
 * "Import …" pop-up: download a template, choose a file, import.
 * Reads CSV. TODO: also read .xlsx once a spreadsheet library is added.
 */
export function ImportDialog<T>({ open, onClose, importer }: { open: boolean; onClose: () => void; importer: Importer<T> }) {
  const inputRef = useRef<HTMLInputElement>(null)
  const fileHintId = useId()
  const [file, setFile] = useState<File | null>(null)
  const [errors, setErrors] = useState<string[]>([])
  const [imported, setImported] = useState<number | null>(null)

  const close = () => {
    setFile(null)
    setErrors([])
    setImported(null)
    onClose()
  }

  const downloadTemplate = () => {
    const csv = [importer.columns, ...importer.example].map((row) => row.map(csvCell).join(',')).join('\r\n')
    const url = URL.createObjectURL(new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' }))
    const a = document.createElement('a')
    a.href = url
    a.download = `${importer.templateName.replace(/\s+/g, '-')}-template.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  const runImport = async () => {
    if (!file) return setErrors(['Choose a file to import.'])
    if (/\.xlsx?$/i.test(file.name))
      return setErrors(['Excel files can’t be read yet. In Excel, use File › Save As › CSV, then choose that file.'])
    if (!/\.csv$/i.test(file.name)) return setErrors(['Choose a .csv file.'])
    if (file.size > maxBytes) return setErrors(['Choose a file under 2 MB.'])

    const [header, ...lines] = parseCsv(await file.text()).filter((r) => r.some((c) => c.trim()))
    const names = (header ?? []).map((h) => h.trim().toLowerCase())
    const missing = importer.columns.filter((c) => !names.includes(c.toLowerCase()))
    if (!header || missing.length)
      return setErrors([`The file is missing these columns: ${(header ? missing : importer.columns).join(', ')}. Use the template.`])
    if (lines.length === 0) return setErrors(['The file has no rows to import.'])

    const accepted: T[] = []
    const problems: string[] = []
    lines.forEach((cells, i) => {
      const row = Object.fromEntries(importer.columns.map((c) => [c, (cells[names.indexOf(c.toLowerCase())] ?? '').trim()]))
      const result = importer.parse(row, accepted)
      if (typeof result === 'string') problems.push(`Row ${i + 2}: ${result}`)
      else accepted.push(result)
    })
    // All or nothing, so a half-imported file never needs cleaning up.
    if (problems.length) return setErrors(['Nothing was imported. Fix these rows and try again:', ...problems])
    importer.save(accepted)
    const what = importer.title.replace(/^Import /, '')
    notifySuccess(`${what} Added`, `${importer.count(accepted.length)} ${accepted.length === 1 ? 'was' : 'were'} added.`)
    setImported(accepted.length)
  }

  return (
    <Dialog
      open={open}
      title={importer.title}
      description="Upload an Excel (.xlsx) or CSV (.csv) spreadsheet using the standard template."
      onClose={close}
      footer={
        imported !== null ? (
          <Button size="lg-caption" onClick={close} autoFocus>
            Done
          </Button>
        ) : (
          <>
            <Button variant="secondary" size="lg-caption" onClick={close}>
              Cancel
            </Button>
            <Button size="lg-caption" onClick={runImport}>
              Import
            </Button>
          </>
        )
      }
    >
      {imported !== null ? (
        <p role="status" className="text-success">
          Imported {importer.count(imported)}.
        </p>
      ) : (
        <div className="flex flex-col gap-3">
          <button
            type="button"
            onClick={downloadTemplate}
            className="flex w-fit items-center gap-2 text-body font-medium text-primary hover:underline"
          >
            <DownloadIcon />
            Download {importer.templateName} template (.csv)
          </button>
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-line bg-subtle px-4 py-4">
            <p id={fileHintId} className={`min-w-0 truncate text-caption ${file ? 'text-ink' : 'text-muted'}`}>
              {file ? file.name : 'No file chosen (.csv)'}
            </p>
            <input
              ref={inputRef}
              type="file"
              accept=".csv,text/csv,.xlsx,.xls"
              className="sr-only"
              tabIndex={-1}
              onChange={(e) => {
                setFile(e.target.files?.[0] ?? null)
                setErrors([])
                e.target.value = '' // allow choosing the same file again
              }}
            />
            <Button variant="secondary" size="xs" aria-describedby={fileHintId} onClick={() => inputRef.current?.click()}>
              <UploadIcon />
              {file ? 'Change File' : 'Choose File'}
            </Button>
          </div>
          {errors.length > 0 && (
            <div role="alert" className="max-h-40 overflow-y-auto text-caption text-danger">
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
      if (ch === '"' && text[i + 1] === '"') (cell += '"'), i++
      else if (ch === '"') quoted = false
      else cell += ch
    } else if (ch === '"') quoted = true
    else if (ch === ',') row.push(cell), (cell = '')
    else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++
      row.push(cell), rows.push(row), (row = []), (cell = '')
    } else cell += ch
  }
  if (cell || row.length) row.push(cell), rows.push(row)
  return rows
}
