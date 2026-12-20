import { createSchoolListStore } from './schoolListStore'
import type { SchoolStatus } from './schools'

export type Student = {
  /** School ID (admission number), e.g. "ADM1001"; also used in the address. */
  id: string
  name: string
  /** Class-section id from the class store, e.g. "5-A". */
  classId: string
  roll: number
  status: SchoolStatus
}

/** Sample students given to every school until real data exists. */
const sampleStudents: Student[] = [
  { id: 'ADM1001', name: 'Aarav Sharma', classId: '5-A', roll: 1, status: 'active' },
  { id: 'ADM1005', name: 'Diya Patel', classId: '5-A', roll: 2, status: 'active' },
  { id: 'ADM1006', name: 'Kabir Singh', classId: '5-A', roll: 3, status: 'inactive' },
]

const store = createSchoolListStore(sampleStudents)
export const useStudents = store.useList
export const deleteStudent = store.remove
export const addStudents = store.add
