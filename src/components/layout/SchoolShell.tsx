import { useCallback, useState, type ReactNode } from 'react'
import { Link, NavLink } from 'react-router'
import logo from '../../assets/classxpro-logo.png'
import schoolLogoPlaceholder from '../../assets/school-logo-placeholder.png'
import arrowLeftIcon from '../../assets/icons/arrow-left.svg'
import logoutIcon from '../../assets/icons/logout.svg'
import type { School } from '../../data/schools'
import { useProfile } from '../../data/profileStore'
import { buttonClasses } from '../ui/Button'
import { useDrawerBehaviour, useIsDesktop } from './sidebarState'

// TODO: replace with the signed-in user once authentication exists.

/** Sections of a school's workspace; `path` is relative to /schools/:code/workspace. */
export const schoolSections = [
  { path: '', label: 'Dashboard', icon: 'dashboard' },
  { path: 'classes', label: 'Classes & Sections', icon: 'classes' },
  { path: 'teachers', label: 'Teachers', icon: 'teachers' },
  { path: 'students', label: 'Students', icon: 'students' },
  { path: 'assignments', label: 'Teacher Assignments', icon: 'assignments' },
  { path: 'holidays', label: 'Holidays', icon: 'holidays' },
  { path: 'attendance', label: 'Attendance', icon: 'attendance' },
  { path: 'reports', label: 'Reports', icon: 'reports' },
  { path: 'settings', label: 'School Settings', icon: 'settings' },
] as const

type IconName = (typeof schoolSections)[number]['icon']

export function workspacePath(code: string, section = '') {
  return `/schools/${code}/workspace${section ? `/${section}` : ''}`
}

/**
 * Layout for one school's workspace: top bar with "Back to All Schools", and a light
 * sidebar with the school's name and sections. Below `lg` the sidebar is a drawer.
 */
export function SchoolShell({ school, children }: { school: School; children: ReactNode }) {
  const currentUserEmail = useProfile().email
  const isDesktop = useIsDesktop()
  // Starts closed on every page, so following a link closes it.
  const [drawerOpen, setDrawerOpen] = useState(false)
  const drawerShown = drawerOpen && !isDesktop
  const closeDrawer = useCallback(() => setDrawerOpen(false), [])
  useDrawerBehaviour(drawerShown, closeDrawer)

  return (
    <div className="min-h-screen bg-canvas">
      <header className="sticky top-0 z-40 flex h-header items-center justify-between gap-3 border-b border-line bg-surface pr-4 pl-2 lg:pr-7 lg:pl-0">
        <div className="flex min-w-0 items-center gap-1.5 lg:gap-0">
          <button
            type="button"
            onClick={() => setDrawerOpen((open) => !open)}
            aria-controls="school-sidebar"
            aria-expanded={drawerOpen}
            aria-label={drawerOpen ? 'Close menu' : 'Open menu'}
            className="flex size-9 shrink-0 items-center justify-center rounded-control text-copy hover:bg-segment focus-visible:outline-2 focus-visible:outline-primary lg:hidden"
          >
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
              <path
                d={drawerOpen ? 'M5 5l10 10M15 5L5 15' : 'M3.5 5.5h13M3.5 10h13M3.5 14.5h13'}
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
            </svg>
          </button>
          <Link
            to="/dashboard"
            aria-label="ClassXpro – go to Dashboard"
            className="mr-2 shrink-0 rounded-control [-webkit-tap-highlight-color:transparent] focus-visible:outline-2 focus-visible:outline-primary lg:mr-0 lg:flex lg:w-sidebar lg:justify-center"
          >
            <img src={logo} alt="" className="h-5 w-auto lg:h-9" />
          </Link>
          <Link
            to="/schools"
            aria-label="Back to All Schools"
            className={`${buttonClasses({ variant: 'secondary', size: 'sm' })} max-sm:hidden`}
          >
            <span className="flex size-4.5 items-center justify-center">
              <img src={arrowLeftIcon} alt="" className="-rotate-90" />
            </span>
            Back to All Schools
          </Link>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <span className="hidden text-caption text-muted md:inline">{currentUserEmail}</span>
          {/* TODO: clear the session here once authentication exists. */}
          <Link to="/" className={buttonClasses({ variant: 'secondary', size: 'sm' })}>
            <span className="flex size-4.5 items-center justify-center">
              <img src={logoutIcon} alt="" />
            </span>
            Logout
          </Link>
        </div>
      </header>

      <div className="flex">
        {drawerShown && (
          <div
            aria-hidden="true"
            onClick={closeDrawer}
            className="fixed inset-0 top-header z-20 bg-overlay lg:hidden"
          />
        )}

        <aside
          id="school-sidebar"
          inert={!isDesktop && !drawerOpen}
          className={`fixed top-header bottom-0 left-0 z-30 w-sidebar shrink-0 overflow-y-auto border-r border-line bg-surface px-3 pt-4 pb-6 transition-[translate] duration-200 lg:sticky lg:bottom-auto lg:h-[calc(100vh-var(--spacing-header))] lg:translate-x-0 ${drawerOpen ? 'translate-x-0' : '-translate-x-full'}`}
        >
          {/* On phones the top-bar button is hidden, so offer the way back here. */}
          <Link
            to="/schools"
            className={`${buttonClasses({ variant: 'secondary', size: 'sm' })} mb-4 w-full sm:hidden!`}
          >
            <span className="flex size-4.5 items-center justify-center">
              <img src={arrowLeftIcon} alt="" className="-rotate-90" />
            </span>
            Back to All Schools
          </Link>
          <div className="border-b border-line-strong px-2 pb-3">
            <p className="text-caption text-copy">School Administration</p>
            <div className="mt-2 flex min-w-0 items-center gap-2.5">
              <img
                src={school.logo ?? schoolLogoPlaceholder}
                alt=""
                className="size-7.5 shrink-0 rounded-sm border border-line bg-surface object-contain"
              />
              <p className="truncate text-body font-medium text-ink">{school.name}</p>
            </div>
          </div>
          <nav aria-label={`${school.name} sections`} className="mt-6 flex flex-col gap-0.5">
            {schoolSections.map((section) => (
              <NavLink
                key={section.path}
                to={workspacePath(school.code, section.path)}
                end={section.path === ''} // Dashboard only; other sections stay lit on their sub-pages
                className={({ isActive }) =>
                  `flex h-nav-item items-center gap-2.5 rounded-control px-2.5 text-body font-medium whitespace-nowrap transition-colors ${isActive ? 'bg-primary-50 text-primary' : 'text-copy hover:bg-subtle'}`
                }
              >
                <SectionIcon name={section.icon} />
                {section.label}
              </NavLink>
            ))}
          </nav>
        </aside>

        <main className="min-w-0 flex-1 px-4 pt-6 pb-10 sm:px-6 lg:px-9 lg:pt-8 lg:pb-12">{children}</main>
      </div>
    </div>
  )
}

