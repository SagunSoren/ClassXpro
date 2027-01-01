import { useState } from 'react'
import { notifySuccess } from '../ui/notify'
import { addClasses, classLabel, type SchoolClass } from '../../data/classStore'
import { Button } from '../ui/Button'
import { Dialog } from '../ui/Dialog'
import { TextField } from '../ui/TextField'

type Errors = { grade?: string; section?: string }

/** "Add Class" pop-up: class number + section letter. */
export function AddClassDialog({
  open,
  onClose,
  schoolCode,
  classes,
}: {
  open: boolean
  onClose: () => void
  schoolCode: string
  classes: SchoolClass[]
}) {
  const [grade, setGrade] = useState('')
  const [section, setSection] = useState('')
  const [errors, setErrors] = useState<Errors>({})

  const close = () => {
    setGrade('')
    setSection('')
    setErrors({})
    onClose()
  }

  const save = () => {
    const g = grade.trim().replace(/^0+(?=\d)/, '')
    const s = section.trim().toUpperCase()
    const next: Errors = {}
    if (!g) next.grade = 'Enter the class.'
    else if (!/^\d{1,2}$/.test(g)) next.grade = 'Use a number, e.g. 5.'
    if (!s) next.section = 'Enter the section.'
    else if (!/^[A-Z]{1,2}$/.test(s)) next.section = 'Use a letter, e.g. A.'
    if (!next.grade && !next.section && classes.some((c) => c.id === `${g}-${s}`))
      next.section = `Class ${classLabel({ grade: g, section: s })} already exists.`
    setErrors(next)
    if (next.grade || next.section) return
    // TODO: call the backend instead of the in-memory store.
    addClasses(schoolCode, [{ id: `${g}-${s}`, grade: g, section: s, students: 0, status: 'active' }])
    notifySuccess('Class Added', `Class ${g}-${s} was added.`)
    close()
  }

  return (
    <Dialog
      open={open}
      title="Add Class"
      onClose={close}
      onSubmit={(e) => {
        e.preventDefault()
        save()
      }}
      footer={
        <>
          <Button variant="secondary" size="lg-caption" onClick={close}>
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
      </div>
    </Dialog>
  )
}
