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
  /** YYYY-MM-DD; unknown for the sample students. */
  admittedOn?: string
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

/** Every sample class (1-A to 5-E) gets this many students. */
export const studentsPerSampleClass = 6

const firstNames: [string, 'Son' | 'Daughter'][] = [
  ['Ishaan', 'Son'],
  ['Ananya', 'Daughter'],
  ['Vihaan', 'Son'],
  ['Saanvi', 'Daughter'],
  ['Aditya', 'Son'],
  ['Myra', 'Daughter'],
  ['Reyansh', 'Son'],
  ['Kiara', 'Daughter'],
  ['Atharv', 'Son'],
  ['Navya', 'Daughter'],
  ['Krishna', 'Son'],
  ['Aadhya', 'Daughter'],
  ['Shaurya', 'Son'],
  ['Pari', 'Daughter'],
  ['Rudra', 'Son'],
  ['Anika', 'Daughter'],
  ['Dhruv', 'Son'],
  ['Ira', 'Daughter'],
  ['Kian', 'Son'],
  ['Tara', 'Daughter'],
]
const surnames = [
  'Gupta',
  'Iyer',
  'Das',
  'Banerjee',
  'Reddy',
  'Joshi',
  'Kapoor',
  'Chatterjee',
  'Rao',
  'Bose',
  'Malhotra',
]
const fatherNames = ['Rohit', 'Sanjay', 'Amit', 'Suresh', 'Manoj', 'Deepak', 'Anil', 'Rahul']
const motherNames = ['Priya', 'Neha', 'Kavita', 'Sunita', 'Pooja', 'Anjali', 'Rekha', 'Shweta']

/** Fill each sample class up to `studentsPerSampleClass`, after the hand-written students above. */
function generatedStudents(): Student[] {
  const list: Student[] = []
  let n = 0
  for (const grade of ['1', '2', '3', '4', '5'])
    for (const section of ['A', 'B', 'C', 'D', 'E']) {
      const classId = `${grade}-${section}`
      const existing = sampleStudents.filter((s) => s.classId === classId).length
      for (let roll = existing + 1; roll <= studentsPerSampleClass; roll++, n++) {
        const [first, childRelation] = firstNames[n % firstNames.length]
        const surname = surnames[(n * 7) % surnames.length]
        const mother = n % 3 === 1
        const phone = 9830000000 + n * 2
        list.push({
          id: `ADM${2001 + n}`,
          name: `${first} ${surname}`,
          classId,
          roll: String(roll),
          status: 'active',
          guardian: {
            childRelation,
            type: mother ? 'Mother' : 'Father',
            firstName: mother ? motherNames[n % motherNames.length] : fatherNames[n % fatherNames.length],
            lastName: surname,
            mobile: String(phone),
            emergencyMobile: String(phone + 1),
          },
        })
      }
    }
  return list
}

const store = createSchoolListStore([...sampleStudents, ...generatedStudents()])
export const useStudents = store.useList
export const deleteStudent = store.remove
export const addStudents = store.add
export const upsertStudents = store.upsert

/** Roll numbers may hold letters ("A-12"), so sort them like text but with numbers in order (2 before 10). */
export const compareRolls = (a: string, b: string) =>
  a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' })

/** "9845011221" → "+91 98450 11221" */
export const indianPhone = (digits: string) =>
  /^\d{10}$/.test(digits) ? `+91 ${digits.slice(0, 5)} ${digits.slice(5)}` : digits || '—'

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

/**
 * Next admission number for a class, e.g. "THS01/5A/003". It is permanent, so it
 * keeps the class it was first given even if the student moves later.
 */
export function nextAdmissionNumber(schoolCode: string, grade: string, section: string, taken: Student[]) {
  const prefix = `${schoolCode}/${grade}${section}/`.toUpperCase()
  const used = taken
    .filter((s) => s.id.toUpperCase().startsWith(prefix))
    .map((s) => Number(s.id.slice(prefix.length)) || 0)
  return `${prefix}${String(Math.max(0, ...used) + 1).padStart(3, '0')}`
}

/**
 * Make room for a numeric roll number: every other student in the class whose
 * numeric roll is at or above it moves down by one (keeping zero padding, so 009 → 010).
 */
export function shiftRolls(schoolCode: string, classId: string, fromRoll: string, exceptId?: string) {
  const start = Number(fromRoll)
  store.update(schoolCode, (list) =>
    list.map((s) => {
      if (s.classId !== classId || s.id === exceptId || !/^\d+$/.test(s.roll) || Number(s.roll) < start) return s
      return { ...s, roll: String(Number(s.roll) + 1).padStart(s.roll.length, '0') }
    }),
  )
}

/** Students who pass this class finish school instead of moving up. */
export const finalGrade = '12'

/**
 * Year-end promotion. `moves` maps student id → new class id; students in
 * `graduating` leave (marked inactive). Moved students keep their roll number if
 * it is free in the new class, otherwise they go after the highest numeric roll
 * there. Admission numbers never change.
 */
export function runPromotion(schoolCode: string, moves: ReadonlyMap<string, string>, graduating: readonly string[]) {
  const leaving = new Set(graduating)
  store.update(schoolCode, (list) => {
    // Rolls already used in each class by students who aren't moving.
    const taken = new Map<string, Set<string>>()
    const usedIn = (classId: string) => taken.get(classId) ?? taken.set(classId, new Set()).get(classId)!
    for (const s of list) if (!moves.has(s.id) && !leaving.has(s.id)) usedIn(s.classId).add(s.roll.toLowerCase())
    const changed = new Map<string, Student>()
    for (const s of [...list].sort((a, b) => compareRolls(a.roll, b.roll))) {
      if (leaving.has(s.id)) {
        changed.set(s.id, { ...s, status: 'inactive' })
        continue
      }
      const to = moves.get(s.id)
      if (!to) continue
      const used = usedIn(to)
      let roll = s.roll
      if (used.has(roll.toLowerCase()))
        roll = String(Math.max(0, ...[...used].filter((r) => /^\d+$/.test(r)).map(Number)) + 1)
      used.add(roll.toLowerCase())
      changed.set(s.id, { ...s, classId: to, roll })
    }
    return list.map((s) => changed.get(s.id) ?? s)
  })
}
