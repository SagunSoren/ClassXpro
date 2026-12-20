// Sample attendance figures for a school's day.
// TODO: load these from the backend for the chosen school and date.

export type PendingClass = {
  /** e.g. "5 - A" */
  name: string
  teacher: string
}

export type SchoolDay = {
  studentsPresent: number
  studentsAbsent: number
  classesSubmitted: number
  classesTotal: number
  teachersCheckedIn: number
  teachersTotal: number
  pendingClasses: PendingClass[]
}

const sampleDay: SchoolDay = {
  studentsPresent: 220,
  studentsAbsent: 7,
  classesSubmitted: 12,
  classesTotal: 14,
  teachersCheckedIn: 22,
  teachersTotal: 24,
  pendingClasses: [
    { name: '5 - A', teacher: 'Vani Kapoor' },
    { name: '7 - B', teacher: 'Rohit Sharma' },
    { name: '10 - A', teacher: 'Mridul Rathi' },
  ],
}

/** Same sample day for every school and date until there's a backend. */
export function getSchoolDay(schoolCode: string, date: string): SchoolDay {
  void schoolCode
  void date
  return sampleDay
}

/** Today's date as YYYY-MM-DD in the browser's time zone. */
export function todayIso() {
  const now = new Date()
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}
