import { createSchoolListStore } from './schoolListStore'
import type { SchoolStatus } from './schools'

export type Student = {
  /** School ID (admission number), e.g. "ADM1001"; also used in the address. */
  id: string
  name: string
  /** Class-section id from the class store, e.g. "5-A". */
  classId: string
  /** Letters and/or numbers, e.g. "12" or "A-12"; unique within the class. */
  roll: string
  status: SchoolStatus
  guardian?: Guardian
}

export const childRelations = ['Son', 'Daughter'] as const
export const guardianTypes = ['Father', 'Mother', 'Other'] as const

/** Parent / guardian details kept with each student. */
export type Guardian = {
  /** The student is this guardian's son or daughter. */
  childRelation: (typeof childRelations)[number]
  type: (typeof guardianTypes)[number]
  /** Who the guardian is when the type is Other, e.g. "Uncle". */
  otherType?: string
  firstName: string
  middleName?: string
  lastName: string
  /** 10 digits. */
  mobile: string
  /** 10 digits, different from `mobile`. */
  emergencyMobile: string
  email?: string
}

/** Guardian details as typed into a form or a CSV row: every field a string. */
export type GuardianInput = { [K in keyof Guardian]-?: string }

export const emptyGuardianInput: GuardianInput = {
  childRelation: '',
  type: '',
  otherType: '',
  firstName: '',
  middleName: '',
  lastName: '',
  mobile: '',
  emergencyMobile: '',
  email: '',
}

const digits = (v: string) => v.replace(/[\s-]/g, '').replace(/^\+91/, '')
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/** Check guardian details; the same rules apply to the form and to CSV imports. */
export function guardianErrors(g: GuardianInput): Partial<Record<keyof Guardian, string>> {
  const e: Partial<Record<keyof Guardian, string>> = {}
  if (!childRelations.some((r) => r.toLowerCase() === g.childRelation.trim().toLowerCase()))
    e.childRelation = 'Choose Son or Daughter.'
  const type = guardianTypes.find((t) => t.toLowerCase() === g.type.trim().toLowerCase())
  if (!type) e.type = 'Choose Father, Mother or Other.'
  else if (type === 'Other' && !g.otherType.trim()) e.otherType = 'Enter the relation, e.g. Chacha.'
  if (!g.firstName.trim()) e.firstName = 'Enter the first name.'
  if (!g.lastName.trim()) e.lastName = 'Enter the last name.'
  const mobile = digits(g.mobile)
  const emergency = digits(g.emergencyMobile)
  if (!mobile) e.mobile = 'Enter the mobile number.'
  else if (!/^\d{10}$/.test(mobile)) e.mobile = 'Use a 10-digit mobile number.'
  if (!emergency) e.emergencyMobile = 'Enter the emergency mobile number.'
  else if (!/^\d{10}$/.test(emergency)) e.emergencyMobile = 'Use a 10-digit mobile number.'
  else if (emergency === mobile) e.emergencyMobile = 'Must be different from the mobile number.'
  if (g.email.trim() && !emailPattern.test(g.email.trim())) e.email = 'Enter a valid email address.'
  return e
}

/** Turn checked input into the saved shape (call `guardianErrors` first). */
export function toGuardian(g: GuardianInput): Guardian {
  const pick = <T extends string>(list: readonly T[], v: string) =>
    list.find((x) => x.toLowerCase() === v.trim().toLowerCase())!
  const type = pick(guardianTypes, g.type)
  return {
    childRelation: pick(childRelations, g.childRelation),
    type,
    otherType: type === 'Other' ? g.otherType.trim() : undefined,
    firstName: g.firstName.trim(),
    middleName: g.middleName.trim() || undefined,
    lastName: g.lastName.trim(),
    mobile: digits(g.mobile),
    emergencyMobile: digits(g.emergencyMobile),
    email: g.email.trim() || undefined,
  }
}

