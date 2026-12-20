// What each "Import Excel" button reads. Rows are checked against the school's
// current data; a file with any bad row imports nothing.
import { addClasses, classLabel, type SchoolClass } from '../../data/classStore'
import { addHolidays, type Holiday, type HolidayType } from '../../data/holidayStore'
import { addStudents, type Student } from '../../data/studentStore'
import { addTeachers, assignClasses, newTeacherId, type Teacher } from '../../data/teacherStore'
import type { Importer } from './ImportDialog'

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`

/** "1-A", "1 - A", "1A" → "1-A". */
const normaliseClass = (v: string) => v.replace(/\s+/g, '').replace(/^(\d+)-?([A-Za-z]+)$/, (_, g, s) => `${g}-${s.toUpperCase()}`)
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function classImporter(schoolCode: string, existing: SchoolClass[]): Importer<SchoolClass> {
  return {
    title: 'Import Classes & Sections',
    templateName: 'classes',
    columns: ['Class', 'Section', 'Students'],
    example: [['6', 'A', '40'], ['6', 'B', '38']],
    parse: (r, accepted) => {
      if (!/^\d{1,2}$/.test(r.Class)) return 'Class must be a number, e.g. 6.'
      if (!/^[A-Za-z]{1,2}$/.test(r.Section)) return 'Section must be a letter, e.g. A.'
      const students = Number(r.Students || 0)
      if (!Number.isInteger(students) || students < 0) return 'Students must be a whole number.'
      const c: SchoolClass = { id: `${r.Class}-${r.Section.toUpperCase()}`, grade: r.Class, section: r.Section.toUpperCase(), students, status: 'active' }
      if ([...existing, ...accepted].some((x) => x.id === c.id)) return `Class ${classLabel(c)} already exists.`
      return c
    },
    save: (items) => addClasses(schoolCode, items),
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
      if (all.some((t) => t.email.toLowerCase() === r.Email.toLowerCase())) return `${r.Email} is already used by another teacher.`
      if (!/^\d{10}$/.test(r.Phone.replace(/[\s-]/g, ''))) return 'Phone must be 10 digits.'
      const classIds = r['Assigned Classes'].split(/[;,]/).map((c) => normaliseClass(c.trim())).filter(Boolean)
      const unknown = classIds.find((id) => !classes.some((c) => c.id === id))
      if (unknown) return `Class ${unknown} doesn’t exist. Add it under Classes & Sections first.`
      return { id: newTeacherId(r.Name, all), name: r.Name, email: r.Email, phone: r.Phone.replace(/[\s-]/g, ''), classIds: [...new Set(classIds)], status: 'active' }
    },
    save: (items) => addTeachers(schoolCode, items),
    count: (n) => plural(n, 'teacher'),
  }
}

export function studentImporter(schoolCode: string, existing: Student[], classes: SchoolClass[]): Importer<Student> {
  return {
    title: 'Import Students',
    templateName: 'students',
    columns: ['School ID', 'Name', 'Class', 'Roll'],
    example: [['ADM2001', 'Riya Gupta', '1-A', '1']],
    parse: (r, accepted) => {
      if (!/^[A-Za-z0-9-]+$/.test(r['School ID'])) return 'School ID must be letters and numbers, e.g. ADM2001.'
      const all = [...existing, ...accepted]
      const id = r['School ID'].toUpperCase()
      if (all.some((s) => s.id === id)) return `School ID ${id} is already used.`
      if (!r.Name) return 'Name is empty.'
      const classId = normaliseClass(r.Class)
      if (!classes.some((c) => c.id === classId)) return `Class ${r.Class} doesn’t exist. Add it under Classes & Sections first.`
      const roll = Number(r.Roll)
      if (!Number.isInteger(roll) || roll < 1) return 'Roll must be a whole number from 1.'
      if (all.some((s) => s.classId === classId && s.roll === roll)) return `Roll ${roll} is already taken in class ${classId}.`
      return { id, name: r.Name, classId, roll, status: 'active' }
    },
    save: (items) => addStudents(schoolCode, items),
    count: (n) => plural(n, 'student'),
  }
}

type Assignment = { teacherId: string; classId: string }

export function assignmentImporter(schoolCode: string, teachers: Teacher[], classes: SchoolClass[]): Importer<Assignment> {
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
      if (teacher.classIds.includes(classId) || accepted.some((a) => a.teacherId === teacher.id && a.classId === classId))
        return `${teacher.name} is already assigned to ${classId}.`
      return { teacherId: teacher.id, classId }
    },
    save: (items) => assignClasses(schoolCode, items),
    count: (n) => plural(n, 'assignment'),
  }
}

const holidayTypes: HolidayType[] = ['Public Holiday', 'School Holiday', 'Festival']

export function holidayImporter(schoolCode: string, existing: Holiday[]): Importer<Holiday> {
  return {
    title: 'Import Holidays',
    templateName: 'holidays',
    columns: ['Date', 'Holiday Name', 'Type', 'Description'],
    example: [['2027-03-14', 'Holi', 'Festival', 'Festival of colours']],
    parse: (r, accepted) => {
      const valid = /^\d{4}-\d{2}-\d{2}$/.test(r.Date) && !Number.isNaN(Date.parse(r.Date))
      if (!valid) return 'Date must be YYYY-MM-DD, e.g. 2027-03-14.'
      if ([...existing, ...accepted].some((h) => h.date === r.Date)) return `There is already a holiday on ${r.Date}.`
      if (!r['Holiday Name']) return 'Holiday Name is empty.'
      const type = holidayTypes.find((t) => t.toLowerCase() === r.Type.toLowerCase())
      if (!type) return `Type must be one of: ${holidayTypes.join(', ')}.`
      const id = `${r['Holiday Name'].toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${r.Date}`
      return { id, date: r.Date, name: r['Holiday Name'], type, description: r.Description }
    },
    save: (items) => addHolidays(schoolCode, items),
    count: (n) => plural(n, 'holiday'),
  }
}
