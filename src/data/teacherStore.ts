import { createSchoolListStore } from './schoolListStore'
import type { SchoolStatus } from './schools'

export type Teacher = {
  /** Unique within the school; used in the address. */
  id: string
  name: string
  /** Also their login ID. */
  email: string
  phone: string
  /** Class-section ids from the class store, e.g. "1-A". */
  classIds: string[]
  status: SchoolStatus
  /** e.g. Senior Teacher, HOD, TGT. */
  designation?: string
  subjects?: string[]
}

/** Sample teachers given to every school until real data exists. */
const sampleTeachers: Teacher[] = [
  {
    id: 'rohit-verma',
    name: 'Rohit Verma',
    email: 'rohit.verma@abcpublic.edu',
    phone: '9810011001',
    classIds: ['1-A'],
    status: 'active',
  },
  {
    id: 'suresh-menon',
    name: 'Suresh Menon',
    email: 'suresh.menon@abcpublic.edu',
    phone: '9810011002',
    classIds: ['1-A', '1-B', '5-A'],
    status: 'active',
  },
  {
    id: 'vani-kapoor',
    name: 'Vani Kapoor',
    email: 'vani.kapoor@abcpublic.edu',
    phone: '9810011003',
    classIds: [],
    status: 'inactive',
  },
  {
    id: 'anita-desai',
    name: 'Anita Desai',
    email: 'anita.desai@abcpublic.edu',
    phone: '9810011004',
    classIds: ['5-A'],
    status: 'active',
    designation: 'TGT',
    subjects: ['Mathematics'],
  },
  // Sample teacher with low attendance (see attendanceStore).
  {
    id: 'imran-khan',
    name: 'Imran Khan',
    email: 'imran.khan@abcpublic.edu',
    phone: '9810011005',
    classIds: ['1-B'],
    status: 'active',
    designation: 'PGT',
    subjects: ['Science'],
  },
  // Class teachers so every sample class (1-A to 5-E) has someone assigned.
  {
    id: 'priya-sharma',
    name: 'Priya Sharma',
    email: 'priya.sharma@abcpublic.edu',
    phone: '9810011006',
    classIds: ['1-C', '1-D'],
    status: 'active',
    designation: 'TGT',
    subjects: ['English'],
  },
  {
    id: 'arvind-rao',
    name: 'Arvind Rao',
    email: 'arvind.rao@abcpublic.edu',
    phone: '9810011007',
    classIds: ['1-E', '2-A'],
    status: 'active',
    designation: 'TGT',
    subjects: ['Mathematics'],
  },
  {
    id: 'meera-iyer',
    name: 'Meera Iyer',
    email: 'meera.iyer@abcpublic.edu',
    phone: '9810011008',
    classIds: ['2-B', '2-C'],
    status: 'active',
    designation: 'PRT',
    subjects: ['Environmental Studies'],
  },
  {
    id: 'sanjay-gupta',
    name: 'Sanjay Gupta',
    email: 'sanjay.gupta@abcpublic.edu',
    phone: '9810011009',
    classIds: ['2-D', '2-E'],
    status: 'active',
    designation: 'TGT',
    subjects: ['Hindi'],
  },
  {
    id: 'nandini-bose',
    name: 'Nandini Bose',
    email: 'nandini.bose@abcpublic.edu',
    phone: '9810011010',
    classIds: ['3-A', '3-B'],
    status: 'active',
    designation: 'PRT',
    subjects: ['English'],
  },
  {
    id: 'farhan-ali',
    name: 'Farhan Ali',
    email: 'farhan.ali@abcpublic.edu',
    phone: '9810011011',
    classIds: ['3-C', '3-D'],
    status: 'active',
    designation: 'TGT',
    subjects: ['Science'],
  },
  {
    id: 'kavita-joshi',
    name: 'Kavita Joshi',
    email: 'kavita.joshi@abcpublic.edu',
    phone: '9810011012',
    classIds: ['3-E', '4-A'],
    status: 'active',
    designation: 'TGT',
    subjects: ['Mathematics'],
  },
  {
    id: 'deepak-malhotra',
    name: 'Deepak Malhotra',
    email: 'deepak.malhotra@abcpublic.edu',
    phone: '9810011013',
    classIds: ['4-B', '4-C'],
    status: 'active',
    designation: 'PGT',
    subjects: ['Social Studies'],
  },
  {
    id: 'ritu-banerjee',
    name: 'Ritu Banerjee',
    email: 'ritu.banerjee@abcpublic.edu',
    phone: '9810011014',
    classIds: ['4-D', '4-E'],
    status: 'active',
    designation: 'TGT',
    subjects: ['Bengali'],
  },
  {
    id: 'manoj-pillai',
    name: 'Manoj Pillai',
    email: 'manoj.pillai@abcpublic.edu',
    phone: '9810011015',
    classIds: ['5-B', '5-C'],
    status: 'active',
    designation: 'TGT',
    subjects: ['Computer Science'],
  },
  {
    id: 'shalini-reddy',
    name: 'Shalini Reddy',
    email: 'shalini.reddy@abcpublic.edu',
    phone: '9810011016',
    classIds: ['5-D', '5-E'],
    status: 'active',
    designation: 'Senior Teacher',
    subjects: ['English'],
  },
]

