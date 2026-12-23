import type { ChangeEvent } from 'react'
import { TextField } from './TextField'

// Every form that asks for a person's name uses these three boxes:
// First Name and Last Name are required, Middle Name is optional.

export type NameParts = { firstName: string; middleName: string; lastName: string }
export type NamePart = keyof NameParts
export const nameParts: NamePart[] = ['firstName', 'middleName', 'lastName']
export const emptyName: NameParts = { firstName: '', middleName: '', lastName: '' }

/** "Rakesh Kumar Verma" → first "Rakesh", middle "Kumar", last "Verma". */
export function splitName(full: string): NameParts {
  const words = full.trim().split(/\s+/).filter(Boolean)
  if (words.length <= 1) return { ...emptyName, firstName: words[0] ?? '' }
  return { firstName: words[0], middleName: words.slice(1, -1).join(' '), lastName: words[words.length - 1] }
}

export function joinName(p: NameParts) {
  return [p.firstName, p.middleName, p.lastName]
    .map((x) => x.trim())
    .filter(Boolean)
    .join(' ')
}

export function nameErrors(p: NameParts): Partial<Record<NamePart, string>> {
  const errors: Partial<Record<NamePart, string>> = {}
  if (!p.firstName.trim()) errors.firstName = 'Enter the first name.'
  if (!p.lastName.trim()) errors.lastName = 'Enter the last name.'
  return errors
}

/** The three name boxes, as siblings so they sit in the parent's grid. */
export function NameFields({
  idPrefix,
  values,
  errors = {},
  onChange,
}: {
  /** Box ids are `${idPrefix}-firstName` etc., so pages can focus the first invalid one. */
  idPrefix: string
  values: NameParts
  errors?: Partial<Record<NamePart, string>>
  onChange: (part: NamePart, value: string) => void
}) {
  const field = (part: NamePart) => ({
    id: `${idPrefix}-${part}`,
    name: part,
    value: values[part],
    error: errors[part],
    autoComplete: 'off',
    onChange: (e: ChangeEvent<HTMLInputElement>) => onChange(part, e.target.value),
  })
  return (
    <>
      <TextField label="First Name *" placeholder="e.g. Rakesh" {...field('firstName')} />
      <TextField label="Middle Name" placeholder="Optional" {...field('middleName')} />
      <TextField label="Last Name *" placeholder="e.g. Verma" {...field('lastName')} />
    </>
  )
}
