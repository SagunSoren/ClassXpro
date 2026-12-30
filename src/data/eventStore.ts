// Sample events and notices shown on a school's dashboard. Replace with API data once there is a backend.

export type SchoolEvent = { id: string; title: string; date: string; time: string; venue: string }
export type Notice = { id: string; title: string; published: string }

const sampleEvents: SchoolEvent[] = [
  {
    id: 'ev1',
    title: 'Annual Science & Robotics Exhibition',
    date: '2026-12-19',
    time: '09:30 – 14:00',
    venue: 'School Auditorium',
  },
  { id: 'ev2', title: 'Winter Sports Day Trials', date: '2026-12-22', time: '08:30 – 12:30', venue: 'Main Playground' },
  {
    id: 'ev4',
    title: 'Annual Prize Distribution Ceremony',
    date: '2027-01-08',
    time: '10:00 – 13:00',
    venue: 'School Auditorium',
  },
  { id: 'ev3', title: 'Republic Day Rehearsal', date: '2027-01-20', time: '08:00 – 10:00', venue: 'Assembly Ground' },
]

const sampleNotices: Notice[] = [
  { id: 'nt1', title: 'Winter Uniform Advisory', published: '2026-12-14' },
  { id: 'nt2', title: 'Parent-Teacher Interaction Schedule', published: '2026-12-12' },
  { id: 'nt3', title: 'Revised School Timings for January', published: '2026-12-08' },
]

/** Events on or after `fromDate` (YYYY-MM-DD), soonest first. */
export function upcomingEvents(schoolCode: string, fromDate: string, limit = 2) {
  void schoolCode // every school shares the sample list for now
  return sampleEvents.filter((e) => e.date >= fromDate).slice(0, limit)
}

/** Newest notices first. */
export function latestNotices(schoolCode: string, limit = 2) {
  void schoolCode
  return [...sampleNotices].sort((a, b) => b.published.localeCompare(a.published)).slice(0, limit)
}
