import { useCallback, useState, type ReactNode } from 'react'
import { Link, NavLink } from 'react-router'
import logo from '../../assets/classxpro-logo.png'
import logoMark from '../../assets/classxpro-mark.png'
import logoutIcon from '../../assets/icons/logout.svg'
import navDashboardIcon from '../../assets/icons/nav-dashboard.svg'
import navPrincipalsIcon from '../../assets/icons/nav-principals.svg'
import navProfileIcon from '../../assets/icons/nav-profile.svg'
import navSchoolIcon from '../../assets/icons/nav-school.svg'
import navSettingsIcon from '../../assets/icons/nav-settings.svg'
import { useProfile } from '../../data/profileStore'
import { buttonClasses } from '../ui/Button'
import { toggleSidebar, useDrawerBehaviour, useIsDesktop, useSidebarCollapsed } from './sidebarState'

// TODO: replace with the signed-in user once authentication exists.

const navSections = [
  {
    heading: 'Main Menu',
    items: [
      { to: '/dashboard', label: 'Dashboard', icon: navDashboardIcon },
      { to: '/schools', label: 'School Management', icon: navSchoolIcon },
      { to: '/principals', label: 'Principal Management', icon: navPrincipalsIcon },
    ],
  },
  {
    heading: 'Settings',
    items: [
      { to: '/profile', label: 'My Profile', icon: navProfileIcon },
      { to: '/settings', label: 'Account Settings', icon: navSettingsIcon },
    ],
  },
]

type AppShellProps = {
  /** Current page name, shown in the top-bar breadcrumb. */
  title: string
  children: ReactNode
}

/**
 * Top bar + white sidebar used by every signed-in page.
 * Desktop (lg+): the sidebar is always shown and can collapse to an icon rail.
 * Smaller screens: the sidebar is a slide-in drawer opened from the top bar.
 */
