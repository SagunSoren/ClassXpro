import { useState, type ChangeEvent, type FormEvent } from 'react'
import { useNavigate, useParams } from 'react-router'
import { PageHeader } from '../components/layout/AppShell'
import { SchoolShell, workspacePath } from '../components/layout/SchoolShell'
import { BackLink } from '../components/ui/BackLink'
import { Button, actionRowClasses } from '../components/ui/Button'
import { Select } from '../components/ui/Select'
import { TextField } from '../components/ui/TextField'
import { classLabel, useClasses } from '../data/classStore'
import { useSchool } from '../data/schoolStore'
import { addStudents, useStudents } from '../data/studentStore'
import { SchoolNotFound } from './SchoolWorkspacePage'

// Built from a screenshot (Figma's API limit was reached), so spacing is scaled
// from that image rather than read from the design file.

type Values = { id: string; name: string; classId: string; roll: string; password: string; confirm: string }
type FieldName = keyof Values
const fieldOrder: FieldName[] = ['id', 'name', 'classId', 'roll', 'password', 'confirm']
const fieldId = (name: FieldName) => `student-${name}`

/** /schools/:code/workspace/students/new */
export function AddStudentPage() {
  const navigate = useNavigate()
  const school = useSchool(useParams().code)
  const students = useStudents(school?.code)
  const classes = useClasses(school?.code)
  const [values, setValues] = useState<Values>({ id: '', name: '', classId: '', roll: '', password: '', confirm: '' })
  const [errors, setErrors] = useState<Partial<Record<FieldName, string>>>({})

  // Roll numbers not yet taken in the chosen class (up to 10 past the highest used).
  const taken = new Set(students.filter((s) => s.classId === values.classId).map((s) => s.roll))
  const highest = Math.max(0, ...taken)
  const freeRolls = values.classId
    ? Array.from({ length: highest + 10 }, (_, i) => i + 1).filter((n) => !taken.has(n))
    : []
  // Start on the lowest free roll number until one is picked.
  const roll = freeRolls.includes(Number(values.roll)) ? values.roll : String(freeRolls[0] ?? '')

  if (!school) return <SchoolNotFound />
  const listPath = workspacePath(school.code, 'students')

  const change = (name: FieldName, value: string) => {
    setValues((v) => ({ ...v, [name]: value }))
    if (errors[name]) setErrors((x) => ({ ...x, [name]: undefined }))
  }
  const field = (name: FieldName) => ({
    id: fieldId(name),
    name,
    value: values[name],
    error: errors[name],
    onChange: (e: ChangeEvent<HTMLInputElement>) => change(name, e.target.value),
  })

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const id = values.id.trim().toUpperCase()
    const name = values.name.trim()
    const next: Partial<Record<FieldName, string>> = {}
    if (!id) next.id = 'Enter the School ID.'
    else if (!/^[A-Z0-9-]+$/.test(id)) next.id = 'Use letters and numbers only, e.g. ADM001.'
    else if (students.some((s) => s.id === id)) next.id = 'This School ID is already used.'
    if (!name) next.name = "Enter the student's name."
    if (!values.classId) next.classId = 'Choose the class-section.'
    if (values.password.length < 6) next.password = 'Use at least 6 characters.'
    if (!next.password && values.confirm !== values.password) next.confirm = 'The passwords don’t match.'
    setErrors(next)

    const firstInvalid = fieldOrder.find((f) => next[f])
    if (firstInvalid) return document.getElementById(fieldId(firstInvalid))?.focus()

    // TODO: send to the backend (which sets the password) instead of the in-memory store.
    addStudents(school!.code, [{ id, name, classId: values.classId, roll: Number(roll), status: 'active' }])
    navigate(listPath)
  }

  return (
    <SchoolShell school={school}>
      <BackLink to={listPath} label="Back to Students" />
      <div className="mt-5.5">
        <PageHeader title="Add Student" />
      </div>

      <form
        noValidate
        onSubmit={handleSubmit}
        className="mt-6 w-full max-w-140 rounded-card border border-line bg-surface px-4 pt-5 pb-6"
      >
        <div className="grid gap-4 sm:grid-cols-2 sm:gap-x-3.5">
          <TextField label="School ID (Admission Number)" placeholder="ADM001" autoComplete="off" {...field('id')} />
          <TextField label="Student Name" placeholder="Full name" autoComplete="off" {...field('name')} />
          <Select
            id={fieldId('classId')}
            label="Class-Section"
            showLabel
            placeholder={classes.length ? 'Select class' : 'Add a class first'}
            options={classes.map((c) => ({ value: c.id, label: classLabel(c) }))}
            value={values.classId}
            error={errors.classId}
            onChange={(e) => change('classId', e.target.value)}
          />
          <Select
            id={fieldId('roll')}
            label="Roll Number"
            showLabel
            placeholder={values.classId ? undefined : 'Choose a class first'}
            options={freeRolls.map((n) => ({ value: String(n), label: String(n) }))}
            value={roll}
            disabled={!values.classId}
            onChange={(e) => change('roll', e.target.value)}
          />
          <TextField
            label="Temporary Login Password"
            placeholder="Minimum 6 characters"
            type="password"
            autoComplete="new-password"
            className="sm:col-span-2"
            {...field('password')}
          />
          <TextField
            label="Confirm Password"
            placeholder="Re-enter password"
            type="password"
            autoComplete="new-password"
            className="sm:col-span-2"
            {...field('confirm')}
          />
        </div>

        <div className={`mt-6 ${actionRowClasses}`}>
          <Button variant="secondary" size="lg-caption" onClick={() => navigate(listPath)}>
            Cancel
          </Button>
          <Button type="submit" size="lg-caption">
            Save Student
          </Button>
        </div>
      </form>
    </SchoolShell>
  )
}
