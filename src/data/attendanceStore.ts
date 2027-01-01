// Sample attendance records, generated from the class, student, holiday and
// off-day data so every page agrees. TODO: load real records from the backend.
import { useSyncExternalStore } from 'react'
import { currentActor, type Actor } from './holidayStore'
import { todayIso } from './schoolDay'

// Corrections an admin has made on the View / Correct page. In-memory, so they
// are lost on reload. TODO: save to the backend with an audit trail.
const corrections = new Map<string, 'P' | 'A'>() // `${classId}|${studentId}|${date}`
const correctedAt = new Map<string, string>() // `${classId}|${date}` -> 'YYYY-MM-DD HH:MM'
let version = 0
const listeners = new Set<() => void>()

/** Re-renders the caller whenever a correction is saved; returns a value that changes each time. */
export function useAttendanceVersion() {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    () => version,
  )
}

export type AttendanceAuditEntry = {
  id: string
  /** ISO timestamp of the change. */
  at: string
  /** The school day whose mark changed, YYYY-MM-DD. */
  attDate: string
  classId: string
  studentId: string
  /** Mark before the change; null when the register hadn't been taken that day. */
  from: 'P' | 'A' | null
  to: 'P' | 'A'
  by: Actor
  source: 'Manual Toggle' | 'Class Submission'
}

// Append-only change history. It is never edited or deleted. In memory, so it is lost on reload.
// TODO: keep it on the backend; attendance is shared by every school's sample data for now.
const auditLog: AttendanceAuditEntry[] = []
let auditId = 0

/** Every recorded attendance change, newest first. Re-render with useAttendanceVersion. */
export const attendanceAudit = (): readonly AttendanceAuditEntry[] => auditLog

/** How many times a student's attendance has been corrected by hand (their audit changes). */
export const studentCorrectionCount = (studentId: string) =>
  auditLog.filter((e) => e.studentId === studentId && e.source === 'Manual Toggle').length

/** Set a student's mark for a day. Marking a not-taken day counts that day as taken for the class. */
export function correctMark(
  classId: string,
  studentId: string,
  date: string,
  mark: 'P' | 'A',
  by: Actor = currentActor,
) {
  record(classId, studentId, date, mark, by, 'Manual Toggle', new Date())
  version++
  listeners.forEach((l) => l())
}

function record(
  classId: string,
  studentId: string,
  date: string,
  mark: 'P' | 'A',
  by: Actor,
  source: AttendanceAuditEntry['source'],
  when: Date,
  /** A class submission has no earlier mark, whatever the sample data says. */
  fromOverride?: null,
) {
  const key = `${classId}|${studentId}|${date}`
  const wasTaken = correctedAt.has(`${classId}|${date}`) || (date < todayIso() && hash(classId + date) % 9 !== 0)
  const from =
    fromOverride === null ? null : (corrections.get(key) ?? (wasTaken ? studentMark(classId, studentId, date) : null))
  corrections.set(key, mark)
  const pad = (n: number) => String(n).padStart(2, '0')
  const stamp = `${when.getFullYear()}-${pad(when.getMonth() + 1)}-${pad(when.getDate())} ${pad(when.getHours())}:${pad(when.getMinutes())}`
  correctedAt.set(`${classId}|${date}`, stamp)
  auditLog.unshift({
    id: `att-${++auditId}`,
    at: when.toISOString(),
    attDate: date,
    classId,
    studentId,
    from,
    to: mark,
    by,
    source,
  })
}

export type ClassRecord =
  { kind: 'not-taken' } | { kind: 'submitted'; present: number; absent: number; by: string; at: string }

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
  const edited = correctedAt.get(`${classId}|${date}`)
  const taken = edited || (date < today ? hash(classId + date) % 9 !== 0 : date === today && classIndex === 0)
  if (!taken) return { kind: 'not-taken' }
  // Absentees on file, plus a few from the rest of the class if it has students not listed yet.
  const unlisted = Math.max(0, classSize - studentIds.length)
  const absent =
    studentIds.filter((id) => studentMark(classId, id, date) === 'A').length +
    Math.min(unlisted, hash(date + classId) % 3)
  return {
    kind: 'submitted',
    present: classSize - absent,
    absent,
    by: teacher ?? 'Class teacher',
    at: edited ?? `${date} 09:08`,
  }
}

/**
 * Sample people who are present on only about 3 days in 10, so low-attendance
 * cases (under 40%) show up in the reports: student Arjun Mehta and teacher Imran Khan.
 */
const lowAttendanceSamples = new Set(['ADM1008', 'imran-khan'])

/** A student's mark on a school day whose class register was submitted. */
export function studentMark(classId: string, studentId: string, date: string): 'P' | 'A' {
  const corrected = corrections.get(`${classId}|${studentId}|${date}`)
  if (corrected) return corrected
  if (lowAttendanceSamples.has(studentId)) return hash(studentId + date) % 10 < 3 ? 'P' : 'A'
  return hash(studentId + date) % 11 === 0 ? 'A' : 'P'
}

const absenceReasons = [
  'Fever',
  'Cold and cough',
  'Doctor appointment',
  'Family function',
  'Travelling out of town',
  'Stomach ache',
]

/**
 * The reason a parent gave for an absence (sample: about 6 in 10 absences have one).
 * Marks changed on View / Correct have no reason. TODO: load the parent's reason from the backend.
 */
export function absenceReason(classId: string, studentId: string, date: string): string | undefined {
  if (corrections.has(`${classId}|${studentId}|${date}`)) return undefined
  const h = hash(date + ':' + studentId)
  return h % 10 < 6 ? absenceReasons[h % absenceReasons.length] : undefined
}

export type CheckIn =
  | { kind: 'checked-in'; time: string; modifiedAt: string }
  | { kind: 'absent'; note: string; modifiedAt: string }
  | { kind: 'not-yet' }

const leaveNotes = ['Sick leave', 'Personal leave', 'On official duty']

/** A teacher's check-in on a school day (sample). Later today, some haven't checked in yet. */
export function teacherCheckIn(teacherId: string, date: string): CheckIn {
  const h = hash(teacherId + ':' + date)
  if (h % 8 === 0 || (lowAttendanceSamples.has(teacherId) && h % 10 >= 3))
    return { kind: 'absent', note: leaveNotes[h % leaveNotes.length], modifiedAt: `${date} 07:30` }
  if (date === todayIso() && h % 5 === 0) return { kind: 'not-yet' }
  const time = `0${7 + (h % 2)}:${String(10 + (h % 50)).padStart(2, '0')}`
  return { kind: 'checked-in', time, modifiedAt: `${date} ${time}` }
}

// Sample history so the Audit Log isn't empty: two corrections by the super admin and one late
// submission by a class teacher. Applied like real changes, so the registers agree with the log.
const teacherPriya: Actor = { name: 'Priya Sharma', role: 'Teacher', email: 'priya.sharma@abcpublic.edu' }
record(
  '1-C',
  'ADM2013',
  '2026-12-15',
  'P',
  teacherPriya,
  'Class Submission',
  new Date('2026-12-15T15:40:00+05:30'),
  null,
)
// Riya Nair's mark is flipped by mistake, then put back.
const riyaMark = studentMark('5-A', 'ADM1007', '2026-12-15')
const flipped = riyaMark === 'P' ? 'A' : 'P'
record('5-A', 'ADM1007', '2026-12-15', flipped, currentActor, 'Manual Toggle', new Date('2026-12-16T10:04:00+05:30'))
record('5-A', 'ADM1007', '2026-12-15', riyaMark, currentActor, 'Manual Toggle', new Date('2026-12-16T10:06:00+05:30'))
