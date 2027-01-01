import { createSchoolListStore } from './schoolListStore'
import { renameStudentClass, studentsPerSampleClass } from './studentStore'
import { renameClassAssignments } from './teacherStore'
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
const sampleClasses: SchoolClass[] = ['1', '2', '3', '4', '5'].flatMap((grade) =>
  ['A', 'B', 'C', 'D', 'E'].map((section) => ({
    id: `${grade}-${section}`,
    grade,
    section,
    students: studentsPerSampleClass,
    status: 'active' as const,
  })),
)

const store = createSchoolListStore(sampleClasses)
export const useClasses = store.useList
export const deleteClass = store.remove
export const addClasses = store.add
export const upsertClasses = store.upsert

/** "1 - A" */
export function classLabel(c: Pick<SchoolClass, 'grade' | 'section'>) {
  return `${c.grade} - ${c.section}`
}

/**
 * Change a class's number, section or status. A new number or section gives the
 * class a new id, so its students and teacher assignments move with it.
 * TODO: call the backend; attendance corrections stay under the old id for now.
 */
export function editClass(schoolCode: string, id: string, changes: Pick<SchoolClass, 'grade' | 'section' | 'status'>) {
  const newId = `${changes.grade}-${changes.section}`
  store.update(schoolCode, (list) => list.map((c) => (c.id === id ? { ...c, ...changes, id: newId } : c)))
  if (newId !== id) {
    renameStudentClass(schoolCode, id, newId)
    renameClassAssignments(schoolCode, id, newId)
  }
  return newId
}
