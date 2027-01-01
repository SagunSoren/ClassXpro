import { useSyncExternalStore } from 'react'
import { createSchoolListStore } from './schoolListStore'
import { updateSchool } from './schoolStore'

export type HolidayType = 'Public Holiday' | 'School Holiday' | 'Festival'

export type Holiday = {
  id: string
  /** ISO date, e.g. "2026-12-25". */
  date: string
  name: string
  type: HolidayType
  description: string
}

// TODO: sample data until there is a backend; every school starts with these.
const sampleHolidays: Holiday[] = [
  {
    id: 'christmas-2026',
    date: '2026-12-25',
    name: 'Christmas Day',
    type: 'Public Holiday',
    description: 'Annual Christmas holiday',
  },
  {
    id: 'republic-day-2027',
    date: '2027-01-26',
    name: 'Republic Day',
    type: 'Public Holiday',
    description: 'National holiday',
  },
]

const store = createSchoolListStore(sampleHolidays)
export const useHolidays = store.useList
export const deleteHoliday = store.remove
export const addHolidays = store.add
export const upsertHolidays = store.upsert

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

/** Why there's no school on `date` ("Christmas Day", "Sunday (weekly off day)"), or null on a school day. */
export function noSchoolReason(date: string, offDays: readonly WeekDay[], holidays: readonly Holiday[]) {
  const holiday = holidays.find((h) => h.date === date)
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
