import { useState, type ChangeEvent, type FormEvent } from 'react'
import { AppShell, PageHeader } from '../components/layout/AppShell'
import { emailPattern } from '../components/schools/SchoolFormParts'
import { Button, actionRowClasses } from '../components/ui/Button'
import { TextField } from '../components/ui/TextField'
import { saveProfile, useProfile } from '../data/profileStore'

// Built from a screenshot (Figma's API limit was reached), so spacing is scaled
// from that image rather than read from the design file.

type Values = { name: string; email: string; password: string; confirm: string }
type FieldName = keyof Values
const fieldOrder: FieldName[] = ['name', 'email', 'password', 'confirm']
const fieldId = (name: FieldName) => `profile-${name}`

/** /profile */
export function ProfilePage() {
  const profile = useProfile()
  const initial = { name: profile.name, email: profile.email, password: '', confirm: '' }
  const [values, setValues] = useState<Values>(initial)
  const [errors, setErrors] = useState<Partial<Record<FieldName, string>>>({})
  const [justSaved, setJustSaved] = useState(false)

  const field = (name: FieldName) => ({
    id: fieldId(name),
    name,
    value: values[name],
    error: errors[name],
    onChange: (e: ChangeEvent<HTMLInputElement>) => {
      setValues((v) => ({ ...v, [name]: e.target.value }))
      if (errors[name]) setErrors((x) => ({ ...x, [name]: undefined }))
      setJustSaved(false)
    },
  })

  function reset() {
    setValues(initial)
    setErrors({})
    setJustSaved(false)
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const name = values.name.trim()
    const email = values.email.trim()
    const next: Partial<Record<FieldName, string>> = {}
    if (!name) next.name = 'Enter your name.'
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
    setValues({ name, email, password: '', confirm: '' })
    setJustSaved(true)
  }

  return (
    <AppShell title="My Profile">
      <PageHeader title="My Profile" description="Manage your account information, password, and session." />

      <form
        noValidate
        onSubmit={handleSubmit}
        className="mt-8 w-full max-w-108 rounded-card border border-line bg-surface px-4 pt-5 pb-6 sm:max-w-[430px] sm:px-2.5"
      >
        <div className="flex flex-col gap-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField label="Full Name" placeholder="Your full name" autoComplete="name" {...field('name')} />
            <TextField label="Email" placeholder="you@example.com" type="email" autoComplete="email" {...field('email')} />
          </div>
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
          <div>
            <p className="text-caption text-copy">Role</p>
            <p className="mt-2 text-caption font-medium text-ink">{profile.role}</p>
          </div>
        </div>

        <div className="mt-4 border-t border-line pt-4">
          <div className={actionRowClasses}>
            <p role="status" className="self-center text-caption text-success sm:mr-auto">
              {justSaved ? 'Profile saved.' : ''}
            </p>
            <Button variant="secondary" size="lg-caption" onClick={reset}>
              Cancel
            </Button>
            <Button type="submit" size="lg-caption">
              Save Profile
            </Button>
          </div>
        </div>
      </form>
    </AppShell>
  )
}
