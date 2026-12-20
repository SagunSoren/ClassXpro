import { Link } from 'react-router'
import arrowRightSmIcon from '../../assets/icons/arrow-right-sm.svg'
import schoolLogo from '../../assets/school-logo-placeholder.png'
import { buttonClasses } from '../ui/Button'

/** Logo, school name and a small sub-line (contact or address). */
export function SchoolIdentity({ name, detail, logo }: { name: string; detail: string; logo?: string }) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <img
        src={logo ?? schoolLogo}
        alt=""
        className="size-9 shrink-0 rounded-control border border-line bg-surface object-contain"
      />
      <div className="min-w-0">
        <p className="truncate text-body font-medium text-ink">{name}</p>
        <p className="truncate text-micro">{detail}</p>
      </div>
    </div>
  )
}

/** "Open →" button; goes to the school's page unless `to` says otherwise. */
export function OpenSchoolLink({
  code,
  name,
  // Open = the school's administration workspace.
  to = `/schools/${code}/workspace`,
  className = 'w-[85px]',
  size = 'sm',
}: {
  code: string
  name: string
  to?: string
  /** Width classes; defaults to the design's fixed 85px. */
  className?: string
  /** `xs` is the compact version used in phone lists. */
  size?: 'xs' | 'sm'
}) {
  return (
    <Link
      to={to}
      className={`${buttonClasses({ variant: 'soft', size })} ${className}`}
      aria-label={`Open ${name}`}
    >
      Open
      <span className="flex size-3.75 items-center justify-center">
        <img src={arrowRightSmIcon} alt="" className="rotate-90" />
      </span>
    </Link>
  )
}

/** Bin icon for Delete buttons; colour follows the button's text colour. */
export function TrashIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path
        d="M2.5 4h11M6.5 4V2.75h3V4M4 4l.6 8.6a1 1 0 0 0 1 .9h4.8a1 1 0 0 0 1-.9L12 4M6.75 6.75v4M9.25 6.75v4"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}
