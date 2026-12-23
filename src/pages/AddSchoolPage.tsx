import { useState, type ChangeEvent, type FormEvent } from 'react'
import { notifySuccess } from '../components/ui/notify'
import { useNavigate } from 'react-router'
import { AppShell, PageHeader } from '../components/layout/AppShell'
import {
  FormSectionTitle,
  LogoPicker,
  SchoolInfoFields,
  emailPattern,
  emptySchoolInfo,
  trimValues,
  useLogoUpload,
  validateSchoolInfo,
  type SchoolInfoValues,
} from '../components/schools/SchoolFormParts'
import { BackLink } from '../components/ui/BackLink'
import { NameFields, emptyName, joinName, nameErrors, type NameParts } from '../components/ui/NameFields'
import { Button, actionRowClasses } from '../components/ui/Button'
import { TextField } from '../components/ui/TextField'
import { addSchool, isPrincipalEmailTaken } from '../data/schoolStore'

// Built from a screenshot while Figma's API limit was reached; spacing is
// scaled from that image rather than read from the design file.

type FormValues = SchoolInfoValues &
  NameParts & {
    principalEmail: string
    password: string
    confirm: string
  }
type FieldName = keyof FormValues
type FormErrors = Partial<Record<FieldName, string>>

const emptyForm: FormValues = { ...emptySchoolInfo, ...emptyName, principalEmail: '', password: '', confirm: '' }
const fieldOrder = Object.keys(emptyForm) as FieldName[]

function validate(values: FormValues): FormErrors {
  const v = trimValues(values)
  const errors: FormErrors = validateSchoolInfo(values, undefined, false)

  Object.assign(errors, nameErrors(values))
  if (!v.principalEmail) errors.principalEmail = "Enter the principal's login email."
  else if (!emailPattern.test(v.principalEmail)) errors.principalEmail = 'Enter a valid email address.'
  else if (isPrincipalEmailTaken(v.principalEmail))
    errors.principalEmail = 'This email is already used by another principal.'
  if (values.password.length < 6) errors.password = 'Use at least 6 characters.'
  else if (values.confirm !== values.password) errors.confirm = 'The passwords don’t match.'

  return errors
}

export function AddSchoolPage() {
  const navigate = useNavigate()
  const [values, setValues] = useState<FormValues>(emptyForm)
  const [errors, setErrors] = useState<FormErrors>({})
  const upload = useLogoUpload()

  function change(name: FieldName, value: string) {
    setValues((prev) => ({ ...prev, [name]: value }))
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: undefined }))
  }

  function field(name: FieldName) {
    return {
      id: `school-${name}`,
      name,
      value: values[name],
      error: errors[name],
      onChange: (e: ChangeEvent<HTMLInputElement>) => change(name, e.target.value),
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const nextErrors = validate(values)
    setErrors(nextErrors)

    const firstInvalid = fieldOrder.find((name) => nextErrors[name])
    if (firstInvalid) {
      document.getElementById(`school-${firstInvalid}`)?.focus()
      return
    }

    const v = trimValues(values)
    const code = v.code.toUpperCase()
    upload.keep()
    // TODO: send to the backend instead of the in-memory store.
    addSchool({
      code,
      name: v.name,
      logo: upload.logo,
      address: v.address,
      // The form has no contact fields, so the principal is the contact for now.
      contactPerson: joinName(v),
      phone: '',
      email: v.email,
      weeklyOffDays: 'Sunday',
      academicYear: v.academicYear,
      status: 'active',
      principals: [
        {
          name: joinName(v),
          email: v.principalEmail,
          status: 'active',
          created: new Date().toISOString().slice(0, 10),
        },
      ],
      summary: { classesAndSections: 0, teachers: 0, students: 0, absenceReminderDays: 0 },
    })
    notifySuccess('School Added', `School ${v.name} was added.`)
    navigate(`/schools/${code}`)
  }

  return (
    <AppShell title="School Management">
      <BackLink to="/schools" label="Back to All Schools" className="mt-4" />
      <div className="mt-5.5">
        <PageHeader
          title="Add School"
          description="Enter school details and create the initial Principal login account."
        />
      </div>

      <form noValidate onSubmit={handleSubmit} className="mt-6 w-full sm:mt-7">
        <FormSectionTitle>School Information</FormSectionTitle>
        <div className="mt-5.5">
          <LogoPicker upload={upload} white />
        </div>
        <div className="mt-7">
          <SchoolInfoFields field={field} withContact={false} />
        </div>

        <FormSectionTitle className="mt-8">Principal Account</FormSectionTitle>
        <div className="mt-6 grid gap-x-6 gap-y-5.5 sm:grid-cols-2 lg:grid-cols-3">
          <NameFields idPrefix="school" values={values} errors={errors} onChange={change} />
          <TextField
            label="Principal Email (Login ID)"
            placeholder="principal@abcpublic.edu"
            type="email"
            autoComplete="off"
            {...field('principalEmail')}
          />
          <TextField
            label="Initial Password"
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

        <div className={`mt-7 border-t border-line-strong/40 pt-5 ${actionRowClasses}`}>
          <Button variant="secondary" size="lg-caption" onClick={() => navigate('/schools')}>
            Cancel
          </Button>
          <Button type="submit" size="lg-caption">
            Save School &amp; Create Principal
          </Button>
        </div>
      </form>
    </AppShell>
  )
}