export function toGuardianInput(g: Guardian | undefined): GuardianInput {
  if (!g) return emptyGuardianInput
  return {
    childRelation: g.childRelation,
    type: g.type,
    otherType: g.otherType ?? '',
    firstName: g.firstName,
    middleName: g.middleName ?? '',
    lastName: g.lastName,
    mobile: g.mobile,
    emergencyMobile: g.emergencyMobile,
    email: g.email ?? '',
  }
}

export const guardianName = (g: Guardian) => [g.firstName, g.middleName, g.lastName].filter(Boolean).join(' ')
/** "Father", or the specified relation for Other, e.g. "Uncle". */
export const guardianTypeLabel = (g: Guardian) => (g.type === 'Other' ? g.otherType || 'Other' : g.type)

/** Sample students given to every school until real data exists. */
const sampleStudents: Student[] = [
  {
    id: 'ADM1001',
    name: 'Aarav Sharma',
    classId: '5-A',
    roll: '1',
    status: 'active',
    guardian: {
      childRelation: 'Son',
      type: 'Father',
      firstName: 'Rajesh',
      lastName: 'Sharma',
      mobile: '9820011001',
      emergencyMobile: '9820011002',
      email: 'rajesh.sharma@example.com',
    },
  },
  {
    id: 'ADM1005',
    name: 'Diya Patel',
    classId: '5-A',
    roll: '2',
    status: 'active',
    guardian: {
      childRelation: 'Daughter',
      type: 'Mother',
      firstName: 'Meena',
      lastName: 'Patel',
      mobile: '9820011003',
      emergencyMobile: '9820011004',
    },
  },
  {
    id: 'ADM1006',
    name: 'Kabir Singh',
    classId: '5-A',
    roll: '3',
    status: 'inactive',
    guardian: {
      childRelation: 'Son',
      type: 'Other',
      otherType: 'Uncle',
      firstName: 'Harpreet',
      lastName: 'Singh',
      mobile: '9820011005',
      emergencyMobile: '9820011006',
    },
  },
  {
    id: 'ADM1007',
    name: 'Riya Nair',
    classId: '5-A',
    roll: '4',
    status: 'active',
    guardian: {
      childRelation: 'Daughter',
      type: 'Mother',
      firstName: 'Lakshmi',
      lastName: 'Nair',
      mobile: '9820011007',
      emergencyMobile: '9820011008',
      email: 'lakshmi.nair@example.com',
    },
  },
  // Sample student with low attendance (see attendanceStore).
  {
    id: 'ADM1008',
    name: 'Arjun Mehta',
    classId: '5-A',
    roll: '5',
    status: 'active',
    guardian: {
      childRelation: 'Son',
      type: 'Father',
      firstName: 'Vikram',
      lastName: 'Mehta',
      mobile: '9820011009',
      emergencyMobile: '9820011010',
    },
  },
]

const store = createSchoolListStore(sampleStudents)
export const useStudents = store.useList
export const deleteStudent = store.remove
export const addStudents = store.add

/** Roll numbers may hold letters ("A-12"), so sort them like text but with numbers in order (2 before 10). */
export const compareRolls = (a: string, b: string) =>
  a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' })

/** Letters, numbers, spaces, hyphens and slashes; up to 10 characters. */
export const rollPattern = /^[A-Za-z0-9][A-Za-z0-9 /-]{0,9}$/

/** Change one student's details (not their School ID). */
export function updateStudent(schoolCode: string, id: string, changes: Partial<Omit<Student, 'id'>>) {
  store.update(schoolCode, (list) => list.map((s) => (s.id === id ? { ...s, ...changes } : s)))
}

/** Move every student of a class to its new id after the class is renamed. */
export function renameStudentClass(schoolCode: string, from: string, to: string) {
  store.update(schoolCode, (list) => list.map((s) => (s.classId === from ? { ...s, classId: to } : s)))
}
