import { useState, type ChangeEvent, type FormEvent } from 'react'
import { useNavigate, useParams } from 'react-router'
import { PageHeader } from '../components/layout/AppShell'
import { SchoolShell, workspacePath } from '../components/layout/SchoolShell'
import { emailPattern } from '../components/schools/SchoolFormParts'
import { BackLink } from '../components/ui/BackLink'
import { Button, actionRowClasses } from '../components/ui/Button'
import { TextField } from '../components/ui/TextField'
import { useSchool } from '../data/schoolStore'
import { addTeachers, newTeacherId, useTeachers } from '../data/teacherStore'
import { SchoolNotFound } from './SchoolWorkspacePage'

// Built from a screenshot (Figma's API limit was reached), so spacing is scaled
// from that image rather than read from the design file.

type Values = { name: string; email: string; phone: string; password: string; confirm: string }
type FieldName = keyof Values
const fieldOrder: FieldName[] = ['name', 'email', 'phone', 'password', 'confirm']
const fieldId = (name: FieldName) => `teacher-${name}`

/** /schools/:code/workspace/teachers/new */
export function AddTeacherPage() {
  const navigate = useNavigate()
  const school = useSchool(useParams().code)
  const teachers = useTeachers(school?.code)
  const [values, setValues] = useState<Values>({ name: '', email: '', phone: '', password: '', confirm: '' })
  const [errors, setErrors] = useState<Partial<Record<FieldName, string>>>({})

  if (!school) return <SchoolNotFound />
  const listPath = workspacePath(school.code, 'teachers')

  const field = (name: FieldName) => ({
    id: fieldId(name),
    name,
    value: values[name],
    error: errors[name],
    onChange: (e: ChangeEvent<HTMLInputElement>) => {
      setValues((v) => ({ ...v, [name]: e.target.value }))
      if (errors[name]) setErrors((x) => ({ ...x, [name]: undefined }))
    },
  })

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const name = values.name.trim()
    const email = values.email.trim()
    const phone = values.phone.replace(/[\s-]/g, '')
    const next: Partial<Record<FieldName, string>> = {}
    if (!name) next.name = "Enter the teacher's name."
    if (!email) next.email = 'Enter the login email.'
    else if (!emailPattern.test(email)) next.email = 'Enter a valid email address.'
    else if (teachers.some((t) => t.email.toLowerCase() === email.toLowerCase()))
      next.email = 'This email is already used by another teacher.'
    if (!phone) next.phone = 'Enter the phone number.'
    else if (!/^\d{10}$/.test(phone)) next.phone = 'Use a 10-digit phone number.'
    if (values.password.length < 6) next.password = 'Use at least 6 characters.'
    if (!next.password && values.confirm !== values.password) next.confirm = 'The passwords don’t match.'
    setErrors(next)

    const firstInvalid = fieldOrder.find((f) => next[f])
    if (firstInvalid) return document.getElementById(fieldId(firstInvalid))?.focus()

    // TODO: send to the backend (which sets the password) instead of the in-memory store.
    addTeachers(school!.code, [{ id: newTeacherId(name, teachers), name, email, phone, classIds: [], status: 'active' }])
    navigate(listPath)
  }

  return (
    <SchoolShell school={school}>
      <BackLink to={listPath} label="Back to Teachers" />
      <div className="mt-5.5">
        <PageHeader title="Add Teacher" />
      </div>

      <form
        noValidate
        onSubmit={handleSubmit}
        className="mt-6 w-full max-w-140 rounded-card border border-line bg-surface px-4 pt-5 pb-6 sm:px-4 sm:pt-5"
      >
        <div className="flex flex-col gap-4">
          <TextField label="Teacher Name" placeholder="Full name" autoComplete="off" {...field('name')} />
          <TextField
            label="Email (Login ID)"
            placeholder="teacher@abcpublic.edu"
            type="email"
            autoComplete="off"
            {...field('email')}
          />
          <TextField
            label="Phone Number"
            placeholder="10-digit mobile number"
            type="tel"
            inputMode="numeric"
            autoComplete="off"
            {...field('phone')}
          />
          <TextField
            label="Password"
            placeholder="Minimum 6 characters"
            type="password"
            autoComplete="new-password"
            {...field('password')}
          />
          <TextField
            label="Confirm Password"
            placeholder="Re-enter password"
            type="password"
            autoComplete="new-password"
            {...field('confirm')}
          />
        </div>

        <div className={`mt-6 ${actionRowClasses}`}>
          <Button variant="secondary" size="lg-caption" onClick={() => navigate(listPath)}>
            Cancel
          </Button>
          <Button type="submit" size="lg-caption">
            Save Teacher
          </Button>
        </div>
      </form>
    </SchoolShell>
  )
}
