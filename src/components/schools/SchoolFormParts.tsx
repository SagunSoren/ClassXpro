import { useEffect, useRef, useState, type ChangeEvent, type ReactNode } from 'react'
import schoolLogo from '../../assets/school-logo-placeholder.png'
import { isSchoolCodeTaken } from '../../data/schoolStore'
import { Button } from '../ui/Button'
import { TextField } from '../ui/TextField'

// Shared by the Add School and Edit School forms.

export type SchoolInfoValues = {
  name: string
  code: string
  academicYear: string
  address: string
  contactPerson: string
  phone: string
  email: string
}

export const emptySchoolInfo: SchoolInfoValues = {
  name: '',
  code: '',
  academicYear: '',
  address: '',
  contactPerson: '',
  phone: '',
  email: '',
}

export const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function trimValues<T extends Record<string, string>>(values: T): T {
  return Object.fromEntries(Object.entries(values).map(([k, v]) => [k, v.trim()])) as T
}

/**
 * `currentCode` is the school being edited, so keeping its own code is not a clash.
 * `withContact: false` skips Contact Person and Contact Phone (the Add School design has no such fields).
 */
export function validateSchoolInfo(values: SchoolInfoValues, currentCode?: string, withContact = true) {
  const v = trimValues(values)
  const errors: Partial<Record<keyof SchoolInfoValues, string>> = {}

  if (!v.name) errors.name = 'Enter the school name.'
  if (!v.code) errors.code = 'Enter a unique school code.'
  else if (!/^[A-Za-z0-9-]{2,12}$/.test(v.code)) errors.code = 'Use 2–12 letters, numbers or hyphens.'
  else if (isSchoolCodeTaken(v.code, currentCode)) errors.code = 'This school code is already in use.'

  const year = /^(\d{4})-(\d{4})$/.exec(v.academicYear)
  if (!v.academicYear) errors.academicYear = 'Enter the academic year.'
  else if (!year || Number(year[2]) !== Number(year[1]) + 1) errors.academicYear = 'Use the format 2026-2027.'

  if (!v.address) errors.address = 'Enter the school address.'
  if (withContact) {
    if (!v.contactPerson) errors.contactPerson = 'Enter a contact person.'
    if (!v.phone) errors.phone = 'Enter a contact phone number.'
    else if (!/^\+?[\d\s-]{10,16}$/.test(v.phone)) errors.phone = 'Enter a valid phone number.'
  }
  if (!v.email) errors.email = 'Enter the school email.'
  else if (!emailPattern.test(v.email)) errors.email = 'Enter a valid email address.'

  return errors
}

/** Props for a TextField bound to one form value; build with a page's own `field()` helper. */
export type FieldBinding = {
  id: string
  name: string
  value: string
  error?: string
  onChange: (e: ChangeEvent<HTMLInputElement>) => void
}

export function SchoolInfoFields({
  field,
  withContact = true,
  children,
}: {
  field: (name: keyof SchoolInfoValues) => FieldBinding
  /** Without contact fields, Address and School Email share a row. */
  withContact?: boolean
  /** Extra fields added to the end of the same grid. */
  children?: ReactNode
}) {
  return (
    <div className="grid gap-x-6 gap-y-5.5 sm:grid-cols-2">
      <TextField label="School Name" placeholder="e.g. ABC Public School" className="sm:col-span-2" {...field('name')} />
      <TextField label="Unique School Code" placeholder="ABC01" autoCapitalize="characters" {...field('code')} />
      <TextField label="Academic Year" placeholder="2026-2027" inputMode="numeric" {...field('academicYear')} />
      <TextField
        label="Address"
        placeholder="12 MG Road, Bengaluru 560001"
        className={withContact ? 'sm:col-span-2' : ''}
        {...field('address')}
      />
      {withContact && (
        <>
          <TextField label="Contact Person" placeholder="Full name" autoComplete="name" {...field('contactPerson')} />
          <TextField label="Contact Phone" placeholder="+91 98250 10969" type="tel" autoComplete="tel" {...field('phone')} />
        </>
      )}
      <TextField
        label="School Email"
        placeholder="office@abcpublic.edu"
        type="email"
        autoComplete="email"
        className={withContact ? 'sm:col-span-2' : ''}
        {...field('email')}
      />
      {children}
    </div>
  )
}

export function FormSectionTitle({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <h2 className={`border-b border-line pb-3.5 text-subheading font-semibold text-ink ${className}`}>{children}</h2>
}

const maxLogoBytes = 2 * 1024 * 1024

/**
 * Logo picked in the form. Preview URLs created here are freed when replaced or when
 * the form is left without saving; call `keep()` right before saving.
 */
export function useLogoUpload(initial?: string) {
  const [logo, setLogo] = useState(initial)
  const [error, setError] = useState<string>()
  const keptRef = useRef(false)

  useEffect(() => {
    return () => {
      if (logo?.startsWith('blob:') && logo !== initial && !keptRef.current) URL.revokeObjectURL(logo)
    }
  }, [logo, initial])

  function onFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = '' // allow picking the same file again
    if (!file) return
    if (!file.type.startsWith('image/')) return setError('Choose an image file (PNG, JPG or SVG).')
    if (file.size > maxLogoBytes) return setError('Choose an image under 2 MB.')
    setError(undefined)
    setLogo(URL.createObjectURL(file))
  }

  return {
    logo,
    error,
    onFileChange,
    keep: () => {
      keptRef.current = true
    },
  }
}

export function LogoPicker({ upload, white = false }: { upload: ReturnType<typeof useLogoUpload>; white?: boolean }) {
  const inputRef = useRef<HTMLInputElement>(null)
  const { logo, error, onFileChange } = upload

  return (
    <div className={`flex flex-wrap items-center justify-between gap-3 rounded-card border border-line px-4 py-4 sm:gap-4 sm:px-4.5 ${white ? 'bg-surface' : 'bg-subtle'}`}>
      <div className="flex min-w-0 items-center gap-3">
        <img
          src={logo ?? schoolLogo}
          alt={logo ? 'School logo' : ''}
          className="size-9 shrink-0 rounded-control border border-line bg-surface object-contain"
        />
        <div className="min-w-0">
          <p className="text-body font-semibold text-ink">School Logo Preview</p>
          <p className={`text-micro ${error ? 'text-danger' : 'text-copy'}`}>
            {error ?? 'Displayed before the school name across the portal.'}
          </p>
        </div>
      </div>
      <input ref={inputRef} type="file" accept="image/*" className="sr-only" onChange={onFileChange} tabIndex={-1} />
      <Button variant="secondary" size="xs" onClick={() => inputRef.current?.click()}>
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
          <path d="M8 10.5V2.5M5 5.25 8 2.25l3 3" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M2.5 10v1.5A2 2 0 0 0 4.5 13.5h7a2 2 0 0 0 2-2V10" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
        </svg>
        {logo ? 'Change logo' : 'Upload logo'}
      </Button>
    </div>
  )
}
