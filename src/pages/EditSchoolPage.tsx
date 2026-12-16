import { useState, type ChangeEvent, type FormEvent } from 'react'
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
import { updateSchool, useSchool } from '../data/schoolStore'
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
const fieldOrder: FieldName[] = ['name', 'code', 'academicYear', 'address', 'contactPerson', 'phone', 'email']

function EditSchoolForm({ school }: { school: School }) {
  const navigate = useNavigate()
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
    const nextErrors = validateSchoolInfo(values, school.code)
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
    updateSchool(school.code, { ...v, code: newCode, logo: upload.logo })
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
        className="mt-6 w-full max-w-185 rounded-card border border-line bg-surface px-4 pt-5 pb-6 sm:mt-7 sm:px-5.5"
      >
        <FormSectionTitle>School Information</FormSectionTitle>
        <div className="mt-5.5">
          <LogoPicker upload={upload} />
        </div>
        <div className="mt-7">
          <SchoolInfoFields field={field} />
        </div>

        <div className={`mt-5.5 border-t border-line pt-5.5 ${actionRowClasses}`}>
          <Button variant="secondary" size="lg-caption" onClick={() => navigate(detailsPath)}>
            Cancel
          </Button>
          <Button type="submit" size="lg-caption">
            Save Changes
          </Button>
        </div>
      </form>
    </AppShell>
  )
}
