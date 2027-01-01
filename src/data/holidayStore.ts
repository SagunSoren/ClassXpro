import { useSyncExternalStore } from 'react'
import { createSchoolListStore } from './schoolListStore'
import { updateSchool } from './schoolStore'

export const holidayCategories = [
  'Government Holidays',
  'Festival Holidays',
  'Winter Holidays',
  'Summer Holidays',
  'School Holidays',
  'Special / Govt. Order',
] as const
export type HolidayCategory = (typeof holidayCategories)[number]

/** Which classes a holiday closes. */
export type HolidayScope =
  | { kind: 'all' }
  /** Class numbers, inclusive, e.g. 5 to 8. */
  | { kind: 'range'; from: number; to: number }
  /** Class-section ids, e.g. ["1-A", "2-B"]. */
  | { kind: 'classes'; ids: string[] }

/** Who made a change, as shown in the audit trail. */
export type Actor = { name: string; role: string; email: string }

export type Holiday = {
  id: string
  /** First day, ISO date, e.g. "2026-12-25". */
  date: string
  /** Last day for a date range; same as `date` or missing for a single day. */
  endDate?: string
  name: string
  category: HolidayCategory
  description: string
  scope: HolidayScope
  status: 'active' | 'cancelled'
  /** Added through "Add Extra Holiday" (a special or government order). */
  extra?: boolean
  /** Uploaded government notification. The URL only lasts for this session. TODO: upload to the backend. */
  document?: { name: string; url: string }
  createdBy: Actor
  /** "YYYY-MM-DD HH:MM" */
  createdAt: string
}

export type HolidayInput = Omit<Holiday, 'id' | 'status' | 'createdBy' | 'createdAt'>

export type AuditAction = 'Added' | 'Updated' | 'Cancelled' | 'Deleted'
export type AuditEntry = {
  id: string
  /** ISO timestamp. */
  at: string
  action: AuditAction
  holidayId: string
  holidayName: string
  summary: string
  changes: { field: string; from: string; to: string }[]
  by: Actor
}

const principal: Actor = { name: 'Mrs. Seema Sapru', role: 'Principal', email: 'principal@theheritageschool.org' }
/** The signed-in user. TODO: take this from the login session. */
export const currentActor: Actor = { name: 'Platform Super Admin', role: 'Super Admin', email: 'admin@admin.com' }

// TODO: sample data until there is a backend; every school starts with these.
const sampleHolidays: Holiday[] = [
  {
    id: 'hol-1-1',
    date: '2026-12-25',
    name: 'Christmas Day',
    category: 'Government Holidays',
    description: 'Annual Christmas holiday across the entire school',
    scope: { kind: 'all' },
    status: 'active',
    createdBy: principal,
    createdAt: '2026-12-01 10:15',
  },
  {
    id: 'hol-1-2',
    date: '2026-12-28',
    endDate: '2026-12-31',
    name: 'Winter Vacation',
    category: 'Winter Holidays',
    description: 'Year-end school winter vacation',
    scope: { kind: 'all' },
    status: 'active',
    createdBy: principal,
    createdAt: '2026-12-01 10:20',
  },
  {
    id: 'hol-1-3',
    date: '2027-01-26',
    name: 'Republic Day',
    category: 'Government Holidays',
    description: 'National Republic Day holiday',
    scope: { kind: 'all' },
    status: 'active',
    createdBy: principal,
    createdAt: '2026-12-06 09:30',
  },
]

const sampleAudit: AuditEntry[] = [
  {
    id: 'aud-5',
    at: '2026-12-30T15:01:35+05:30',
    action: 'Deleted',
    holidayId: 'hol-1-0',
    holidayName: "Founders' Day",
    summary: "Removed School Holidays (Founders' Day, 2026-12-12)",
    changes: [{ field: 'Status', from: 'Active', to: 'Deleted' }],
    by: currentActor,
  },
  {
    id: 'aud-4',
    at: '2026-12-06T09:30:00+05:30',
    action: 'Added',
    holidayId: 'hol-1-3',
    holidayName: 'Republic Day',
    summary: 'Government Holidays · 2027-01-26 (Entire School)',
    changes: [
      { field: 'Date / Range', from: '', to: '2027-01-26' },
      { field: 'Category', from: '', to: 'Government Holidays' },
      { field: 'Applicability', from: '', to: 'Entire School' },
    ],
    by: principal,
  },
  {
    id: 'aud-3',
    at: '2026-12-05T14:20:45+05:30',
    action: 'Updated',
    holidayId: 'hol-1-2',
    holidayName: 'Winter Vacation',
    summary: 'Modified: Date / Range · 2026-12-28 to 2026-12-31 (Entire School)',
    changes: [{ field: 'Date / Range', from: '2026-12-29 to 2026-12-31', to: '2026-12-28 to 2026-12-31' }],
    by: principal,
  },
  {
    id: 'aud-2',
    at: '2026-12-01T10:20:00+05:30',
    action: 'Added',
    holidayId: 'hol-1-2',
    holidayName: 'Winter Vacation',
    summary: 'Winter Holidays · 2026-12-29 to 2026-12-31 (Entire School)',
    changes: [
      { field: 'Date / Range', from: '', to: '2026-12-29 to 2026-12-31' },
      { field: 'Category', from: '', to: 'Winter Holidays' },
    ],
    by: principal,
  },
  {
    id: 'aud-1',
    at: '2026-12-01T10:15:00+05:30',
    action: 'Added',
    holidayId: 'hol-1-1',
    holidayName: 'Christmas Day',
    summary: 'Government Holidays · 2026-12-25 (Entire School)',
    changes: [
      { field: 'Date / Range', from: '', to: '2026-12-25' },
      { field: 'Category', from: '', to: 'Government Holidays' },
    ],
    by: principal,
  },
]

