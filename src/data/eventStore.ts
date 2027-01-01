// Events and notices shown on a school's dashboard and Events page. Replace with API data once there is a backend.
import type { HolidayScope } from './holidayStore'
import { createSchoolListStore } from './schoolListStore'

export type SchoolEvent = {
  id: string
  title: string
  /** YYYY-MM-DD */
  date: string
  /** HH:MM, 24-hour; empty if not set. */
  startTime: string
  endTime: string
  /** Empty if not set. */
  venue: string
  description: string
  /** Who the event is for; the same choices as holidays. New events are for the entire school. */
  audience: HolidayScope
  /** Uploaded notice or circular. The URL only lasts for this session. TODO: upload to the backend. */
  document?: { name: string; url: string }
}
export const noticeCategories = [
  'General',
  'Academic',
  'Examination',
  'Holiday',
  'Event',
  'Fees',
  'Transport',
  'Urgent',
] as const
export type NoticeCategory = (typeof noticeCategories)[number]

export type Notice = {
  id: string
  title: string
  /** Publication date, YYYY-MM-DD. A future date means it is scheduled. */
  published: string
  category: NoticeCategory
  message: string
  /** Who it is for. The pop-up has no choice yet, so new notices are for the entire school. */
  audience: HolidayScope
  /** Uploaded circular. The URL only lasts for this session. TODO: upload to the backend. */
  document?: { name: string; url: string }
  /** Who created it and when ("YYYY-MM-DD HH:MM"). */
  by: string
  createdAt: string
}

const everyone: HolidayScope = { kind: 'all' }
const sampleEvents: SchoolEvent[] = [
  {
    id: 'ev1',
    title: 'Annual Science & Robotics Exhibition',
    date: '2026-12-19',
    startTime: '09:30',
    endTime: '14:00',
    venue: 'School Auditorium',
    description:
      'Students present working models and experiments in the main auditorium. Parents are welcome to visit.',
    audience: everyone,
  },
  {
    id: 'ev2',
    title: 'Winter Sports Day Trials',
    date: '2026-12-22',
    startTime: '08:30',
    endTime: '12:30',
    venue: 'Main Playground',
    description: 'Trials for the relay, long jump and 100 m sprint teams. Wear sports uniform.',
    audience: { kind: 'range', from: 3, to: 5 },
  },
  {
    id: 'ev4',
    title: 'Annual Prize Distribution Ceremony',
    date: '2027-01-08',
    startTime: '10:00',
    endTime: '13:00',
    venue: 'School Auditorium',
    description: 'Prizes for academics, sports and co-curricular achievements. Parents of prize winners are invited.',
    audience: everyone,
  },
  {
    id: 'ev3',
    title: 'Republic Day Rehearsal',
    date: '2027-01-20',
    startTime: '08:00',
    endTime: '10:00',
    venue: 'Assembly Ground',
    description: 'Full dress rehearsal for the Republic Day parade and cultural programme.',
    audience: everyone,
  },
]

const sampleNotices: Notice[] = [
  {
    id: 'nt1',
    title: 'Winter Uniform Advisory',
    published: '2026-12-14',
    category: 'General',
    message: 'All students are requested to wear full winter uniform starting Monday, 21 December 2026.',
    audience: everyone,
    by: 'Mrs. Seema Sapru',
    createdAt: '2026-12-14 09:00',
  },
  {
    id: 'nt2',
    title: 'Parent-Teacher Interaction Schedule',
    published: '2026-12-12',
    category: 'Academic',
    message: 'Parent-teacher meetings for all classes will be held on Saturday, 19 December 2026, from 9:00 to 12:00.',
    audience: everyone,
    by: 'Mrs. Seema Sapru',
    createdAt: '2026-12-12 10:30',
  },
  {
    id: 'nt3',
    title: 'Revised School Timings for January',
    published: '2026-12-08',
    category: 'General',
    message: 'From 4 January 2027, school will run from 8:30 to 14:00 because of the cold weather.',
    audience: everyone,
    by: 'Mrs. Seema Sapru',
    createdAt: '2026-12-08 11:15',
  },
  {
    id: 'nt4',
    title: 'Unit Test Timetable',
    published: '2027-01-10',
    category: 'Examination',
    message: 'Unit tests for classes 1 to 5 begin on 18 January 2027. The full timetable is attached to this notice.',
    audience: everyone,
    by: 'Mrs. Seema Sapru',
    createdAt: '2026-12-30 16:40',
  },
  {
    id: 'nt5',
    title: 'Republic Day Celebration Circular',
    published: '2027-01-22',
    category: 'Event',
    message: 'Students must report by 7:45 on 26 January 2027 in full school uniform for the flag hoisting ceremony.',
    audience: everyone,
    by: 'Mrs. Seema Sapru',
    createdAt: '2026-12-30 16:45',
  },
]

const store = createSchoolListStore(sampleEvents)
export const useEvents = store.useList
export const deleteEvent = store.remove

let nextId = 1
export function addEvent(schoolCode: string, event: Omit<SchoolEvent, 'id'>) {
  store.add(schoolCode, [{ ...event, id: `ev-${Date.now().toString(36)}-${nextId++}` }])
}
export function updateEvent(schoolCode: string, id: string, changes: Omit<SchoolEvent, 'id'>) {
  store.update(schoolCode, (list) => list.map((e) => (e.id === id ? { ...e, ...changes } : e)))
}

/** "09:30 – 14:00", "From 09:30", or "All day" when no times are set. */
export const eventTime = (e: Pick<SchoolEvent, 'startTime' | 'endTime'>) =>
  e.startTime && e.endTime
    ? `${e.startTime} – ${e.endTime}`
    : e.startTime
      ? `From ${e.startTime}`
      : e.endTime
        ? `Until ${e.endTime}`
        : 'All day'

/** Sort by date, then start time. */
export const byWhen = (a: SchoolEvent, b: SchoolEvent) =>
  a.date.localeCompare(b.date) || a.startTime.localeCompare(b.startTime)

/** Events on or after `fromDate` (YYYY-MM-DD), soonest first. */
export function upcomingEvents(events: readonly SchoolEvent[], fromDate: string, limit = 2) {
  return events
    .filter((e) => e.date >= fromDate)
    .sort(byWhen)
    .slice(0, limit)
}

const noticeStore = createSchoolListStore(sampleNotices)
export const useNotices = noticeStore.useList
export const deleteNotice = noticeStore.remove
export function addNotice(schoolCode: string, notice: Omit<Notice, 'id'>) {
  noticeStore.add(schoolCode, [{ ...notice, id: `nt-${Date.now().toString(36)}-${nextId++}` }])
}

/** Notices already published by `today`, newest first. */
export function latestNotices(notices: readonly Notice[], today: string, limit = 2) {
  return notices
    .filter((n) => n.published <= today)
    .sort((a, b) => b.published.localeCompare(a.published) || b.createdAt.localeCompare(a.createdAt))
    .slice(0, limit)
}
