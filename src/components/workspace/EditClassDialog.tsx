import { useState } from 'react'
import { classLabel, editClass, type SchoolClass } from '../../data/classStore'
import type { SchoolStatus } from '../../data/schools'
import { Button } from '../ui/Button'
import { Dialog } from '../ui/Dialog'
import { notifySuccess } from '../ui/notify'
import { Select } from '../ui/Select'
import { TextField } from '../ui/TextField'

type Errors = { grade?: string; section?: string }

const statusOptions = [
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Inactive' },
]

/** "Edit Class" pop-up: class number, section letter and status. Mount it only while open. */
export function EditClassDialog({
  schoolCode,
  schoolClass,
  classes,
  onClose,
  onSaved,
}: {
  schoolCode: string
  schoolClass: SchoolClass
  classes: readonly SchoolClass[]
  onClose: () => void
  /** Called with the class's id after saving (it changes when the class or section does). */
  onSaved: (id: string) => void
}) {
  const [grade, setGrade] = useState(schoolClass.grade)
  const [section, setSection] = useState(schoolClass.section)
  const [status, setStatus] = useState<SchoolStatus>(schoolClass.status)
  const [errors, setErrors] = useState<Errors>({})

  const save = () => {
    const g = grade.trim().replace(/^0+(?=\d)/, '')
    const s = section.trim().toUpperCase()
    const next: Errors = {}
    if (!g) next.grade = 'Enter the class.'
    else if (!/^\d{1,2}$/.test(g)) next.grade = 'Use a number, e.g. 5.'
    if (!s) next.section = 'Enter the section.'
    else if (!/^[A-Z]{1,2}$/.test(s)) next.section = 'Use a letter, e.g. A.'
    if (!next.grade && !next.section && classes.some((c) => c.id === `${g}-${s}` && c.id !== schoolClass.id))
      next.section = `Class ${classLabel({ grade: g, section: s })} already exists.`
    setErrors(next)
    if (next.grade || next.section) return
    const id = editClass(schoolCode, schoolClass.id, { grade: g, section: s, status })
    notifySuccess('Class Updated', `Class ${g}-${s} was updated.`)
    onSaved(id)
  }

  return (
    <Dialog
      open
      title="Edit Class"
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
            Save Class
          </Button>
        </>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2 sm:gap-5">
        <TextField
          label="Class"
          placeholder="e.g., 5"
          inputMode="numeric"
          maxLength={2}
          value={grade}
          error={errors.grade}
          autoFocus
          onChange={(e) => {
            setGrade(e.target.value)
            setErrors((x) => ({ ...x, grade: undefined }))
          }}
        />
        <TextField
          label="Section"
          placeholder="e.g., A"
          maxLength={2}
          value={section}
          error={errors.section}
          onChange={(e) => {
            setSection(e.target.value)
            setErrors((x) => ({ ...x, section: undefined }))
          }}
        />
        <div className="sm:col-span-2">
          <Select
            label="Status"
            showLabel
            options={statusOptions}
            value={status}
            onChange={(e) => setStatus(e.target.value as SchoolStatus)}
          />
        </div>
      </div>
    </Dialog>
  )
}
