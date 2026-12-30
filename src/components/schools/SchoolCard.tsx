import { Link } from 'react-router'
import schoolLogo from '../../assets/school-logo-placeholder.png'
import type { School } from '../../data/schools'
import { StatusDot } from '../ui/StatusDot'
import { TrashIcon } from './SchoolTableParts'

/** School tile: logo, status, name, address, Manage School and Open. Used on the Dashboard and School Management. */
export function SchoolCard({ school, onDelete }: { school: School; onDelete?: () => void }) {
  return (
    <li className="relative flex flex-col rounded-card border border-line bg-surface p-2.5">
      {onDelete && (
        <button
          type="button"
          onClick={onDelete}
          aria-label={`Delete ${school.name}`}
          title="Delete school"
          className="absolute top-4 right-4 z-10 flex size-8 items-center justify-center rounded-control border border-danger bg-danger-bg text-danger transition-colors hover:bg-danger-bg/70"
        >
          <TrashIcon />
        </button>
      )}
      <div className="flex h-36 items-center justify-center rounded-control border border-line-subtle bg-surface p-3 @lg:h-40">
        <img src={school.logo ?? schoolLogo} alt="" className="max-h-full max-w-full object-contain" />
      </div>
      <div className="mt-3 flex items-start gap-2 px-0.5">
        <span className="mt-2 flex">
          <StatusDot status={school.status} />
        </span>
        <div className="min-w-0">
          <p className="text-subheading leading-snug font-semibold text-ink">{school.name}</p>
          <p className="mt-0.5 line-clamp-2 text-body text-copy" title={school.address}>
            {school.address}
          </p>
        </div>
      </div>
      <div className="mt-auto flex gap-2 pt-3">
        <Link
          to={`/schools/${school.code}`}
          className="inline-flex h-control-lg flex-1 items-center justify-center rounded-control border border-line bg-surface px-1.5 text-body whitespace-nowrap text-ink transition-colors hover:bg-subtle"
        >
          Manage School
        </Link>
        <Link
          to={`/schools/${school.code}/workspace`}
          aria-label={`Open ${school.name}`}
          className="inline-flex h-control-lg flex-1 items-center justify-center gap-2 rounded-control bg-linear-to-r from-primary to-[#3b82f6] px-3 text-body font-semibold text-white shadow-[0_4px_10px_rgb(27_91_196/0.3)] transition-opacity hover:opacity-90"
        >
          Open
          <ArrowIcon />
        </Link>
      </div>
    </li>
  )
}

export function PlusIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M8 2.5v11M2.5 8h11" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  )
}

function ArrowIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <path
        d="M2.5 7h9M8 3.5 11.5 7 8 10.5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}