/** Outline icons for the school sections; they take the link's text colour. */
function SectionIcon({ name }: { name: IconName }) {
  const paths: Record<IconName, ReactNode> = {
    dashboard: (
      <>
        <rect x="3" y="3" width="7" height="9" rx="2" />
        <rect x="14" y="3" width="7" height="5" rx="2" />
        <rect x="14" y="12" width="7" height="9" rx="2" />
        <rect x="3" y="16" width="7" height="5" rx="2" />
      </>
    ),
    classes: (
      <>
        <path d="M12 6.5C10 5 7 4.5 3.5 5v13c3.5-.5 6.5 0 8.5 1.5 2-1.5 5-2 8.5-1.5V5C17 4.5 14 5 12 6.5Z" />
        <path d="M12 6.5v13" />
      </>
    ),
    teachers: (
      <>
        <rect x="9" y="3.5" width="12" height="10" rx="1.5" />
        <circle cx="5" cy="9" r="2" />
        <path d="M2 20.5v-3.5a3 3 0 0 1 6 0l4-2.5M12 13.5l-1 7M17 13.5l1 7" />
      </>
    ),
    students: (
      <>
        <circle cx="9" cy="8" r="3.25" />
        <path d="M3 20c0-3.3 2.7-5.5 6-5.5s6 2.2 6 5.5" />
        <path d="M15.5 4.9a3.25 3.25 0 0 1 0 6.2M18 14.8c1.8.8 3 2.6 3 5.2" />
      </>
    ),
    assignments: (
      <>
        <circle cx="10" cy="7.5" r="3.5" />
        <path d="M3.5 20.5c0-3.6 2.9-6.5 6.5-6.5 1.3 0 2.4.4 3.4 1" />
        <path d="m15 18.5 2 2 4-4.5" />
      </>
    ),
    holidays: (
      <>
        <rect x="3.5" y="5" width="17" height="15.5" rx="2.5" />
        <path d="M8 3v4M16 3v4M3.5 10h17M8 14h8M8 17.5h5" />
      </>
    ),
    attendance: (
      <>
        <rect x="5" y="4.5" width="14" height="17" rx="2" />
        <path d="M9 3h6v3H9zM9 13l2 2 4-4.5" />
      </>
    ),
    reports: (
      <>
        <rect x="3" y="5" width="18" height="14" rx="2.5" />
        <circle cx="8.5" cy="11" r="2" />
        <path d="M5.5 16c.5-1.5 1.6-2.25 3-2.25s2.5.75 3 2.25M14 10h4M14 13.5h3" />
      </>
    ),
    settings: (
      <>
        <circle cx="12" cy="12" r="3" />
        <path d="M12 2.75 14 5l3-.5.9 2.9 2.6 1.6-1 2.9 1 2.9-2.6 1.6-.9 2.9-3-.5-2 2.25L10 19l-3 .5-.9-2.9-2.6-1.6 1-2.9-1-2.9 2.6-1.6L6.9 4.5l3 .5 2.1-2.25Z" />
      </>
    ),
  }
  return (
    <svg
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="shrink-0"
    >
      {paths[name]}
    </svg>
  )
}