export function AppShell({ title, children }: AppShellProps) {
  const currentUserEmail = useProfile().email
  const isDesktop = useIsDesktop()
  const collapsed = useSidebarCollapsed()
  // The drawer starts closed on every page, so following a link closes it.
  const [drawerOpen, setDrawerOpen] = useState(false)
  const drawerShown = drawerOpen && !isDesktop
  // Collapsing is a desktop feature; the drawer always shows full labels.
  const rail = collapsed && isDesktop

  const closeDrawer = useCallback(() => setDrawerOpen(false), [])
  useDrawerBehaviour(drawerShown, closeDrawer)

  const toggleLabel = isDesktop
    ? collapsed
      ? 'Expand sidebar'
      : 'Collapse sidebar'
    : drawerOpen
      ? 'Close menu'
      : 'Open menu'

  return (
    <div className="min-h-screen bg-canvas">
      <header className="sticky top-0 z-40 flex h-header items-center justify-between gap-3 border-b border-line bg-surface pr-4 pl-2 lg:pr-9">
        <div className="flex min-w-0 items-center gap-1.5">
          <button
            type="button"
            onClick={() => (isDesktop ? toggleSidebar() : setDrawerOpen((open) => !open))}
            aria-controls="app-sidebar"
            aria-expanded={isDesktop ? !collapsed : drawerOpen}
            aria-label={toggleLabel}
            title={toggleLabel}
            className="flex size-9 shrink-0 items-center justify-center rounded-control text-copy transition-colors hover:bg-segment hover:text-ink focus-visible:outline-2 focus-visible:outline-primary"
          >
            {isDesktop ? (
              <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
                <rect x="2.75" y="3.75" width="14.5" height="12.5" rx="2.25" stroke="currentColor" strokeWidth="1.5" />
                <path d="M7.5 4v12" stroke="currentColor" strokeWidth="1.5" />
                <path
                  d={collapsed ? 'M11 8l2 2-2 2' : 'M13 8l-2 2 2 2'}
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            ) : (
              <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
                <path
                  d={drawerOpen ? 'M5 5l10 10M15 5L5 15' : 'M3.5 5.5h13M3.5 10h13M3.5 14.5h13'}
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                />
              </svg>
            )}
          </button>
          {/* Phones/tablets: the sidebar logo is hidden in the drawer, so show it here. */}
          <Link
            to="/dashboard"
            aria-label="ClassXpro – go to Dashboard"
            className="mr-2 ml-1 shrink-0 rounded-control [-webkit-tap-highlight-color:transparent] focus-visible:outline-2 focus-visible:outline-primary lg:hidden"
          >
            <img src={logo} alt="" className="h-5 w-auto" />
          </Link>
          <p className="truncate text-body tracking-label text-copy">
            <span className="hidden font-semibold text-ink lg:inline">ClassXpro School ERP / </span>
            {title}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <span className="hidden text-caption text-muted sm:inline">{currentUserEmail}</span>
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
        {/* Backdrop behind the mobile drawer */}
        {drawerShown && (
          <div
            aria-hidden="true"
            onClick={() => setDrawerOpen(false)}
            className="fixed inset-0 top-header z-20 bg-overlay lg:hidden"
          />
        )}

        <aside
          id="app-sidebar"
          // Hidden from keyboard and screen readers while the drawer is off-screen.
          inert={!isDesktop && !drawerOpen}
          className={`fixed top-header bottom-0 left-0 z-30 w-sidebar shrink-0 overflow-x-hidden overflow-y-auto border-r border-line bg-surface px-2.5 pt-6 pb-6 transition-[translate,width] duration-200 lg:sticky lg:bottom-auto lg:h-[calc(100vh-var(--spacing-header))] lg:translate-x-0 ${drawerOpen ? 'translate-x-0' : '-translate-x-full'} ${rail ? 'lg:w-sidebar-collapsed' : ''}`}
        >
          {/* Fixed-height slot so the nav doesn't jump when the logo shrinks. */}
          <div className={`flex h-11 items-center ${rail ? 'justify-center' : 'px-2'}`}>
            <Link
              to="/dashboard"
              aria-label="ClassXpro – go to Dashboard"
              className="flex items-center rounded-control [-webkit-tap-highlight-color:transparent] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              <img src={rail ? logoMark : logo} alt="" className={rail ? 'size-9 object-contain' : 'h-11 w-auto'} />
            </Link>
          </div>
          <nav className="mt-5 flex flex-col">
            {navSections.map((section, i) => (
              <div key={section.heading} className={i > 0 ? 'mt-4 border-t border-line pt-4' : ''}>
                <p
                  className={`mb-2 px-2 text-caption font-semibold tracking-wide text-copy uppercase ${rail ? 'sr-only' : ''}`}
                >
                  {section.heading}
                </p>
                <div className="flex flex-col gap-1.5">
                  {section.items.map((item) => (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      title={rail ? item.label : undefined}
                      className={({ isActive }) =>
                        `group flex h-11 items-center gap-3 rounded-card text-body font-medium whitespace-nowrap transition-colors ${rail ? 'justify-center px-0' : 'px-2.5'} ${isActive ? 'active bg-linear-to-r from-primary to-[#3b82f6] text-white shadow-[0_4px_12px_rgb(27_91_196/0.25)]' : 'text-copy hover:bg-subtle hover:text-ink'}`
                      }
                    >
                      <span className="flex size-8 shrink-0 items-center justify-center rounded-control bg-primary-50 text-primary group-[.active]:bg-white/20 group-[.active]:text-white">
                        {/* The icon file is used as a mask so it takes the text colour. */}
                        <span
                          aria-hidden="true"
                          className="size-4.5 bg-current"
                          style={{
                            mask: `url("${item.icon}") center / contain no-repeat`,
                            WebkitMask: `url("${item.icon}") center / contain no-repeat`,
                          }}
                        />
                      </span>
                      <span className={rail ? 'sr-only' : ''}>{item.label}</span>
                    </NavLink>
                  ))}
                </div>
              </div>
            ))}
          </nav>
        </aside>

        <main className="min-w-0 flex-1 px-4 pt-6 pb-10 sm:px-6 lg:pt-8 lg:pr-9 lg:pb-12 lg:pl-12">{children}</main>
      </div>
    </div>
  )
}

type PageHeaderProps = {
  title: string
  description?: ReactNode
  actions?: ReactNode
}

export function PageHeader({ title, description, actions }: PageHeaderProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-4">
      <div className="min-w-0">
        <h1 className="text-title font-semibold text-ink">{title}</h1>
        {description && <p className="mt-1 text-body text-copy">{description}</p>}
      </div>
      {actions && <div className="flex w-full flex-wrap gap-3 sm:w-auto">{actions}</div>}
    </div>
  )
}
