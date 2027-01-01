import { useState, type ChangeEvent, type FormEvent } from 'react'
import { notifySuccess } from '../components/ui/notify'
import { useNavigate, useParams } from 'react-router'
import { PageHeader } from '../components/layout/AppShell'
import { SchoolShell, workspacePath } from '../components/layout/SchoolShell'
import { FormSectionTitle } from '../components/schools/SchoolFormParts'
import { BackLink } from '../components/ui/BackLink'
import { Button, actionRowClasses } from '../components/ui/Button'
import { Select } from '../components/ui/Select'
import { NameFields, emptyName, joinName, nameErrors, splitName, type NameParts } from '../components/ui/NameFields'
import { TextField } from '../components/ui/TextField'
import { useClasses } from '../data/classStore'
import { todayIso } from '../data/schoolDay'
import { useSchool } from '../data/schoolStore'
import {
  addStudents,
  childRelations,
  guardianErrors,
  guardianTypes,
  nextAdmissionNumber,
  shiftRolls,
  rollPattern,
  toGuardian,
  toGuardianInput,
  updateStudent,
  useStudents,
  type GuardianInput,
} from '../data/studentStore'
import { SchoolNotFound } from './SchoolWorkspacePage'

// Built from a screenshot (Figma's API limit was reached), so spacing is scaled
// from that image rather than read from the design file.

type Values = NameParts & { grade: string; section: string; roll: string; password: string; confirm: string }
type FieldName = keyof Values
const fieldOrder: FieldName[] = ['firstName', 'middleName', 'lastName', 'grade', 'section', 'roll']
const fieldId = (name: FieldName) => `student-${name}`

type GuardianField = keyof GuardianInput
const guardianOrder: GuardianField[] = [
  'childRelation',
  'type',
  'otherType',
  'firstName',
  'middleName',
  'lastName',
  'mobile',
  'emergencyMobile',
  'email',
]
const passwordOrder = ['password', 'confirm'] as const
const guardianId = (name: GuardianField) => `guardian-${name}`

