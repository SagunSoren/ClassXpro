// Sample data from the Figma designs. Replace with API data once there is a backend.

export type SchoolStatus = 'active' | 'inactive'

export type PrincipalAccount = {
  name: string
  email: string
  status: SchoolStatus
  created: string
}

export type School = {
  code: string
  name: string
  /** Uploaded logo URL; the placeholder crest is shown when missing. */
  logo?: string
  address: string
  contactPerson: string
  phone: string
  email: string
  weeklyOffDays: string
  academicYear: string
  status: SchoolStatus
  principals: PrincipalAccount[]
  summary: {
    classesAndSections: number
    teachers: number
    students: number
    absenceReminderDays: number
  }
}

export const schools: School[] = [
  {
    code: 'ABC01',
    name: 'ABC Public School',
    address: '12 MG Road, Bengaluru 560001',
    contactPerson: 'Rakesh Mehta',
    phone: '+91 98765 43210',
    email: 'office@abcpublic.edu',
    weeklyOffDays: 'Sunday',
    academicYear: '2026-2027',
    status: 'active',
    principals: [{ name: 'Dr. Kavita Rao', email: 'principal@abcpublic.edu', status: 'active', created: '2026-04-01' }],
    summary: { classesAndSections: 18, teachers: 22, students: 220, absenceReminderDays: 3 },
  },
  {
    code: 'GVH02',
    name: 'Green Valley High',
    address: '12 MG Road, Bengaluru 560001',
    contactPerson: 'Sunita Deshmukh',
    phone: '+91 98765 43210',
    email: 'admin@greenvalley.edu',
    weeklyOffDays: 'Sunday',
    academicYear: '2026-2027',
    status: 'active',
    principals: [{ name: 'Arjun Nair', email: 'principal@greenvalley.edu', status: 'active', created: '2026-04-01' }],
    summary: { classesAndSections: 14, teachers: 17, students: 185, absenceReminderDays: 3 },
  },
  {
    code: 'SRA03',
    name: 'Sunrise Academy',
    address: '12 MG Road, Bengaluru 560001',
    contactPerson: 'Neha Kapoor',
    phone: '+91 98765 43210',
    email: 'contact@sunriseacademy.edu',
    weeklyOffDays: 'Saturday, Sunday',
    academicYear: '2026-2027',
    status: 'inactive',
    principals: [{ name: 'Vikram Sen', email: 'principal@sunriseacademy.edu', status: 'inactive', created: '2026-04-01' }],
    summary: { classesAndSections: 10, teachers: 12, students: 140, absenceReminderDays: 2 },
  },
]
