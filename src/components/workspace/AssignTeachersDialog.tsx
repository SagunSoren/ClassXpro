import { useState } from 'react'
import { classLabel, type SchoolClass } from '../../data/classStore'
import { setClassTeachers, type Teacher } from '../../data/teacherStore'
import { Button } from '../ui/Button'
import { Dialog } from '../ui/Dialog'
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

  // Active teachers, plus inactive ones already on this class so they can be removed.
  const choices = teachers.filter((t) => t.status === 'active' || (classId && t.classIds.includes(classId)))

  const save = () => {
    if (!classId) return setError('Choose the class-section.')
    // TODO: call the backend instead of the in-memory store.
    setClassTeachers(schoolCode, classId, checked)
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
          <Button type="submit" size="lg-caption">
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
          <legend className="mb-1 text-body font-medium text-copy">Select Teacher(s)</legend>
          {choices.length === 0 ? (
            <p className="text-caption text-muted">No active teachers yet. Add them on the Teachers page.</p>
          ) : (
            <ul className="max-h-[154px] divide-y divide-line overflow-y-auto rounded-control border border-line-subtle disabled:opacity-60">
              {choices.map((t) => (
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