/** /schools/:code/workspace/students/new */
export function AddStudentPage() {
  const navigate = useNavigate()
  const { code, studentId } = useParams()
  const school = useSchool(code)
  const students = useStudents(school?.code)
  const classes = useClasses(school?.code)
  // With a studentId in the address this is Edit Student; passwords are reset separately there.
  const editing = studentId ? students.find((s) => s.id === studentId) : undefined
  const [values, setValues] = useState<Values>(() =>
    editing
      ? {
          ...splitName(editing.name),
          grade: classes.find((c) => c.id === editing.classId)?.grade ?? '',
          section: classes.find((c) => c.id === editing.classId)?.section ?? '',
          roll: editing.roll,
          password: '',
          confirm: '',
        }
      : { ...emptyName, grade: '', section: '', roll: '', password: '', confirm: '' },
  )
  const [errors, setErrors] = useState<Partial<Record<FieldName, string>>>({})
  const [guardian, setGuardian] = useState<GuardianInput>(() => toGuardianInput(editing?.guardian))
  const [guardianErrs, setGuardianErrs] = useState<Partial<Record<GuardianField, string>>>({})

  if (!school || (studentId && !editing)) return <SchoolNotFound />
  const listPath = workspacePath(school.code, 'students')
  const backPath = editing ? `${listPath}/${encodeURIComponent(editing.id)}` : listPath

  const grades = [...new Set(classes.map((c) => c.grade))].sort((a, b) =>
    a.localeCompare(b, undefined, { numeric: true }),
  )
  const sections = classes
    .filter((c) => c.grade === values.grade)
    .map((c) => c.section)
    .sort()
  const chosenClass = classes.find((c) => c.grade === values.grade && c.section === values.section)

  const change = (name: FieldName, value: string) => {
    // A new class clears a section that the class doesn't have.
    setValues((v) => ({
      ...v,
      [name]: value,
      ...(name === 'grade' && !classes.some((c) => c.grade === value && c.section === v.section)
        ? { section: '' }
        : {}),
    }))
    if (errors[name]) setErrors((x) => ({ ...x, [name]: undefined }))
  }
  const changeGuardian = (name: GuardianField, value: string) => {
    setGuardian((g) => ({ ...g, [name]: value }))
    if (guardianErrs[name]) setGuardianErrs((x) => ({ ...x, [name]: undefined }))
  }
  const guardianField = (name: GuardianField) => ({
    id: guardianId(name),
    name: `guardian-${name}`,
    value: guardian[name],
    error: guardianErrs[name],
    onChange: (e: ChangeEvent<HTMLInputElement>) => changeGuardian(name, e.target.value),
  })
  const field = (name: FieldName) => ({
    id: fieldId(name),
    name,
    value: values[name],
    error: errors[name],
    onChange: (e: ChangeEvent<HTMLInputElement>) => change(name, e.target.value),
  })

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const name = joinName(values)
    const next: Partial<Record<FieldName, string>> = nameErrors(values)
    if (!values.grade) next.grade = 'Choose the class.'
    else if (!chosenClass) next.section = 'Choose the section.'
    const classId = chosenClass?.id ?? ''
    const roll = values.roll.trim()
    const numericRoll = /^\d+$/.test(roll)
    if (!roll) next.roll = 'Enter the roll number.'
    else if (!rollPattern.test(roll)) next.roll = 'Use letters, numbers, spaces, - or /, up to 10 characters.'
    else if (
      // Taken numeric rolls shift the later students along; other rolls must be unique.
      !numericRoll &&
      classId &&
      students.some((s) => s.id !== editing?.id && s.classId === classId && s.roll.toLowerCase() === roll.toLowerCase())
    )
      next.roll = `Roll ${roll} is already taken in this class.`
    if (!editing) {
      if (values.password.length < 6) next.password = 'Use at least 6 characters.'
      if (!next.password && values.confirm !== values.password) next.confirm = 'The passwords don’t match.'
    }
    setErrors(next)
    const nextGuardian = guardianErrors(guardian)
    setGuardianErrs(nextGuardian)

    const firstInvalid = fieldOrder.find((f) => next[f])
    if (firstInvalid) return document.getElementById(fieldId(firstInvalid))?.focus()
    const firstGuardian = guardianOrder.find((f) => nextGuardian[f])
    if (firstGuardian) return document.getElementById(guardianId(firstGuardian))?.focus()
    const firstPassword = passwordOrder.find((f) => next[f])
    if (firstPassword) return document.getElementById(fieldId(firstPassword))?.focus()

    const rollTaken = students.some((s) => s.id !== editing?.id && s.classId === classId && s.roll === roll)
    if (numericRoll && rollTaken) shiftRolls(school!.code, classId, roll, editing?.id)

    if (editing) {
      // TODO: send to the backend instead of the in-memory store.
      updateStudent(school!.code, editing.id, { name, classId, roll, guardian: toGuardian(guardian) })
      notifySuccess('Student Updated', `Student ${name} was updated.`)
      return navigate(backPath)
    }

    // TODO: send to the backend (which sets the password) instead of the in-memory store.
    const id = nextAdmissionNumber(school!.code, chosenClass!.grade, chosenClass!.section, students)
    addStudents(school!.code, [
      { id, name, classId, roll, status: 'active', guardian: toGuardian(guardian), admittedOn: todayIso() },
    ])
    notifySuccess('Student Added', `Student ${name} was added with admission number ${id}.`)
    navigate(listPath)
  }

  return (
    <SchoolShell school={school}>
      <BackLink to={backPath} label={editing ? 'Back to Student' : 'Back to Students'} />
      <div className="mt-5.5">
        <PageHeader
          title={editing ? 'Edit Student' : 'Add Student'}
          description={
            editing
              ? 'Update the student’s details and parent / guardian information.'
              : 'Enter student name details, class assignment, and parent/guardian contact information.'
          }
        />
      </div>

      <form noValidate onSubmit={handleSubmit} className="mt-8 w-full">
        <FormSectionTitle>Student Information</FormSectionTitle>
        <div className="mt-5 grid gap-x-5 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
          <NameFields idPrefix="student" values={values} errors={errors} onChange={change} />
        </div>
        <div className="mt-4 grid gap-x-5 gap-y-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="flex flex-col gap-1.5">
            <span className="text-caption font-medium text-copy">Admission Number (Permanent)</span>
            <div className="flex min-h-control-lg flex-col justify-center rounded-card border border-primary/40 bg-primary-50 px-3 py-1.5">
              <span className="text-body font-semibold text-primary">
                {editing ? editing.id : `${school.code}/${values.grade || '?'}${values.section || ''}/XXX`}
              </span>
              <span className="text-micro text-primary">
                {editing ? 'Permanent; it does not change.' : 'Auto-generated upon successful submission'}
              </span>
            </div>
          </div>
          <Select
            id={fieldId('grade')}
            label="Class *"
            showLabel
            placeholder={classes.length ? 'e.g. 7' : 'Add a class first'}
            options={grades.map((g) => ({ value: g, label: g }))}
            value={values.grade}
            error={errors.grade}
            onChange={(e) => change('grade', e.target.value)}
          />
          <Select
            id={fieldId('section')}
            label="Section *"
            showLabel
            placeholder={values.grade ? 'e.g. A' : 'Choose a class first'}
            options={sections.map((sec) => ({ value: sec, label: sec }))}
            value={values.section}
            error={errors.section}
            disabled={!values.grade}
            onChange={(e) => change('section', e.target.value)}
          />
          <div className="flex flex-col gap-1">
            <TextField label="Roll Number *" placeholder="001" autoComplete="off" {...field('roll')} />
            <p className="text-micro text-muted">
              Inserting at an existing roll number shifts later students automatically.
            </p>
          </div>
        </div>

        <FormSectionTitle className="mt-8">Parent / Guardian Information</FormSectionTitle>
        <div className="mt-5 grid gap-x-5 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
          <Select
            id={guardianId('childRelation')}
            label="Son / Daughter of *"
            showLabel
            placeholder="Select"
            options={childRelations.map((r) => ({ value: r, label: r }))}
            value={guardian.childRelation}
            error={guardianErrs.childRelation}
            onChange={(e) => changeGuardian('childRelation', e.target.value)}
          />
          <Select
            id={guardianId('type')}
            label="Guardian Type *"
            showLabel
            placeholder="Select"
            options={guardianTypes.map((t) => ({ value: t, label: t === 'Other' ? 'Other (Please Specify)' : t }))}
            value={guardian.type}
            error={guardianErrs.type}
            onChange={(e) => changeGuardian('type', e.target.value)}
          />
          {guardian.type === 'Other' ? (
            <TextField
              label="Please Specify Relation *"
              placeholder="e.g. Chacha, dada"
              autoComplete="off"
              {...guardianField('otherType')}
            />
          ) : (
            <div className="hidden lg:block" />
          )}
          <NameFields idPrefix="guardian" values={guardian} errors={guardianErrs} onChange={changeGuardian} />
          <TextField
            label="Mobile Number *"
            placeholder="10-digit mobile number"
            type="tel"
            inputMode="numeric"
            autoComplete="off"
            {...guardianField('mobile')}
          />
          <TextField
            label="Emergency Mobile Number *"
            placeholder="A different 10-digit number"
            type="tel"
            inputMode="numeric"
            autoComplete="off"
            {...guardianField('emergencyMobile')}
          />
          <TextField
            label="Email Address"
            placeholder="Optional"
            type="email"
            autoComplete="off"
            {...guardianField('email')}
          />
          {!editing && (
            <>
              <TextField
                label="Password *"
                placeholder="Minimum 6 characters"
                type="password"
                autoComplete="new-password"
                {...field('password')}
              />
              <TextField
                label="Confirm Password *"
                placeholder="Re-enter password"
                type="password"
                autoComplete="new-password"
                {...field('confirm')}
              />
            </>
          )}
        </div>

        <div className={`mt-7 border-t border-line-strong/40 pt-5 ${actionRowClasses}`}>
          <Button variant="secondary" size="lg-caption" onClick={() => navigate(backPath)}>
            Cancel
          </Button>
          <Button type="submit" variant="gradient" size="lg" className="rounded-card px-5">
            {editing ? 'Save Changes' : 'Save Student'}
          </Button>
        </div>
      </form>
    </SchoolShell>
  )
}
