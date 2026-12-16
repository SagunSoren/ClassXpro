import { Link } from 'react-router'
import arrowLeftIcon from '../../assets/icons/arrow-left.svg'

/** "← Back to …" link shown above page titles. */
export function BackLink({ to, label, className = '' }: { to: string; label: string; className?: string }) {
  return (
    <Link
      to={to}
      className={`inline-flex items-center gap-2.25 self-start text-body text-copy hover:text-ink hover:underline ${className}`}
    >
      <span className="flex size-6 items-center justify-center">
        <img src={arrowLeftIcon} alt="" className="-rotate-90" />
      </span>
      {label}
    </Link>
  )
}
