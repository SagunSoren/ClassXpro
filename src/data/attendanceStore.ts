// Sample attendance records, generated from the class, student, holiday and
// off-day data so every page agrees. TODO: load real records from the backend.
import { todayIso } from './schoolDay'

export type ClassRecord =
  | { kind: 'not-taken' }
  | { kind: 'submitted'; present: number; absent: number; by: string; at: string }

/** Small stable hash so the same class/student/date always gets the same sample value. */
function hash(text: string) {
  let h = 0
  for (const ch of text) h = (h * 31 + ch.charCodeAt(0)) >>> 0
  return h
}

/**
 * One class's record for a school day. Past days are submitted (with the odd gap);
 * today only the first class has submitted so far; future days are not taken.
 */
export function classRecord(
  classId: string,
  classIndex: number,
  classSize: number,
  teacher: string | undefined,
  date: string,
  /** Students on file for the class; their marks count towards the absent total. */
  studentIds: readonly string[] = [],
): ClassRecord {
  const today = todayIso()
  const taken = date < today ? hash(classId + date) % 9 !== 0 : date === today && classIndex === 0
  if (!taken) return { kind: 'not-taken' }
  // Absentees on file, plus a few from the rest of the class (not listed yet).
  const absent = studentIds.filter((id) => studentMark(id, date) === 'A').length + (hash(date + classId) % 3)
  return { kind: 'submitted', present: classSize - absent, absent, by: teacher ?? 'Class teacher', at: `${date} 09:08` }
}

/** A student's mark on a school day whose class register was submitted. */
export function studentMark(studentId: string, date: string): 'P' | 'A' {
  return hash(studentId + date) % 11 === 0 ? 'A' : 'P'
}

export type CheckIn =
  | { kind: 'checked-in'; time: string; modifiedAt: string }
  | { kind: 'absent'; note: string; modifiedAt: string }
  | { kind: 'not-yet' }

const leaveNotes = ['Sick leave', 'Personal leave', 'On official duty']

/** A teacher's check-in on a school day (sample). Later today, some haven't checked in yet. */
export function teacherCheckIn(teacherId: string, date: string): CheckIn {
  const h = hash(teacherId + ':' + date)
  if (h % 8 === 0) return { kind: 'absent', note: leaveNotes[h % leaveNotes.length], modifiedAt: `${date} 07:30` }
  if (date === todayIso() && h % 5 === 0) return { kind: 'not-yet' }
  const time = `0${7 + (h % 2)}:${String(10 + (h % 50)).padStart(2, '0')}`
  return { kind: 'checked-in', time, modifiedAt: `${date} ${time}` }
}
