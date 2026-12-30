import { useState, type ChangeEvent, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import { AppShell, PageHeader } from '../components/layout/AppShell'
import {
  FormSectionTitle,
  LogoPicker,
  emailPattern,
  trimValues,
  useLogoUpload,
} from '../components/schools/SchoolFormParts'
import { BackLink } from '../components/ui/BackLink'
import { Button, actionRowClasses } from '../components/ui/Button'
import { NameFields, joinName, nameErrors, type NamePart } from '../components/ui/NameFields'
import { notifySuccess } from '../components/ui/notify'
import { Select } from '../components/ui/Select'
import { TextField } from '../components/ui/TextField'
import { addSchool, isPrincipalEmailTaken, isSchoolCodeTaken } from '../data/schoolStore'

const emptyForm = {
  name: '',
  code: '',
  academicYear: currentAcademicYear(),
  address: '',
  board: '',
  affiliationNumber: '',
  establishedYear: '',
  phone: '',
  email: '',
  website: '',
  firstName: '',
  middleName: '',
  lastName: '',
  principalEmail: '',
  password: '',
  confirm: '',
  directorFirstName: '',
  directorMiddleName: '',
  directorLastName: '',
  directorDesignation: '',
  directorEmail: '',
  directorPhone: '',
}
type FormValues = typeof emptyForm
type FieldName = keyof FormValues
type FormErrors = Partial<Record<FieldName, string>>

const fieldOrder = Object.keys(emptyForm) as FieldName[]
const phonePattern = /^\+?[\d\s-]{10,16}$/

/** Academic years run April–March, e.g. "2026-2027" from April 2026. */
function currentAcademicYear() {
  const now = new Date()
  const start = now.getMonth() >= 3 ? now.getFullYear() : now.getFullYear() - 1
  return `${start}-${start + 1}`
}

const academicYearOptions = (() => {
  const start = Number(currentAcademicYear().slice(0, 4))
  return [-1, 0, 1, 2].map((offset) => {
    const y = start + offset
    return { value: `${y}-${y + 1}`, label: `${y}-${String(y + 1).slice(2)}` }
  })
})()

const establishedYearOptions = Array.from({ length: new Date().getFullYear() - 1800 + 1 }, (_, i) => {
  const y = String(new Date().getFullYear() - i)
  return { value: y, label: y }
})

/** "St. Xavier's Collegiate School" → "SXCS01", bumping the number until it's free. */
function generateCode(name: string) {
  const letters =
    name
      .split(/\s+/)
      .map((w) => w.replace(/[^A-Za-z]/g, '')[0] ?? '')
      .join('')
      .toUpperCase()
      .slice(0, 4) || 'SCH'
  for (let n = 1; ; n++) {
    const code = `${letters}${String(n).padStart(2, '0')}`
    if (!isSchoolCodeTaken(code)) return code
  }
}

const directorPart: Record<NamePart, FieldName> = {
  firstName: 'directorFirstName',
  middleName: 'directorMiddleName',
  lastName: 'directorLastName',
}

function validate(values: FormValues): FormErrors {
  const v = trimValues(values)
  const errors: FormErrors = {}

  if (!v.name) errors.name = 'Enter the school name.'
  if (v.code) {
    if (!/^[A-Za-z0-9-]{2,12}$/.test(v.code)) errors.code = 'Use 2–12 letters, numbers or hyphens.'
    else if (isSchoolCodeTaken(v.code)) errors.code = 'This school code is already in use.'
  }
  if (!v.address) errors.address = 'Enter the school address.'
  if (!v.board) errors.board = 'Enter the board or affiliation.'
  if (!v.phone) errors.phone = 'Enter the school phone number.'
  else if (!phonePattern.test(v.phone)) errors.phone = 'Enter a valid phone number.'
  if (v.email && !emailPattern.test(v.email)) errors.email = 'Enter a valid email address.'
  if (v.website && !/^(https?:\/\/)?[^\s.]+\.[^\s]+$/.test(v.website)) errors.website = 'Enter a valid website.'

  Object.assign(errors, nameErrors(v))
  if (!v.principalEmail) errors.principalEmail = "Enter the principal's login email."
  else if (!emailPattern.test(v.principalEmail)) errors.principalEmail = 'Enter a valid email address.'
  else if (isPrincipalEmailTaken(v.principalEmail))
    errors.principalEmail = 'This email is already used by another principal.'
  if (values.password.length < 6) errors.password = 'Use at least 6 characters.'
  else if (values.confirm !== values.password) errors.confirm = 'The passwords don’t match.'

  // The director section is optional, but once started it needs a name.
  const directorStarted = fieldOrder.some((f) => f.startsWith('director') && v[f])
  if (directorStarted) {
    if (!v.directorFirstName) errors.directorFirstName = 'Enter the first name.'
    if (!v.directorLastName) errors.directorLastName = 'Enter the last name.'
  }
  if (v.directorEmail && !emailPattern.test(v.directorEmail)) errors.directorEmail = 'Enter a valid email address.'
  if (v.directorPhone && !phonePattern.test(v.directorPhone)) errors.directorPhone = 'Enter a valid phone number.'

  return errors
}

const gridClasses = 'grid gap-x-6 gap-y-5.5 sm:grid-cols-2 lg:grid-cols-3'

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
      onChange: (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => change(name, e.target.value),
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const nextErrors = validate(values)
    setErrors(nextErrors)

    const firstInvalid = fieldOrder.find((name) => nextErrors[name])
    if (firstInvalid) {
      // The director's name boxes use NameFields ids, e.g. "school-director-firstName".
      const namePart = (Object.keys(directorPart) as NamePart[]).find((p) => directorPart[p] === firstInvalid)
      document.getElementById(namePart ? `school-director-${namePart}` : `school-${firstInvalid}`)?.focus()
      return
    }

    const v = trimValues(values)
    const code = v.code ? v.code.toUpperCase() : generateCode(v.name)
    const principalName = joinName(v)
    const directorName = joinName({
      firstName: v.directorFirstName,
      middleName: v.directorMiddleName,
      lastName: v.directorLastName,
    })
    upload.keep()
    // TODO: send to the backend instead of the in-memory store.
    addSchool({
      code,
      name: v.name,
      logo: upload.logo,
      address: v.address,
      contactPerson: principalName,
      phone: v.phone,
      email: v.email,
      weeklyOffDays: 'Sunday',
      academicYear: v.academicYear,
      status: 'active',
      board: v.board,
      affiliationNumber: v.affiliationNumber || undefined,
      establishedYear: v.establishedYear || undefined,
      website: v.website || undefined,
      director: directorName
        ? { name: directorName, designation: v.directorDesignation, email: v.directorEmail, phone: v.directorPhone }
        : undefined,
      principals: [
        {
          name: principalName,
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
        <div className={`mt-7 ${gridClasses}`}>
          <TextField label="School Name" placeholder="e.g. ABC Public School" {...field('name')} />
          <TextField
            label="Unique School Code"
            placeholder="Optional – created from the name"
            autoCapitalize="characters"
            {...field('code')}
          />
          <Select label="Academic Year" showLabel options={academicYearOptions} {...field('academicYear')} />
          <TextField
            label="Address"
            placeholder="e.g. 12 MG Road, Kolkata 700016"
            className="sm:col-span-2 lg:col-span-3"
            {...field('address')}
          />
          <TextField label="Board / Affiliation" placeholder="e.g. CBSE, ICSE, WBBSE" {...field('board')} />
          <TextField label="Affiliation Number" placeholder="Optional" {...field('affiliationNumber')} />
          <Select
            label="Established Year"
            showLabel
            placeholder="Select year"
            options={establishedYearOptions}
            {...field('establishedYear')}
          />
          <TextField label="Phone" placeholder="+91 98300 11201" type="tel" autoComplete="off" {...field('phone')} />
          <TextField
            label="Official Email"
            placeholder="Optional"
            type="email"
            autoComplete="off"
            {...field('email')}
          />
          <TextField label="Website" placeholder="Optional, e.g. www.school.edu" type="url" {...field('website')} />
        </div>

        <FormSectionTitle className="mt-9">Principal Account (Primary Contact)</FormSectionTitle>
        <div className={`mt-6 ${gridClasses}`}>
          <NameFields idPrefix="school" values={values} errors={errors} onChange={change} />
          <TextField
            label="Principal Email (Login ID)"
            placeholder="principal@school.edu"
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

        <FormSectionTitle className="mt-9">Director's Information</FormSectionTitle>
        <p className="mt-2 text-caption text-copy">Optional. Add it now or later from Edit School.</p>
        <div className={`mt-5 ${gridClasses}`}>
          <NameFields
            idPrefix="school-director"
            values={{
              firstName: values.directorFirstName,
              middleName: values.directorMiddleName,
              lastName: values.directorLastName,
            }}
            errors={{
              firstName: errors.directorFirstName,
              lastName: errors.directorLastName,
            }}
            onChange={(part, value) => change(directorPart[part], value)}
          />
          <TextField label="Designation" placeholder="e.g. Managing Director" {...field('directorDesignation')} />
          <TextField
            label="Director Email"
            placeholder="director@school.edu"
            type="email"
            autoComplete="off"
            {...field('directorEmail')}
          />
          <TextField
            label="Director Phone"
            placeholder="+91 98300 11201"
            type="tel"
            autoComplete="off"
            {...field('directorPhone')}
          />
        </div>

        <div className={`mt-8 ${actionRowClasses}`}>
          <Button variant="secondary" size="lg-caption" onClick={() => navigate('/schools')}>
            Cancel
          </Button>
          <button
            type="submit"
            className="inline-flex h-control-lg items-center justify-center rounded-control bg-linear-to-r from-primary to-[#3b82f6] px-5 text-caption font-medium text-white transition-opacity hover:opacity-90"
          >
            Save School &amp; Create Principal
          </button>
        </div>
      </form>
    </AppShell>
  )
}
