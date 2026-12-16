import { useState, type ChangeEvent, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import { isPrincipalEmailTaken, useSchools } from '../../data/schoolStore'
import { emailPattern, trimValues } from '../schools/SchoolFormParts'
import { Button, actionRowClasses } from '../ui/Button'
import { Select } from '../ui/Select'
import { TextField } from '../ui/TextField'

// Shared by the Add Principal and Edit Principal pages.

export type PrincipalFormValues = { schoolCode: string; name: string; email: string; password: string }
type FieldName = keyof PrincipalFormValues
type FormErrors = Partial<Record<FieldName, string>>

const fieldOrder: FieldName[] = ['schoolCode', 'name', 'email', 'password']
const fieldId = (name: FieldName) => `principal-${name}`

type PrincipalFormProps = {
  initialValues: Omit<PrincipalFormValues, 'password'>
  /** Ask for an initial password (Add only; passwords are changed separately). */
  withPassword: boolean
  /** The principal being edited, so keeping their own email is not a clash. */
  currentEmail?: string
  submitLabel: string
  cancelTo: string
  /** Called with trimmed, valid values. */
  onSubmit: (values: PrincipalFormValues) => void
}

export function PrincipalForm({ initialValues, withPassword, currentEmail, submitLabel, cancelTo, onSubmit }: PrincipalFormProps) {
  const navigate = useNavigate()
  const schools = useSchools()
  const [values, setValues] = useState<PrincipalFormValues>({ ...initialValues, password: '' })
  const [errors, setErrors] = useState<FormErrors>({})

  function validate(): FormErrors {
    const v = trimValues(values)
    const next: FormErrors = {}
    if (!v.schoolCode) next.schoolCode = 'Choose the school this principal belongs to.'
    if (!v.name) next.name = "Enter the principal's name."
    if (!v.email) next.email = 'Enter the login email.'
    else if (!emailPattern.test(v.email)) next.email = 'Enter a valid email address.'
    else if (isPrincipalEmailTaken(v.email, currentEmail)) next.email = 'This email is already used by another principal.'
    if (withPassword && values.password.length < 6) next.password = 'Use at least 6 characters.'
    return next
  }

  function change(name: FieldName, value: string) {
    setValues((prev) => ({ ...prev, [name]: value }))
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: undefined }))
  }

  function field(name: Exclude<FieldName, 'schoolCode'>) {
    return {
      id: fieldId(name),
      name,
      value: values[name],
      error: errors[name],
      onChange: (e: ChangeEvent<HTMLInputElement>) => change(name, e.target.value),
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const nextErrors = validate()
    setErrors(nextErrors)

    const firstInvalid = fieldOrder.find((name) => nextErrors[name])
    if (firstInvalid) {
      document.getElementById(fieldId(firstInvalid))?.focus()
      return
    }
    onSubmit(trimValues(values))
  }

  return (
    <form
      noValidate
      onSubmit={handleSubmit}
      className="mt-6 w-full max-w-174 rounded-card border border-line bg-surface px-4 pt-5 pb-6 sm:mt-7 sm:px-5 sm:pt-6 sm:pb-9"
    >
      <div className="flex flex-col gap-5.5">
        <Select
          id={fieldId('schoolCode')}
          name="schoolCode"
          label="Assigned School"
          showLabel
          placeholder="Select a school"
          options={schools.map((s) => ({ value: s.code, label: s.name }))}
          value={values.schoolCode}
          error={errors.schoolCode}
          onChange={(e) => change('schoolCode', e.target.value)}
        />
        <TextField label="Principal Name" placeholder="Full name" autoComplete="off" {...field('name')} />
        <TextField
          label="Email (Login ID)"
          placeholder="principal@abcpublic.edu"
          type="email"
          autoComplete="off"
          {...field('email')}
        />
        {withPassword && (
          <TextField
            label="Initial Password"
            placeholder="Minimum 6 characters"
            type="password"
            autoComplete="new-password"
            {...field('password')}
          />
        )}
      </div>

      <div className={`${actionRowClasses} ${withPassword ? 'mt-8 sm:mt-12.5' : 'mt-8'}`}>
        <Button variant="secondary" size="lg-caption" onClick={() => navigate(cancelTo)}>
          Cancel
        </Button>
        <Button type="submit" size="lg-caption">
          {submitLabel}
        </Button>
      </div>
    </form>
  )
}
