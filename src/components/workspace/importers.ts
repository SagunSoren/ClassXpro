// What each Import button reads. Each row is checked on its own; rows that match an existing
// record are skipped, fill its blanks, or overwrite it, as chosen in the pop-up.
// A file with any bad row imports nothing.
import { classLabel, upsertClasses, type SchoolClass } from '../../data/classStore'
import {
  addHolidays,
  holidayCategories,
  updateHoliday,
  type Holiday,
  type HolidayInput,
  type HolidayScope,
} from '../../data/holidayStore'
import {
  upsertStudents,
  guardianErrors,
  rollPattern,
  toGuardian,
  type GuardianInput,
  type Student,
} from '../../data/studentStore'
import { assignClasses, newTeacherId, upsertTeachers, type Teacher } from '../../data/teacherStore'
import type { Importer } from './ImportDialog'

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`

/** "1-A", "1 - A", "1A" → "1-A". */
const normaliseClass = (v: string) =>
  v.replace(/\s+/g, '').replace(/^(\d+)-?([A-Za-z]+)$/, (_, g, s) => `${g}-${s.toUpperCase()}`)
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function classImporter(schoolCode: string, existing: SchoolClass[]): Importer<SchoolClass> {
  return {
    title: 'Import Classes & Sections',
    templateName: 'classes',
    columns: ['Class', 'Section', 'Students'],
    example: [
      ['6', 'A', '40'],
      ['6', 'B', '38'],
    ],
    parse: (r, accepted) => {
      if (!/^\d{1,2}$/.test(r.Class)) return 'Class must be a number, e.g. 6.'
      if (!/^[A-Za-z]{1,2}$/.test(r.Section)) return 'Section must be a letter, e.g. A.'
      const students = Number(r.Students || 0)
      if (!Number.isInteger(students) || students < 0) return 'Students must be a whole number.'
      const c: SchoolClass = {
        id: `${r.Class}-${r.Section.toUpperCase()}`,
        grade: r.Class,
        section: r.Section.toUpperCase(),
        students,
        status: 'active',
      }
      if (accepted.some((x) => x.id === c.id)) return `Class ${classLabel(c)} appears twice in the file.`
      return c
    },
    findExisting: (c) => existing.find((x) => x.id === c.id),
    save: (items) => upsertClasses(schoolCode, items),
    count: (n) => plural(n, 'class', 'classes'),
  }
}

export function teacherImporter(schoolCode: string, existing: Teacher[], classes: SchoolClass[]): Importer<Teacher> {
  return {
    title: 'Import Teachers',
    templateName: 'teachers',
    columns: ['Name', 'Email', 'Phone', 'Assigned Classes'],
    example: [['Anita Desai', 'anita.desai@school.edu', '9810012345', '1-A; 1-B']],
    parse: (r, accepted) => {
      if (!r.Name) return 'Name is empty.'
      if (!emailPattern.test(r.Email)) return `“${r.Email}” is not a valid email.`
      const all = [...existing, ...accepted]
      if (accepted.some((t) => t.email.toLowerCase() === r.Email.toLowerCase()))
        return `${r.Email} appears twice in the file.`
      if (!/^\d{10}$/.test(r.Phone.replace(/[\s-]/g, ''))) return 'Phone must be 10 digits.'
      const classIds = r['Assigned Classes']
        .split(/[;,]/)
        .map((c) => normaliseClass(c.trim()))
        .filter(Boolean)
      const unknown = classIds.find((id) => !classes.some((c) => c.id === id))
      if (unknown) return `Class ${unknown} doesn’t exist. Add it under Classes & Sections first.`
      return {
        id: newTeacherId(r.Name, all),
        name: r.Name,
        email: r.Email,
        phone: r.Phone.replace(/[\s-]/g, ''),
        classIds: [...new Set(classIds)],
        status: 'active',
      }
    },
    findExisting: (t) => existing.find((x) => x.email.toLowerCase() === t.email.toLowerCase()),
    save: (items) => upsertTeachers(schoolCode, items),
    count: (n) => plural(n, 'teacher'),
  }
}

const guardianColumns: Record<keyof GuardianInput, string> = {
  childRelation: 'Son/Daughter',
  type: 'Guardian Type',
  otherType: 'Guardian Type (If Other)',
  firstName: 'Guardian First Name',
  middleName: 'Guardian Middle Name',
  lastName: 'Guardian Last Name',
  mobile: 'Guardian Mobile',
  emergencyMobile: 'Emergency Mobile',
  email: 'Guardian Email',
}

export function studentImporter(schoolCode: string, existing: Student[], classes: SchoolClass[]): Importer<Student> {
  return {
    title: 'Import Students',
    templateName: 'students',
    columns: [
      'School ID',
      'First Name',
      'Middle Name',
      'Last Name',
      'Class',
      'Roll',
      ...Object.values(guardianColumns),
    ],
    example: [
      [
        'ADM2001',
        'Riya',
        '',
        'Gupta',
        '1-A',
        '1',
        'Daughter',
        'Father',
        '',
        'Anil',
        'Kumar',
        'Gupta',
        '9820012001',
        '9820012002',
        'anil.gupta@example.com',
      ],
      [
        'ADM2002',
        'Kabir',
        '',
        'Khan',
        '1-A',
        'A-2',
        'Son',
        'Other',
        'Uncle',
        'Imran',
        '',
        'Khan',
        '9820012003',
        '9820012004',
        '',
      ],
    ],
    parse: (r, accepted) => {
      if (!/^[A-Za-z0-9-]+$/.test(r['School ID'])) return 'School ID must be letters and numbers, e.g. ADM2001.'
      const id = r['School ID'].toUpperCase()
      if (accepted.some((s) => s.id === id)) return `School ID ${id} appears twice in the file.`
      // The student's own record (when updating) doesn't count as a clash.
      const all = [...existing, ...accepted].filter((s) => s.id !== id)
      if (!r['First Name']) return 'First Name is empty.'
      if (!r['Last Name']) return 'Last Name is empty.'
      const name = [r['First Name'], r['Middle Name'], r['Last Name']].filter(Boolean).join(' ')
      const classId = normaliseClass(r.Class)
      if (!classes.some((c) => c.id === classId))
        return `Class ${r.Class} doesn’t exist. Add it under Classes & Sections first.`
      const roll = (r.Roll ?? '').trim()
      if (!roll) return 'Roll is empty.'
      if (!rollPattern.test(roll)) return 'Roll can use letters, numbers, spaces, - and /, up to 10 characters.'
      if (all.some((s) => s.classId === classId && s.roll.toLowerCase() === roll.toLowerCase()))
        return `Roll ${roll} is already taken in class ${classId}.`
      const input = Object.fromEntries(
        Object.entries(guardianColumns).map(([key, column]) => [key, r[column] ?? '']),
      ) as GuardianInput
      const problems = guardianErrors(input)
      const firstProblem = (Object.keys(guardianColumns) as (keyof GuardianInput)[]).find((k) => problems[k])
      if (firstProblem) return `${guardianColumns[firstProblem]}: ${problems[firstProblem]}`
      return { id, name, classId, roll, status: 'active', guardian: toGuardian(input) }
    },
    findExisting: (s) => existing.find((x) => x.id === s.id),
    save: (items) => upsertStudents(schoolCode, items),
    count: (n) => plural(n, 'student'),
  }
}

type Assignment = { teacherId: string; classId: string }

export function assignmentImporter(
  schoolCode: string,
  teachers: Teacher[],
  classes: SchoolClass[],
): Importer<Assignment> {
  return {
    title: 'Import Teacher Assignments',
    templateName: 'assignment',
    columns: ['Class', 'Teacher Email'],
    example: [['1-A', teachers[0]?.email ?? 'teacher@school.edu']],
    parse: (r, accepted) => {
      const classId = normaliseClass(r.Class)
      if (!classes.some((c) => c.id === classId)) return `Class ${r.Class} doesn’t exist.`
      const teacher = teachers.find((t) => t.email.toLowerCase() === r['Teacher Email'].toLowerCase())
      if (!teacher) return `No teacher has the email ${r['Teacher Email']}. Add them under Teachers first.`
      if (accepted.some((a) => a.teacherId === teacher.id && a.classId === classId))
        return `${teacher.name} → ${classId} appears twice in the file.`
      return { teacherId: teacher.id, classId }
    },
    // An assignment has nothing else to update, so an existing one is simply left as is.
    findExisting: (a) => (teachers.find((t) => t.id === a.teacherId)?.classIds.includes(a.classId) ? a : undefined),
    save: (items) => assignClasses(schoolCode, items),
    count: (n) => plural(n, 'assignment'),
  }
}

/** A holiday row: new rows have an empty id; rows matching an existing holiday carry its id. */
type HolidayRow = HolidayInput & { id: string }

/** "All" / blank → whole school; "5-8" or "5" → class range; "1-A; 2-B" → those class-sections. */
function parseScope(value: string, classes: SchoolClass[]): HolidayScope | string {
  const v = value.trim()
  if (!v || /^(all|entire school|all classes)$/i.test(v)) return { kind: 'all' }
  const range = /^(?:class\s*)?(\d{1,2})(?:\s*(?:-|–|to)\s*(\d{1,2}))?$/i.exec(v)
  if (range) {
    const from = Number(range[1])
    const to = Number(range[2] ?? range[1])
    return from <= to ? { kind: 'range', from, to } : 'Applicable Classes range must go from low to high, e.g. 5-8.'
  }
  const ids = v
    .split(/[;,]/)
    .map((x) => normaliseClass(x.trim()))
    .filter(Boolean)
  const unknown = ids.filter((id) => !classes.some((c) => c.id === id))
  if (unknown.length) return `Unknown class-section: ${unknown.join(', ')}.`
  return { kind: 'classes', ids }
}

export function holidayImporter(schoolCode: string, existing: Holiday[], classes: SchoolClass[]): Importer<HolidayRow> {
  const isDate = (v: string) => /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v))
  return {
    title: 'Import Holidays',
    templateName: 'holidays',
    columns: ['Start Date', 'End Date', 'Holiday Name', 'Category', 'Applicable Classes', 'Description'],
    example: [
      ['2027-03-14', '', 'Holi', 'Festival Holidays', 'All', 'Festival of colours'],
      ['2027-05-15', '2027-06-30', 'Summer Vacation', 'Summer Holidays', '1-10', 'Summer break'],
    ],
    parse: (r, accepted) => {
      const date = r['Start Date']
      const end = r['End Date'] || date
      if (!isDate(date)) return 'Start Date must be YYYY-MM-DD, e.g. 2027-03-14.'
      if (!isDate(end)) return 'End Date must be YYYY-MM-DD or empty.'
      if (end < date) return 'End Date is before Start Date.'
      if (accepted.some((h) => h.date === date)) return `${date} appears twice in the file.`
      if (!r['Holiday Name']) return 'Holiday Name is empty.'
      const category = holidayCategories.find((t) => t.toLowerCase() === r.Category.toLowerCase())
      if (!category) return `Category must be one of: ${holidayCategories.join(', ')}.`
      const scope = parseScope(r['Applicable Classes'], classes)
      if (typeof scope === 'string') return scope
      return {
        id: existing.find((x) => x.date === date)?.id ?? '',
        date,
        endDate: end === date ? undefined : end,
        name: r['Holiday Name'],
        category,
        scope,
        description: r.Description,
      }
    },
    findExisting: (h) => existing.find((x) => x.date === h.date),
    save: (items) => {
      // Strip the stored-only fields before saving, so the audit trail compares like with like.
      const input = ({ id: _id, ...rest }: HolidayRow & Partial<Holiday>): HolidayInput => {
        const { status: _s, createdBy: _b, createdAt: _a, ...fields } = rest
        return fields
      }
      addHolidays(schoolCode, items.filter((h) => !h.id).map(input))
      for (const h of items.filter((x) => x.id)) updateHoliday(schoolCode, h.id, input(h))
    },
    count: (n) => plural(n, 'holiday'),
  }
}
