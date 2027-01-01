import { useState, type ChangeEvent, type FormEvent } from 'react'
import { notifySuccess } from '../components/ui/notify'
import { useNavigate, useParams } from 'react-router'
import { AppShell, PageHeader } from '../components/layout/AppShell'
import {
  FormSectionTitle,
  LogoPicker,
  SchoolInfoFields,
  trimValues,
  useLogoUpload,
  validateSchoolInfo,
  type SchoolInfoValues,
} from '../components/schools/SchoolFormParts'
import { BackLink } from '../components/ui/BackLink'
import { Button, actionRowClasses } from '../components/ui/Button'
import { Select } from '../components/ui/Select'
import { TextField } from '../components/ui/TextField'
import { linkPrincipal, updateSchool, useSchool, useSchools } from '../data/schoolStore'
import type { School } from '../data/schools'

// Built from a screenshot while Figma's API limit was reached; spacing is
// scaled from that image rather than read from the design file.

export function EditSchoolPage() {
  const { code } = useParams()
  const school = useSchool(code)

  if (!school) {
    return (
      <AppShell title="School Management">
        <BackLink to="/schools" label="Back to All Schools" className="mt-4" />
        <div className="mt-6">
          <PageHeader title="School not found" description={`There is no school with the code "${code}".`} />
        </div>
      </AppShell>
    )
  }

  // Keyed so the form resets if you navigate straight to another school's edit page.
  return <EditSchoolForm key={school.code} school={school} />
}

type FieldName = keyof SchoolInfoValues
const fieldOrder: FieldName[] = ['name', 'code', 'academicYear', 'address', 'email', 'phone']

function EditSchoolForm({ school }: { school: School }) {
  const navigate = useNavigate()
  const schools = useSchools()
  const [principalEmail, setPrincipalEmail] = useState(school.principals[0]?.email ?? '')
  const [values, setValues] = useState<SchoolInfoValues>({
    name: school.name,
    code: school.code,
    academicYear: school.academicYear,
    address: school.address,
    contactPerson: school.contactPerson,
    phone: school.phone,
    email: school.email,
  })
  const [errors, setErrors] = useState<Partial<Record<FieldName, string>>>({})
  const upload = useLogoUpload(school.logo)
  const detailsPath = `/schools/${school.code}`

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
    const nextErrors = validateSchoolInfo(values, school.code, false)
    // Contact is optional here, but must look like a phone number if given.
    const phone = values.phone.trim()
    if (phone && !/^\+?[\d\s-]{10,16}$/.test(phone)) nextErrors.phone = 'Enter a valid phone number.'
    setErrors(nextErrors)

    const firstInvalid = fieldOrder.find((name) => nextErrors[name])
    if (firstInvalid) {
      document.getElementById(`school-${firstInvalid}`)?.focus()
      return
    }

    const v = trimValues(values)
    const newCode = v.code.toUpperCase()
    upload.keep()
    // TODO: send to the backend instead of the in-memory store.
    const linked = schools.flatMap((s) => s.principals).find((p) => p.email === principalEmail)
    updateSchool(school.code, {
      ...v,
      code: newCode,
      logo: upload.logo,
      // The linked principal is the school's contact person.
      contactPerson: linked?.name ?? v.contactPerson,
    })
    if (linked && linked.email !== school.principals[0]?.email) linkPrincipal(linked.email, newCode)
    notifySuccess('School Updated', `School ${v.name} was updated.`)
    navigate(`/schools/${newCode}`)
  }

  return (
    <AppShell title="School Management">
      <BackLink to={detailsPath} label="Back to School Details" className="mt-4" />
      <div className="mt-5.5">
        <PageHeader title="Edit School" description="Update school profile, contact details, and academic year." />
      </div>

      <form
        noValidate
        onSubmit={handleSubmit}
        className="mt-6 w-full sm:mt-7"
      >
        <FormSectionTitle>School Information</FormSectionTitle>
        <div className="mt-5.5">
          <LogoPicker upload={upload} white />
        </div>
        <div className="mt-7">
          <SchoolInfoFields field={field} withContact={false}>
            <TextField label="Contact" placeholder="+91 98250 10969" type="tel" autoComplete="tel" {...field('phone')} />
            <Select
              id="school-principal"
              label="Link Principal"
              showLabel
              placeholder="Select a principal"
              options={schools.flatMap((s) =>
                s.principals.map((p) => ({ value: p.email, label: `${p.name} (${s.code})` })),
              )}
              value={principalEmail}
              onChange={(e) => setPrincipalEmail(e.target.value)}
            />
          </SchoolInfoFields>
        </div>

        <div className={`mt-7 border-t border-line-strong/40 pt-5 ${actionRowClasses}`}>
          <Button variant="secondary" size="lg-caption" onClick={() => navigate(detailsPath)}>
            Cancel
          </Button>
          <Button type="submit" variant="gradient" size="lg" className="rounded-card px-5">
            Save Changes
          </Button>
        </div>
      </form>
    </AppShell>
  )
}
