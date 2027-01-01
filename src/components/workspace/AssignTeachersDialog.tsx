import { useState } from 'react'
import { notifySuccess } from '../ui/notify'
import { classLabel, type SchoolClass } from '../../data/classStore'
import { setClassTeachers, type Teacher } from '../../data/teacherStore'
import { Button } from '../ui/Button'
import { Dialog } from '../ui/Dialog'
import { SearchInput } from '../ui/SearchInput'
import { Select } from '../ui/Select'

/**
 * "Assign Teachers to Class-Section" pop-up. Ticks start on the class's current
 * teachers; saving makes the ticked teachers exactly the class's teachers.
 * Mount it only while open, so each opening starts fresh.
 */
export function AssignTeachersDialog({
  onClose,
  schoolCode,
  classes,
  teachers,
  initialClassId = '',
}: {
  onClose: () => void
  schoolCode: string
  classes: SchoolClass[]
  teachers: Teacher[]
  initialClassId?: string
}) {
  const assignedTo = (classId: string) => teachers.filter((t) => t.classIds.includes(classId)).map((t) => t.id)
  const [classId, setClassId] = useState(initialClassId)
  const [checked, setChecked] = useState<string[]>(() => assignedTo(initialClassId))
  const [error, setError] = useState<string>()
  const [query, setQuery] = useState('')

  // Active teachers, plus inactive ones already on this class so they can be removed.
  const choices = teachers.filter((t) => t.status === 'active' || (classId && t.classIds.includes(classId)))
  // Search by name, email or subject. Ticks on hidden teachers are kept.
  const q = query.trim().toLowerCase()
  const shown = q
    ? choices.filter((t) => [t.name, t.email, ...(t.subjects ?? [])].some((v) => v.toLowerCase().includes(q)))
    : choices

  const save = () => {
    if (!classId) return setError('Choose the class-section.')
    // TODO: call the backend instead of the in-memory store.
    setClassTeachers(schoolCode, classId, checked)
    notifySuccess('Assignment Updated', `Teacher assignment for class ${classId} was updated.`)
    onClose()
  }

  return (
    <Dialog
      open
      title="Assign Teachers to Class-Section"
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
            Save Assignment
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-5">
        <Select
          label="Class-Section"
          showLabel
          placeholder="Select class"
          options={classes.map((c) => ({ value: c.id, label: classLabel(c) }))}
          value={classId}
          error={error}
          onChange={(e) => {
            setClassId(e.target.value)
            setChecked(assignedTo(e.target.value))
            setError(undefined)
          }}
        />
        <fieldset disabled={!classId}>
          <legend className="mb-1 flex w-full items-baseline justify-between gap-3 text-body font-medium text-copy">
            Select Teacher(s)
            {checked.length > 0 && <span className="text-caption font-normal text-muted">{checked.length} selected</span>}
          </legend>
          {choices.length > 0 && (
            <SearchInput
              label="Search teachers"
              placeholder="Search by name, email or subject"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              // Enter would otherwise submit the pop-up.
              onKeyDown={(e) => e.key === 'Enter' && e.preventDefault()}
              className="mb-2"
            />
          )}
          {choices.length === 0 ? (
            <p className="text-caption text-muted">No active teachers yet. Add them on the Teachers page.</p>
          ) : shown.length === 0 ? (
            <p className="rounded-control border border-line-subtle px-4 py-3 text-caption text-muted">
              No teachers match “{query.trim()}”.
            </p>
          ) : (
            <ul className="max-h-[220px] divide-y divide-line overflow-y-auto rounded-control border border-line-subtle disabled:opacity-60">
              {shown.map((t) => (
                <li key={t.id}>
                  <label className={`flex items-center gap-3.5 px-4 py-2 ${classId ? 'cursor-pointer hover:bg-subtle' : 'opacity-60'}`}>
                    <input
                      type="checkbox"
                      className="size-4.5 shrink-0 accent-primary"
                      checked={checked.includes(t.id)}
                      onChange={(e) =>
                        setChecked((ids) => (e.target.checked ? [...ids, t.id] : ids.filter((id) => id !== t.id)))
                      }
                    />
                    <span className="min-w-0">
                      <span className="block truncate text-body text-ink">
                        {t.name}
                        {t.status === 'inactive' && <span className="text-muted"> (inactive)</span>}
                      </span>
                      <span className="block truncate text-micro text-muted">{t.email}</span>
                    </span>
                  </label>
                </li>
              ))}
            </ul>
          )}
          {!classId && <p className="mt-1 text-caption text-muted">Choose a class-section first.</p>}
        </fieldset>
      </div>
    </Dialog>
  )
}
