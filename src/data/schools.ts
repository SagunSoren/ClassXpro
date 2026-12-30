// Sample data from the Figma designs. Replace with API data once there is a backend.

import calcuttaInternationalLogo from '../assets/schools/calcutta-international.webp'
import heritageLogo from '../assets/schools/heritage.webp'
import laMartiniereLogo from '../assets/schools/la-martiniere.webp'
import stXaviersLogo from '../assets/schools/st-xaviers.webp'

export type SchoolStatus = 'active' | 'inactive'

export type PrincipalAccount = {
  name: string
  email: string
  status: SchoolStatus
  created: string
  qualification?: string
  phone?: string
}

export type School = {
  code: string
  name: string
  /** Uploaded logo URL; the placeholder crest is shown when missing. */
  logo?: string
  address: string
  contactPerson: string
  phone: string
  email: string
  weeklyOffDays: string
  academicYear: string
  status: SchoolStatus
  /** e.g. CBSE, ICSE, WBBSE. */
  board?: string
  affiliationNumber?: string
  establishedYear?: string
  website?: string
  director?: { name: string; designation: string; email: string; phone: string; qualification?: string }
  principals: PrincipalAccount[]
  summary: {
    classesAndSections: number
    teachers: number
    students: number
    absenceReminderDays: number
  }
}

export const schools: School[] = [
  {
    code: 'THS01',
    name: 'The Heritage School',
    logo: heritageLogo,
    address: '994, West Chowbaga Rd, Anandapur, East Kolkata, Kolkata 700107',
    contactPerson: 'Rakesh Mehta',
    phone: '+91 98300 11201',
    email: 'office@heritageschool.edu',
    weeklyOffDays: 'Sunday',
    academicYear: '2026-2027',
    status: 'active',
    board: 'CISCE (ICSE / ISC), IGCSE & IBDP',
    affiliationNumber: 'WB240',
    establishedYear: '2001',
    website: 'https://www.theheritageschool.org',
    director: {
      name: 'Shri Vikram Swarup',
      designation: 'Chairman, School Management Committee',
      email: 'chairman@heritageschool.edu',
      phone: '+91 33 2443 0450',
      qualification: 'Kalyan Bharti Trust Leadership',
    },
    principals: [
      {
        name: 'Dr. Kavita Rao',
        email: 'principal@heritageschool.edu',
        status: 'active',
        created: '2026-04-01',
        qualification: 'M.A., B.Ed.',
        phone: '+91 33 2443 0452',
      },
    ],
    summary: { classesAndSections: 18, teachers: 22, students: 220, absenceReminderDays: 3 },
  },
  {
    code: 'CIS02',
    name: 'Calcutta International School',
    logo: calcuttaInternationalLogo,
    address: '724, Eastern Metropolitan Bypass, Anandapur, Kolkata 700107',
    contactPerson: 'Sunita Deshmukh',
    phone: '+91 98300 11202',
    email: 'admin@calcuttainternational.edu',
    weeklyOffDays: 'Saturday, Sunday',
    academicYear: '2026-2027',
    status: 'active',
    board: 'CISCE (ICSE / ISC)',
    affiliationNumber: 'WB057',
    establishedYear: '1953',
    website: 'https://www.calcuttainternational.edu',
    director: {
      name: 'Mrs. Rupa Banerjee',
      designation: 'Director of Education',
      email: 'director@calcuttainternational.edu',
      phone: '+91 33 2443 1200',
      qualification: 'M.Sc., M.Ed.',
    },
    principals: [
      {
        name: 'Arjun Nair',
        email: 'principal@calcuttainternational.edu',
        status: 'active',
        created: '2026-04-01',
        qualification: 'M.Sc., B.Ed.',
        phone: '+91 33 2443 1202',
      },
    ],
    summary: { classesAndSections: 14, teachers: 17, students: 185, absenceReminderDays: 3 },
  },
  {
    code: 'SXC03',
    name: "St. Xavier's Collegiate School",
    logo: stXaviersLogo,
    address: '30, Park St, Mullick Bazar, Park Street area, Kolkata 700016',
    contactPerson: 'Fr. Joseph Dsouza',
    phone: '+91 98300 11203',
    email: 'office@stxavierscollegiate.edu',
    weeklyOffDays: 'Sunday',
    academicYear: '2026-2027',
    status: 'active',
    board: 'CISCE (ICSE / ISC)',
    affiliationNumber: 'WB018',
    establishedYear: '1860',
    website: 'https://www.stxavierscollegiate.edu',
    director: {
      name: 'Fr. Dominic Savio',
      designation: 'Rector',
      email: 'rector@stxavierscollegiate.edu',
      phone: '+91 33 2255 1100',
      qualification: 'Ph.D. (Theology)',
    },
    principals: [
      {
        name: 'Vikram Sen',
        email: 'principal@stxavierscollegiate.edu',
        status: 'active',
        created: '2026-04-01',
        qualification: 'M.A., M.Ed.',
        phone: '+91 33 2255 1102',
      },
    ],
    summary: { classesAndSections: 20, teachers: 26, students: 260, absenceReminderDays: 2 },
  },
  {
    code: 'LMG04',
    name: 'La Martiniere for Girls',
    logo: laMartiniereLogo,
    address: 'Minto Park, Rawdon St, beside Birla Planetarium, Elgin, Kolkata 700017',
    contactPerson: 'Neha Kapoor',
    phone: '+91 98300 11204',
    email: 'contact@lamartinieregirls.edu',
    weeklyOffDays: 'Sunday',
    academicYear: '2026-2027',
    status: 'active',
    board: 'CISCE (ICSE / ISC)',
    affiliationNumber: 'WB022',
    establishedYear: '1836',
    website: 'https://www.lamartinieregirls.edu',
    director: {
      name: 'Mrs. Sharmila Roy',
      designation: 'Secretary, Board of Governors',
      email: 'secretary@lamartinieregirls.edu',
      phone: '+91 33 2287 1300',
      qualification: 'M.A., LL.B.',
    },
    principals: [
      {
        name: 'Anjali Ghosh',
        email: 'principal@lamartinieregirls.edu',
        status: 'active',
        created: '2026-04-01',
        qualification: 'M.A., B.Ed.',
        phone: '+91 33 2287 1302',
      },
    ],
    summary: { classesAndSections: 12, teachers: 15, students: 150, absenceReminderDays: 2 },
  },
]
