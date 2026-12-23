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
import { classLabel, useClasses } from '../data/classStore'
import { useSchool } from '../data/schoolStore'
import {
  addStudents,
  childRelations,
  guardianErrors,
  guardianTypes,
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

type Values = NameParts & { id: string; classId: string; roll: string; password: string; confirm: string }
type FieldName = keyof Values
const fieldOrder: FieldName[] = ['firstName', 'middleName', 'lastName', 'id', 'classId', 'roll', 'password', 'confirm']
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
          id: editing.id,
          ...splitName(editing.name),
          classId: editing.classId,
          roll: editing.roll,
          password: '',
          confirm: '',
        }
      : { ...emptyName, id: '', classId: '', roll: '', password: '', confirm: '' },
  )
  const [errors, setErrors] = useState<Partial<Record<FieldName, string>>>({})
  const [guardian, setGuardian] = useState<GuardianInput>(() => toGuardianInput(editing?.guardian))
  const [guardianErrs, setGuardianErrs] = useState<Partial<Record<GuardianField, string>>>({})

  if (!school || (studentId && !editing)) return <SchoolNotFound />
  const listPath = workspacePath(school.code, 'students')
  const backPath = editing ? `${listPath}/${encodeURIComponent(editing.id)}` : listPath

  const change = (name: FieldName, value: string) => {
    setValues((v) => ({ ...v, [name]: value }))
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
    const id = values.id.trim().toUpperCase()
    const name = joinName(values)
    const next: Partial<Record<FieldName, string>> = nameErrors(values)
    if (!id) next.id = 'Enter the School ID.'
    else if (!/^[A-Z0-9-]+$/.test(id)) next.id = 'Use letters and numbers only, e.g. ADM001.'
    else if (!editing && students.some((s) => s.id === id)) next.id = 'This School ID is already used.'
    if (!values.classId) next.classId = 'Choose the class-section.'
    const roll = values.roll.trim()
    if (!roll) next.roll = 'Enter the roll number.'
    else if (!rollPattern.test(roll)) next.roll = 'Use letters, numbers, spaces, - or /, up to 10 characters.'
    else if (
      values.classId &&
      students.some(
        (s) => s.id !== editing?.id && s.classId === values.classId && s.roll.toLowerCase() === roll.toLowerCase(),
      )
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

    if (editing) {
      // TODO: send to the backend instead of the in-memory store.
      updateStudent(school!.code, editing.id, { name, classId: values.classId, roll, guardian: toGuardian(guardian) })
      notifySuccess('Student Updated', `Student ${name} was updated.`)
      return navigate(backPath)
    }

    // TODO: send to the backend (which sets the password) instead of the in-memory store.
    addStudents(school!.code, [
      { id, name, classId: values.classId, roll, status: 'active', guardian: toGuardian(guardian) },
    ])
    notifySuccess('Student Added', `Student ${name} was added.`)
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
              : 'Create a student login account with their parent / guardian information.'
          }
        />
      </div>

      <form noValidate onSubmit={handleSubmit} className="mt-8 w-full">
        <FormSectionTitle>Student Information</FormSectionTitle>
        <div className="mt-5 grid gap-x-5 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
          <NameFields idPrefix="student" values={values} errors={errors} onChange={change} />
          <TextField
            label="School ID (Admission Number) *"
            placeholder="ADM001"
            autoComplete="off"
            // The School ID identifies the student, so it can't change once saved.
            disabled={!!editing}
            {...field('id')}
          />
          <Select
            id={fieldId('classId')}
            label="Class-Section *"
            showLabel
            placeholder={classes.length ? 'Select class' : 'Add a class first'}
            options={classes.map((c) => ({ value: c.id, label: classLabel(c) }))}
            value={values.classId}
            error={errors.classId}
            onChange={(e) => change('classId', e.target.value)}
          />
          <TextField label="Roll Number *" placeholder="e.g. 12 or A-12" autoComplete="off" {...field('roll')} />
          {!editing && (
            <>
              <TextField
                label="Temporary Login Password *"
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
        </div>

        <div className={`mt-7 border-t border-line-strong/40 pt-5 ${actionRowClasses}`}>
          <Button variant="secondary" size="lg-caption" onClick={() => navigate(backPath)}>
            Cancel
          </Button>
          <Button type="submit" size="lg-caption">
            {editing ? 'Save Changes' : 'Save Student'}
          </Button>
        </div>
      </form>
    </SchoolShell>
  )
}
