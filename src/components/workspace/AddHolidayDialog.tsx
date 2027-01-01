import { useState, type ChangeEvent } from 'react'
import type { SchoolClass } from '../../data/classStore'
import {
  addHolidays,
  holidayCategories,
  updateHoliday,
  type Holiday,
  type HolidayCategory,
  type HolidayScope,
} from '../../data/holidayStore'
import { Button } from '../ui/Button'
import { Dialog } from '../ui/Dialog'
import { notifySuccess } from '../ui/notify'
import { Select } from '../ui/Select'
import { TextField } from '../ui/TextField'

type Errors = Partial<Record<'name' | 'category' | 'date' | 'endDate' | 'scope' | 'document', string>>
type ScopeKind = HolidayScope['kind']

const grades = Array.from({ length: 12 }, (_, i) => i + 1)
const quickRanges: [number, number][] = [
  [1, 5],
  [6, 8],
  [9, 10],
]
const maxDocBytes = 5 * 1024 * 1024

/**
 * "Add Holiday" / "Add Extra Holiday" pop-up, also used to edit a holiday.
 * Mount it only while open, so each opening starts fresh.
 */
export function AddHolidayDialog({
  onClose,
  schoolCode,
  holidays,
  classes,
  extra = false,
  editing,
}: {
  onClose: () => void
  schoolCode: string
  holidays: Holiday[]
  classes: SchoolClass[]
  /** Special / government-order holiday. */
  extra?: boolean
  editing?: Holiday
}) {
  const isExtra = editing ? !!editing.extra : extra
  const [name, setName] = useState(editing?.name ?? '')
  const [category, setCategory] = useState<HolidayCategory | ''>(
    editing?.category ?? (isExtra ? 'Special / Govt. Order' : ''),
  )
  const [isRange, setIsRange] = useState(!!editing?.endDate && editing.endDate !== editing.date)
  const [date, setDate] = useState(editing?.date ?? '')
  const [endDate, setEndDate] = useState(editing?.endDate ?? '')
  const [scopeKind, setScopeKind] = useState<ScopeKind>(editing?.scope.kind ?? 'all')
  const [from, setFrom] = useState(editing?.scope.kind === 'range' ? String(editing.scope.from) : '')
  const [to, setTo] = useState(editing?.scope.kind === 'range' ? String(editing.scope.to) : '')
  const [picked, setPicked] = useState<string[]>(editing?.scope.kind === 'classes' ? editing.scope.ids : [])
  const [description, setDescription] = useState(editing?.description ?? '')
  const [document, setDocument] = useState(editing?.document)
  const [errors, setErrors] = useState<Errors>({})
  const clear = (key: keyof Errors) => setErrors((e) => ({ ...e, [key]: undefined }))

  const sortedClasses = [...classes].sort(
    (a, b) => a.grade.localeCompare(b.grade, undefined, { numeric: true }) || a.section.localeCompare(b.section),
  )

  function pickDocument(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    if (!/^(application\/pdf|image\/)/.test(file.type))
      return setErrors((x) => ({ ...x, document: 'Choose a PDF or image.' }))
    if (file.size > maxDocBytes) return setErrors((x) => ({ ...x, document: 'The file must be 5 MB or smaller.' }))
    // TODO: upload to the backend; this link only works until the page is reloaded.
    setDocument({ name: file.name, url: URL.createObjectURL(file) })
    clear('document')
  }

  function save() {
    const n = name.trim()
    const next: Errors = {}
    if (!n) next.name = 'Enter the holiday name.'
    if (!category) next.category = 'Choose a category.'
    if (!date) next.date = 'Choose the date.'
    if (isRange) {
      if (!endDate) next.endDate = 'Choose the end date.'
      else if (date && endDate < date) next.endDate = 'The end date is before the start date.'
    }
    let scope: HolidayScope = { kind: 'all' }
    if (scopeKind === 'range') {
      if (!from || !to) next.scope = 'Choose the first and last class.'
      else if (Number(from) > Number(to)) next.scope = 'The first class must be before the last.'
      else scope = { kind: 'range', from: Number(from), to: Number(to) }
    } else if (scopeKind === 'classes') {
      if (!picked.length) next.scope = 'Tick at least one class-section.'
      else scope = { kind: 'classes', ids: picked }
    }
    const end = isRange ? endDate : date
    if (!next.date && !next.endDate) {
      const clash = holidays.find(
        (h) =>
          h.id !== editing?.id &&
          h.status === 'active' &&
          h.scope.kind === 'all' &&
          scope.kind === 'all' &&
          date <= (h.endDate || h.date) &&
          end >= h.date,
      )
      if (clash) next.date = `${clash.name} already covers some of these days.`
    }
    setErrors(next)
    const first = (['name', 'category', 'date', 'endDate', 'scope'] as const).find((k) => next[k])
    if (first) return document_focus(first)

    const input = {
      name: n,
      category: category as HolidayCategory,
      date,
      endDate: isRange && endDate !== date ? endDate : undefined,
      scope,
      description: description.trim(),
      extra: isExtra || undefined,
      document,
    }
    // TODO: call the backend instead of the in-memory store.
    if (editing) {
      updateHoliday(schoolCode, editing.id, input)
      notifySuccess('Holiday Updated', `Holiday ${n} was updated.`)
    } else {
      addHolidays(schoolCode, [input])
      notifySuccess(isExtra ? 'Extra Holiday Added' : 'Holiday Added', `Holiday ${n} was added.`)
    }
    onClose()
  }

  const title = editing ? 'Edit Holiday' : isExtra ? 'Add Extra Holiday' : 'Add Holiday'
  const submitLabel = editing ? 'Save Changes' : isExtra ? 'Add Extra Holiday' : 'Add Holiday'

  return (
    <Dialog
      open
      title={title}
      description={
        isExtra
          ? 'Special / Govt. Order · Updates the calendar for the affected classes straight away.'
          : 'Updates the calendar for the affected classes straight away.'
      }
      onClose={onClose}
      onSubmit={(e) => {
        e.preventDefault()
        save()
      }}
      footer={
        <>
          <Button variant="secondary" size="lg-caption" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="gradient" size="lg" className="rounded-card px-5">
            {submitLabel}
          </Button>
        </>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          id="holiday-name"
          label="Holiday Name *"
          placeholder="e.g., Cold Wave Closure"
          value={name}
          error={errors.name}
          onChange={(e) => {
            setName(e.target.value)
            clear('name')
          }}
        />
        <Select
          id="holiday-category"
          label="Holiday Category *"
          showLabel
          placeholder="Select category"
          options={holidayCategories.map((c) => ({ value: c, label: c }))}
          value={category}
          error={errors.category}
          onChange={(e) => {
            setCategory(e.target.value as HolidayCategory)
            clear('category')
          }}
        />
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-2">
        <span className="text-body font-medium text-ink">Date Selection *</span>
        <Segmented
          label="Date selection"
          value={isRange ? 'range' : 'single'}
          options={[
            { value: 'single', label: 'Single Date' },
            { value: 'range', label: 'Date Range' },
          ]}
          onChange={(v) => {
            setIsRange(v === 'range')
            clear('endDate')
          }}
          dark
        />
      </div>
      <div className="mt-3 grid gap-4 sm:grid-cols-2">
        <TextField
          id="holiday-date"
          label={isRange ? 'Start Date *' : 'Date *'}
          type="date"
          value={date}
          error={errors.date}
          onChange={(e) => {
            setDate(e.target.value)
            clear('date')
          }}
        />
        {isRange && (
          <TextField
            id="holiday-endDate"
            label="End Date *"
            type="date"
            min={date || undefined}
            value={endDate}
            error={errors.endDate}
            onChange={(e) => {
              setEndDate(e.target.value)
              clear('endDate')
            }}
          />
        )}
      </div>

      <fieldset className="mt-5 rounded-panel border border-line bg-canvas p-4">
        <legend className="sr-only">Class & Section Applicability</legend>
        <p className="text-body font-medium text-ink">Class &amp; Section Applicability *</p>
        <Segmented
          label="Applicability"
          className="mt-3 w-full"
          value={scopeKind}
          options={[
            { value: 'all', label: 'All Classes' },
            { value: 'range', label: 'Class Range' },
            { value: 'classes', label: 'Individual' },
          ]}
          onChange={(v) => {
            setScopeKind(v as ScopeKind)
            clear('scope')
          }}
        />
        {scopeKind === 'all' && <p className="mt-3 text-caption text-copy">The whole school is closed.</p>}
        {scopeKind === 'range' && (
          <>
            <div className="mt-3 flex flex-wrap gap-2">
              {quickRanges.map(([a, b]) => {
                const on = from === String(a) && to === String(b)
                return (
                  <button
                    key={a}
                    type="button"
                    onClick={() => {
                      setFrom(String(a))
                      setTo(String(b))
                      clear('scope')
                    }}
                    className={`cursor-pointer rounded-control border px-2.5 py-1 text-caption font-medium transition-colors ${on ? 'border-primary bg-primary text-white' : 'border-primary/30 bg-primary-50 text-primary hover:bg-primary/10'}`}
                  >
                    Class {a}–{b}
                  </button>
                )
              })}
            </div>
            <div className="mt-3 grid gap-4 sm:grid-cols-2">
              <Select
                id="holiday-from"
                label="From Class"
                showLabel
                placeholder="Select"
                options={grades.map((g) => ({ value: String(g), label: `Class ${g}` }))}
                value={from}
                onChange={(e) => {
                  setFrom(e.target.value)
                  clear('scope')
                }}
              />
              <Select
                id="holiday-to"
                label="To Class"
                showLabel
                placeholder="Select"
                options={grades.map((g) => ({ value: String(g), label: `Class ${g}` }))}
                value={to}
                onChange={(e) => {
                  setTo(e.target.value)
                  clear('scope')
                }}
              />
            </div>
          </>
        )}
        {scopeKind === 'classes' && (
          <div className="mt-3 grid max-h-44 grid-cols-3 gap-2 overflow-y-auto sm:grid-cols-5">
            {sortedClasses.map((c) => (
              <label
                key={c.id}
                className="flex cursor-pointer items-center gap-2 rounded-control border border-line bg-surface px-2.5 py-1.5 text-caption text-ink hover:bg-subtle"
              >
                <input
                  type="checkbox"
                  className="size-4 accent-primary"
                  checked={picked.includes(c.id)}
                  onChange={(e) => {
                    setPicked((p) => (e.target.checked ? [...p, c.id] : p.filter((id) => id !== c.id)))
                    clear('scope')
                  }}
                />
                {c.id}
              </label>
            ))}
          </div>
        )}
        {errors.scope && (
          <p id="holiday-scope-error" className="mt-2 text-caption text-danger">
            {errors.scope}
          </p>
        )}
      </fieldset>

      <label className="mt-5 block">
        <span className="text-body font-medium text-ink">Reason / Description (Optional)</span>
        <textarea
          rows={3}
          placeholder="e.g., Cold Wave Closure"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className="mt-1.5 w-full resize-y rounded-control border border-line-subtle bg-surface px-4 py-2.5 text-body text-ink outline-none placeholder:text-muted focus:border-link"
        />
      </label>

      <div className="mt-4">
        <p className="text-body font-medium text-ink">Official Government Notification / Document (PDF or Image)</p>
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-card border border-line-strong/50 bg-subtle px-4 py-2.5 text-caption font-semibold text-copy transition-colors hover:bg-line/50 focus-within:outline-2 focus-within:outline-primary">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              className="size-4.5"
              aria-hidden="true"
            >
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z" />
              <path d="M14 2v6h6" />
            </svg>
            {document ? 'Replace File' : 'Upload Notification (PDF / Image)'}
            <input type="file" accept="application/pdf,image/*" className="sr-only" onChange={pickDocument} />
          </label>
          {document && (
            <span className="flex min-w-0 items-center gap-2 text-caption">
              <a href={document.url} target="_blank" rel="noreferrer" className="truncate text-primary hover:underline">
                {document.name}
              </a>
              <button
                type="button"
                className="cursor-pointer text-danger hover:underline"
                onClick={() => setDocument(undefined)}
              >
                Remove
              </button>
            </span>
          )}
        </div>
        {errors.document && <p className="mt-2 text-caption text-danger">{errors.document}</p>}
      </div>
    </Dialog>
  )
}

/** Move focus to the first field with an error. */
function document_focus(key: keyof Errors) {
  const id = key === 'scope' ? 'holiday-scope-error' : `holiday-${key}`
  const el = window.document.getElementById(id)
  if (key === 'scope') el?.scrollIntoView({ block: 'center' })
  else el?.focus()
}

/** Two- or three-way toggle, e.g. Single Date / Date Range. */
export function Segmented({
  label,
  value,
  options,
  onChange,
  dark = false,
  className = '',
}: {
  label: string
  value: string
  options: { value: string; label: string }[]
  onChange: (value: string) => void
  dark?: boolean
  className?: string
}) {
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={`flex rounded-card border border-line bg-surface p-1 ${className}`}
    >
      {options.map((o) => {
        const on = o.value === value
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => onChange(o.value)}
            className={`flex-1 cursor-pointer rounded-control px-4 py-1.5 text-caption font-medium whitespace-nowrap transition-colors ${
              on ? (dark ? 'bg-[#111827] text-white' : 'bg-primary text-white') : 'text-copy hover:bg-subtle'
            }`}
          >
            {o.label}
          </button>
        )
      })}
    </div>
  )
}
