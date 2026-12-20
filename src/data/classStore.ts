import { createSchoolListStore } from './schoolListStore'
import type { SchoolStatus } from './schools'

export type SchoolClass = {
  /** Unique within the school, e.g. "1-A"; used in the address. */
  id: string
  /** Class/grade, e.g. "1" or "10". */
  grade: string
  section: string
  students: number
  // Assigned teachers live on each teacher (Teacher.classIds), so pages can't disagree.
  status: SchoolStatus
}

/** Sample classes given to every school until real data exists. */
const sampleClasses: SchoolClass[] = [
  { id: '1-A', grade: '1', section: 'A', students: 40, status: 'active' },
  { id: '1-B', grade: '1', section: 'B', students: 40, status: 'active' },
  { id: '5-A', grade: '5', section: 'A', students: 40, status: 'inactive' },
]

const store = createSchoolListStore(sampleClasses)
export const useClasses = store.useList
export const deleteClass = store.remove
export const addClasses = store.add

/** "1 - A" */
export function classLabel(c: Pick<SchoolClass, 'grade' | 'section'>) {
  return `${c.grade} - ${c.section}`
}
