import { useState, type ChangeEvent, type FormEvent } from 'react'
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
import { Button, actionRowClasses } from '../components/ui/Button'
import { TextField } from '../components/ui/TextField'
import { addSchool, isPrincipalEmailTaken } from '../data/schoolStore'

// Built from a screenshot while Figma's API limit was reached; spacing is
// scaled from that image rather than read from the design file.

type FormValues = SchoolInfoValues & {
  principalName: string
  principalEmail: string
  password: string
}
type FieldName = keyof FormValues
type FormErrors = Partial<Record<FieldName, string>>

const emptyForm: FormValues = { ...emptySchoolInfo, principalName: '', principalEmail: '', password: '' }
const fieldOrder = Object.keys(emptyForm) as FieldName[]

function validate(values: FormValues): FormErrors {
  const v = trimValues(values)
  const errors: FormErrors = validateSchoolInfo(values)

  if (!v.principalName) errors.principalName = "Enter the principal's name."
  if (!v.principalEmail) errors.principalEmail = "Enter the principal's login email."
  else if (!emailPattern.test(v.principalEmail)) errors.principalEmail = 'Enter a valid email address.'
  else if (isPrincipalEmailTaken(v.principalEmail)) errors.principalEmail = 'This email is already used by another principal.'
  if (values.password.length < 6) errors.password = 'Use at least 6 characters.'

  return errors
}

export function AddSchoolPage() {
  const navigate = useNavigate()
  const [values, setValues] = useState<FormValues>(emptyForm)
  const [errors, setErrors] = useState<FormErrors>({})
  const upload = useLogoUpload()

  function field(name: FieldName) {
    return {
      id: `school-${name}`,
      name,
      value: values[name],
      error: errors[name],
      onChange: (e: ChangeEvent<HTMLInputElement>) => {
        setValues((prev) => ({ ...prev, [name]: e.target.value }))
        if (errors[name]) setErrors((prev) => ({ ...prev, [name]: undefined }))
      },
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
      contactPerson: v.contactPerson,
      phone: v.phone,
      email: v.email,
      weeklyOffDays: 'Sunday',
      academicYear: v.academicYear,
      status: 'active',
      principals: [
        { name: v.principalName, email: v.principalEmail, status: 'active', created: new Date().toISOString().slice(0, 10) },
      ],
      summary: { classesAndSections: 0, teachers: 0, students: 0, absenceReminderDays: 3 },
    })
    navigate(`/schools/${code}`)
  }

  return (
    <AppShell title="School Management">
      <BackLink to="/schools" label="Back to All Schools" className="mt-4" />
      <div className="mt-5.5">
        <PageHeader title="Add School" description="Enter school details and create the initial Principal login account." />
      </div>

      <form
        noValidate
        onSubmit={handleSubmit}
        className="mt-6 w-full max-w-185 rounded-card border border-line bg-surface px-4 pt-5 pb-5 sm:mt-7 sm:px-5.5"
      >
        <FormSectionTitle>School Information</FormSectionTitle>
        <div className="mt-5.5">
          <LogoPicker upload={upload} />
        </div>
        <div className="mt-7">
          <SchoolInfoFields field={field} />
        </div>

        <FormSectionTitle className="mt-8">Principal Account</FormSectionTitle>
        <div className="mt-6 grid gap-x-6 gap-y-5.5 sm:grid-cols-2">
          <TextField label="Principal Name" placeholder="Full name" className="sm:col-span-2" {...field('principalName')} />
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
        </div>

        <div className={`mt-5.5 ${actionRowClasses}`}>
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
