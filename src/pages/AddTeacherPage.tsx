import { useState, type ChangeEvent, type FormEvent } from 'react'
import { notifySuccess } from '../components/ui/notify'
import { useNavigate, useParams } from 'react-router'
import { PageHeader } from '../components/layout/AppShell'
import { SchoolShell, workspacePath } from '../components/layout/SchoolShell'
import { emailPattern } from '../components/schools/SchoolFormParts'
import { BackLink } from '../components/ui/BackLink'
import { Button, actionRowClasses } from '../components/ui/Button'
import { NameFields, joinName, nameErrors, splitName, type NameParts } from '../components/ui/NameFields'
import { TextField } from '../components/ui/TextField'
import { useSchool } from '../data/schoolStore'
import { addTeachers, newTeacherId, updateTeacher, useTeachers, type Teacher } from '../data/teacherStore'
import { SchoolNotFound } from './SchoolWorkspacePage'

// Built from a screenshot (Figma's API limit was reached), so spacing is scaled
// from that image rather than read from the design file.

type Values = NameParts & {
  email: string
  phone: string
  designation: string
  subjects: string
  password: string
  confirm: string
}
type FieldName = keyof Values
const fieldOrder: FieldName[] = [
  'firstName',
  'middleName',
  'lastName',
  'email',
  'phone',
  'designation',
  'subjects',
  'password',
  'confirm',
]
const fieldId = (name: FieldName) => `teacher-${name}`
const emptyValues = Object.fromEntries(fieldOrder.map((f) => [f, ''])) as Values

/** Split a saved name back into first / middle / last for editing. */
function valuesFrom(t: Teacher): Values {
  return {
    ...emptyValues,
    ...splitName(t.name),
    email: t.email,
    phone: t.phone,
    designation: t.designation ?? '',
    subjects: (t.subjects ?? []).join(', '),
  }
}

/** /schools/:code/workspace/teachers/new */
export function AddTeacherPage() {
  const navigate = useNavigate()
  const { code, teacherId } = useParams()
  const school = useSchool(code)
  const teachers = useTeachers(school?.code)
  // With a teacherId in the address this is Edit Teacher; passwords are reset separately there.
  const editing = teacherId ? teachers.find((t) => t.id === teacherId) : undefined
  const [values, setValues] = useState<Values>(() => (editing ? valuesFrom(editing) : emptyValues))
  const [errors, setErrors] = useState<Partial<Record<FieldName, string>>>({})

  if (!school || (teacherId && !editing)) return <SchoolNotFound />
  const listPath = workspacePath(school.code, 'teachers')
  const backPath = editing ? `${listPath}/${editing.id}` : listPath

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
    const name = joinName(values)
    const email = values.email.trim()
    const phone = values.phone.replace(/[\s-]/g, '')
    const next: Partial<Record<FieldName, string>> = nameErrors(values)
    if (!email) next.email = 'Enter the login email.'
    else if (!emailPattern.test(email)) next.email = 'Enter a valid email address.'
    else if (teachers.some((t) => t.id !== editing?.id && t.email.toLowerCase() === email.toLowerCase()))
      next.email = 'This email is already used by another teacher.'
    // Phone is optional, but must be 10 digits if given.
    if (phone && !/^\d{10}$/.test(phone)) next.phone = 'Use a 10-digit phone number.'
    if (!editing) {
      if (values.password.length < 6) next.password = 'Use at least 6 characters.'
      if (!next.password && values.confirm !== values.password) next.confirm = 'The passwords don’t match.'
    }
    setErrors(next)

    const firstInvalid = fieldOrder.find((f) => next[f])
    if (firstInvalid) return document.getElementById(fieldId(firstInvalid))?.focus()

    const subjects = values.subjects
      .split(',')
      .map((x) => x.trim())
      .filter(Boolean)
    if (editing) {
      // TODO: send to the backend instead of the in-memory store.
      updateTeacher(school!.code, editing.id, { name, email, phone, designation: values.designation.trim(), subjects })
      notifySuccess('Teacher Updated', `Teacher ${name} was updated.`)
      return navigate(backPath)
    }

    // TODO: send to the backend (which sets the password) instead of the in-memory store.
    addTeachers(school!.code, [
      {
        id: newTeacherId(name, teachers),
        name,
        email,
        phone,
        classIds: [],
        status: 'active',
        designation: values.designation.trim(),
        subjects,
      },
    ])
    notifySuccess('Teacher Added', `Teacher ${name} was added.`)
    navigate(listPath)
  }

  return (
    <SchoolShell school={school}>
      <BackLink to={backPath} label={editing ? 'Back to Teacher' : 'Back to Teachers List'} />
      <div className="mt-5.5">
        <PageHeader
          title={editing ? 'Edit Teacher' : 'Add Teacher'}
          description={
            editing
              ? 'Update the teacher’s details, designation and subjects.'
              : 'Create a teacher login account with their designation and subjects.'
          }
        />
      </div>

      <form noValidate onSubmit={handleSubmit} className="mt-8 w-full">
        <div className="grid gap-x-5 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
          <NameFields idPrefix="teacher" values={values} errors={errors} onChange={change} />
          <TextField
            label="Email (Login ID) *"
            placeholder="teacher@school.com"
            type="email"
            autoComplete="off"
            {...field('email')}
          />
          <TextField
            label="Phone Number"
            placeholder="Optional"
            type="tel"
            inputMode="numeric"
            autoComplete="off"
            {...field('phone')}
          />
          <TextField
            label="Designation"
            placeholder="e.g. Senior Teacher, HOD, TGT…"
            autoComplete="off"
            {...field('designation')}
          />
          <TextField
            label="Subjects"
            placeholder="Mathematics, Science etc…"
            autoComplete="off"
            {...field('subjects')}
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
            {editing ? 'Save Changes' : 'Save Teacher'}
          </Button>
        </div>
      </form>
    </SchoolShell>
  )
}