const store = createSchoolListStore(sampleHolidays)
const auditStore = createSchoolListStore(sampleAudit)
export const useHolidays = store.useList
export const useHolidayAudit = auditStore.useList

/** "2026-12-25" or "2026-12-28 to 2026-12-31" */
export const holidayDates = (h: Pick<Holiday, 'date' | 'endDate'>) =>
  h.endDate && h.endDate !== h.date ? `${h.date} to ${h.endDate}` : h.date

/** "Entire School", "Class 5–8" or "1-A, 2-B" */
export function scopeLabel(scope: HolidayScope) {
  if (scope.kind === 'all') return 'Entire School'
  if (scope.kind === 'range') return scope.from === scope.to ? `Class ${scope.from}` : `Class ${scope.from}–${scope.to}`
  return scope.ids.join(', ')
}

/** Does this (active) holiday close the given class on the given date? With no class, only whole-school holidays count. */
export function holidayApplies(h: Holiday, date: string, cls?: { id: string; grade: string }) {
  if (h.status !== 'active' || date < h.date || date > (h.endDate || h.date)) return false
  if (h.scope.kind === 'all') return true
  if (!cls) return false
  if (h.scope.kind === 'range') return Number(cls.grade) >= h.scope.from && Number(cls.grade) <= h.scope.to
  return h.scope.ids.includes(cls.id)
}

