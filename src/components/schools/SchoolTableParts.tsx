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

/** "Open →" button that goes to a school's workspace. */
export function OpenSchoolLink({ code, name }: { code: string; name: string }) {
  return (
    <Link
      to={`/schools/${code}`}
      className={`${buttonClasses({ variant: 'soft', size: 'sm' })} w-[85px]`}
      aria-label={`Open ${name}`}
    >
      Open
      <span className="flex size-3.75 items-center justify-center">
        <img src={arrowRightSmIcon} alt="" className="rotate-90" />
      </span>
    </Link>
  )
}
