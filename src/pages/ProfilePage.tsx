import { useState, type ChangeEvent, type FormEvent } from 'react'
import { notifySuccess } from '../components/ui/notify'
import { AppShell } from '../components/layout/AppShell'
import { BannerHeader } from '../components/layout/BannerHeader'
import { emailPattern } from '../components/schools/SchoolFormParts'
import { Button, actionRowClasses } from '../components/ui/Button'
import { NameFields, joinName, nameErrors, splitName, type NameParts } from '../components/ui/NameFields'
import { TextField } from '../components/ui/TextField'
import { saveProfile, useProfile } from '../data/profileStore'

// Built from a screenshot (Figma's API limit was reached), so spacing is scaled
// from that image rather than read from the design file.

type Values = NameParts & { email: string; password: string; confirm: string }
type FieldName = keyof Values
const fieldOrder: FieldName[] = ['firstName', 'middleName', 'lastName', 'email', 'password', 'confirm']
const fieldId = (name: FieldName) => `profile-${name}`

/** /profile */
export function ProfilePage() {
  return (
    <AppShell title="My Profile">
      <BannerHeader title="My Profile" description="Manage your account information, password, and session." />
      <ProfileForm />
    </AppShell>
  )
}

/** /settings – change your password. */
export function AccountSettingsPage() {
  return (
    <AppShell title="Account Settings">
      <BannerHeader title="Account Settings" description="Manage your account information, password, and session." />
      <ChangePasswordForm />
    </AppShell>
  )
}

type PasswordValues = { current: string; next: string; confirm: string }
type PasswordField = keyof PasswordValues
const passwordOrder: PasswordField[] = ['current', 'next', 'confirm']
const passwordId = (name: PasswordField) => `password-${name}`
const emptyPasswords: PasswordValues = { current: '', next: '', confirm: '' }

function ChangePasswordForm() {
  const [values, setValues] = useState<PasswordValues>(emptyPasswords)
  const [errors, setErrors] = useState<Partial<Record<PasswordField, string>>>({})

  const field = (name: PasswordField) => ({
    id: passwordId(name),
    name,
    type: 'password' as const,
    value: values[name],
    error: errors[name],
    onChange: (e: ChangeEvent<HTMLInputElement>) => {
      setValues((v) => ({ ...v, [name]: e.target.value }))
      if (errors[name]) setErrors((x) => ({ ...x, [name]: undefined }))
    },
  })

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const next: Partial<Record<PasswordField, string>> = {}
    if (!values.current) next.current = 'Enter your current password.'
    if (values.next.length < 6) next.next = 'Use at least 6 characters.'
    else if (values.next === values.current) next.next = 'Choose a password different from your current one.'
    if (!next.next && values.confirm !== values.next) next.confirm = 'The passwords don’t match.'
    setErrors(next)

    const firstInvalid = passwordOrder.find((f) => next[f])
    if (firstInvalid) return document.getElementById(passwordId(firstInvalid))?.focus()

    // TODO: send to the backend, which checks the current password and stores the new one.
    setValues(emptyPasswords)
    notifySuccess('Password Updated', 'Your password was updated.')
  }

  return (
    <form noValidate onSubmit={handleSubmit} className="mt-8 w-full">
      <div className="grid gap-4 sm:grid-cols-2 sm:gap-x-8">
        <TextField
          label="Current Password"
          placeholder="Enter current password"
          autoComplete="current-password"
          className="sm:col-span-2"
          {...field('current')}
        />
        <TextField
          label="New Password"
          placeholder="Minimum 6 characters"
          autoComplete="new-password"
          {...field('next')}
        />
        <TextField
          label="Confirm New Password"
          placeholder="Re-enter password"
          autoComplete="new-password"
          {...field('confirm')}
        />
      </div>
      <div className={`mt-5 ${actionRowClasses}`}>
        <Button type="submit" variant="gradient" size="lg" className="rounded-card px-5">
          Update Password
        </Button>
      </div>
    </form>
  )
}

function ProfileForm() {
  const profile = useProfile()
  const initial: Values = { ...splitName(profile.name), email: profile.email, password: '', confirm: '' }
  const [values, setValues] = useState<Values>(initial)
  const [errors, setErrors] = useState<Partial<Record<FieldName, string>>>({})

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

  function reset() {
    setValues(initial)
    setErrors({})
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const name = joinName(values)
    const email = values.email.trim()
    const next: Partial<Record<FieldName, string>> = nameErrors(values)
    if (!email) next.email = 'Enter your email.'
    else if (!emailPattern.test(email)) next.email = 'Enter a valid email address.'
    // The password is optional: leave both boxes empty to keep the current one.
    if (values.password || values.confirm) {
      if (values.password.length < 6) next.password = 'Use at least 6 characters.'
      else if (values.confirm !== values.password) next.confirm = 'The passwords don’t match.'
    }
    setErrors(next)

    const firstInvalid = fieldOrder.find((f) => next[f])
    if (firstInvalid) return document.getElementById(fieldId(firstInvalid))?.focus()

    // TODO: send to the backend (which changes the password) instead of the in-memory store.
    saveProfile({ name, email })
    setValues({ ...splitName(name), email, password: '', confirm: '' })
    notifySuccess('Profile Updated', 'Your profile was updated.')
  }

  return (
    <form noValidate onSubmit={handleSubmit} className="mt-8 w-full">
      <div className="flex flex-col gap-4">
        <div className="grid gap-4 sm:grid-cols-2 sm:gap-x-8 lg:grid-cols-3">
          <NameFields idPrefix="profile" values={values} errors={errors} onChange={change} />
          <TextField
            label="Email"
            placeholder="you@example.com"
            type="email"
            autoComplete="email"
            {...field('email')}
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
        <div className="mt-4">
          <p className="text-body text-copy">Role</p>
          <p className="mt-2 text-body font-medium text-ink">{profile.role}</p>
        </div>
      </div>

      <div className="mt-6 border-t border-line pt-5">
        <div className={actionRowClasses}>
          <Button variant="secondary" size="lg-caption" onClick={reset}>
            Cancel
          </Button>
          <Button type="submit" variant="gradient" size="lg" className="rounded-card px-5">
            Save Profile
          </Button>
        </div>
      </div>
    </form>
  )
}