const store = createSchoolListStore(sampleTeachers)
export const useTeachers = store.useList
export const deleteTeacher = store.remove
export const addTeachers = store.add
export const upsertTeachers = store.upsert

/** Change one teacher's details (not their id or classes). */
export function updateTeacher(schoolCode: string, id: string, changes: Partial<Omit<Teacher, 'id' | 'classIds'>>) {
  store.update(schoolCode, (list) => list.map((t) => (t.id === id ? { ...t, ...changes } : t)))
}

/** Unassign every teacher from a class-section (the class and accounts are kept). */
export function unassignClass(schoolCode: string, classId: string) {
  store.update(schoolCode, (list) =>
    list.map((t) => (t.classIds.includes(classId) ? { ...t, classIds: t.classIds.filter((id) => id !== classId) } : t)),
  )
}

/** Assign each teacher (by id) to the given class, skipping assignments that already exist. */
export function assignClasses(schoolCode: string, pairs: { teacherId: string; classId: string }[]) {
  store.update(schoolCode, (list) =>
    list.map((t) => {
      const extra = pairs.filter((p) => p.teacherId === t.id && !t.classIds.includes(p.classId)).map((p) => p.classId)
      return extra.length ? { ...t, classIds: [...t.classIds, ...new Set(extra)] } : t
    }),
  )
}

/** A unique id from the name: "Anita Desai" → "anita-desai" (or "anita-desai-2" if taken). */
export function newTeacherId(name: string, existing: readonly Pick<Teacher, 'id'>[]) {
  const base =
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'teacher'
  let id = base
  for (let n = 2; existing.some((t) => t.id === id); n++) id = `${base}-${n}`
  return id
}

/** Make exactly these teachers the ones assigned to a class-section. */
export function setClassTeachers(schoolCode: string, classId: string, teacherIds: readonly string[]) {
  store.update(schoolCode, (list) =>
    list.map((t) => {
      const want = teacherIds.includes(t.id)
      const has = t.classIds.includes(classId)
      if (want === has) return t
      return { ...t, classIds: want ? [...t.classIds, classId] : t.classIds.filter((id) => id !== classId) }
    }),
  )
}

/** Point every assignment to a class at its new id after the class is renamed. */
export function renameClassAssignments(schoolCode: string, from: string, to: string) {
  store.update(schoolCode, (list) =>
    list.map((t) =>
      t.classIds.includes(from) ? { ...t, classIds: t.classIds.map((id) => (id === from ? to : id)) } : t,
    ),
  )
}
