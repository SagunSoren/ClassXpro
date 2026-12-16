import type { ReactNode } from 'react'
import { Link, NavLink } from 'react-router'
import logo from '../../assets/classxpro-logo.png'
import logoutIcon from '../../assets/icons/logout.svg'
import navDashboardIcon from '../../assets/icons/nav-dashboard.svg'
import navPrincipalsIcon from '../../assets/icons/nav-principals.svg'
import navProfileIcon from '../../assets/icons/nav-profile.svg'
import navReportsIcon from '../../assets/icons/nav-reports.svg'
import navSchoolIcon from '../../assets/icons/nav-school.svg'
import navSettingsIcon from '../../assets/icons/nav-settings.svg'
import { buttonClasses } from '../ui/Button'

// TODO: replace with the signed-in user once authentication exists.
const currentUserEmail = 'admin@admin.com'

const navItems = [
  { to: '/dashboard', label: 'Dashboard', icon: navDashboardIcon },
  { to: '/schools', label: 'School Management', icon: navSchoolIcon },
  { to: '/principals', label: 'Principal Management', icon: navPrincipalsIcon },
  { to: '/reports', label: 'Attendance & Reports', icon: navReportsIcon },
  { to: '/profile', label: 'My Profile', icon: navProfileIcon },
  { to: '/settings', label: 'Account Settings', icon: navSettingsIcon },
]

type AppShellProps = {
  /** Current page name, shown in the top-bar breadcrumb. */
  title: string
  children: ReactNode
}

/** Top bar + dark sidebar used by every signed-in page. */
export function AppShell({ title, children }: AppShellProps) {
  return (
    <div className="min-h-screen bg-canvas">
      <header className="sticky top-0 z-10 flex h-header items-center justify-between border-b border-line bg-surface pr-9 pl-4">
        <p className="text-body tracking-label text-ink">
          <span className="font-semibold">ClassXpro School ERP / </span>
          <span className="text-copy">{title}</span>
        </p>
        <div className="flex items-center gap-2">
          <span className="text-caption text-muted">{currentUserEmail}</span>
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
        <aside className="sticky top-header h-[calc(100vh-var(--spacing-header))] w-sidebar shrink-0 overflow-y-auto bg-sidebar px-4 pt-6">
          <Link
            to="/dashboard"
            aria-label="ClassXpro – go to Dashboard"
            className="flex h-13 items-center rounded-card bg-surface px-2 shadow-card [-webkit-tap-highlight-color:transparent] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            <img src={logo} alt="" className="h-9.5 w-full object-contain" />
          </Link>
          <nav className="mt-8.25 flex flex-col gap-1 border-t border-line-strong pt-3">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `flex h-nav-item items-center gap-2.25 rounded-control px-3.5 text-body font-medium text-sidebar-text transition-colors ${isActive ? 'bg-primary' : 'hover:bg-white/5'}`
                }
              >
                <span className="flex size-6 shrink-0 items-center justify-center">
                  <img src={item.icon} alt="" />
                </span>
                {item.label}
              </NavLink>
            ))}
          </nav>
        </aside>

        <main className="min-w-0 flex-1 pt-8 pr-9 pb-12 pl-12">{children}</main>
      </div>
    </div>
  )
}

type PageHeaderProps = {
  title: string
  description: string
  actions?: ReactNode
}

export function PageHeader({ title, description, actions }: PageHeaderProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-4">
      <div>
        <h1 className="text-title font-semibold text-ink">{title}</h1>
        <p className="mt-1 text-body text-copy">{description}</p>
      </div>
      {actions && <div className="flex gap-3">{actions}</div>}
    </div>
  )
}