const stamp = () => {
  const d = new Date()
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`
}
let nextId = 100
const newId = (prefix: string) => `${prefix}-${Date.now().toString(36)}-${nextId++}`

function log(schoolCode: string, entry: Omit<AuditEntry, 'id' | 'at' | 'by'>, by: Actor = currentActor) {
  auditStore.update(schoolCode, (list) => [{ ...entry, id: newId('aud'), at: new Date().toISOString(), by }, ...list])
}

/** Fields compared for the audit trail, with how each is shown. */
const auditFields: [string, (h: HolidayInput) => string][] = [
  ['Name', (h) => h.name],
  ['Date / Range', holidayDates],
  ['Category', (h) => h.category],
  ['Applicability', (h) => scopeLabel(h.scope)],
  ['Description', (h) => h.description],
  ['Document', (h) => h.document?.name ?? ''],
]

/** Add holidays and record each one in the audit trail. Returns the new holidays. */
export function addHolidays(schoolCode: string, items: HolidayInput[]) {
  // TODO: call the backend instead of the in-memory store.
  const created: Holiday[] = items.map((h) => ({
    ...h,
    id: newId('hol'),
    status: 'active',
    createdBy: currentActor,
    createdAt: stamp(),
  }))
  store.add(schoolCode, created)
  for (const h of created)
    log(schoolCode, {
      action: 'Added',
      holidayId: h.id,
      holidayName: h.name,
      summary: `${h.extra ? 'Extra holiday · ' : ''}${h.category} · ${holidayDates(h)} (${scopeLabel(h.scope)})`,
      changes: auditFields.filter(([, get]) => get(h)).map(([field, get]) => ({ field, from: '', to: get(h) })),
    })
  return created
}

/** Change a holiday; the audit trail records each field that changed. */
export function updateHoliday(schoolCode: string, id: string, changes: HolidayInput) {
  const before = store.list(schoolCode).find((h) => h.id === id)
  if (!before) return
  const after = { ...before, ...changes }
  store.update(schoolCode, (list) => list.map((h) => (h.id === id ? after : h)))
  const diff = auditFields
    .map(([field, get]) => ({ field, from: get(before), to: get(after) }))
    .filter((c) => c.from !== c.to)
  if (diff.length)
    log(schoolCode, {
      action: 'Updated',
      holidayId: id,
      holidayName: after.name,
      summary: `Modified: ${diff.map((c) => c.field).join(', ')} · ${holidayDates(after)} (${scopeLabel(after.scope)})`,
      changes: diff,
    })
}

/** Cancel a holiday (it stays listed, and those days become school days again) or restore it. */
export function setHolidayCancelled(schoolCode: string, id: string, cancelled: boolean) {
  const h = store.list(schoolCode).find((x) => x.id === id)
  if (!h) return
  store.update(schoolCode, (list) =>
    list.map((x) => (x.id === id ? { ...x, status: cancelled ? 'cancelled' : 'active' } : x)),
  )
  log(schoolCode, {
    action: cancelled ? 'Cancelled' : 'Updated',
    holidayId: id,
    holidayName: h.name,
    summary: `${cancelled ? 'Cancelled' : 'Restored'} ${h.category} (${holidayDates(h)})`,
    changes: [{ field: 'Status', from: cancelled ? 'Active' : 'Cancelled', to: cancelled ? 'Cancelled' : 'Active' }],
  })
}

/** Remove a holiday completely. */
export function deleteHoliday(schoolCode: string, id: string) {
  const h = store.list(schoolCode).find((x) => x.id === id)
  if (!h) return
  store.remove(schoolCode, id)
  log(schoolCode, {
    action: 'Deleted',
    holidayId: id,
    holidayName: h.name,
    summary: `Removed ${h.category} (${holidayDates(h)})`,
    changes: [{ field: 'Status', from: h.status === 'active' ? 'Active' : 'Cancelled', to: 'Deleted' }],
  })
}

export const weekDays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'] as const
export type WeekDay = (typeof weekDays)[number]

export type CalendarSettings = {
  academicYear: string
  offDays: WeekDay[]
  /** Days between reminders to parents who haven't given an absence reason; 0 means never. */
  reminderDays: number
}

export const defaultReminderDays = 0

// Saved academic year and weekly off days per school. In memory only.
let settings: Record<string, CalendarSettings> = {}
const listeners = new Set<() => void>()
const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** Off days used until the school saves its own. */
export const defaultOffDays: WeekDay[] = ['Sunday']

/** The school's weekly off days (saved, or the default). */
export function useOffDays(schoolCode: string | undefined) {
  return useCalendarSettings(schoolCode)?.offDays ?? defaultOffDays
}

/** "2026-12-20" → "Sunday" (calendar date, independent of time zone). */
export function weekDayOf(date: string): WeekDay {
  const [y, m, d] = date.split('-').map(Number)
  return weekDays[(new Date(Date.UTC(y, m - 1, d)).getUTCDay() + 6) % 7]
}

/**
 * Why there's no school on `date` ("Christmas Day", "Sunday (weekly off day)"), or null on a school day.
 * Pass the class to include holidays for only some classes; without it only whole-school holidays count.
 */
export function noSchoolReason(
  date: string,
  offDays: readonly WeekDay[],
  holidays: readonly Holiday[],
  cls?: { id: string; grade: string },
) {
  const holiday = holidays.find((h) => holidayApplies(h, date, cls))
  if (holiday) return holiday.name
  const day = weekDayOf(date)
  return offDays.includes(day) ? `${day} (weekly off day)` : null
}

/** The school's saved settings, or undefined if it has never saved any. */
export function useCalendarSettings(schoolCode: string | undefined) {
  return useSyncExternalStore(subscribe, () => (schoolCode ? settings[schoolCode] : undefined))
}

/** Save some settings; the rest keep their saved (or default) values. Also updates the school's academic year. */
export function saveCalendarSettings(schoolCode: string, value: Partial<CalendarSettings> & { academicYear: string }) {
  // TODO: call the backend instead of the in-memory store.
  const current = settings[schoolCode]
  const offDays = value.offDays ?? current?.offDays ?? defaultOffDays
  settings = {
    ...settings,
    [schoolCode]: {
      reminderDays: current?.reminderDays ?? defaultReminderDays,
      ...value,
      // Keep Monday → Sunday order whatever order they were clicked in.
      offDays: weekDays.filter((d) => offDays.includes(d)),
    },
  }
  updateSchool(schoolCode, { academicYear: value.academicYear })
  listeners.forEach((listener) => listener())
}

/** "2026-2027" → ["2025-2026", "2026-2027", "2027-2028"]. */
export function academicYearOptions(current: string) {
  const start = Number(/^(\d{4})/.exec(current)?.[1] ?? new Date().getFullYear())
  return [start - 1, start, start + 1].map((y) => `${y}-${y + 1}`)
}
